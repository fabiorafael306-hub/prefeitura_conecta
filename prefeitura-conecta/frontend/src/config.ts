/**
 * Configuração do frontend lida das variáveis VITE_* (arquivo .env.local — veja .env.example).
 * Tudo que começa com VITE_ vai para o navegador: nunca coloque senhas aqui.
 *
 * Endereço: ViaCEP (CEP → rua). Mapa: OpenStreetMap + Leaflet; Nominatim leva o mapa até a rua. Nada exige chave.
 */
function lerCentro(valor: string | undefined): { lat: number; lng: number } {
  const [lat, lng] = (valor ?? '').split(',').map((v) => Number(v.trim()));
  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  return { lat: -15.793889, lng: -47.882778 }; // Brasília: troque pelo centro da sua cidade em VITE_MAPA_CENTRO
}

const texto = (v: string | undefined) => (v ?? '').trim();

export const config = {
  mapaCentro: lerCentro(import.meta.env.VITE_MAPA_CENTRO),
  mapaZoom: Number(import.meta.env.VITE_MAPA_ZOOM) || 13,
  /**
   * Servidor das imagens do mapa. O padrão é o servidor público do OpenStreetMap, adequado para
   * desenvolvimento e baixo volume. Em produção, use um provedor de mapas OSM (ou servidor próprio).
   */
  mapaTilesUrl: texto(import.meta.env.VITE_MAPA_TILES_URL) || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  /** Crédito obrigatório pela licença dos dados do OpenStreetMap (ODbL). */
  mapaAtribuicao: texto(import.meta.env.VITE_MAPA_ATRIBUICAO)
    || '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
  /** Serviço que converte coordenadas em endereço. Servidor público: no máximo 1 consulta por segundo. */
  nominatimUrl: (texto(import.meta.env.VITE_NOMINATIM_URL) || 'https://nominatim.openstreetmap.org').replace(/\/$/, ''),
  /** Consulta de CEP (gratuita, sem chave). */
  viaCepUrl: (texto(import.meta.env.VITE_VIACEP_URL) || 'https://viacep.com.br').replace(/\/$/, ''),
  /** Página dos Correios para quem não sabe o CEP. */
  buscaCepCorreiosUrl: 'https://buscacepinter.correios.com.br/app/endereco/index.php',
};
