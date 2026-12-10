package com.prefeitura.conecta.reclamacao.service;
import com.prefeitura.conecta.auth.repository.UsuarioRepository;
import com.prefeitura.conecta.catalogo.repository.CategoriaProblemaRepository;
import com.prefeitura.conecta.protocolo.entity.Protocolo;
import com.prefeitura.conecta.protocolo.dto.ProtocoloResponse;
import com.prefeitura.conecta.protocolo.repository.ProtocoloRepository;
import com.prefeitura.conecta.reclamacao.dto.ReclamacaoRequest;
import com.prefeitura.conecta.reclamacao.entity.EnderecoOcorrencia;
import com.prefeitura.conecta.reclamacao.entity.Reclamacao;
import com.prefeitura.conecta.reclamacao.repository.ReclamacaoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;
@Service
public class ReclamacaoService {
 private final UsuarioRepository usuarios; private final CategoriaProblemaRepository categorias;
 private final ReclamacaoRepository reclamacoes; private final ProtocoloRepository protocolos;
 public ReclamacaoService(UsuarioRepository u,CategoriaProblemaRepository c,ReclamacaoRepository r,ProtocoloRepository p){usuarios=u;categorias=c;reclamacoes=r;protocolos=p;}
 /** @param usuarioId id do cidadão autenticado (vindo do JWT, nunca do corpo da requisição). */
 @Transactional public ProtocoloResponse registrar(ReclamacaoRequest req,Long usuarioId) {
  var usuario=usuarios.findById(usuarioId).orElseThrow(()->new java.util.NoSuchElementException("Cidadão não encontrado."));
  var categoria=categorias.findById(req.categoriaId()).filter(x->x.isAtivo()).orElseThrow(()->new IllegalArgumentException("Categoria inválida ou inativa."));
  if((req.latitude()==null)!=(req.longitude()==null)) throw new IllegalArgumentException("Informe latitude e longitude juntas, ou nenhuma das duas.");
  var reclamacao=reclamacoes.save(new Reclamacao(usuario,categoria,req.descricao().trim(),montarEndereco(req),
   arredondar(req.latitude()),arredondar(req.longitude())));
  String codigo="PC-"+LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE)+"-"+UUID.randomUUID().toString().substring(0,8).toUpperCase();
  var protocolo=protocolos.save(new Protocolo(codigo,reclamacao));
  return ProtocoloResponse.from(protocolos.buscarCompletoPorId(protocolo.getId()).orElseThrow());
 }
 /** Normaliza o endereço recebido: CEP só com dígitos, UF maiúscula, campos opcionais vazios viram null. */
 static EnderecoOcorrencia montarEndereco(ReclamacaoRequest r){
  return new EnderecoOcorrencia(r.cep().replace("-",""),r.logradouro().trim(),r.numero().trim().toUpperCase(Locale.ROOT),
   vazioParaNull(r.complemento()),r.bairro().trim(),r.cidade().trim(),r.uf().trim().toUpperCase(Locale.ROOT),vazioParaNull(r.referencia()));
 }
 private static String vazioParaNull(String v){return v==null||v.isBlank()?null:v.trim();}
 /** 6 casas decimais ≈ 11 cm; é a precisão da coluna NUMERIC(9,6). */
 private static BigDecimal arredondar(BigDecimal v){return v==null?null:v.setScale(6,RoundingMode.HALF_UP);}
}
