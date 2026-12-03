package com.prefeitura.conecta.anexo.dto;
import com.prefeitura.conecta.anexo.entity.Anexo;
import java.time.LocalDateTime;
/** Metadados da foto. O arquivo é baixado em GET /api/anexos/{id}/arquivo (com o token). */
public record AnexoResponse(Long id,Long reclamacaoId,String nomeOriginal,String tipoConteudo,Integer tamanhoBytes,
 Integer largura,Integer altura,LocalDateTime criadoEm,String url) {
 public static AnexoResponse from(Anexo a,Long reclamacaoId){
  return new AnexoResponse(a.getId(),reclamacaoId,a.getNomeOriginal(),a.getTipoConteudo(),a.getTamanhoBytes(),
   a.getLargura(),a.getAltura(),a.getCriadoEm(),"/api/anexos/"+a.getId()+"/arquivo");
 }
}
