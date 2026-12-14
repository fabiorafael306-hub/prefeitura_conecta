package com.prefeitura.conecta.auth.dto;

import com.prefeitura.conecta.auth.entity.Usuario;

public record UsuarioResponse(
        Long id,
        String nome,
        String email,
        String cpf,
        String endereco,
        String tipoUsuario
) {

 public static UsuarioResponse from(Usuario usuario) {
  return new UsuarioResponse(
          usuario.getId(),
          usuario.getNome(),
          usuario.getEmail(),
          usuario.getCpf(),
          usuario.getEndereco(),
          usuario.getTipoUsuario()
  );
 }

 public static UsuarioResponse convidado() {
  return new UsuarioResponse(
          0L,
          "Convidado",
          "",
          "",
          null,
          "CONVIDADO"
  );
 }
}