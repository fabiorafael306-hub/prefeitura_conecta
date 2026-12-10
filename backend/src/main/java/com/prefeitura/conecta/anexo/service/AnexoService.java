package com.prefeitura.conecta.anexo.service;
import com.prefeitura.conecta.anexo.dto.AnexoResponse;
import com.prefeitura.conecta.anexo.entity.Anexo;
import com.prefeitura.conecta.anexo.imagem.ImagemInvalidaException;
import com.prefeitura.conecta.anexo.imagem.ProcessadorImagem;
import com.prefeitura.conecta.anexo.repository.AnexoRepository;
import com.prefeitura.conecta.reclamacao.entity.Reclamacao;
import com.prefeitura.conecta.reclamacao.repository.ReclamacaoRepository;
import com.prefeitura.conecta.shared.armazenamento.ArmazenamentoService;
import com.prefeitura.conecta.shared.security.UsuarioAutenticado;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
/**
 * Fotos das ocorrências. Regras: só o dono da reclamação (ou ADMIN) envia e vê; no máximo 5 fotos por reclamação;
 * JPG/JPEG/PNG de até 5 MB (validados pelo conteúdo em ProcessadorImagem). Se uma foto do envio for inválida,
 * nenhuma é gravada (tudo ou nada).
 */
@Service
public class AnexoService {
 public static final int MAXIMO_POR_RECLAMACAO=5;
 private static final List<String> EXTENSOES_ACEITAS=List.of("jpg","jpeg","png");

 private final AnexoRepository anexos; private final ReclamacaoRepository reclamacoes; private final ArmazenamentoService armazenamento;
 public AnexoService(AnexoRepository a,ReclamacaoRepository r,ArmazenamentoService s){anexos=a;reclamacoes=r;armazenamento=s;}

 public record ArquivoAnexo(byte[] dados,String tipoConteudo,String nomeOriginal) {}
 private record FotoPreparada(String nomeOriginal,ProcessadorImagem.ImagemProcessada imagem) {}

 @Transactional
 public List<AnexoResponse> enviar(Long reclamacaoId,List<MultipartFile> arquivos,UsuarioAutenticado solicitante){
  Reclamacao reclamacao=buscarReclamacaoDoSolicitante(reclamacaoId,solicitante);
  List<MultipartFile> validos=arquivos==null?List.of():arquivos.stream().filter(f->f!=null&&!f.isEmpty()).toList();
  if(validos.isEmpty()) throw new IllegalArgumentException("Selecione ao menos uma foto.");
  long existentes=anexos.countByReclamacaoId(reclamacaoId);
  if(existentes+validos.size()>MAXIMO_POR_RECLAMACAO){
   long restantes=Math.max(0,MAXIMO_POR_RECLAMACAO-existentes);
   throw new IllegalArgumentException("Cada reclamação pode ter no máximo "+MAXIMO_POR_RECLAMACAO+" fotos."
    +(restantes>0?" Você ainda pode enviar "+restantes+".":" Esta reclamação já atingiu o limite."));
  }

  // 1) Valida e processa TODAS antes de gravar qualquer uma.
  List<FotoPreparada> preparadas=new ArrayList<>();
  for(MultipartFile f:validos){
   String nome=nomeSeguro(f.getOriginalFilename());
   String ext=extensao(nome);
   if(!EXTENSOES_ACEITAS.contains(ext)) throw new ImagemInvalidaException(nome+": formato não aceito. Envie fotos JPG, JPEG ou PNG.");
   try{
    preparadas.add(new FotoPreparada(nome,ProcessadorImagem.processar(f.getBytes())));
   }catch(ImagemInvalidaException e){
    throw new ImagemInvalidaException(nome+": "+e.getMessage());
   }catch(IOException e){
    throw new UncheckedIOException("Falha ao ler o arquivo enviado.",e);
   }
  }

  // 2) Grava arquivos + registros. Se algo falhar (aqui ou no commit), apaga os arquivos já gravados.
  List<String> gravados=new ArrayList<>();
  if(TransactionSynchronizationManager.isSynchronizationActive()){
   TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization(){
    @Override public void afterCompletion(int status){ if(status!=STATUS_COMMITTED) gravados.forEach(armazenamento::excluir); }
   });
  }
  List<AnexoResponse> resposta=new ArrayList<>();
  try{
   for(FotoPreparada p:preparadas){
    var img=p.imagem();
    String chave=armazenamento.salvar(img.dados(),img.formato().extensao);
    gravados.add(chave);
    Anexo a=anexos.save(new Anexo(reclamacao,p.nomeOriginal(),img.formato().tipoConteudo,img.dados().length,img.largura(),img.altura(),chave));
    resposta.add(AnexoResponse.from(a,reclamacaoId));
   }
  }catch(RuntimeException e){
   if(!TransactionSynchronizationManager.isSynchronizationActive()) gravados.forEach(armazenamento::excluir);
   throw e;
  }
  return resposta;
 }

 @Transactional(readOnly=true)
 public List<AnexoResponse> listar(Long reclamacaoId,UsuarioAutenticado solicitante){
  buscarReclamacaoDoSolicitante(reclamacaoId,solicitante);
  return anexos.findByReclamacaoIdOrderByIdAsc(reclamacaoId).stream().map(a->AnexoResponse.from(a,reclamacaoId)).toList();
 }

 @Transactional(readOnly=true)
 public ArquivoAnexo baixar(Long anexoId,UsuarioAutenticado solicitante){
  Anexo a=anexos.buscarComDono(anexoId)
   .filter(x->solicitante.admin()||x.getReclamacao().getUsuario().getId().equals(solicitante.id()))
   .orElseThrow(()->new NoSuchElementException("Foto não encontrada."));
  return new ArquivoAnexo(armazenamento.ler(a.getChaveArquivo()),a.getTipoConteudo(),a.getNomeOriginal());
 }

 /** Reclamação de outro cidadão responde 404 (não revela que existe), como nos protocolos. */
 private Reclamacao buscarReclamacaoDoSolicitante(Long id,UsuarioAutenticado s){
  return reclamacoes.findById(id)
   .filter(r->s.admin()||r.getUsuario().getId().equals(s.id()))
   .orElseThrow(()->new NoSuchElementException("Reclamação não encontrada."));
 }

 /** Mantém só o nome (sem pastas), sem caracteres de controle, com até 255 caracteres. */
 static String nomeSeguro(String original){
  String n=original==null?"":original.replace('\\','/');
  n=n.substring(n.lastIndexOf('/')+1).replaceAll("[\\p{Cntrl}]","").trim();
  if(n.isEmpty()) n="foto";
  return n.length()<=255?n:n.substring(n.length()-255);
 }
 private static String extensao(String nome){
  int p=nome.lastIndexOf('.');
  return p<0?"":nome.substring(p+1).toLowerCase(Locale.ROOT);
 }
}
