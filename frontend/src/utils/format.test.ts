import { describe, expect, it } from 'vitest';
import { formatarCep, UFS, rotuloStatus } from './format';
import { formatarCoordenadas, linkGoogleMaps } from './geo';

describe('formatação', () => {
  it('exibe os nomes do MVP 2.0 sem alterar os status da API', () => {
    expect(rotuloStatus('EM_ANALISE')).toBe('Recebida');
    expect(rotuloStatus('EM_ABERTO')).toBe('Em execução');
    expect(rotuloStatus('CONCLUIDO')).toBe('Concluída');
  });
  it('mascara o CEP enquanto digita', () => {
    expect(formatarCep('01001')).toBe('01001');
    expect(formatarCep('010010')).toBe('01001-0');
    expect(formatarCep('01001000123')).toBe('01001-000');
    expect(formatarCep('01.001-000')).toBe('01001-000');
  });
  it('tem as 27 UFs', () => { expect(UFS).toHaveLength(27); });
  it('gera link do Google Maps e formata coordenadas', () => {
    const c = { latitude: -23.55052, longitude: -46.6333 };
    expect(linkGoogleMaps(c)).toBe('https://www.google.com/maps/search/?api=1&query=-23.55052,-46.6333');
    expect(formatarCoordenadas(c)).toBe('-23.550520, -46.633300');
  });
});
