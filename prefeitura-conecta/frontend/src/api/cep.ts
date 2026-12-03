import { config } from '../config';
import { somenteDigitos } from '../utils/format';

/**
 * Consulta de CEP no ViaCEP (gratuito, sem chave). Serviço externo, por isso fica isolado aqui na camada de API.
 * Formato aceito pelo ViaCEP: 8 dígitos. CEP válido mas inexistente → HTTP 200 com { "erro": true } (às vezes "true").
 */

export interface EnderecoCep {
  cep: string;          // 8 dígitos
  logradouro: string;   // vazio em CEPs gerais de cidade (cidades pequenas)
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

/** CEP com formato válido, mas que não existe na base dos Correios. */
export class CepNaoEncontrado extends Error {
  constructor() { super('CEP não encontrado. Confira o número ou preencha o endereço manualmente.'); this.name = 'CepNaoEncontrado'; }
}

/** Serviço indisponível (rede, timeout, erro do servidor). */
export class ConsultaCepIndisponivel extends Error {
  constructor() { super('Não foi possível consultar o CEP agora. Preencha o endereço manualmente.'); this.name = 'ConsultaCepIndisponivel'; }
}

const TIMEOUT_MS = 8000;

interface RespostaViaCep {
  cep?: string; logradouro?: string; complemento?: string; bairro?: string; localidade?: string; uf?: string;
  erro?: boolean | string;
}

export async function buscarCep(cepDigitado: string, signal?: AbortSignal): Promise<EnderecoCep> {
  const cep = somenteDigitos(cepDigitado);
  if (cep.length !== 8) throw new CepNaoEncontrado();

  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TIMEOUT_MS);
  const repassar = () => controle.abort();
  signal?.addEventListener('abort', repassar);
  try {
    const res = await fetch(`${config.viaCepUrl}/ws/${cep}/json/`, { headers: { Accept: 'application/json' }, signal: controle.signal });
    if (res.status === 400) throw new CepNaoEncontrado();
    if (!res.ok) throw new ConsultaCepIndisponivel();
    const d = (await res.json()) as RespostaViaCep;
    if (d.erro === true || d.erro === 'true') throw new CepNaoEncontrado();
    return {
      cep,
      logradouro: d.logradouro ?? '',
      complemento: d.complemento ?? '',
      bairro: d.bairro ?? '',
      cidade: d.localidade ?? '',
      uf: (d.uf ?? '').toUpperCase(),
    };
  } catch (e) {
    if (e instanceof CepNaoEncontrado || e instanceof ConsultaCepIndisponivel) throw e;
    if (signal?.aborted) throw e; // cancelado pela tela (o CEP mudou): o chamador ignora
    throw new ConsultaCepIndisponivel();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', repassar);
  }
}
