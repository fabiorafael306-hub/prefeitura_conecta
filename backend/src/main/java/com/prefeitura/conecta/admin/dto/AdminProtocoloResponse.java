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
 String endereco
) {
 public static AdminProtocoloResponse from(Protocolo p, LocalDateTime agora) {
  var r=p.getReclamacao();
  long dias=Math.max(0, Duration.between(p.getCriadoEm(), agora).toDays());
  return new AdminProtocoloResponse(
   p.getId(), p.getCodigo(), p.getStatus().name(), p.getCriadoEm(), dias,
   !p.getStatus().name().equals("CONCLUIDO") && dias >= 7,
   r.getUsuario().getNome(), r.getCategoria().getNomeArea(),
   r.getCategoria().getNomeTipo(), r.getDescricao(), r.getEndereco()
  );
 }
}
