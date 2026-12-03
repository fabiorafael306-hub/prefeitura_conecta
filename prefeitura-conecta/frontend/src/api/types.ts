/** Tipos espelhando exatamente os DTOs do backend (records Java). */

export type StatusProtocolo = 'EM_ANALISE' | 'EM_ABERTO' | 'CONCLUIDO';

/** CategoriaResponse */
export interface Categoria {
  id: number;
  codigoArea: string;
  nomeArea: string;
  codigoTipo: string;
  nomeTipo: string;
}

/** UsuarioResponse */
export interface Usuario {
  id: number;
  nome: string;
  email: string;
  cpf: string;
  endereco: string | null;
  tipoUsuario: string;
}

/** UsuarioRequest */
export interface CadastroRequest {
  nome: string;
  email: string;
  cpf: string;
  endereco?: string;
  senha: string;
}

/** LoginRequest — login aceita CPF ou e-mail */
export interface LoginRequest {
  login: string;
  senha: string;
}

/** LoginResponse */
export interface LoginResponse {
  token: string;
  tipo: 'Bearer';
  expiraEm: string; // ISO-8601 (Instant)
  usuario: Usuario;
}

/** ReclamacaoRequest — o cidadão vem do token, nunca do corpo. */
export interface ReclamacaoRequest {
  categoriaId: number;
  descricao: string;
  /** Endereço estruturado (preenchido pelo CEP). O texto completo é montado pelo backend. */
  cep: string;
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
  referencia?: string;
  /** Opcionais, mas sempre juntas (graus decimais). */
  latitude?: number;
  longitude?: number;
}

/** ProtocoloResponse */
export interface Protocolo {
  id: number;
  codigo: string;
  status: StatusProtocolo;
  criadoEm: string; // LocalDateTime sem fuso, ex.: 2026-11-15T12:00:00.123
  reclamacaoId: number;
  nomeSolicitante: string;
  categoria: string;
  tipoProblema: string;
  descricao: string;
  /** Texto completo do endereço (sempre presente). */
  endereco: string;
  /** Endereço estruturado; null nas reclamações registradas antes da versão 2.2. */
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  referencia: string | null;
  /** null quando o cidadão não informou a localização exata. */
  latitude: number | null;
  longitude: number | null;
}

/** AnexoResponse — metadados de uma foto. O arquivo é baixado em `url` (com o token). */
export interface Anexo {
  id: number;
  reclamacaoId: number;
  nomeOriginal: string;
  tipoConteudo: 'image/jpeg' | 'image/png';
  tamanhoBytes: number;
  largura: number;
  altura: number;
  criadoEm: string;
  url: string;
}

/** Corpo de erro padronizado do ApiExceptionHandler. */
export interface ErroApiBody {
  erro: string;
  detalhes?: { campo: string; mensagem: string }[];
}
