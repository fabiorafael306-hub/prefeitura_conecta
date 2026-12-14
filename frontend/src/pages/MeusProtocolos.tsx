import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { protocolosApi } from '../api/protocolos';
import type { Protocolo, StatusProtocolo } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Aviso } from '../components/Aviso';
import { Carregando } from '../components/Carregando';
import { SeloStatus } from '../components/SeloStatus';
import { formatarData, ORDEM_STATUS, STATUS_INFO } from '../utils/format';
import { PainelConvidado } from '../components/PainelConvidado';

export function MeusProtocolos({
                                 painel = false
                               }: {
  painel?: boolean
}) {

  const { usuario } = useAuth();

  if (usuario?.tipoUsuario === 'CONVIDADO') {
    return <PainelConvidado painel={painel} />;
  }

  return <MeusProtocolosCidadao painel={painel} />;
}

function MeusProtocolosCidadao({
                                 painel = false
                               }: {
  painel?: boolean
}) {


  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [lista, setLista] = useState<Protocolo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [filtro, setFiltro] = useState<StatusProtocolo | 'TODOS'>('TODOS');
  const [codigo, setCodigo] = useState('');
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);

  const carregar = useCallback(async (signal?: AbortSignal) => {
    if (!usuario) return;
    setErro(null); setAtualizando(true);
    try {
      setLista(await protocolosApi.listarDoUsuario(usuario.id, signal));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar seus protocolos.');
    } finally {
      setAtualizando(false);
    }
  }, [usuario]);

  useEffect(() => {
    const ctrl = new AbortController();
    carregar(ctrl.signal);
    return () => ctrl.abort();
  }, [carregar]);

  async function buscar(e: FormEvent) {
    e.preventDefault();
    setErroBusca(null);
    if (!codigo.trim()) { setErroBusca('Digite o número do protocolo.'); return; }
    setBuscando(true);
    try {
      const p = await protocolosApi.buscarPorCodigo(codigo);
      navigate(`/meus-protocolos/${p.id}`);
    } catch (err) {
      setErroBusca(err instanceof ApiError && err.status === 404
        ? 'Não há protocolo seu com esse número. Confira se digitou corretamente.'
        : err instanceof ApiError ? err.message : 'Não foi possível buscar.');
    } finally {
      setBuscando(false);
    }
  }

  const visiveis = (lista ?? []).filter((p) => (filtro === 'TODOS' || p.status === filtro) && (!painel || p.status !== 'CONCLUIDO'));
  const contagem = (s: StatusProtocolo) => (lista ?? []).filter((p) => p.status === s).length;

  return (
    <section>
      {painel && <><div className="informativo-banner"><svg className="informativo-bg-art" viewBox="0 0 1200 180" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="640" cy="6" rx="115" ry="22" fill="#fff" opacity=".85"/><path d="M0 148 Q 220 112 460 146 T 940 140 T 1200 148 L 1200 180 L 0 180 Z" fill="#b7d894" opacity=".7"/><path d="M0 156 Q 170 118 330 152 Q 560 170 830 142 Q 1030 122 1200 152 L 1200 180 L 0 180 Z" fill="#6b9619"/></svg><div className="informativo-content"><div><span className="informativo-tag"><i className="fa-solid fa-bullhorn"/> Informativo • Conexão Cidade</span><h2 className="informativo-titulo">Acompanhe as solicitações de zeladoria urbana</h2><p className="informativo-texto">Acompanhe seu protocolo por aqui ou registre novas ocorrências.</p></div></div></div><div className="cidadao-topbar"><div><h1 className="page-heading">Olá, {usuario?.nome.split(' ')[0]}.</h1><p className="page-date">{new Date().toLocaleDateString('pt-BR',{dateStyle:'long'})}</p></div><Link to="/nova-reclamacao" className="btn-nova-solicitacao-hero"><i className="fa-solid fa-plus"/> Abrir nova solicitação</Link></div></>}
      <div className="card card-compact"><h3 className="section-card-title">{painel ? 'Protocolos em Andamento' : 'Meus Protocolos'}</h3>
      <div className="cabecalho-pagina">
        <div/>
        <button type="button" className="botao-secundario" onClick={() => carregar()} disabled={atualizando}>
          {atualizando ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>

      <form className="busca" onSubmit={buscar} role="search">
        <label htmlFor="busca-codigo">Buscar pelo número</label>
        <div className="busca-linha">
          <input id="busca-codigo" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="PC-20261115-A1B2C3D4"
            aria-describedby={erroBusca ? 'busca-erro' : undefined} autoComplete="off" spellCheck={false} />
          <button type="submit" className="botao" disabled={buscando}>{buscando ? 'Buscando…' : 'Buscar'}</button>
        </div>
        {erroBusca && <p className="campo-erro" id="busca-erro">{erroBusca}</p>}
      </form>

      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!lista && !erro && <Carregando texto="Carregando seus protocolos…" />}

      {lista && lista.length === 0 && (
        <div className="vazio">
          <p>Você ainda não registrou nenhuma reclamação.</p>
          <Link to="/nova-reclamacao" className="botao">Registrar reclamação</Link>
        </div>
      )}

      {lista && lista.length > 0 && (
        <>
          <div className="filtros mvp-status-grid" role="group" aria-label="Filtrar por status">
            <button type="button" aria-pressed={filtro === 'TODOS'} onClick={() => setFiltro('TODOS')}><strong>{lista.length}</strong><span>Todos</span></button>
            {ORDEM_STATUS.map((s) => (
              <button key={s} type="button" aria-pressed={filtro === s} onClick={() => setFiltro(s)}>
                <strong>{contagem(s)}</strong><span>{STATUS_INFO[s].rotulo}</span>
              </button>
            ))}
          </div>
          {visiveis.length === 0
            ? <p className="sem-resultado">Nenhum protocolo com esse status.</p>
            : (
              <div><div className="protocols-table-header"><div>Número do protocolo</div><div>Status</div><div>Atualizado em</div><div>Solicitação feita em</div></div>
                {visiveis.map((p) => (
                  <div key={p.id}>
                    <Link to={`/meus-protocolos/${p.id}`} className="protocol-row-card">
                      <div className="protocol-info-cell"><i className="fa-solid fa-file-lines"/><div><div className="protocol-id-value">{p.codigo}</div><div className="protocol-meta-label">{p.tipoProblema}</div></div></div><SeloStatus status={p.status}/><span className="protocol-date-value">Não disponível</span><span className="protocol-date-value">{formatarData(p.criadoEm,false)}</span>
                    </Link>
                  </div>
                ))}
              </div>
            )}
        </>
      )}
    </div></section>
  );
}
