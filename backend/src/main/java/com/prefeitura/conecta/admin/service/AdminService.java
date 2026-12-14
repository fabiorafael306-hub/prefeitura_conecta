package com.prefeitura.conecta.admin.service;

import com.prefeitura.conecta.admin.dto.*;
import com.prefeitura.conecta.protocolo.entity.Protocolo;
import com.prefeitura.conecta.protocolo.entity.StatusProtocolo;
import com.prefeitura.conecta.protocolo.repository.ProtocoloRepository;

import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Locale;
import java.util.NoSuchElementException;

@Service
public class AdminService {

 private static final int DIAS_DE_ALERTA = 7;

 private final ProtocoloRepository protocolos;

 public AdminService(ProtocoloRepository protocolos) {
  this.protocolos = protocolos;
 }

 @Transactional(readOnly = true)
 public Page<AdminProtocoloResponse> listar(
         StatusProtocolo status,
         String categoria,
         LocalDate dataInicio,
         LocalDate dataFim,
         String codigo,
         int pagina,
         int tamanho
 ) {

  if (pagina < 0) {
   throw new IllegalArgumentException(
           "A página não pode ser negativa."
   );
  }

  if (tamanho < 1 || tamanho > 100) {
   throw new IllegalArgumentException(
           "O tamanho da página deve estar entre 1 e 100."
   );
  }

  if (dataInicio != null &&
          dataFim != null &&
          dataFim.isBefore(dataInicio)) {

   throw new IllegalArgumentException(
           "A data final não pode ser anterior à data inicial."
   );
  }

  LocalDateTime inicio = dataInicio == null
          ? null
          : dataInicio.atStartOfDay();

  LocalDateTime fim = dataFim == null
          ? null
          : dataFim.plusDays(1).atStartOfDay();

  Pageable pageable = PageRequest.of(
          pagina,
          tamanho,
          Sort.by("criadoEm", "id").ascending()
  );

  LocalDateTime agora = LocalDateTime.now();

  String categoriaFiltro = normalizar(categoria);
  String codigoFiltro = normalizar(codigo);

  Specification<Protocolo> filtros =
          (root, query, cb) -> {

           var condicoes = new ArrayList<Predicate>();

           if (status != null) {
            condicoes.add(
                    cb.equal(root.get("status"), status)
            );
           }

           if (inicio != null) {
            condicoes.add(
                    cb.greaterThanOrEqualTo(
                            root.<LocalDateTime>get("criadoEm"),
                            inicio
                    )
            );
           }

           if (fim != null) {
            condicoes.add(
                    cb.lessThan(
                            root.<LocalDateTime>get("criadoEm"),
                            fim
                    )
            );
           }

           if (categoriaFiltro != null) {

            var c = root.join("reclamacao")
                    .join("categoria");

            String termo = "%" +
                    categoriaFiltro.toLowerCase(Locale.ROOT)
                    + "%";

            condicoes.add(
                    cb.or(
                            cb.like(
                                    cb.lower(c.<String>get("nomeArea")),
                                    termo
                            ),
                            cb.like(
                                    cb.lower(c.<String>get("codigoArea")),
                                    termo
                            )
                    )
            );
           }

           if (codigoFiltro != null) {

            String termo = "%" +
                    codigoFiltro.toLowerCase(Locale.ROOT)
                    + "%";

            condicoes.add(
                    cb.like(
                            cb.lower(root.<String>get("codigo")),
                            termo
                    )
            );
           }

           return cb.and(
                   condicoes.toArray(Predicate[]::new)
           );
          };

  return protocolos.findAll(filtros, pageable)
          .map(p -> AdminProtocoloResponse.from(p, agora));
 }

 @Transactional
 public AdminProtocoloResponse atualizarStatus(
         Long id,
         StatusProtocolo novoStatus
 ) {

  if (novoStatus == null) {
   throw new IllegalArgumentException(
           "Status é obrigatório."
   );
  }

  Protocolo protocolo = protocolos.buscarCompletoPorId(id)
          .orElseThrow(() ->
                  new NoSuchElementException(
                          "Protocolo não encontrado."
                  )
          );

  protocolo.atualizarStatus(novoStatus);

  return AdminProtocoloResponse.from(
          protocolo,
          LocalDateTime.now()
  );
 }

 @Transactional(readOnly = true)
 public DashboardAdminResponse dashboard() {

  long total = protocolos.count();

  long emAnalise = protocolos.countByStatus(
          StatusProtocolo.EM_ANALISE
  );

  long emTriagem = protocolos.countByStatus(
          StatusProtocolo.EM_TRIAGEM
  );

  long emAberto = protocolos.countByStatus(
          StatusProtocolo.EM_ABERTO
  );

  long concluidos = protocolos.countByStatus(
          StatusProtocolo.CONCLUIDO
  );

  long antigos = protocolos.contarAguardandoHaMaisDe(
          StatusProtocolo.CONCLUIDO,
          LocalDateTime.now().minusDays(DIAS_DE_ALERTA)
  );

  var categorias = protocolos.contarPorCategoria()
          .stream()
          .map(linha -> new CategoriaDashboardResponse(
                  (String) linha[0],
                  (Long) linha[1]
          ))
          .toList();

  return new DashboardAdminResponse(
          total,
          emAnalise,
          emTriagem,
          emAberto,
          concluidos,
          antigos,
          categorias
  );
 }

 private String normalizar(String valor) {

  return valor == null || valor.isBlank()
          ? null
          : valor.trim();
 }
}