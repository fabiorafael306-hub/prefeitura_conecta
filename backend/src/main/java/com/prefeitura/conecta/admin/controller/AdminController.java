package com.prefeitura.conecta.admin.controller;

import com.prefeitura.conecta.admin.dto.*;
import com.prefeitura.conecta.admin.service.AdminService;
import com.prefeitura.conecta.protocolo.entity.StatusProtocolo;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
 private final AdminService service;
 public AdminController(AdminService service){this.service=service;}

 @GetMapping("/protocolos")
 public Page<AdminProtocoloResponse> listar(
  @RequestParam(required=false) StatusProtocolo status,
  @RequestParam(required=false) String categoria,
  @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate dataInicio,
  @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate dataFim,
  @RequestParam(required=false) String codigo,
  @RequestParam(defaultValue="0") int pagina,
  @RequestParam(defaultValue="20") int tamanho
 ) {
  return service.listar(status,categoria,dataInicio,dataFim,codigo,pagina,tamanho);
 }

 @PatchMapping("/protocolos/{id}/status")
 public AdminProtocoloResponse atualizarStatus(
  @PathVariable Long id,
  @Valid @RequestBody StatusAtualizacaoRequest request
 ) {
  return service.atualizarStatus(id,request.status());
 }

 @GetMapping("/dashboard")
 public DashboardAdminResponse dashboard(){return service.dashboard();}
}
