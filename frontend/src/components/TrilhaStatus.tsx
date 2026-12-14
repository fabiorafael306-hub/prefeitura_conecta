import type { StatusProtocolo } from '../api/types';
import { ORDEM_STATUS, STATUS_INFO } from '../utils/format';

const ICONES_STATUS: Record<StatusProtocolo, string> = {
    EM_ANALISE: 'fa-inbox',
    EM_TRIAGEM: 'fa-magnifying-glass',
    EM_ABERTO: 'fa-person-digging',
    CONCLUIDO: 'fa-circle-check',
};

const CORES_STATUS: Record<StatusProtocolo, string> = {
    EM_ANALISE: 'recebida',
    EM_TRIAGEM: 'analise',
    EM_ABERTO: 'execucao',
    CONCLUIDO: 'concluida',
};

export function TrilhaStatus({
                                 status
                             }: {
    status: StatusProtocolo
}) {

    const atual = ORDEM_STATUS.indexOf(status);

    return (
        <ol
            className="trilha-horizontal"
            aria-label="Andamento do atendimento"
        >
            {ORDEM_STATUS.map((s, i) => {

                const estado =
                    i < atual
                        ? 'feito'
                        : i === atual
                            ? 'atual'
                            : 'pendente';

                return (
                    <li
                        key={s}
                        className={
                            `trilha-horizontal-etapa
                            etapa-${estado}
                            etapa-${CORES_STATUS[s]}`
                        }
                        aria-current={
                            estado === 'atual'
                                ? 'step'
                                : undefined
                        }
                        title={STATUS_INFO[s].explicacao}
                    >
                        <span className="trilha-horizontal-icone">
                            <i
                                className={`fa-solid ${ICONES_STATUS[s]}`}
                                aria-hidden="true"
                            />
                        </span>

                        <strong className="trilha-horizontal-rotulo">
                            {STATUS_INFO[s].rotulo}
                        </strong>
                    </li>
                );
            })}
        </ol>
    );
}