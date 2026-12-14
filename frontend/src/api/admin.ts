import { request } from './client';

import type {
  StatusProtocolo,
  Protocolo
} from './types';

export interface ProtocoloAdmin extends Pick<
    Protocolo,
    | 'id'
    | 'codigo'
    | 'status'
    | 'criadoEm'
    | 'nomeSolicitante'
    | 'categoria'
    | 'tipoProblema'
    | 'descricao'
    | 'endereco'
> {
  diasAguardando: number;
  aguardandoHaMaisDeSeteDias: boolean;

  codigoArea: string;
  codigoTipo: string;
}

export interface DashboardAdmin {
  totalProtocolos: number;
  emAnalise: number;
  emTriagem: number;
  emAberto: number;
  concluidos: number;
  aguardandoHaMaisDeSeteDias: number;

  porCategoria: {
    categoria: string;
    quantidade: number;
  }[];
}

export interface PaginaAdmin {
  content: ProtocoloAdmin[];
  totalPages: number;
  totalElements: number;
  number: number;
}

export const adminApi = {

  dashboard: (signal?: AbortSignal) =>
      request<DashboardAdmin>(
          '/api/admin/dashboard',
          { signal }
      ),

  listar: (
      filtros: Record<string, string>,
      pagina: number,
      signal?: AbortSignal
  ) => {

    const q = new URLSearchParams({
      pagina: String(pagina),
      tamanho: '20'
    });

    Object.entries(filtros).forEach(([k, v]) => {
      if (v.trim()) {
        q.set(k, v.trim());
      }
    });

    return request<PaginaAdmin>(
        `/api/admin/protocolos?${q}`,
        { signal }
    );
  },

  atualizar: (
      id: number,
      status: StatusProtocolo
  ) =>
      request<ProtocoloAdmin>(
          `/api/admin/protocolos/${id}/status`,
          {
            method: 'PATCH',
            body: { status }
          }
      ),
};