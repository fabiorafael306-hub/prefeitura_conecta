import { useMemo, useState, type ReactNode } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer } from 'react-leaflet';
import { config } from '../../config';
import { Aviso } from '../Aviso';

/**
 * Marcador desenhado em CSS (classe .marcador-pin em styles.css).
 * Evita o problema clássico do Leaflet com bundlers, em que as imagens do marcador padrão não são encontradas.
 */
export const iconeLocal = L.divIcon({
  className: 'marcador-local',
  html: '<span class="marcador-pin" aria-hidden="true"></span>',
  iconSize: [30, 42],
  iconAnchor: [15, 40],
});

interface Props {
  centro: [number, number];
  zoom: number;
  className?: string;
  rotulo: string;
  children?: ReactNode;
}

/** Mapa OpenStreetMap com crédito obrigatório e aviso quando as imagens do mapa não carregam. */
export function MapaBase({ centro, zoom, className, rotulo, children }: Props) {
  const [falhaTiles, setFalhaTiles] = useState(false);
  const eventos = useMemo(() => ({ tileerror: () => setFalhaTiles(true) }), []);
  return (
    <>
      {falhaTiles && (
        <Aviso tipo="erro">
          Algumas partes do mapa não carregaram. Verifique sua conexão com a internet; você ainda pode marcar o ponto.
        </Aviso>
      )}
      <div className={`mapa ${className ?? ''}`} role="region" aria-label={rotulo}>
        <MapContainer center={centro} zoom={zoom} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
          <TileLayer url={config.mapaTilesUrl} attribution={config.mapaAtribuicao} maxZoom={19} eventHandlers={eventos} />
          {children}
        </MapContainer>
      </div>
    </>
  );
}
