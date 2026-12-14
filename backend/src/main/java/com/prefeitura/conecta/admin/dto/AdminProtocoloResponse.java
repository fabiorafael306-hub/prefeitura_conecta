package com.prefeitura.conecta.admin.dto;

import com.prefeitura.conecta.protocolo.entity.Protocolo;
import java.time.Duration;
import java.time.LocalDateTime;

public record AdminProtocoloResponse(
        Long id,
        String codigo,
        String status,
        LocalDateTime criadoEm,
        long diasAguardando,
        boolean aguardandoHaMaisDeSeteDias,
        String nomeSolicitante,
        String categoria,
        String tipoProblema,
        String descricao,
        String endereco,
        String codigoArea,
        String codigoTipo
) {

 public static AdminProtocoloResponse from(
         Protocolo p,
         LocalDateTime agora
 ) {
  var r = p.getReclamacao();
  var c = r.getCategoria();

  long dias = Math.max(
          0,
          Duration.between(
                  p.getCriadoEm(),
                  agora
          ).toDays()
  );

  return new AdminProtocoloResponse(
          p.getId(),
          p.getCodigo(),
          p.getStatus().name(),
          p.getCriadoEm(),
          dias,
          !p.getStatus().name().equals("CONCLUIDO")
                  && dias >= 7,
          r.getUsuario().getNome(),
          c.getNomeArea(),
          c.getNomeTipo(),
          r.getDescricao(),
          r.getEndereco(),
          c.getCodigoArea(),
          c.getCodigoTipo()
  );
 }
}