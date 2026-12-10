package com.prefeitura.conecta.anexo.imagem;

/**
 * Lê a orientação (tag EXIF 0x0112) de um JPEG, sem bibliotecas externas.
 *
 * Por que importa: o celular grava a foto "deitada" e anota no EXIF como ela deve ser girada.
 * Como removemos todo o EXIF (que pode conter a localização GPS do cidadão), precisamos aplicar a rotação
 * antes; senão a foto apareceria de lado.
 *
 * Valores: 1 = normal, 2 = espelhada, 3 = 180°, 4 = espelhada vertical, 5 = transposta,
 * 6 = girar 90° horário, 7 = transversa, 8 = girar 90° anti-horário. Qualquer problema de leitura → 1.
 */
public final class OrientacaoExif {
    private OrientacaoExif() {}

    private static final int TAG_ORIENTACAO = 0x0112;

    public static int ler(byte[] jpeg) {
        try {
            return lerOuFalhar(jpeg);
        } catch (RuntimeException e) {
            return 1; // EXIF malformado: segue sem rotação
        }
    }

    private static int lerOuFalhar(byte[] b) {
        if (b.length < 4 || (b[0] & 0xFF) != 0xFF || (b[1] & 0xFF) != 0xD8) return 1;
        int i = 2;
        while (i + 4 <= b.length) {
            if ((b[i] & 0xFF) != 0xFF) return 1;
            int marcador = b[i + 1] & 0xFF;
            if (marcador == 0xFF) { i++; continue; }              // byte de preenchimento
            if (marcador == 0xDA || marcador == 0xD9) return 1;   // início dos dados da imagem / fim: sem EXIF
            int tamanho = u16(b, i + 2, false);
            if (tamanho < 2) return 1;
            if (marcador == 0xE1 && tamanho >= 16 && ehExif(b, i + 4)) {
                return lerTiff(b, i + 10, i + 2 + tamanho);
            }
            i += 2 + tamanho;
        }
        return 1;
    }

    private static boolean ehExif(byte[] b, int p) {
        return p + 6 <= b.length && b[p] == 'E' && b[p + 1] == 'x' && b[p + 2] == 'i' && b[p + 3] == 'f'
            && b[p + 4] == 0 && b[p + 5] == 0;
    }

    /** @param tiff início do cabeçalho TIFF; @param fim fim do segmento APP1 */
    private static int lerTiff(byte[] b, int tiff, int fim) {
        boolean le;
        if (b[tiff] == 'I' && b[tiff + 1] == 'I') le = true;
        else if (b[tiff] == 'M' && b[tiff + 1] == 'M') le = false;
        else return 1;
        if (u16(b, tiff + 2, le) != 42) return 1;
        int ifd0 = tiff + (int) u32(b, tiff + 4, le);
        if (ifd0 + 2 > fim) return 1;
        int entradas = u16(b, ifd0, le);
        for (int k = 0; k < entradas; k++) {
            int e = ifd0 + 2 + k * 12;
            if (e + 12 > fim) return 1;
            if (u16(b, e, le) == TAG_ORIENTACAO) {
                int valor = u16(b, e + 8, le); // tipo SHORT: valor fica nos 2 primeiros bytes do campo
                return valor >= 1 && valor <= 8 ? valor : 1;
            }
        }
        return 1;
    }

    private static int u16(byte[] b, int p, boolean le) {
        int a = b[p] & 0xFF, c = b[p + 1] & 0xFF;
        return le ? (c << 8) | a : (a << 8) | c;
    }

    private static long u32(byte[] b, int p, boolean le) {
        long v = 0;
        for (int k = 0; k < 4; k++) {
            int byteAtual = b[p + (le ? 3 - k : k)] & 0xFF;
            v = (v << 8) | byteAtual;
        }
        return v;
    }
}
