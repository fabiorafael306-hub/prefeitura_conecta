import { config } from '../config';
import type { Coordenadas } from '../utils/geo';

/**
 * Geocodificação (endereço → coordenadas) com o Nominatim, do OpenStreetMap.
 * Usada para levar o mapa até a rua informada pelo CEP; o cidadão então clica no ponto exato.
 *
 * Política de uso do servidor público: no máximo 1 requisição por segundo e sem uso em massa.
 * Por isso as consultas são espaçadas (INTERVALO_MS) e a tela só consulta quando o endereço para de mudar.
 */

const INTERVALO_MS = 1100;
const TIMEOUT_MS = 10000;
let ultimaConsulta = 0;

export interface EnderecoParaMapa {
  logradouro: string;
  numero: string;
  cidade: string;
  uf: string;
}

async function aguardarVez(signal?: AbortSignal) {
  const espera = ultimaConsulta + INTERVALO_MS - Date.now();
  if (espera > 0) {
    await new Promise<void>((ok, falha) => {
      const t = setTimeout(ok, espera);
      signal?.addEventListener('abort', () => { clearTimeout(t); falha(new DOMException('cancelado', 'AbortError')); });
    });
  }
  ultimaConsulta = Date.now();
}

async function consultar(params: Record<string, string>, signal?: AbortSignal): Promise<Coordenadas | null> {
  await aguardarVez(signal);
  const query = new URLSearchParams({ format: 'jsonv2', limit: '1', countrycodes: 'br', 'accept-language': 'pt-BR', ...params });
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TIMEOUT_MS);
  const repassar = () => controle.abort();
  signal?.addEventListener('abort', repassar);
  try {
    const res = await fetch(`${config.nominatimUrl}/search?${query}`, { headers: { Accept: 'application/json' }, signal: controle.signal });
    if (!res.ok) return null;
    const lista = (await res.json()) as { lat?: string; lon?: string }[];
    const lat = Number(lista[0]?.lat); const lon = Number(lista[0]?.lon);
    return Number.isFinite(lat) && Number.isFinite(lon) && lista.length > 0 ? { latitude: lat, longitude: lon } : null;
  } catch (e) {
    if (signal?.aborted) throw e; // cancelado pela tela: o chamador ignora
    return null; // rede/timeout: recurso opcional, falha em silêncio
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', repassar);
  }
}

/**
 * Coordenadas aproximadas do endereço. Tenta com o número; se o OSM não tiver a numeração da rua,
 * tenta só pela rua. Devolve null se não achar (o mapa abre no centro configurado da cidade).
 */
export async function buscarCoordenadasPorEndereco(e: EnderecoParaMapa, signal?: AbortSignal): Promise<Coordenadas | null> {
  const base = { city: e.cidade, state: e.uf, country: 'Brasil' };
  const numero = /^\d+/.exec(e.numero.trim())?.[0];
  if (numero) {
    const comNumero = await consultar({ ...base, street: `${numero} ${e.logradouro}` }, signal);
    if (comNumero) return comNumero;
  }
  return consultar({ ...base, street: e.logradouro }, signal);
}
