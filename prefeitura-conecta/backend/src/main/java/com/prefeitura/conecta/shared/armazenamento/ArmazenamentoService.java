package com.prefeitura.conecta.shared.armazenamento;

/**
 * Onde os arquivos (fotos das ocorrências) ficam guardados.
 *
 * Decisão de MVP: a implementação atual é {@link ArmazenamentoLocal} (uma pasta no computador que roda o backend).
 * Em produção, basta criar outra implementação (MinIO/Amazon S3) e trocar o bean em ArmazenamentoConfig;
 * nenhuma regra de negócio depende de onde o arquivo está.
 */
public interface ArmazenamentoService {

    /** Grava os bytes e devolve a chave (identificador) gerada pelo sistema. Nunca usa o nome enviado pelo usuário. */
    String salvar(byte[] dados, String extensao);

    /** Lê o arquivo pela chave. Lança {@link java.util.NoSuchElementException} se não existir. */
    byte[] ler(String chave);

    /** Remove o arquivo, sem lançar erro se ele não existir (usado para desfazer gravações). */
    void excluir(String chave);
}
