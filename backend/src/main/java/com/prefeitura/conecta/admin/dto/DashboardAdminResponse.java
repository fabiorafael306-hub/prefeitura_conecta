package com.prefeitura.conecta.admin.dto;

import java.util.List;

public record DashboardAdminResponse(

        long totalProtocolos,
        long emAnalise,
        long emTriagem,
        long emAberto,
        long concluidos,
        long aguardandoHaMaisDeSeteDias,
        List<CategoriaDashboardResponse> porCategoria

) {}