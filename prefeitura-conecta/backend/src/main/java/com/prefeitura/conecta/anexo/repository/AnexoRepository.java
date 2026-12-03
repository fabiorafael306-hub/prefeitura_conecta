package com.prefeitura.conecta.anexo.repository;
import com.prefeitura.conecta.anexo.entity.Anexo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
public interface AnexoRepository extends JpaRepository<Anexo,Long> {
 long countByReclamacaoId(Long reclamacaoId);
 List<Anexo> findByReclamacaoIdOrderByIdAsc(Long reclamacaoId);
 /** Anexo com a reclamação e o dono carregados (para checar a posse antes de entregar o arquivo). */
 @Query("select a from Anexo a join fetch a.reclamacao r join fetch r.usuario where a.id = :id")
 Optional<Anexo> buscarComDono(@Param("id") Long id);
}
