package com.prefeitura.conecta.protocolo.dto;
import com.prefeitura.conecta.protocolo.entity.*;
import com.prefeitura.conecta.reclamacao.entity.EnderecoOcorrencia;
import java.math.BigDecimal;
import java.time.LocalDateTime;
/**
 * endereco: texto completo (sempre presente).
 * cep…referencia: endereço estruturado; nulos nas reclamações registradas antes da versão 2.2.
 * latitude/longitude: nulas quando o cidadão não marcou o ponto no mapa.
 */
public record ProtocoloResponse(Long id,String codigo,String status,LocalDateTime criadoEm,
 Long reclamacaoId,String nomeSolicitante,String categoria,String tipoProblema,String descricao,String endereco,
 String cep,String logradouro,String numero,String complemento,String bairro,String cidade,String uf,String referencia,
 BigDecimal latitude,BigDecimal longitude) {
 public static ProtocoloResponse from(Protocolo p) {
  var r=p.getReclamacao(); var c=r.getCategoria(); EnderecoOcorrencia e=r.getEnderecoDetalhado();
  return new ProtocoloResponse(p.getId(),p.getCodigo(),p.getStatus().name(),p.getCriadoEm(),
   r.getId(),r.getUsuario().getNome(),c.getNomeArea(),c.getNomeTipo(),r.getDescricao(),r.getEndereco(),
   e==null?null:e.getCep(),e==null?null:e.getLogradouro(),e==null?null:e.getNumero(),e==null?null:e.getComplemento(),
   e==null?null:e.getBairro(),e==null?null:e.getCidade(),e==null?null:e.getUf(),e==null?null:e.getReferencia(),
   r.getLatitude(),r.getLongitude());
 }
}
