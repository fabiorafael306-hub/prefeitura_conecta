package com.prefeitura.conecta.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.prefeitura.conecta.shared.security.UsuarioAutenticado;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Configuration
public class SecurityConfig {

 @Bean
 PasswordEncoder passwordEncoder() {
  return new BCryptPasswordEncoder();
 }

 @Bean
 SecurityFilterChain filterChain(
         HttpSecurity http,
         ObjectMapper mapper
 ) throws Exception {

  http
          .csrf(csrf -> csrf.disable())

          .cors(Customizer.withDefaults())

          .sessionManagement(session ->
                  session.sessionCreationPolicy(
                          SessionCreationPolicy.STATELESS
                  )
          )

          .authorizeHttpRequests(auth -> auth

                  .requestMatchers(
                          HttpMethod.OPTIONS,
                          "/**"
                  ).permitAll()

                  // Endpoints públicos
                  .requestMatchers(
                          HttpMethod.POST,
                          "/api/usuarios",
                          "/api/auth/login",
                          "/api/auth/convidado"
                  ).permitAll()

                  .requestMatchers(
                          HttpMethod.GET,
                          "/api/catalogo/**"
                  ).permitAll()

                  // Consulta da própria sessão
                  .requestMatchers(
                          HttpMethod.GET,
                          "/api/auth/me"
                  ).hasAnyRole(
                          "CIDADAO",
                          "ADMIN",
                          "CONVIDADO"
                  )

                  // Lista pessoal de protocolos
                  .requestMatchers(
                          HttpMethod.GET,
                          "/api/protocolos/meus"
                  ).hasAnyRole(
                          "CIDADAO",
                          "ADMIN",
                          "CONVIDADO"
                  )

                  // Administração
                  .requestMatchers(
                          "/api/admin/**"
                  ).hasRole("ADMIN")

                  .requestMatchers(
                          HttpMethod.GET,
                          "/api/usuarios"
                  ).hasRole("ADMIN")

                  .requestMatchers(
                          "/error"
                  ).permitAll()

                  // Demais operações autenticadas:
                  // convidados não possuem acesso.
                  .anyRequest().hasAnyRole(
                          "CIDADAO",
                          "ADMIN"
                  )
          )

          .oauth2ResourceServer(oauth -> oauth

                  .jwt(jwt ->
                          jwt.jwtAuthenticationConverter(
                                  conversorDePapel()
                          )
                  )

                  .authenticationEntryPoint(
                          (req, res, ex) -> escreverErro(
                                  res,
                                  mapper,
                                  HttpServletResponse.SC_UNAUTHORIZED,
                                  "Faça login para continuar."
                          )
                  )

                  .accessDeniedHandler(
                          (req, res, ex) -> escreverErro(
                                  res,
                                  mapper,
                                  HttpServletResponse.SC_FORBIDDEN,
                                  "Você não tem permissão para acessar este recurso."
                          )
                  )
          )

          .exceptionHandling(exceptions -> exceptions

                  .authenticationEntryPoint(
                          (req, res, ex) -> escreverErro(
                                  res,
                                  mapper,
                                  HttpServletResponse.SC_UNAUTHORIZED,
                                  "Faça login para continuar."
                          )
                  )

                  .accessDeniedHandler(
                          (req, res, ex) -> escreverErro(
                                  res,
                                  mapper,
                                  HttpServletResponse.SC_FORBIDDEN,
                                  "Você não tem permissão para acessar este recurso."
                          )
                  )
          );

  return http.build();
 }

 private JwtAuthenticationConverter conversorDePapel() {

  var conversor = new JwtAuthenticationConverter();

  conversor.setJwtGrantedAuthoritiesConverter(jwt -> {

   String papel = jwt.getClaimAsString(
           UsuarioAutenticado.CLAIM_PAPEL
   );

   return papel == null
           ? List.of()
           : List.of(
           new SimpleGrantedAuthority(
                   "ROLE_" + papel
           )
   );
  });

  return conversor;
 }

 private static void escreverErro(
         HttpServletResponse response,
         ObjectMapper mapper,
         int status,
         String mensagem
 ) throws IOException {

  response.setStatus(status);

  response.setContentType(
          MediaType.APPLICATION_JSON_VALUE
  );

  response.setCharacterEncoding("UTF-8");

  mapper.writeValue(
          response.getOutputStream(),
          Map.of("erro", mensagem)
  );
 }
}