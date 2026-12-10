package com.prefeitura.conecta.anexo.controller;
import com.prefeitura.conecta.anexo.dto.AnexoResponse;
import com.prefeitura.conecta.anexo.service.AnexoService;
import com.prefeitura.conecta.shared.security.UsuarioAutenticado;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
/** Fotos das ocorrências. Todos os endpoints exigem JWT e verificam se a reclamação é do cidadão. */
@RestController @RequestMapping("/api")
public class AnexoController {
 private final AnexoService service;
 public AnexoController(AnexoService service){this.service=service;}

 /** Envia 1 ou mais fotos (campo multipart "arquivos"). Tudo ou nada. */
 @PostMapping(path="/reclamacoes/{reclamacaoId}/anexos",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
 @ResponseStatus(HttpStatus.CREATED)
 public List<AnexoResponse> enviar(@PathVariable Long reclamacaoId,@RequestPart("arquivos") List<MultipartFile> arquivos,
                                   @AuthenticationPrincipal Jwt jwt){
  return service.enviar(reclamacaoId,arquivos,UsuarioAutenticado.from(jwt));
 }

 @GetMapping("/reclamacoes/{reclamacaoId}/anexos")
 public List<AnexoResponse> listar(@PathVariable Long reclamacaoId,@AuthenticationPrincipal Jwt jwt){
  return service.listar(reclamacaoId,UsuarioAutenticado.from(jwt));
 }

 /** Entrega a imagem. Cache só no navegador do próprio usuário; nosniff impede o navegador de "adivinhar" o tipo. */
 @GetMapping("/anexos/{id}/arquivo")
 public ResponseEntity<byte[]> baixar(@PathVariable Long id,@AuthenticationPrincipal Jwt jwt){
  var a=service.baixar(id,UsuarioAutenticado.from(jwt));
  return ResponseEntity.ok()
   .contentType(MediaType.parseMediaType(a.tipoConteudo()))
   .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate())
   .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.inline().filename(a.nomeOriginal(),StandardCharsets.UTF_8).build().toString())
   .header("X-Content-Type-Options","nosniff")
   .body(a.dados());
 }
}
