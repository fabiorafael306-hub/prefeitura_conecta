package com.prefeitura.conecta.admin.dto;

import java.util.List;

public record RankingAdminResponse(

        List<ItemRanking> categorias,

        List<ItemRanking> bairros

) {

    public record ItemRanking(

            String nome,

            long quantidade

    ) {}

}