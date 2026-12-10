import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { protocolosApi } from '../api/protocolos';
import type { Protocolo } from '../api/types';
import { Aviso } from '../components/Aviso';
import { Carregando } from '../components/Carregando';
import { ReciboProtocolo } from '../components/ReciboProtocolo';
import { TrilhaStatus } from '../components/TrilhaStatus';
import { MapaLocalizacao } from '../components/mapa/MapaLocalizacao';
import { GaleriaFotos } from '../components/anexos/GaleriaFotos';

export function DetalheProtocolo() {
  const { id } = useParams();
  const idNumerico = Number(id);
  const [protocolo, setProtocolo] = useState<Protocolo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async (signal?: AbortSignal) => {
    if (!Number.isInteger(idNumerico) || idNumerico <= 0) { setErro('Endereço de protocolo inválido.'); return; }
    setErro(null); setAtualizando(true);
    try {
      setProtocolo(await protocolosApi.buscarPorId(idNumerico, signal));
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      // 404 também cobre protocolos de outros cidadãos: o backend não revela se existem.
      setErro(e instanceof ApiError && e.status === 404 ? 'Protocolo não encontrado entre os seus.' : e instanceof ApiError ? e.message : 'Não foi possível carregar o protocolo.');
    } finally {
      setAtualizando(false);
    }
  }, [idNumerico]);

  useEffect(() => {
    const ctrl = new AbortController();
    carregar(ctrl.signal);
    return () => ctrl.abort();
  }, [carregar]);

  return (
    <section className="modal-overlay open"><div className="modal-content"><div className="modal-header-flex"><span className="modal-kicker">Prefeitura Conecta</span><Link to="/painel" className="modal-close-btn" aria-label="Fechar"><i className="fa-solid fa-xmark"/></Link></div>
      <p className="voltar"><Link to="/meus-protocolos">Voltar para Meus protocolos</Link></p>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!protocolo && !erro && <Carregando texto="Carregando protocolo…" />}
      {protocolo && (
        <>
          <div className="cabecalho-pagina">
            <h1>{protocolo.tipoProblema}</h1>
            <button type="button" className="botao-secundario" onClick={() => carregar()} disabled={atualizando}>
              {atualizando ? 'Atualizando…' : 'Atualizar status'}
            </button>
          </div>
          <div className="detalhe-grade">
            <div className="detalhe-principal">
              <ReciboProtocolo protocolo={protocolo} />
              <section className="detalhe-fotos" aria-label="Fotografias da ocorrência">
                <h2>Fotografias</h2>
                <GaleriaFotos reclamacaoId={protocolo.reclamacaoId} />
              </section>
              {protocolo.latitude !== null && protocolo.longitude !== null && (
                <section className="detalhe-mapa" aria-label="Local informado no mapa">
                  <h2>Local informado</h2>
                  <MapaLocalizacao coordenadas={{ latitude: Number(protocolo.latitude), longitude: Number(protocolo.longitude) }} />
                </section>
              )}
            </div>
            <aside className="detalhe-lateral">
              <h2>Andamento</h2>
              <TrilhaStatus status={protocolo.status} />
              <p className="nota">O status é atualizado pela prefeitura. Volte aqui para acompanhar.</p>
            </aside>
          </div>
        </>
      )}
    </div></section>
  );
}
