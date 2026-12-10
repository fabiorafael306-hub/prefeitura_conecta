package com.prefeitura.conecta.shared.armazenamento;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.YearMonth;
import java.util.NoSuchElementException;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Armazenamento em pasta local (decisão de MVP: o sistema roda em localhost, sem servidor de arquivos).
 * Estrutura: {pasta}/AAAA/MM/{uuid}.{extensao}. A pasta deve ficar FORA do projeto e do Git (veja UPLOADS_DIR no .env).
 *
 * Segurança: a chave é gerada aqui (UUID) e validada por expressão regular antes de qualquer leitura,
 * e o caminho final precisa estar dentro da pasta base (impede "../" e caminhos absolutos).
 */
public class ArmazenamentoLocal implements ArmazenamentoService {

    private static final Pattern CHAVE_VALIDA = Pattern.compile("\\d{4}/\\d{2}/[0-9a-f-]{36}\\.(jpg|png)");
    private static final Pattern EXTENSAO_VALIDA = Pattern.compile("jpg|png");

    private final Path base;

    public ArmazenamentoLocal(Path pasta) {
        this.base = pasta.toAbsolutePath().normalize();
        try {
            Files.createDirectories(base);
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível criar a pasta de uploads: " + base, e);
        }
    }

    public Path getBase() { return base; }

    @Override
    public String salvar(byte[] dados, String extensao) {
        if (!EXTENSAO_VALIDA.matcher(extensao).matches()) throw new IllegalArgumentException("Extensão não permitida.");
        YearMonth mes = YearMonth.now();
        String chave = String.format("%04d/%02d/%s.%s", mes.getYear(), mes.getMonthValue(), UUID.randomUUID(), extensao);
        Path destino = resolver(chave);
        try {
            Files.createDirectories(destino.getParent());
            // Grava num arquivo temporário e depois move: nunca fica um arquivo "pela metade" com o nome final.
            Path temporario = Files.createTempFile(destino.getParent(), ".envio-", ".tmp");
            try {
                Files.write(temporario, dados);
                try {
                    Files.move(temporario, destino, StandardCopyOption.ATOMIC_MOVE);
                } catch (AtomicMoveNotSupportedException e) {
                    Files.move(temporario, destino);
                }
            } finally {
                Files.deleteIfExists(temporario);
            }
            return chave;
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao gravar o arquivo.", e);
        }
    }

    @Override
    public byte[] ler(String chave) {
        try {
            return Files.readAllBytes(resolver(chave));
        } catch (NoSuchFileException e) {
            throw new NoSuchElementException("Arquivo não encontrado.");
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao ler o arquivo.", e);
        }
    }

    @Override
    public void excluir(String chave) {
        try {
            Files.deleteIfExists(resolver(chave));
        } catch (IOException | IllegalArgumentException e) {
            // Exclusão é "melhor esforço" (usada para desfazer gravações); não interrompe o fluxo.
        }
    }

    private Path resolver(String chave) {
        if (chave == null || !CHAVE_VALIDA.matcher(chave).matches()) throw new IllegalArgumentException("Chave de arquivo inválida.");
        Path caminho = base.resolve(chave).normalize();
        if (!caminho.startsWith(base)) throw new IllegalArgumentException("Chave de arquivo inválida.");
        return caminho;
    }
}
