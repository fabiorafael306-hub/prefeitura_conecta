import {
    useEffect,
    useState,
    type FormEvent
} from 'react';

import {
    adminApi,
    type DashboardAdmin,
    type PaginaAdmin,
    type ProtocoloAdmin
} from '../api/admin';

import type { StatusProtocolo } from '../api/types';

import { useAuth } from '../auth/AuthContext';
import { Aviso } from '../components/Aviso';
import { SeloStatus } from '../components/SeloStatus';
import { iconeCategoria } from '../utils/iconesCategoria';
import {
    formatarData,
    ORDEM_STATUS,
    rotuloStatus,
    STATUS_INFO
} from '../utils/format';

import { RankingsAdmin } from '../components/RankingsAdmin';

const vazio = {
    status: '',
    categoria: '',
    codigo: '',
    dataInicio: '',
    dataFim: ''
};

const mensagem = (e: unknown) =>
    e instanceof Error
        ? e.message
        : 'Não foi possível concluir a operação.';

export function Admin() {

    const { usuario } = useAuth();

    const [rascunho, setRascunho] = useState(vazio);
    const [filtros, setFiltros] = useState(vazio);
    const [pagina, setPagina] = useState(0);

    const [dados, setDados] =
        useState<PaginaAdmin | null>(null);

    const [dashboard, setDashboard] =
        useState<DashboardAdmin | null>(null);

    const [erro, setErro] = useState('');
    const [erroPainel, setErroPainel] = useState('');
    const [sucesso, setSucesso] = useState('');
    const [carregando, setCarregando] = useState(true);
    const [revisao, setRevisao] = useState(0);

    const [salvando, setSalvando] =
        useState<number | null>(null);

    const [escolhas, setEscolhas] =
        useState<Record<number, StatusProtocolo>>({});

    useEffect(() => {

        const c = new AbortController();

        setErroPainel('');

        adminApi.dashboard(c.signal)
            .then(d => {
                if (!c.signal.aborted) {
                    setDashboard(d);
                }
            })
            .catch(e => {
                if (!c.signal.aborted) {
                    setErroPainel(mensagem(e));
                }
            });

        return () => c.abort();

    }, [revisao]);

    useEffect(() => {

        const c = new AbortController();

        setCarregando(true);
        setErro('');
        setDados(null);
        setEscolhas({});

        adminApi.listar(filtros, pagina, c.signal)
            .then(d => {

                if (c.signal.aborted) return;

                if (!d.content.length && pagina > 0) {
                    setPagina(pagina - 1);
                } else {
                    setDados(d);
                }

            })
            .catch(e => {

                if (!c.signal.aborted) {
                    setErro(mensagem(e));
                }

            })
            .finally(() => {

                if (!c.signal.aborted) {
                    setCarregando(false);
                }

            });

        return () => c.abort();

    }, [filtros, pagina, revisao]);

    function filtrar(e: FormEvent) {

        e.preventDefault();

        setSucesso('');
        setPagina(0);
        setFiltros({ ...rascunho });

    }

    function limparFiltros() {

        setRascunho(vazio);
        setFiltros({ ...vazio });
        setPagina(0);
        setSucesso('');

    }

    function filtrarPorStatus(status: StatusProtocolo) {

        const novo = {
            ...filtros,
            status: filtros.status === status ? '' : status
        };

        setFiltros(novo);
        setRascunho(novo);
        setPagina(0);

    }

    async function salvar(p: ProtocoloAdmin) {

        const status = escolhas[p.id];

        if (!status || status === p.status) return;

        setSalvando(p.id);
        setErro('');
        setSucesso('');

        try {

            await adminApi.atualizar(p.id, status);

            setSucesso(
                `Protocolo ${p.codigo} atualizado.`
            );

            setRevisao(v => v + 1);

        } catch (e) {

            setErro(mensagem(e));

        } finally {

            setSalvando(null);

        }
    }

    const contagens: Record<StatusProtocolo, number> = {

        EM_ANALISE: dashboard?.emAnalise ?? 0,

        EM_TRIAGEM: dashboard?.emTriagem ?? 0,

        EM_ABERTO: dashboard?.emAberto ?? 0,

        CONCLUIDO: dashboard?.concluidos ?? 0

    };

    return (

        <section className="admin-pagina">

            <div className="servidor-hero-banner">

                <div className="servidor-topbar">

                    <div>

                        <h1 className="page-heading">

                            Olá, {usuario?.nome.split(' ')[0]}.

                        </h1>

                        <p className="page-date">

                            {new Date().toLocaleDateString(
                                'pt-BR',
                                { dateStyle: 'long' }
                            )}

                            {' • Painel do Servidor'}

                        </p>

                    </div>

                    <div className="servidor-profile-pill">

                        <div className="servidor-avatar">

                            {usuario?.nome.slice(0, 2).toUpperCase()}

                        </div>

                        <div className="servidor-nome">

                            {usuario?.nome}

                        </div>

                    </div>

                </div>

                <div className="servidor-semanais-header">

                    <h2 className="section-card-title no-margin">

                        Protocolos

                    </h2>

                    <button
                        type="button"
                        className="btn-remover-filtros-pill"
                        onClick={limparFiltros}
                    >

                        Remover filtros

                    </button>

                </div>

                {erroPainel && (

                    <Aviso tipo="erro">

                        Dashboard: {erroPainel}

                    </Aviso>

                )}

                {dashboard && (

                    <div className="status-filter-grid">

                        {ORDEM_STATUS.map(status => (

                            <button
                                key={status}
                                type="button"
                                className={
                                    `status-filter-card ${
                                        STATUS_INFO[status].classe
                                    } ${
                                        filtros.status === status
                                            ? 'selected-filter'
                                            : ''
                                    }`
                                }
                                aria-pressed={filtros.status === status}
                                onClick={() => filtrarPorStatus(status)}
                            >

                                <div className="status-card-top">

                  <span className="status-dot-label">

                    <span className="status-dot" />

                    Status

                  </span>

                                    <span className="status-card-count">

                    {contagens[status]}

                  </span>

                                </div>

                                <div className="status-card-title">

                                    {rotuloStatus(status)}

                                </div>

                                <div className="status-card-footer">

                                    Filtrar protocolos

                                </div>

                            </button>

                        ))}

                    </div>

                )}

            </div>

            {dashboard && (

                <>

                    <div className="highlights-grid">

                        <div className="highlight-box">

                            <div className="highlight-label">

                                Total de protocolos

                            </div>

                            <div className="highlight-value">

                                {dashboard.totalProtocolos}

                            </div>

                        </div>

                        <div className="highlight-box">

                            <div className="highlight-label">

                                Pendentes há 7 dias ou mais

                            </div>

                            <div className="highlight-value">

                                {dashboard.aguardandoHaMaisDeSeteDias}

                            </div>

                        </div>

                    </div>
                    <RankingsAdmin revisao={revisao} />

                    <div className="admin-cartao">

                        <h2>Protocolos por categoria</h2>

                        {dashboard.porCategoria.length ? (

                            <ul className="admin-categorias">

                                {dashboard.porCategoria.map(c => (

                                    <li key={c.categoria}>

                                        {c.categoria}

                                        <strong>{c.quantidade}</strong>

                                    </li>

                                ))}

                            </ul>

                        ) : (

                            <p>Nenhum protocolo registrado.</p>

                        )}

                    </div>

                </>

            )}

            <div className="card card-compact">

                <h2 className="section-card-title">

                    Solicitações

                </h2>

                <p>

                    Os mais antigos aparecem primeiro.
                    Pendências antigas são destacadas.

                </p>

                <form
                    className="formulario admin-filtros"
                    onSubmit={filtrar}
                >

                    <div className="campo">

                        <label htmlFor="adm-status">

                            Status

                        </label>

                        <select
                            id="adm-status"
                            value={rascunho.status}
                            onChange={e =>
                                setRascunho({
                                    ...rascunho,
                                    status: e.target.value
                                })
                            }
                        >

                            <option value="">Todos</option>

                            {ORDEM_STATUS.map(s => (

                                <option key={s} value={s}>

                                    {rotuloStatus(s)}

                                </option>

                            ))}

                        </select>

                    </div>

                    <div className="campo">

                        <label htmlFor="adm-cat">

                            Categoria

                        </label>

                        <input
                            id="adm-cat"
                            value={rascunho.categoria}
                            onChange={e =>
                                setRascunho({
                                    ...rascunho,
                                    categoria: e.target.value
                                })
                            }
                            placeholder="Nome ou código da área"
                        />

                    </div>

                    <div className="campo">

                        <label htmlFor="adm-cod">

                            Protocolo

                        </label>

                        <input
                            id="adm-cod"
                            value={rascunho.codigo}
                            onChange={e =>
                                setRascunho({
                                    ...rascunho,
                                    codigo: e.target.value
                                })
                            }
                        />

                    </div>

                    <div className="campo">

                        <label htmlFor="adm-inicio">

                            Data inicial

                        </label>

                        <input
                            id="adm-inicio"
                            type="date"
                            value={rascunho.dataInicio}
                            onChange={e =>
                                setRascunho({
                                    ...rascunho,
                                    dataInicio: e.target.value
                                })
                            }
                        />

                    </div>

                    <div className="campo">

                        <label htmlFor="adm-fim">

                            Data final

                        </label>

                        <input
                            id="adm-fim"
                            type="date"
                            min={rascunho.dataInicio || undefined}
                            value={rascunho.dataFim}
                            onChange={e =>
                                setRascunho({
                                    ...rascunho,
                                    dataFim: e.target.value
                                })
                            }
                        />

                    </div>

                    <div className="admin-acoes">

                        <button
                            type="submit"
                            className="botao"
                            disabled={salvando !== null}
                        >

                            Filtrar

                        </button>

                        <button
                            type="button"
                            className="botao-secundario"
                            disabled={salvando !== null}
                            onClick={limparFiltros}
                        >

                            Limpar

                        </button>

                    </div>

                </form>

                {erro && (

                    <Aviso tipo="erro">{erro}</Aviso>

                )}

                {sucesso && (

                    <Aviso tipo="sucesso">{sucesso}</Aviso>

                )}

                {carregando && (

                    <p role="status">

                        Carregando protocolos…

                    </p>

                )}

                {dados && (

                    <>

                        <p>

                            {dados.totalElements} protocolo(s) encontrado(s).

                        </p>

                        {!dados.content.length ? (

                            <p>Nenhum protocolo encontrado.</p>

                        ) : (

                            <div>

                                <div className="protocols-table-header servidor-header">

                                    <div>Número do protocolo</div>
                                    <div>Categoria</div>
                                    <div>Status</div>
                                    <div>Tempo de espera</div>
                                    <div>Solicitação feita em</div>

                                </div>

                                {dados.content.map(p => (

                                    <details
                                        key={p.id}
                                        className={
                                            p.aguardandoHaMaisDeSeteDias
                                                ? 'admin-antigo'
                                                : ''
                                        }
                                    >

                                        <summary className="protocol-row-card servidor-row">

                                            <div className="protocol-info-cell">

                                                <i
                                                    className={iconeCategoria(p.codigoArea, p.codigoTipo)}
                                                    aria-hidden="true"
                                                />

                                                <div>

                                                    <div className="protocol-id-value">

                                                        {p.codigo}

                                                    </div>

                                                    <div className="protocol-meta-label">

                                                        {p.tipoProblema}

                                                    </div>

                                                </div>

                                            </div>

                                            <span>{p.categoria}</span>

                                            <SeloStatus status={p.status} />

                                            <span>{p.diasAguardando} dias</span>

                                            <span>{formatarData(p.criadoEm)}</span>

                                        </summary>

                                        <div className="card">

                                            <p>

                                                {p.nomeSolicitante}

                                                <br />

                                                {p.endereco}

                                                <br />

                                                {p.descricao}

                                            </p>

                                            {p.aguardandoHaMaisDeSeteDias && (

                                                <strong className="admin-alerta">

                                                    Pendência antiga

                                                </strong>

                                            )}

                                            <div className="admin-movimentacao-status">

                                                <h4 className="servidor-acao-title">

                                                    Movimentação de Status

                                                </h4>

                                                <div className="admin-movimentacao-grid">

                                                    <select
                                                        aria-label={`Novo status de ${p.codigo}`}
                                                        value={escolhas[p.id] ?? p.status}
                                                        disabled={salvando !== null}
                                                        onChange={e =>

                                                            setEscolhas(atual => ({
                                                                ...atual,
                                                                [p.id]: e.target.value as StatusProtocolo
                                                            }))

                                                        }
                                                    >

                                                        {ORDEM_STATUS.map(s => (

                                                            <option key={s} value={s}>

                                                                {rotuloStatus(s)}

                                                            </option>

                                                        ))}

                                                    </select>

                                                    <button
                                                        type="button"
                                                        className="botao"
                                                        disabled={
                                                            salvando !== null ||
                                                            !escolhas[p.id] ||
                                                            escolhas[p.id] === p.status
                                                        }
                                                        onClick={() => void salvar(p)}
                                                    >

                                                        {salvando === p.id
                                                            ? 'Salvando…'
                                                            : 'Salvar Alteração'}

                                                    </button>

                                                </div>

                                            </div>

                                        </div>

                                    </details>

                                ))}

                            </div>

                        )}

                        <div className="admin-acoes">

                            <button
                                type="button"
                                className="botao-secundario"
                                disabled={
                                    pagina === 0 ||
                                    salvando !== null
                                }
                                onClick={() => setPagina(p => p - 1)}
                            >

                                Anterior

                            </button>

                            <span>

                Página {pagina + 1} de{' '}
                                {Math.max(1, dados.totalPages)}

              </span>

                            <button
                                type="button"
                                className="botao-secundario"
                                disabled={
                                    pagina + 1 >= dados.totalPages ||
                                    salvando !== null
                                }
                                onClick={() => setPagina(p => p + 1)}
                            >

                                Próxima

                            </button>

                        </div>

                    </>

                )}

                <button
                    type="button"
                    className="link-botao"
                    disabled={
                        carregando ||
                        salvando !== null
                    }
                    onClick={() => setRevisao(v => v + 1)}
                >

                    Atualizar painel

                </button>

            </div>

        </section>

    );
}