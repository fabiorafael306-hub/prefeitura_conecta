import type { StatusProtocolo } from '../api/types';
import { rotuloStatus } from '../utils/format';

/** Exibe o status (somente leitura — o cidadão não altera status). */
export function SeloStatus({ status }: { status: StatusProtocolo }) {
  return <span className={`badge-status badge-${status === 'EM_ANALISE' ? 'recebida' : status === 'EM_ABERTO' ? 'execucao' : 'concluida'}`}>{rotuloStatus(status)}</span>;
}
