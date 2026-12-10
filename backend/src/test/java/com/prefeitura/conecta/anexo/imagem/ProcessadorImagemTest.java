package com.prefeitura.conecta.anexo.imagem;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.zip.CRC32;

import static org.junit.jupiter.api.Assertions.*;

/** Testes do processamento de imagens. Só JDK: não sobe Spring nem banco. */
class ProcessadorImagemTest {

    private static final String SEGREDO = "GPS-SEGREDO-DO-CIDADAO";
    private static final int VERMELHO = 0xFF0000, AZUL = 0x0000FF;

    // ---------- helpers ----------

    /** Imagem 4x2: metade esquerda vermelha, metade direita azul. */
    private static BufferedImage meioAMeio(int tipo) {
        BufferedImage img = new BufferedImage(4, 2, tipo);
        for (int y = 0; y < 2; y++) for (int x = 0; x < 4; x++) img.setRGB(x, y, x < 2 ? 0xFF000000 | VERMELHO : 0xFF000000 | AZUL);
        return img;
    }

    private static byte[] codificar(BufferedImage img, String formato) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(img, formato, out));
        return out.toByteArray();
    }

    /** Insere um segmento APP1/EXIF logo após o SOI, com a orientação e um texto (tag Make) contendo SEGREDO. */
    static byte[] jpegComExif(byte[] jpeg, int orientacao, boolean bigEndian) {
        byte[] texto = (SEGREDO + "\0").getBytes(StandardCharsets.US_ASCII);
        int ifdTamanho = 2 + 2 * 12 + 4;
        ByteBuffer tiff = ByteBuffer.allocate(8 + ifdTamanho + texto.length).order(bigEndian ? ByteOrder.BIG_ENDIAN : ByteOrder.LITTLE_ENDIAN);
        tiff.put(bigEndian ? (byte) 'M' : (byte) 'I').put(bigEndian ? (byte) 'M' : (byte) 'I').putShort((short) 42).putInt(8);
        tiff.putShort((short) 2);
        tiff.putShort((short) 0x010F).putShort((short) 2).putInt(texto.length).putInt(8 + ifdTamanho); // Make (ASCII)
        tiff.putShort((short) 0x0112).putShort((short) 3).putInt(1).putShort((short) orientacao).putShort((short) 0); // Orientation
        tiff.putInt(0);
        tiff.put(texto);
        byte[] exif = ByteBuffer.allocate(6 + tiff.capacity()).put("Exif\0\0".getBytes(StandardCharsets.US_ASCII)).put(tiff.array()).array();
        int tamanhoSegmento = exif.length + 2;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(jpeg, 0, 2); // SOI
        out.write(0xFF); out.write(0xE1); out.write(tamanhoSegmento >> 8); out.write(tamanhoSegmento & 0xFF);
        out.write(exif, 0, exif.length);
        out.write(jpeg, 2, jpeg.length - 2);
        return out.toByteArray();
    }

    /** Insere um bloco de texto (tEXt) antes do IEND de um PNG. */
    static byte[] pngComTexto(byte[] png, String texto) {
        byte[] tipoEDados = ("tEXt" + "Comment\0" + texto).getBytes(StandardCharsets.ISO_8859_1);
        CRC32 crc = new CRC32();
        crc.update(tipoEDados);
        ByteBuffer bloco = ByteBuffer.allocate(4 + tipoEDados.length + 4).putInt(tipoEDados.length - 4).put(tipoEDados).putInt((int) crc.getValue());
        int iend = png.length - 12;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(png, 0, iend);
        out.write(bloco.array(), 0, bloco.capacity());
        out.write(png, iend, 12);
        return out.toByteArray();
    }

    /** PNG que declara 10000x10000 no cabeçalho (100 MP), sem dados reais. */
    static byte[] pngGigante() {
        ByteBuffer ihdr = ByteBuffer.allocate(4 + 13).put("IHDR".getBytes(StandardCharsets.US_ASCII))
            .putInt(10000).putInt(10000).put((byte) 8).put((byte) 2).put((byte) 0).put((byte) 0).put((byte) 0);
        CRC32 crc = new CRC32();
        crc.update(ihdr.array());
        ByteBuffer png = ByteBuffer.allocate(8 + 4 + 17 + 4 + 12);
        png.put(new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A});
        png.putInt(13).put(ihdr.array()).putInt((int) crc.getValue());
        CRC32 crcFim = new CRC32();
        crcFim.update("IEND".getBytes(StandardCharsets.US_ASCII));
        png.putInt(0).put("IEND".getBytes(StandardCharsets.US_ASCII)).putInt((int) crcFim.getValue());
        return png.array();
    }

    private static boolean contem(byte[] dados, String texto) {
        return new String(dados, StandardCharsets.ISO_8859_1).contains(texto);
    }

    private static int rgb(BufferedImage img, int x, int y) { return img.getRGB(x, y) & 0xFFFFFF; }

    private static boolean perto(int cor, int esperado) {
        int dr = Math.abs(((cor >> 16) & 0xFF) - ((esperado >> 16) & 0xFF));
        int dg = Math.abs(((cor >> 8) & 0xFF) - ((esperado >> 8) & 0xFF));
        int db = Math.abs((cor & 0xFF) - (esperado & 0xFF));
        return dr < 60 && dg < 60 && db < 60; // tolerância para a compressão JPEG
    }

    // ---------- testes ----------

    @Test
    void detectaFormatoPelaAssinaturaENaoPelaExtensao() throws Exception {
        assertEquals(ProcessadorImagem.Formato.PNG, ProcessadorImagem.detectarFormato(codificar(meioAMeio(BufferedImage.TYPE_INT_RGB), "png")));
        assertEquals(ProcessadorImagem.Formato.JPEG, ProcessadorImagem.detectarFormato(codificar(meioAMeio(BufferedImage.TYPE_INT_RGB), "jpg")));
        byte[] textoRenomeadoParaJpg = "isto não é uma imagem".getBytes(StandardCharsets.UTF_8);
        assertNull(ProcessadorImagem.detectarFormato(textoRenomeadoParaJpg));
        var e = assertThrows(ImagemInvalidaException.class, () -> ProcessadorImagem.processar(textoRenomeadoParaJpg));
        assertTrue(e.getMessage().contains("Formato não aceito"));
    }

    @Test
    void recusaArquivoVazioOuMaiorQue5MB() {
        assertThrows(ImagemInvalidaException.class, () -> ProcessadorImagem.processar(new byte[0]));
        byte[] grande = new byte[(int) ProcessadorImagem.TAMANHO_MAXIMO_BYTES + 1];
        grande[0] = (byte) 0xFF; grande[1] = (byte) 0xD8; grande[2] = (byte) 0xFF;
        var e = assertThrows(ImagemInvalidaException.class, () -> ProcessadorImagem.processar(grande));
        assertTrue(e.getMessage().contains("5 MB"));
    }

    @Test
    void jpegDeCelularEhGiradoPelaOrientacaoEPerdeOExif() throws Exception {
        byte[] original = jpegComExif(codificar(meioAMeio(BufferedImage.TYPE_INT_RGB), "jpg"), 6, false);
        assertTrue(contem(original, SEGREDO));
        assertEquals(6, OrientacaoExif.ler(original));

        var r = ProcessadorImagem.processar(original);

        assertEquals(ProcessadorImagem.Formato.JPEG, r.formato());
        assertEquals(2, r.largura());  // 4x2 girada 90° → 2x4
        assertEquals(4, r.altura());
        BufferedImage saida = ImageIO.read(new ByteArrayInputStream(r.dados()));
        assertTrue(perto(rgb(saida, 0, 0), VERMELHO), "a metade vermelha (esquerda) deve ir para cima");
        assertTrue(perto(rgb(saida, 1, 3), AZUL), "a metade azul (direita) deve ir para baixo");
        assertFalse(contem(r.dados(), SEGREDO), "metadados EXIF devem ser removidos");
        assertFalse(contem(r.dados(), "Exif"));
        assertEquals(1, OrientacaoExif.ler(r.dados()));
    }

    @Test
    void leOrientacaoEmBigEndianTambem() throws Exception {
        byte[] jpeg = codificar(meioAMeio(BufferedImage.TYPE_INT_RGB), "jpg");
        assertEquals(8, OrientacaoExif.ler(jpegComExif(jpeg, 8, true)));
        assertEquals(3, OrientacaoExif.ler(jpegComExif(jpeg, 3, false)));
        assertEquals(1, OrientacaoExif.ler(jpeg));
        assertEquals(1, OrientacaoExif.ler(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE1, 0, 99}));
    }

    @Test
    void pngPerdeTextosEscondidosEMantemATransparencia() throws Exception {
        BufferedImage img = new BufferedImage(3, 3, BufferedImage.TYPE_INT_ARGB);
        img.setRGB(1, 1, 0x80FF0000);
        byte[] original = pngComTexto(codificar(img, "png"), SEGREDO);
        assertTrue(contem(original, SEGREDO));

        var r = ProcessadorImagem.processar(original);

        assertEquals(ProcessadorImagem.Formato.PNG, r.formato());
        assertFalse(contem(r.dados(), SEGREDO));
        BufferedImage saida = ImageIO.read(new ByteArrayInputStream(r.dados()));
        assertTrue(saida.getColorModel().hasAlpha());
        assertEquals(0x80, (saida.getRGB(1, 1) >>> 24));
    }

    @Test
    void recusaResolucaoGiganteSemDecodificar() {
        var e = assertThrows(ImagemInvalidaException.class, () -> ProcessadorImagem.processar(pngGigante()));
        assertTrue(e.getMessage().contains("resolução"));
    }

    @Test
    void reduzFotosMuitoGrandesPara2560Px() throws Exception {
        var r = ProcessadorImagem.processar(codificar(new BufferedImage(3000, 1000, BufferedImage.TYPE_INT_RGB), "png"));
        assertEquals(2560, r.largura());
        assertEquals(853, r.altura());
    }

    @Test
    void recusaJpegCorrompido() {
        byte[] corrompido = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3, 4, 5, 6, 7, 8};
        var e = assertThrows(ImagemInvalidaException.class, () -> ProcessadorImagem.processar(corrompido));
        assertTrue(e.getMessage().contains("Não foi possível ler"));
    }

    @Test
    void aplicaAsOitoOrientacoes() {
        // Imagem 3x2 com o pixel (0,0) marcado; verifica para onde ele vai em cada orientação.
        BufferedImage base = new BufferedImage(3, 2, BufferedImage.TYPE_INT_RGB);
        base.setRGB(0, 0, Color.WHITE.getRGB());
        int[][] esperado = { // {largura, altura, x, y} do pixel branco depois da orientação
            null, {3, 2, 0, 0}, {3, 2, 2, 0}, {3, 2, 2, 1}, {3, 2, 0, 1}, {2, 3, 0, 0}, {2, 3, 1, 0}, {2, 3, 1, 2}, {2, 3, 0, 2},
        };
        for (int o = 1; o <= 8; o++) {
            BufferedImage r = ProcessadorImagem.aplicarOrientacao(base, o);
            assertEquals(esperado[o][0], r.getWidth(), "largura, orientação " + o);
            assertEquals(esperado[o][1], r.getHeight(), "altura, orientação " + o);
            assertEquals(0xFFFFFF, rgb(r, esperado[o][2], esperado[o][3]), "pixel marcado, orientação " + o);
        }
    }
}
