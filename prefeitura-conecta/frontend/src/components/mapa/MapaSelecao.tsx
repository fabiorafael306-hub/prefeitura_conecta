import { useEffect, useMemo } from 'react';
import type { LeafletEventHandlerFnMap, Marker as LeafletMarker } from 'leaflet';
import { Marker, useMap, useMapEvents } from 'react-leaflet';
import { config } from '../../config';
import { paraLatLng, type Coordenadas } from '../../utils/geo';
import { iconeLocal, MapaBase } from './MapaBase';

const ZOOM_RUA = 17;

interface Props {
  valor: Coordenadas | null;
  onEscolher: (c: Coordenadas) => void;
  /** Local aproximado da rua informada (via CEP). Quando muda, o mapa vai até lá. */
  centroSugerido: Coordenadas | null;
}

/** Mapa interativo: clique para marcar, arraste o marcador para ajustar. */
export function MapaSelecao({ valor, onEscolher, centroSugerido }: Props) {
  const inicial = valor ?? centroSugerido;
  const centro: [number, number] = inicial ? paraLatLng(inicial) : [config.mapaCentro.lat, config.mapaCentro.lng];
  return (
    <MapaBase centro={centro} zoom={inicial ? ZOOM_RUA : config.mapaZoom} rotulo="Mapa para marcar o local do problema">
      <CliqueNoMapa onEscolher={onEscolher} />
      <IrParaRua centroSugerido={centroSugerido} />
      {valor && <MarcadorArrastavel valor={valor} onEscolher={onEscolher} />}
    </MapaBase>
  );
}

function CliqueNoMapa({ onEscolher }: { onEscolher: (c: Coordenadas) => void }) {
  useMapEvents({ click: (e) => onEscolher({ latitude: e.latlng.lat, longitude: e.latlng.lng }) });
  return null;
}

/** Quando o endereço muda (novo CEP/rua), leva o mapa até a rua. Cliques no mapa não recentralizam. */
function IrParaRua({ centroSugerido }: { centroSugerido: Coordenadas | null }) {
  const map = useMap();
  useEffect(() => {
    if (!centroSugerido) return;
    // Sem animação: evita o erro "_leaflet_pos" do Leaflet se a tela for trocada no meio da animação.
    map.setView(paraLatLng(centroSugerido), Math.max(map.getZoom(), ZOOM_RUA), { animate: false });
  }, [map, centroSugerido]);
  return null;
}

function MarcadorArrastavel({ valor, onEscolher }: { valor: Coordenadas; onEscolher: (c: Coordenadas) => void }) {
  const eventos = useMemo<LeafletEventHandlerFnMap>(() => ({
    dragend: (e) => {
      const p = (e.target as LeafletMarker).getLatLng();
      onEscolher({ latitude: p.lat, longitude: p.lng });
    },
  }), [onEscolher]);
  return (
    <Marker position={paraLatLng(valor)} draggable icon={iconeLocal} eventHandlers={eventos}
      title="Local do problema (arraste para ajustar)" keyboard />
  );
}
