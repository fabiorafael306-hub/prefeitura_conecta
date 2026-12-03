package com.prefeitura.conecta.reclamacao.entity;
import com.prefeitura.conecta.auth.entity.Usuario;
import com.prefeitura.conecta.catalogo.entity.CategoriaProblema;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
@Entity @Table(name="reclamacoes")
public class Reclamacao {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(optional=false,fetch=FetchType.LAZY) @JoinColumn(name="usuario_id",nullable=false) private Usuario usuario;
 @ManyToOne(optional=false,fetch=FetchType.LAZY) @JoinColumn(name="categoria_id",nullable=false) private CategoriaProblema categoria;
 @Column(nullable=false,columnDefinition="text") private String descricao;
 /** Texto completo do endereço (montado a partir de enderecoDetalhado; nas reclamações antigas, digitado livremente). */
 @Column(nullable=false,length=250) private String endereco;
 /** Endereço estruturado. Nulo nas reclamações registradas antes desta versão. */
 @Embedded private EnderecoOcorrencia enderecoDetalhado;
 /** Localização exata (opcional), em graus decimais. Ou ambas preenchidas, ou ambas nulas (CHECK no banco). */
 @Column(precision=9,scale=6) private BigDecimal latitude;
 @Column(precision=9,scale=6) private BigDecimal longitude;
 @Column(nullable=false) private LocalDateTime criadaEm=LocalDateTime.now();
 protected Reclamacao(){}
 public Reclamacao(Usuario u,CategoriaProblema c,String d,EnderecoOcorrencia end,BigDecimal lat,BigDecimal lng){
  usuario=u;categoria=c;descricao=d;enderecoDetalhado=end;endereco=end.textoCompleto();latitude=lat;longitude=lng;
 }
 public Long getId(){return id;} public Usuario getUsuario(){return usuario;} public CategoriaProblema getCategoria(){return categoria;}
 public String getDescricao(){return descricao;} public String getEndereco(){return endereco;} public LocalDateTime getCriadaEm(){return criadaEm;}
 public EnderecoOcorrencia getEnderecoDetalhado(){return enderecoDetalhado;}
 public BigDecimal getLatitude(){return latitude;} public BigDecimal getLongitude(){return longitude;}
}
