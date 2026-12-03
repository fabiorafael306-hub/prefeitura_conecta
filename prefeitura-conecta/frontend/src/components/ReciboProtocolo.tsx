import type { Protocolo } from '../api/types';
import { formatarData } from '../utils/format';
import { SeloStatus } from './SeloStatus';
import { formatarCoordenadas, linkGoogleMaps } from '../utils/geo';

/** Protocolo no formato de canhoto de atendimento, com todos os dados retornados pela API. */
export function ReciboProtocolo({ protocolo }: { protocolo: Protocolo }) {
  const coords = protocolo.latitude !== null && protocolo.longitude !== null
    ? { latitude: Number(protocolo.latitude), longitude: Number(protocolo.longitude) } : null;
  return (
    <article className="recibo" aria-labelledby={`recibo-${protocolo.id}`}>
      <header className="recibo-topo">
        <p className="recibo-legenda">Número do protocolo</p>
        <p className="recibo-codigo" id={`recibo-${protocolo.id}`}>{protocolo.codigo}</p>
        <SeloStatus status={protocolo.status} />
      </header>
      <div className="recibo-picote" aria-hidden="true" />
      <dl className="recibo-dados">
        <div><dt>Solicitante</dt><dd>{protocolo.nomeSolicitante}</dd></div>
        <div><dt>Registrado em</dt><dd>{formatarData(protocolo.criadoEm)}</dd></div>
        <div><dt>Área</dt><dd>{protocolo.categoria}</dd></div>
        <div><dt>Tipo de problema</dt><dd>{protocolo.tipoProblema}</dd></div>
        <div className="recibo-largo"><dt>Endereço da ocorrência</dt><dd>{protocolo.endereco}</dd></div>
        {protocolo.referencia && (
          <div className="recibo-largo"><dt>Ponto de referência</dt><dd>{protocolo.referencia}</dd></div>
        )}
        <div className="recibo-largo">
          <dt>Ponto no mapa</dt>
          <dd>
            {coords
              ? <><a href={linkGoogleMaps(coords)} target="_blank" rel="noopener noreferrer">Ver no Google Maps</a>{' '}
                  <span className="recibo-coords">({formatarCoordenadas(coords)})</span></>
              : <span className="recibo-nao-informado">Não informada</span>}
          </dd>
        </div>
        <div className="recibo-largo"><dt>Descrição</dt><dd className="recibo-descricao">{protocolo.descricao}</dd></div>
        <div className="recibo-rodape"><dt>Identificador interno</dt><dd>{protocolo.id}</dd></div>
      </dl>
    </article>
  );
}
