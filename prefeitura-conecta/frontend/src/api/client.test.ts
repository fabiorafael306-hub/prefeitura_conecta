import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request, requestBlob, setUnauthorizedHandler, TIMEOUT_MS, toApiError, tokenStorage } from './client';
import { agruparPorArea } from './catalogo';
import { formatarCpf, parseDataBackend } from '../utils/format';

const resposta = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); tokenStorage.clear(); setUnauthorizedHandler(null); });

describe('toApiError', () => {
  it('converte o erro de validação do backend em erros por campo', async () => {
    const e = await toApiError(resposta(400, { erro: 'Dados inválidos', detalhes: [
      { campo: 'cpf', mensagem: 'CPF inválido.' }, { campo: 'cpf', mensagem: 'CPF deve conter 11 números' },
      { campo: 'email', mensagem: 'E-mail inválido.' }] }));
    expect(e.status).toBe(400);
    expect(e.campos).toEqual({ cpf: 'CPF inválido.', email: 'E-mail inválido.' });
  });
  it('5xx sem JSON (proxy sem backend) vira "não foi possível falar com o servidor"', async () => {
    const e = await toApiError(new Response('', { status: 500 }));
    expect(e.status).toBe(0);
    expect(e.message).toMatch(/falar com o servidor/);
  });
  it('500 com JSON do backend mantém a mensagem do backend', async () => {
    const e = await toApiError(resposta(500, { erro: 'Erro interno. Tente novamente mais tarde.' }));
    expect(e.message).toBe('Erro interno. Tente novamente mais tarde.');
  });
});

describe('request', () => {
  it('envia o token no header Authorization e JSON no corpo', async () => {
    tokenStorage.set('abc');
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(201, { id: 1 }));
    await request('/api/reclamacoes', { method: 'POST', body: { categoriaId: 1 } });
    const [, init] = f.mock.calls[0];
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer abc');
    expect(init!.body).toBe('{"categoriaId":1}');
  });
  it('chama o handler de sessão expirada em 401 de rota autenticada, mas não em rota pública', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => resposta(401, { erro: 'Faça login para continuar.' }));
    await expect(request('/api/protocolos/meus')).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledTimes(1);
    await expect(request('/api/auth/login', { method: 'POST', body: {}, publica: true })).rejects.toThrow('Faça login para continuar.');
    expect(handler).toHaveBeenCalledTimes(1);
  });
  it('cancela a requisição após o tempo limite em vez de carregar para sempre', async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => new Promise((_ok, falha) => {
      init!.signal!.addEventListener('abort', () => falha(new DOMException('aborted', 'AbortError')));
    }));
    const p = request('/api/usuarios', { method: 'POST', body: {}, publica: true });
    const verificacao = expect(p).rejects.toThrow(/demorou demais/);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 1);
    await verificacao;
  });
  it('envia FormData sem forçar Content-Type (o navegador define o multipart)', async () => {
    tokenStorage.set('abc');
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(201, []));
    const dados = new FormData();
    dados.append('arquivos', new File([new Uint8Array(3)], 'a.png', { type: 'image/png' }));
    await request('/api/reclamacoes/1/anexos', { method: 'POST', formData: dados });
    const [, init] = f.mock.calls[0];
    const headers = init!.headers as Record<string, string>;
    expect(headers['Content-Type']).toBeUndefined();
    expect(headers.Authorization).toBe('Bearer abc');
    expect(init!.body).toBe(dados);
  });
  it('baixa imagem protegida como Blob enviando o token', async () => {
    tokenStorage.set('abc');
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'Content-Type': 'image/png' } }));
    const blob = await requestBlob('/api/anexos/7/arquivo');
    expect(blob.size).toBe(3);
    expect((f.mock.calls[0][1]!.headers as Record<string, string>).Authorization).toBe('Bearer abc');
  });
  it('transforma falha de rede em ApiError com status 0', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(request('/api/catalogo/categorias')).rejects.toMatchObject({ status: 0 });
  });
});

describe('apresentação', () => {
  it('agrupa categorias por área mantendo a ordem do backend', () => {
    const g = agruparPorArea([
      { id: 5, codigoArea: 'ILUMINACAO', nomeArea: 'Iluminação pública', codigoTipo: 'A', nomeTipo: 'Poste apagado' },
      { id: 1, codigoArea: 'INFRAESTRUTURA', nomeArea: 'Infraestrutura', codigoTipo: 'B', nomeTipo: 'Buraco na rua' },
      { id: 6, codigoArea: 'ILUMINACAO', nomeArea: 'Iluminação pública', codigoTipo: 'C', nomeTipo: 'Lâmpada quebrada' },
    ]);
    expect(g.map((a) => a.codigoArea)).toEqual(['ILUMINACAO', 'INFRAESTRUTURA']);
    expect(g[0].tipos.map((t) => t.id)).toEqual([5, 6]);
  });
  it('formata CPF e lê LocalDateTime com microssegundos', () => {
    expect(formatarCpf('52998224725')).toBe('529.982.247-25');
    expect(parseDataBackend('2026-11-15T12:30:00.123456').getMinutes()).toBe(30);
  });
});
