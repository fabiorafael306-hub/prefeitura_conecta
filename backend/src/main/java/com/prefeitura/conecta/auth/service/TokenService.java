package com.prefeitura.conecta.auth.service;

import com.prefeitura.conecta.auth.entity.Usuario;
import com.prefeitura.conecta.shared.security.UsuarioAutenticado;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
public class TokenService {

 public static final String ISSUER = "prefeitura-conecta";
 public static final String PAPEL_CONVIDADO = "CONVIDADO";

 private final JwtEncoder encoder;
 private final long expiracaoMinutos;

 public TokenService(
         JwtEncoder encoder,
         @Value("${app.jwt.expiracao-minutos:60}")
         long expiracaoMinutos
 ) {
  this.encoder = encoder;
  this.expiracaoMinutos = expiracaoMinutos;
 }

 public record TokenEmitido(
         String valor,
         Instant expiraEm
 ) {}

 public TokenEmitido emitir(Usuario usuario) {
  return emitirToken(
          String.valueOf(usuario.getId()),
          usuario.getTipoUsuario()
  );
 }

 public TokenEmitido emitirConvidado() {
  return emitirToken(
          "convidado-" + UUID.randomUUID(),
          PAPEL_CONVIDADO
  );
 }

 private TokenEmitido emitirToken(
         String identificador,
         String papel
 ) {
  Instant agora = Instant.now();

  Instant expiracao = agora.plus(
          expiracaoMinutos,
          ChronoUnit.MINUTES
  );

  var claims = JwtClaimsSet.builder()
          .issuer(ISSUER)
          .issuedAt(agora)
          .expiresAt(expiracao)
          .subject(identificador)
          .claim(UsuarioAutenticado.CLAIM_PAPEL, papel)
          .build();

  var header = JwsHeader
          .with(MacAlgorithm.HS256)
          .build();

  String token = encoder.encode(
          JwtEncoderParameters.from(header, claims)
  ).getTokenValue();

  return new TokenEmitido(token, expiracao);
 }
}