package com.prefeitura.conecta.reclamacao.entity;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
/**
 * Endereço estruturado da ocorrência (preenchido a partir do CEP no frontend e conferido pelo cidadão).
 * Embutido na tabela reclamacoes. Colunas separadas permitem relatórios por bairro/cidade no futuro painel da prefeitura.
 * Reclamações antigas (antes desta versão) têm todas estas colunas nulas e só o texto em reclamacoes.endereco.
 */
@Embeddable
public class EnderecoOcorrencia {
 public static final int MAX_TEXTO=250; // tamanho de reclamacoes.endereco

 @Column(length=8) private String cep;
 @Column(length=150) private String logradouro;
 @Column(length=20) private String numero;
 @Column(length=100) private String complemento;
 @Column(length=100) private String bairro;
 @Column(length=100) private String cidade;
 @Column(length=2) private String uf;
 @Column(length=150) private String referencia;

 protected EnderecoOcorrencia(){}
 public EnderecoOcorrencia(String cep,String logradouro,String numero,String complemento,String bairro,String cidade,String uf,String referencia){
  this.cep=cep;this.logradouro=logradouro;this.numero=numero;this.complemento=complemento;
  this.bairro=bairro;this.cidade=cidade;this.uf=uf;this.referencia=referencia;
 }

 /** Texto único para exibição e compatibilidade: "Rua X, 123, Apto 4 - Bairro, Cidade/UF - CEP 00000-000". */
 public String textoCompleto(){
  var sb=new StringBuilder(logradouro).append(", ").append(numero);
  if(complemento!=null) sb.append(", ").append(complemento);
  sb.append(" - ").append(bairro).append(", ").append(cidade).append('/').append(uf);
  sb.append(" - CEP ").append(cep, 0, 5).append('-').append(cep.substring(5));
  return sb.length()<=MAX_TEXTO?sb.toString():sb.substring(0,MAX_TEXTO);
 }

 public String getCep(){return cep;} public String getLogradouro(){return logradouro;} public String getNumero(){return numero;}
 public String getComplemento(){return complemento;} public String getBairro(){return bairro;} public String getCidade(){return cidade;}
 public String getUf(){return uf;} public String getReferencia(){return referencia;}
}
