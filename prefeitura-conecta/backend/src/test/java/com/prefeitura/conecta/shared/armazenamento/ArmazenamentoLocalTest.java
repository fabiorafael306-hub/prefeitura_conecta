package com.prefeitura.conecta.shared.armazenamento;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.NoSuchElementException;

import static org.junit.jupiter.api.Assertions.*;

class ArmazenamentoLocalTest {

    private static ArmazenamentoLocal novo() throws Exception {
        return new ArmazenamentoLocal(Files.createTempDirectory("pc-armazenamento-"));
    }

    @Test
    void salvaLeEExcluiComChaveGeradaPeloSistema() throws Exception {
        ArmazenamentoLocal a = novo();
        byte[] dados = {1, 2, 3};
        String chave = a.salvar(dados, "jpg");
        assertTrue(chave.matches("\\d{4}/\\d{2}/[0-9a-f-]{36}\\.jpg"), "chave: " + chave);
        assertTrue(Arrays.equals(dados, a.ler(chave)));
        assertTrue(Files.exists(a.getBase().resolve(chave)));
        a.excluir(chave);
        assertFalse(Files.exists(a.getBase().resolve(chave)));
        assertThrows(NoSuchElementException.class, () -> a.ler(chave));
        a.excluir(chave); // excluir de novo não dá erro
    }

    @Test
    void naoDeixaArquivoTemporarioParaTras() throws Exception {
        ArmazenamentoLocal a = novo();
        String chave = a.salvar(new byte[]{9}, "png");
        try (var arquivos = Files.list(a.getBase().resolve(chave).getParent())) {
            assertEquals(1, (int) arquivos.count());
        }
    }

    @Test
    void recusaChavesQueTentamSairDaPasta() throws Exception {
        ArmazenamentoLocal a = novo();
        Path fora = Files.createTempFile("segredo-", ".txt");
        for (String chave : new String[]{"../../etc/passwd", fora.toString(), "2026/12/../../x.jpg", "2026/12/abc.jpg", "", null}) {
            assertThrows(IllegalArgumentException.class, () -> a.ler(chave), "chave aceita indevidamente: " + chave);
        }
        assertThrows(IllegalArgumentException.class, () -> a.salvar(new byte[]{1}, "exe"));
        assertThrows(IllegalArgumentException.class, () -> a.salvar(new byte[]{1}, "jpg/../../x"));
    }
}
