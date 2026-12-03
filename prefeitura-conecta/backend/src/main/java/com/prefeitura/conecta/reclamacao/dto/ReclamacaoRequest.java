package com.prefeitura.conecta.reclamacao.dto;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
/**
 * Registro de reclamação. O cidadão NÃO é informado aqui: ele é obtido do token JWT.
 * O endereço chega estruturado (o frontend preenche a partir do CEP via ViaCEP e o cidadão confere);
 * o texto completo é montado pelo backend. latitude/longitude são opcionais, mas devem vir juntas.
 */
public record ReclamacaoRequest(
 @NotNull(message="Selecione o tipo de problema.") @Positive(message="Categoria inválida.") Long categoriaId,
 @NotBlank(message="Descreva o problema.") @Size(max=5000,message="A descrição deve ter no máximo 5000 caracteres.") String descricao,
 @NotBlank(message="Informe o CEP.") @Pattern(regexp="[0-9]{5}-?[0-9]{3}",message="CEP inválido. Use 8 números.") String cep,
 @NotBlank(message="Informe a rua.") @Size(max=150,message="A rua deve ter no máximo 150 caracteres.") String logradouro,
 @NotBlank(message="Informe o número (ou S/N).") @Size(max=20,message="O número deve ter no máximo 20 caracteres.") String numero,
 @Size(max=100,message="O complemento deve ter no máximo 100 caracteres.") String complemento,
 @NotBlank(message="Informe o bairro.") @Size(max=100,message="O bairro deve ter no máximo 100 caracteres.") String bairro,
 @NotBlank(message="Informe a cidade.") @Size(max=100,message="A cidade deve ter no máximo 100 caracteres.") String cidade,
 @NotBlank(message="Informe a UF.") @Pattern(regexp="[A-Za-z]{2}",message="UF inválida.") String uf,
 @Size(max=150,message="O ponto de referência deve ter no máximo 150 caracteres.") String referencia,
 @DecimalMin(value="-90.0",message="Latitude inválida.") @DecimalMax(value="90.0",message="Latitude inválida.") BigDecimal latitude,
 @DecimalMin(value="-180.0",message="Longitude inválida.") @DecimalMax(value="180.0",message="Longitude inválida.") BigDecimal longitude) {}
