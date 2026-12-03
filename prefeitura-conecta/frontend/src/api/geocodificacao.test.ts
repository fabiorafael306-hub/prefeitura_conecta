import { afterEach, describe, expect, it, vi } from 'vitest';
import { buscarCoordenadasPorEndereco } from './geocodificacao';

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
const lista = (itens: unknown[]) => new Response(JSON.stringify(itens), { status: 200 });
const end = { logradouro: 'Praça da Sé', numero: '100', cidade: 'São Paulo', uf: 'SP' };

describe('buscarCoordenadasPorEndereco (Nominatim)', () => {
  it('busca com número e devolve as coordenadas', async () => {
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(lista([{ lat: '-23.55', lon: '-46.63' }]));
    await expect(buscarCoordenadasPorEndereco(end)).resolves.toEqual({ latitude: -23.55, longitude: -46.63 });
    const url = new URL(String(f.mock.calls[0][0]));
    expect(url.pathname).toBe('/search');
    expect(url.searchParams.get('street')).toBe('100 Praça da Sé');
    expect(url.searchParams.get('city')).toBe('São Paulo');
    expect(url.searchParams.get('countrycodes')).toBe('br');
  }, 10000);
  it('se não achar com o número, tenta só pela rua', async () => {
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(lista([])).mockResolvedValueOnce(lista([{ lat: '1', lon: '2' }]));
    await expect(buscarCoordenadasPorEndereco(end)).resolves.toEqual({ latitude: 1, longitude: 2 });
    expect(new URL(String(f.mock.calls[1][0])).searchParams.get('street')).toBe('Praça da Sé');
  }, 10000);
  it('"S/N" vai direto para a busca pela rua; falha de rede devolve null', async () => {
    const f = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(buscarCoordenadasPorEndereco({ ...end, numero: 'S/N' })).resolves.toBeNull();
    expect(f).toHaveBeenCalledTimes(1);
  }, 10000);
  it('respeita o limite de 1 consulta por segundo', async () => {
    vi.useFakeTimers();
    const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => lista([]));
    await vi.advanceTimersByTimeAsync(2000);
    const p = buscarCoordenadasPorEndereco(end); // com número: 2 consultas (com e sem número)
    await vi.advanceTimersByTimeAsync(500);
    expect(f).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(700);
    await p;
    expect(f).toHaveBeenCalledTimes(2);
  });
});
