package com.prefeitura.conecta.auth.service;

import com.prefeitura.conecta.auth.dto.*;
import com.prefeitura.conecta.auth.entity.Usuario;
import com.prefeitura.conecta.auth.repository.UsuarioRepository;
import com.prefeitura.conecta.shared.exception.CredenciaisInvalidasException;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;
import java.util.NoSuchElementException;

@Service
public class AuthService {

 private final UsuarioRepository usuarios;
 private final PasswordEncoder passwordEncoder;
 private final TokenService tokens;

 private final String hashFicticio;

 public AuthService(
         UsuarioRepository usuarios,
         PasswordEncoder passwordEncoder,
         TokenService tokens
 ) {
  this.usuarios = usuarios;
  this.passwordEncoder = passwordEncoder;
  this.tokens = tokens;

  this.hashFicticio = passwordEncoder.encode(
          "senha-inexistente-para-comparacao"
  );
 }

 @Transactional(readOnly = true)
 public LoginResponse login(LoginRequest req) {

  Optional<Usuario> encontrado =
          buscarPorLogin(req.login());

  String hash = encontrado
          .map(Usuario::getSenhaHash)
          .orElse(null);

  boolean senhaOk = passwordEncoder.matches(
          req.senha(),
          hash != null ? hash : hashFicticio
  );

  if (encontrado.isEmpty() || hash == null || !senhaOk) {
   throw new CredenciaisInvalidasException();
  }

  Usuario usuario = encontrado.get();

  var token = tokens.emitir(usuario);

  return new LoginResponse(
          token.valor(),
          "Bearer",
          token.expiraEm(),
          UsuarioResponse.from(usuario)
  );
 }

 public LoginResponse loginConvidado() {

  var token = tokens.emitirConvidado();

  return new LoginResponse(
          token.valor(),
          "Bearer",
          token.expiraEm(),
          UsuarioResponse.convidado()
  );
 }

 @Transactional(readOnly = true)
 public UsuarioResponse me(Long usuarioId) {

  Usuario usuario = usuarios.findById(usuarioId)
          .orElseThrow(() ->
                  new NoSuchElementException(
                          "Cidadão não encontrado."
                  )
          );

  return UsuarioResponse.from(usuario);
 }

 private Optional<Usuario> buscarPorLogin(String login) {

  String valor = login.trim();

  String digitos = valor.replaceAll(
          "[.\\-\\s]",
          ""
  );

  if (digitos.matches("[0-9]{11}")) {
   return usuarios.findByCpf(digitos);
  }

  return usuarios.findByEmailIgnoreCase(
          valor.toLowerCase(Locale.ROOT)
  );
 }
}