package com.prefeitura.conecta.admin.service;

import com.prefeitura.conecta.admin.dto.RankingAdminResponse;
import com.prefeitura.conecta.admin.dto.RankingAdminResponse.ItemRanking;
import com.prefeitura.conecta.protocolo.repository.ProtocoloRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class RankingAdminService {

    private final ProtocoloRepository protocolos;

    public RankingAdminService(
            ProtocoloRepository protocolos
    ) {
        this.protocolos = protocolos;
    }

    @Transactional(readOnly = true)
    public RankingAdminResponse gerar() {

        LocalDateTime agora = LocalDateTime.now();

        LocalDateTime inicio = agora.minusDays(7);

        List<ItemRanking> categorias = agrupar(
                protocolos.rankingCategorias(inicio, agora)
        );

        List<ItemRanking> bairros = agrupar(
                protocolos.rankingBairros(inicio, agora)
        );

        return new RankingAdminResponse(
                categorias,
                bairros
        );
    }

    private List<ItemRanking> agrupar(
            List<Object[]> registros
    ) {

        Map<String, Long> totais = new HashMap<>();

        Map<String, String> nomes = new HashMap<>();

        for (Object[] registro : registros) {

            String nome = registro[0] == null
                    ? "Não informado"
                    : registro[0].toString().trim();

            if (nome.isBlank()) {
                nome = "Não informado";
            }

            nome = nome.replaceAll("\\s+", " ");

            String chave = normalizar(nome);

            long quantidade =
                    ((Number) registro[1]).longValue();

            totais.merge(
                    chave,
                    quantidade,
                    Long::sum
            );

            nomes.merge(
                    chave,
                    nome,
                    (a, b) -> a.compareTo(b) <= 0 ? a : b
            );
        }

        return totais.entrySet()
                .stream()
                .map(item -> new ItemRanking(
                        nomes.get(item.getKey()),
                        item.getValue()
                ))
                .sorted(
                        Comparator
                                .comparingLong(
                                        ItemRanking::quantidade
                                )
                                .reversed()
                                .thenComparing(
                                        ItemRanking::nome
                                )
                )
                .toList();
    }

    private String normalizar(String texto) {

        return Normalizer
                .normalize(
                        texto,
                        Normalizer.Form.NFD
                )
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }
}