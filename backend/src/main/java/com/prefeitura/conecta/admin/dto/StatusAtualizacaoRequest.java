package com.prefeitura.conecta.admin.dto;

import com.prefeitura.conecta.protocolo.entity.StatusProtocolo;
import jakarta.validation.constraints.NotNull;

public record StatusAtualizacaoRequest(@NotNull StatusProtocolo status) {}
