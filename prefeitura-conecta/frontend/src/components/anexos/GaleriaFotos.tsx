import { useEffect, useRef, useState } from 'react';
import { anexosApi } from '../../api/anexos';
import { ApiError } from '../../api/client';
import type { Anexo } from '../../api/types';
import { formatarTamanho } from '../../utils/fotos';
import { Aviso } from '../Aviso';
import { Carregando } from '../Carregando';

interface FotoCarregada { anexo: Anexo; url: string | null; erro: boolean }

/**
 * Fotos de uma reclamação (detalhe do protocolo). As imagens são protegidas: cada uma é baixada com o token
 * e exibida por uma URL local (blob:), liberada ao sair da tela.
 */
export function GaleriaFotos({ reclamacaoId }: { reclamacaoId: number }) {
  const [fotos, setFotos] = useState<FotoCarregada[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ampliada, setAmpliada] = useState<FotoCarregada | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const urls: string[] = [];
    setFotos(null); setErro(null);
    anexosApi.listar(reclamacaoId, ctrl.signal)
      .then(async (lista) => {
        setFotos(lista.map((anexo) => ({ anexo, url: null, erro: false })));
        await Promise.all(lista.map(async (anexo) => {
          try {
            const url = URL.createObjectURL(await anexosApi.baixar(anexo, ctrl.signal));
            urls.push(url);
            setFotos((atual) => atual?.map((f) => (f.anexo.id === anexo.id ? { ...f, url } : f)) ?? atual);
          } catch {
            if (!ctrl.signal.aborted) setFotos((atual) => atual?.map((f) => (f.anexo.id === anexo.id ? { ...f, erro: true } : f)) ?? atual);
          }
        }));
      })
      .catch((e) => { if (!ctrl.signal.aborted) setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar as fotos.'); });
    return () => { ctrl.abort(); urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [reclamacaoId]);

  useEffect(() => {
    if (ampliada) dialogo.current?.showModal?.();
  }, [ampliada]);

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!fotos) return <Carregando texto="Carregando fotos…" />;
  if (fotos.length === 0) return <p className="sem-resultado">Nenhuma foto foi anexada.</p>;

  return (
    <>
      <ul className="galeria">
        {fotos.map((f) => (
          <li key={f.anexo.id}>
            <button type="button" className="galeria-item" onClick={() => f.url && setAmpliada(f)} disabled={!f.url}
              aria-label={`Ampliar ${f.anexo.nomeOriginal}`}>
              {f.url
                ? <img src={f.url} alt={f.anexo.nomeOriginal} className="foto-miniatura" />
                : <span className="galeria-carregando">{f.erro ? 'Não carregou' : 'Carregando…'}</span>}
            </button>
            <span className="foto-nome" title={f.anexo.nomeOriginal}>{f.anexo.nomeOriginal}</span>
          </li>
        ))}
      </ul>
      <dialog ref={dialogo} className="foto-dialogo" onClose={() => setAmpliada(null)}
        onClick={(e) => { if (e.target === dialogo.current) dialogo.current?.close(); }}>
        {ampliada?.url && (
          <figure>
            <img src={ampliada.url} alt={ampliada.anexo.nomeOriginal} />
            <figcaption>
              <span>{ampliada.anexo.nomeOriginal} ({formatarTamanho(ampliada.anexo.tamanhoBytes)})</span>
              <button type="button" className="botao-secundario" onClick={() => dialogo.current?.close()} autoFocus>Fechar</button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
