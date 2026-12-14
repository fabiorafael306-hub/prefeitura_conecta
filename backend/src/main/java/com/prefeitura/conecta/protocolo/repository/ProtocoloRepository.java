package com.prefeitura.conecta.protocolo.repository;

import com.prefeitura.conecta.protocolo.entity.Protocolo;
import com.prefeitura.conecta.protocolo.entity.StatusProtocolo;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.*;

public interface ProtocoloRepository extends
        JpaRepository<Protocolo, Long>,
        JpaSpecificationExecutor<Protocolo> {

 @Query("""
        select p from Protocolo p
        join fetch p.reclamacao r
        join fetch r.usuario
        join fetch r.categoria
        where p.id = :id
        """)
 Optional<Protocolo> buscarCompletoPorId(
         @Param("id") Long id
 );

 @Query("""
        select p from Protocolo p
        join fetch p.reclamacao r
        join fetch r.usuario
        join fetch r.categoria
        where p.codigo = :codigo
        """)
 Optional<Protocolo> buscarCompletoPorCodigo(
         @Param("codigo") String codigo
 );

 @Query("""
        select p from Protocolo p
        join fetch p.reclamacao r
        join fetch r.usuario
        join fetch r.categoria
        where r.usuario.id = :usuarioId
        order by p.criadoEm desc
        """)
 List<Protocolo> listarPorUsuario(
         @Param("usuarioId") Long usuarioId
 );

 long countByStatus(StatusProtocolo status);

 @Query("""
        select count(p)
        from Protocolo p
        where p.status <> :concluido
        and p.criadoEm < :limite
        """)
 long contarAguardandoHaMaisDe(
         @Param("concluido") StatusProtocolo concluido,
         @Param("limite") LocalDateTime limite
 );

 @Query("""
        select c.nomeArea, count(p)
        from Protocolo p
        join p.reclamacao r
        join r.categoria c
        group by c.nomeArea
        order by count(p) desc
        """)
 List<Object[]> contarPorCategoria();

 // Ranking de categorias pendentes em Canoas

 @Query(value = """
        SELECT c.nome_area, COUNT(p.id)
        FROM protocolos p
        JOIN reclamacoes r
            ON r.id = p.reclamacao_id
        JOIN categorias_problema c
            ON c.id = r.categoria_id
        WHERE r.criada_em >= :inicio
          AND r.criada_em <= :fim
          AND LOWER(TRIM(r.cidade)) = 'canoas'
          AND UPPER(TRIM(r.uf)) = 'RS'
          AND p.status <> 'CONCLUIDO'
        GROUP BY c.nome_area
        ORDER BY COUNT(p.id) DESC, c.nome_area
        """, nativeQuery = true)
 List<Object[]> rankingCategorias(
         @Param("inicio") LocalDateTime inicio,
         @Param("fim") LocalDateTime fim
 );

 // Ranking de bairros em Canoas

 @Query(value = """
        SELECT r.bairro, COUNT(p.id)
        FROM protocolos p
        JOIN reclamacoes r
            ON r.id = p.reclamacao_id
        WHERE r.criada_em >= :inicio
          AND r.criada_em <= :fim
          AND LOWER(TRIM(r.cidade)) = 'canoas'
          AND UPPER(TRIM(r.uf)) = 'RS'
        GROUP BY r.bairro
        ORDER BY COUNT(p.id) DESC
        """, nativeQuery = true)
 List<Object[]> rankingBairros(
         @Param("inicio") LocalDateTime inicio,
         @Param("fim") LocalDateTime fim
 );
}