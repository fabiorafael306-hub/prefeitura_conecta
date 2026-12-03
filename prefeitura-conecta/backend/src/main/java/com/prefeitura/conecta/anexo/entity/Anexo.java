package com.prefeitura.conecta.anexo.entity;
import com.prefeitura.conecta.reclamacao.entity.Reclamacao;
import jakarta.persistence.*;
import java.time.LocalDateTime;
/** Fotografia anexada a uma reclamação. O arquivo fica no ArmazenamentoService; aqui só os metadados. */
@Entity @Table(name="anexos")
public class Anexo {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(optional=false,fetch=FetchType.LAZY) @JoinColumn(name="reclamacao_id",nullable=false) private Reclamacao reclamacao;
 /** Nome do arquivo no aparelho do cidadão (só para exibição; nunca usado como caminho). */
 @Column(nullable=false,length=255) private String nomeOriginal;
 @Column(nullable=false,length=20) private String tipoConteudo;
 @Column(nullable=false) private Integer tamanhoBytes;
 @Column(nullable=false) private Integer largura;
 @Column(nullable=false) private Integer altura;
 /** Chave gerada pelo sistema no armazenamento (ex.: 2026/12/uuid.jpg). */
 @Column(nullable=false,length=100,unique=true) private String chaveArquivo;
 @Column(nullable=false) private LocalDateTime criadoEm=LocalDateTime.now();
 protected Anexo(){}
 public Anexo(Reclamacao r,String nomeOriginal,String tipoConteudo,int tamanhoBytes,int largura,int altura,String chaveArquivo){
  this.reclamacao=r;this.nomeOriginal=nomeOriginal;this.tipoConteudo=tipoConteudo;this.tamanhoBytes=tamanhoBytes;
  this.largura=largura;this.altura=altura;this.chaveArquivo=chaveArquivo;
 }
 public Long getId(){return id;} public Reclamacao getReclamacao(){return reclamacao;} public String getNomeOriginal(){return nomeOriginal;}
 public String getTipoConteudo(){return tipoConteudo;} public Integer getTamanhoBytes(){return tamanhoBytes;}
 public Integer getLargura(){return largura;} public Integer getAltura(){return altura;}
 public String getChaveArquivo(){return chaveArquivo;} public LocalDateTime getCriadoEm(){return criadoEm;}
}
