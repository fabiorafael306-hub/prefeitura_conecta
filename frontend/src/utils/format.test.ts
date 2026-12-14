import {
  describe,
  expect,
  it
} from 'vitest';

import {
  formatarCep,
  UFS,
  rotuloStatus,
  ORDEM_STATUS,
  STATUS_INFO
} from './format';

import {
  formatarCoordenadas,
  linkGoogleMaps
} from './geo';

describe('formatação', () => {

  it('exibe os quatro rótulos dos status', () => {

    expect(
        rotuloStatus('EM_ANALISE')
    ).toBe('Recebida');

    expect(
        rotuloStatus('EM_TRIAGEM')
    ).toBe('Em análise');

    expect(
        rotuloStatus('EM_ABERTO')
    ).toBe('Em execução');

    expect(
        rotuloStatus('CONCLUIDO')
    ).toBe('Concluída');

  });

  it('mantém a ordem correta dos status', () => {

    expect(ORDEM_STATUS).toEqual([
      'EM_ANALISE',
      'EM_TRIAGEM',
      'EM_ABERTO',
      'CONCLUIDO'
    ]);

  });

  it('associa a classe visual ao código do status', () => {

    expect(
        STATUS_INFO.EM_ANALISE.classe
    ).toBe('recebida');

    expect(
        STATUS_INFO.EM_TRIAGEM.classe
    ).toBe('analise');

    expect(
        STATUS_INFO.EM_ABERTO.classe
    ).toBe('execucao');

    expect(
        STATUS_INFO.CONCLUIDO.classe
    ).toBe('concluida');

  });

  it('preserva um código desconhecido', () => {

    expect(
        rotuloStatus('DESCONHECIDO')
    ).toBe('DESCONHECIDO');

  });

  it('mascara o CEP enquanto digita', () => {

    expect(
        formatarCep('01001')
    ).toBe('01001');

    expect(
        formatarCep('010010')
    ).toBe('01001-0');

    expect(
        formatarCep('01001000123')
    ).toBe('01001-000');

    expect(
        formatarCep('01.001-000')
    ).toBe('01001-000');

  });

  it('tem as 27 UFs', () => {

    expect(UFS).toHaveLength(27);

  });

  it('gera link do Google Maps e formata coordenadas', () => {

    const c = {
      latitude: -23.55052,
      longitude: -46.6333
    };

    expect(
        linkGoogleMaps(c)
    ).toBe(
        'https://www.google.com/maps/search/?api=1&query=-23.55052,-46.6333'
    );

    expect(
        formatarCoordenadas(c)
    ).toBe(
        '-23.550520, -46.633300'
    );

  });

});