package com.prefeitura.conecta.anexo.imagem;

/** Arquivo recusado (formato, tamanho, resolução ou conteúdo inválido). Responde 400 via ApiExceptionHandler. */
public class ImagemInvalidaException extends IllegalArgumentException {
    public ImagemInvalidaException(String mensagem) { super(mensagem); }
}
