import type { ErroApiBody } from './types';

/**
 * Cliente HTTP único da aplicação. Componentes NÃO chamam fetch diretamente:
 * usam as funções dos módulos em src/api/*, que passam por aqui.
 */

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'pc.token';
/** Sem resposta nesse tempo, a requisição é cancelada e o usuário recebe uma mensagem (em vez de carregar para sempre). */
export const TIMEOUT_MS = 20000;
const MSG_SEM_SERVIDOR = 'Não foi possível falar com o servidor. Verifique sua internet ou se o sistema (backend) está no ar.';

/** Erro normalizado: status HTTP + mensagem pronta para o usuário + erros por campo. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly campos: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// --- Token ---------------------------------------------------------------
// sessionStorage: o token some ao fechar a aba (menor janela de exposição que localStorage).
export const tokenStorage = {
  get: (): string | null => {
    try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set: (t: string) => { try { sessionStorage.setItem(TOKEN_KEY, t); } catch { /* sem storage */ } },
  clear: () => { try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* sem storage */ } },
};

// Chamado quando o backend responde 401 numa rota autenticada (token expirado/inválido).
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) { onUnauthorized = fn; }

const MENSAGENS_PADRAO: Record<number, string> = {
  400: 'Confira os dados informados.',
  401: 'Sua sessão expirou. Entre novamente.',
  403: 'Você não tem permissão para acessar este conteúdo.',
  404: 'Não encontramos o que você procurou.',
  409: 'Já existe um registro com esses dados.',
  413: 'Arquivo grande demais. Cada foto pode ter no máximo 5 MB.',
  500: 'O sistema está com problemas. Tente novamente em alguns minutos.',
};

/** Converte uma resposta de erro do backend em ApiError. Exportada para testes. */
export async function toApiError(res: Response): Promise<ApiError> {
  let body: Partial<ErroApiBody> = {};
  let ehJson = true;
  try { body = await res.json(); } catch { ehJson = false; /* corpo vazio ou não-JSON (ex.: proxy) */ }
  // 5xx sem o JSON padrão do backend = a resposta veio do proxy/gateway, ou seja, o backend não respondeu.
  if (!ehJson && res.status >= 500) return new ApiError(0, MSG_SEM_SERVIDOR);
  const campos: Record<string, string> = {};
  for (const d of body.detalhes ?? []) {
    // Mantém a primeira mensagem de cada campo (o backend pode mandar mais de uma).
    if (!campos[d.campo]) campos[d.campo] = d.mensagem;
  }
  const msg = body.erro || MENSAGENS_PADRAO[res.status] || MENSAGENS_PADRAO[res.status >= 500 ? 500 : 400];
  return new ApiError(res.status, msg, campos);
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  /** Corpo JSON. Para arquivos, use `formData` (o navegador define o Content-Type multipart). */
  body?: unknown;
  formData?: FormData;
  /** Rota pública (cadastro, login, catálogo): não dispara logout em 401. */
  publica?: boolean;
  signal?: AbortSignal;
  /** Tempo limite próprio (ex.: envio de fotos, que demora mais). Padrão: TIMEOUT_MS. */
  timeoutMs?: number;
}

/** Faz a requisição com token, tempo limite e tratamento de erro padronizado. Devolve a Response OK. */
async function executar(path: string, opts: RequestOptions, accept: string): Promise<Response> {
  const headers: Record<string, string> = { Accept: accept };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStorage.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  // Cancela por tempo limite OU quando o componente pede (opts.signal, ex.: saiu da tela).
  const controle = new AbortController();
  let estourou = false;
  const timer = setTimeout(() => { estourou = true; controle.abort(); }, opts.timeoutMs ?? TIMEOUT_MS);
  const repassarCancelamento = () => controle.abort();
  opts.signal?.addEventListener('abort', repassarCancelamento);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.formData ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
      signal: controle.signal,
    });
  } catch (e) {
    if (estourou) throw new ApiError(0, 'O servidor demorou demais para responder. Tente novamente em instantes.');
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError(0, MSG_SEM_SERVIDOR);
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', repassarCancelamento);
  }

  if (!res.ok) {
    const err = await toApiError(res);
    if (res.status === 401 && !opts.publica) onUnauthorized?.();
    throw err;
  }
  return res;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const res = await executar(path, opts, 'application/json');
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** Baixa um arquivo protegido (ex.: foto), enviando o token. <img src> não consegue mandar o token sozinho. */
export async function requestBlob(path: string, opts: RequestOptions = {}): Promise<Blob> {
  const res = await executar(path, opts, '*/*');
  return res.blob();
}
