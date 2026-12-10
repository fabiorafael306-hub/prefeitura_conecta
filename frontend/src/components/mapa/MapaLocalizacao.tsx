import { Marker } from 'react-leaflet';
import { paraLatLng, type Coordenadas } from '../../utils/geo';
import { iconeLocal, MapaBase } from './MapaBase';

/** Mapa somente leitura com o ponto informado na reclamação. */
export function MapaLocalizacao({ coordenadas }: { coordenadas: Coordenadas }) {
  return (
    <MapaBase centro={paraLatLng(coordenadas)} zoom={17} className="mapa-leitura" rotulo="Mapa com o local informado">
      <Marker position={paraLatLng(coordenadas)} icon={iconeLocal} title="Local informado" />
    </MapaBase>
  );
}
