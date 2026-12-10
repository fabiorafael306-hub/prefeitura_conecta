package com.prefeitura.conecta.anexo.imagem;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;

/**
 * Valida e "limpa" as fotos enviadas pelo cidadão. Usa só o JDK (javax.imageio), sem bibliotecas externas.
 *
 * Etapas:
 *  1. Confere o tamanho (até 5 MB) e o tipo real pelos primeiros bytes (assinatura), não pela extensão.
 *  2. Confere a resolução ANTES de decodificar (evita "bomba de descompressão": um PNG pequeno que vira
 *     gigabytes na memória).
 *  3. Aplica a orientação do EXIF (fotos de celular) e reduz para no máximo 2560 px no maior lado.
 *  4. Recodifica a imagem. Isso descarta todos os metadados (EXIF com GPS, modelo do aparelho, data)
 *     e qualquer conteúdo escondido no arquivo original.
 */
public final class ProcessadorImagem {
    private ProcessadorImagem() {}

    public static final long TAMANHO_MAXIMO_BYTES = 5L * 1024 * 1024;
    public static final long PIXELS_MAXIMO = 40_000_000L; // ~40 megapixels
    public static final int LADO_MAXIMO_SAIDA = 2560;
    private static final float QUALIDADE_JPEG = 0.85f;

    public enum Formato {
        JPEG("image/jpeg", "jpg"), PNG("image/png", "png");
        public final String tipoConteudo;
        public final String extensao;
        Formato(String tipoConteudo, String extensao) { this.tipoConteudo = tipoConteudo; this.extensao = extensao; }
    }

    public record ImagemProcessada(byte[] dados, Formato formato, int largura, int altura) {}

    /** Identifica JPEG/PNG pela assinatura do arquivo. Devolve null para qualquer outro conteúdo. */
    public static Formato detectarFormato(byte[] b) {
        if (b == null) return null;
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return Formato.JPEG;
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
        if (b.length >= png.length) {
            for (int i = 0; i < png.length; i++) if (b[i] != png[i]) return null;
            return Formato.PNG;
        }
        return null;
    }

    public static ImagemProcessada processar(byte[] original) {
        if (original == null || original.length == 0) throw new ImagemInvalidaException("O arquivo está vazio.");
        if (original.length > TAMANHO_MAXIMO_BYTES) throw new ImagemInvalidaException("A foto tem mais de 5 MB.");
        Formato formato = detectarFormato(original);
        if (formato == null) throw new ImagemInvalidaException("Formato não aceito. Envie fotos JPG, JPEG ou PNG.");

        int orientacao = formato == Formato.JPEG ? OrientacaoExif.ler(original) : 1;
        BufferedImage imagem = decodificar(original);
        imagem = aplicarOrientacao(imagem, orientacao);
        imagem = reduzirSeNecessario(imagem);
        byte[] saida = formato == Formato.JPEG ? codificarJpeg(imagem) : codificarPng(imagem);
        return new ImagemProcessada(saida, formato, imagem.getWidth(), imagem.getHeight());
    }

    private static BufferedImage decodificar(byte[] dados) {
        try (ImageInputStream entrada = ImageIO.createImageInputStream(new ByteArrayInputStream(dados))) {
            Iterator<ImageReader> leitores = ImageIO.getImageReaders(entrada);
            if (!leitores.hasNext()) throw new ImagemInvalidaException("Não foi possível ler a imagem.");
            ImageReader leitor = leitores.next();
            try {
                leitor.setInput(entrada, true, true); // ignora metadados na leitura
                long pixels = (long) leitor.getWidth(0) * leitor.getHeight(0);
                if (pixels > PIXELS_MAXIMO) throw new ImagemInvalidaException("A resolução da foto é grande demais.");
                BufferedImage imagem = leitor.read(0);
                if (imagem == null) throw new ImagemInvalidaException("Não foi possível ler a imagem.");
                return imagem;
            } finally {
                leitor.dispose();
            }
        } catch (IOException | RuntimeException e) {
            if (e instanceof ImagemInvalidaException iie) throw iie;
            // Inclui arquivos corrompidos e JPEG em CMYK (não suportado pelo javax.imageio).
            throw new ImagemInvalidaException("Não foi possível ler a imagem. Verifique se o arquivo não está corrompido.");
        }
    }

    /** Aplica a orientação EXIF (1 a 8). Exposto para testes. */
    public static BufferedImage aplicarOrientacao(BufferedImage img, int orientacao) {
        if (orientacao < 2 || orientacao > 8) return img;
        int w = img.getWidth(), h = img.getHeight();
        boolean troca = orientacao >= 5; // 5 a 8 trocam largura e altura
        // AffineTransform(m00, m10, m01, m11, m02, m12):  x' = m00*x + m01*y + m02 ;  y' = m10*x + m11*y + m12
        AffineTransform t = switch (orientacao) {
            case 2 -> new AffineTransform(-1, 0, 0, 1, w, 0);   // espelha na horizontal
            case 3 -> new AffineTransform(-1, 0, 0, -1, w, h);  // 180°
            case 4 -> new AffineTransform(1, 0, 0, -1, 0, h);   // espelha na vertical
            case 5 -> new AffineTransform(0, 1, 1, 0, 0, 0);    // transposta
            case 6 -> new AffineTransform(0, 1, -1, 0, h, 0);   // 90° horário
            case 7 -> new AffineTransform(0, -1, -1, 0, h, w);  // transversa
            default -> new AffineTransform(0, -1, 1, 0, 0, w);  // 8: 90° anti-horário
        };
        BufferedImage destino = new BufferedImage(troca ? h : w, troca ? w : h, tipoPadrao(img));
        Graphics2D g = destino.createGraphics();
        try {
            g.drawImage(img, t, null);
        } finally {
            g.dispose();
        }
        return destino;
    }

    private static BufferedImage reduzirSeNecessario(BufferedImage img) {
        int w = img.getWidth(), h = img.getHeight(), maior = Math.max(w, h);
        if (maior <= LADO_MAXIMO_SAIDA) return img;
        double escala = (double) LADO_MAXIMO_SAIDA / maior;
        int nw = Math.max(1, (int) Math.round(w * escala)), nh = Math.max(1, (int) Math.round(h * escala));
        BufferedImage destino = new BufferedImage(nw, nh, tipoPadrao(img));
        Graphics2D g = destino.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.drawImage(img, 0, 0, nw, nh, null);
        } finally {
            g.dispose();
        }
        return destino;
    }

    private static int tipoPadrao(BufferedImage img) {
        return img.getColorModel().hasAlpha() ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;
    }

    private static byte[] codificarJpeg(BufferedImage img) {
        // JPEG não tem transparência: desenha sobre fundo branco em RGB.
        BufferedImage rgb = img;
        if (img.getType() != BufferedImage.TYPE_INT_RGB) {
            rgb = new BufferedImage(img.getWidth(), img.getHeight(), BufferedImage.TYPE_INT_RGB);
            Graphics2D g = rgb.createGraphics();
            try {
                g.setColor(Color.WHITE);
                g.fillRect(0, 0, img.getWidth(), img.getHeight());
                g.drawImage(img, 0, 0, null);
            } finally {
                g.dispose();
            }
        }
        ImageWriter escritor = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        try (ImageOutputStream out = ImageIO.createImageOutputStream(saida)) {
            escritor.setOutput(out);
            ImageWriteParam param = escritor.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(QUALIDADE_JPEG);
            escritor.write(null, new IIOImage(rgb, null, null), param); // sem metadados
        } catch (IOException e) {
            throw new IllegalStateException("Falha ao gravar JPEG", e);
        } finally {
            escritor.dispose();
        }
        return saida.toByteArray();
    }

    private static byte[] codificarPng(BufferedImage img) {
        BufferedImage normal = img;
        int tipo = tipoPadrao(img);
        if (img.getType() != tipo) {
            normal = new BufferedImage(img.getWidth(), img.getHeight(), tipo);
            Graphics2D g = normal.createGraphics();
            try { g.drawImage(img, 0, 0, null); } finally { g.dispose(); }
        }
        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        try {
            ImageIO.write(normal, "png", saida); // grava só os blocos essenciais, sem textos/metadados
        } catch (IOException e) {
            throw new IllegalStateException("Falha ao gravar PNG", e);
        }
        return saida.toByteArray();
    }
}
