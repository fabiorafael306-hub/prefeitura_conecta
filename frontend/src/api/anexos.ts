import { request, requestBlob } from './client';
import type { Anexo } from './types';

/** Envio de fotos pode demorar mais que as demais chamadas (até 5 fotos de 5 MB). */
const TIMEOUT_ENVIO_MS = 120000;

export const anexosApi = {
  /** POST /api/reclamacoes/{id}/anexos — multipart, campo "arquivos". Tudo ou nada. */
  enviar: (reclamacaoId: number, arquivos: File[]) => {
    const dados = new FormData();
    arquivos.forEach((a) => dados.append('arquivos', a, a.name));
    return request<Anexo[]>(`/api/reclamacoes/${reclamacaoId}/anexos`, { method: 'POST', formData: dados, timeoutMs: TIMEOUT_ENVIO_MS });
  },
  /** GET /api/reclamacoes/{id}/anexos */
  listar: (reclamacaoId: number, signal?: AbortSignal) => request<Anexo[]>(`/api/reclamacoes/${reclamacaoId}/anexos`, { signal }),
  /** GET /api/anexos/{id}/arquivo — devolve a imagem (Blob) para exibir com URL.createObjectURL. */
  baixar: (anexo: Pick<Anexo, 'url'>, signal?: AbortSignal) => requestBlob(anexo.url, { signal }),
};
