import { afterEach, describe, expect, it, vi } from 'vitest';
import { buscarCep, CepNaoEncontrado, ConsultaCepIndisponivel } from './cep';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
afterEach(() => vi.restoreAllMocks());

describe('buscarCep (ViaCEP)', () => {
  it('limpa a máscara, consulta o ViaCEP e converte os campos', async () => {
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(ok({
      cep: '01001-000', logradouro: 'Praça da Sé', complemento: 'lado ímpar', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP',
    }));
    await expect(buscarCep('01001-000')).resolves.toEqual({
      cep: '01001000', logradouro: 'Praça da Sé', complemento: 'lado ímpar', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP',
    });
    expect(String(f.mock.calls[0][0])).toBe('https://viacep.com.br/ws/01001000/json/');
  });
  it('trata "erro": true e "erro": "true" como CEP não encontrado', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok({ erro: true }));
    await expect(buscarCep('99999999')).rejects.toBeInstanceOf(CepNaoEncontrado);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok({ erro: 'true' }));
    await expect(buscarCep('99999999')).rejects.toBeInstanceOf(CepNaoEncontrado);
  });
  it('não consulta CEP com menos de 8 dígitos e trata 400 como não encontrado', async () => {
    const f = vi.spyOn(globalThis, 'fetch');
    await expect(buscarCep('0100')).rejects.toBeInstanceOf(CepNaoEncontrado);
    expect(f).not.toHaveBeenCalled();
    f.mockResolvedValueOnce(new Response('', { status: 400 }));
    await expect(buscarCep('01001000')).rejects.toBeInstanceOf(CepNaoEncontrado);
  });
  it('falha de rede ou erro do servidor viram "consulta indisponível"', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(buscarCep('01001000')).rejects.toBeInstanceOf(ConsultaCepIndisponivel);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('', { status: 502 }));
    await expect(buscarCep('01001000')).rejects.toBeInstanceOf(ConsultaCepIndisponivel);
  });
  it('CEP geral de cidade vem sem rua', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(ok({ cep: '95670-000', logradouro: '', bairro: '', localidade: 'Gramado', uf: 'RS' }));
    const r = await buscarCep('95670000');
    expect(r.logradouro).toBe('');
    expect(r.cidade).toBe('Gramado');
  });
});
