/** Utilitários de coordenadas. Nenhuma regra de negócio: a validação final é do backend. */

export interface Coordenadas {
  latitude: number;
  longitude: number;
}

/** Link que abre o ponto no Google Maps (funciona sem chave de API). */
export function linkGoogleMaps({ latitude, longitude }: Coordenadas): string {
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

export function formatarCoordenadas({ latitude, longitude }: Coordenadas): string {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

/** Formato [lat, lng] usado pelo Leaflet. */
export const paraLatLng = (c: Coordenadas): [number, number] => [c.latitude, c.longitude];
