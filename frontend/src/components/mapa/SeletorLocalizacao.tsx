import { useState } from 'react';
import { formatarCoordenadas, linkGoogleMaps, type Coordenadas } from '../../utils/geo';
import { MapaSelecao } from './MapaSelecao';

interface Props {
  valor: Coordenadas | null;
  onChange: (c: Coordenadas | null) => void;
  /** Local aproximado da rua informada pelo CEP (ou null se ainda não há endereço / não foi encontrado). */
  centroSugerido: Coordenadas | null;
}

/**
 * Ponto exato da ocorrência no mapa (opcional). O endereço vem do CEP; aqui o cidadão só refina o local,
 * por exemplo "o buraco fica na esquina, não em frente ao número".
 */
export function SeletorLocalizacao({ valor, onChange, centroSugerido }: Props) {
  const [mapaAberto, setMapaAberto] = useState(false);
  return (
    <fieldset className="localizacao">
      <legend>Ponto exato no mapa <span className="campo-opcional">(opcional)</span></legend>
      <p className="campo-ajuda">Ajuda a equipe da prefeitura a encontrar o problema mais rápido.</p>

      {!mapaAberto && (
        <div className="localizacao-opcoes">
          <button type="button" className="botao-secundario" onClick={() => setMapaAberto(true)}>Marcar no mapa</button>
        </div>
      )}

      {mapaAberto && (
        <>
          <p className="localizacao-instrucao">
            {valor
              ? 'Arraste o marcador ou clique em outro ponto para ajustar.'
              : centroSugerido
                ? 'O mapa está na rua informada. Clique no local exato do problema.'
                : 'Clique no mapa no local exato do problema. Preencha o CEP para o mapa ir até a rua.'}
          </p>
          <MapaSelecao valor={valor} onEscolher={onChange} centroSugerido={centroSugerido} />
        </>
      )}

      {valor && (
        <div className="localizacao-resumo" role="status">
          <p><strong>Ponto marcado:</strong> {formatarCoordenadas(valor)}</p>
          <p className="localizacao-acoes">
            <a href={linkGoogleMaps(valor)} target="_blank" rel="noopener noreferrer">Conferir no Google Maps</a>
            <button type="button" className="link-botao" onClick={() => onChange(null)}>Remover ponto</button>
          </p>
        </div>
      )}
    </fieldset>
  );
}
