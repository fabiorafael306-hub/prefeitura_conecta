package com.prefeitura.conecta.admin.controller;

import com.prefeitura.conecta.admin.dto.RankingAdminResponse;
import com.prefeitura.conecta.admin.service.RankingAdminService;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/rankings")
public class RankingAdminController {

    private final RankingAdminService service;

    public RankingAdminController(
            RankingAdminService service
    ) {
        this.service = service;
    }

    @GetMapping
    public RankingAdminResponse listar() {

        return service.gerar();
    }
}