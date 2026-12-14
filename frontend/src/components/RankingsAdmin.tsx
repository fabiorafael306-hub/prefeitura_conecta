import { useEffect, useState } from 'react';

import {
    rankingsApi,
    type RankingAdmin,
    type ItemRanking
} from '../api/rankings';

interface Props {

    revisao: number;

}

interface GraficoProps {

    titulo: string;

    descricao: string;

    itens: ItemRanking[];

    cor: string;

    icone: string;

}

function GraficoRanking({
                            titulo,
                            descricao,
                            itens,
                            cor,
                            icone
                        }: GraficoProps) {

    const maior = Math.max(
        1,
        ...itens.map(item => item.quantidade)
    );

    return (

        <article className="ranking-admin-card">

            <div className="ranking-admin-titulo">

                <i
                    className={icone}
                    aria-hidden="true"
                />

                <h3>{titulo}</h3>

            </div>

            <p className="ranking-admin-descricao">

                {descricao}

            </p>

            {itens.length === 0 ? (

                <div className="ranking-admin-vazio">

                    <i
                        className="fa-solid fa-chart-bar"
                        aria-hidden="true"
                    />

                    <p>
                        Nenhum registro nos últimos 7 dias.
                    </p>

                </div>

            ) : (

                <div className="ranking-admin-lista">

                    {itens.map((item, indice) => (

                        <div
                            className="ranking-admin-item"
                            key={item.nome}
                        >

                            <div className="ranking-admin-label">

                                <span>

                                    {indice + 1}. {item.nome}

                                </span>

                                <strong>

                                    {item.quantidade}

                                </strong>

                            </div>

                            <div
                                className="ranking-admin-trilho"
                                aria-hidden="true"
                            >

                                <div
                                    className="ranking-admin-barra"
                                    style={{
                                        width:
                                            `${item.quantidade / maior * 100}%`,
                                        backgroundColor: cor
                                    }}
                                />

                            </div>

                        </div>

                    ))}

                </div>

            )}

        </article>

    );

}

export function RankingsAdmin({
                                  revisao
                              }: Props) {

    const [dados, setDados] =
        useState<RankingAdmin | null>(null);

    const [erro, setErro] =
        useState('');

    const [carregando, setCarregando] =
        useState(true);

    useEffect(() => {

        const controller = new AbortController();

        setCarregando(true);
        setErro('');

        rankingsApi.listar(controller.signal)

            .then(resultado => {

                if (!controller.signal.aborted) {

                    setDados(resultado);

                }

            })

            .catch(() => {

                if (!controller.signal.aborted) {

                    setDados(null);

                    setErro(
                        'Não foi possível carregar os rankings.'
                    );

                }

            })

            .finally(() => {

                if (!controller.signal.aborted) {

                    setCarregando(false);

                }

            });

        return () => controller.abort();

    }, [revisao]);

    return (

        <section className="ranking-admin-section">

            <div className="ranking-admin-header">

                <div>

                    <h2>

                        Relatório dos últimos 7 dias

                    </h2>

                    <p>

                        Indicadores de zeladoria urbana de Canoas

                    </p>

                </div>

                <span className="ranking-admin-periodo">

                    <i
                        className="fa-solid fa-calendar-days"
                        aria-hidden="true"
                    />

                    {' '}Últimos 7 dias

                </span>

            </div>

            {carregando && (

                <p role="status">

                    Carregando indicadores...

                </p>

            )}

            {erro && (

                <p role="alert">

                    {erro}

                </p>

            )}

            {dados && !carregando && (

                <div className="ranking-admin-grid">

                    <GraficoRanking

                        titulo="Categorias com mais pendências"

                        descricao="Solicitações ainda não concluídas"

                        itens={dados.categorias}

                        cor="#2563eb"

                        icone="fa-solid fa-chart-bar"

                    />

                    <GraficoRanking

                        titulo="Bairros com mais solicitações"

                        descricao="Solicitações de todos os status"

                        itens={dados.bairros}

                        cor="#7c3aed"

                        icone="fa-solid fa-location-dot"

                    />

                </div>

            )}

        </section>

    );

}