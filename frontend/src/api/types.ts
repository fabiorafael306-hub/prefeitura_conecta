/** Tipos espelhando os DTOs do backend. */

export type StatusProtocolo =
    | 'EM_ANALISE'
    | 'EM_TRIAGEM'
    | 'EM_ABERTO'
    | 'CONCLUIDO';

export interface Categoria {
  id: number;
  codigoArea: string;
  nomeArea: string;
  codigoTipo: string;
  nomeTipo: string;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  cpf: string;
  endereco: string | null;
  tipoUsuario: string;
}

export interface CadastroRequest {
  nome: string;
  email: string;
  cpf: string;
  endereco?: string;
  senha: string;
}

export interface LoginRequest {
  login: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  tipo: 'Bearer';
  expiraEm: string;
  usuario: Usuario;
}

export interface ReclamacaoRequest {
  categoriaId: number;
  descricao: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
  referencia?: string;
  latitude?: number;
  longitude?: number;
}

export interface Protocolo {
  id: number;
  codigo: string;
  status: StatusProtocolo;
  criadoEm: string;
  reclamacaoId: number;
  nomeSolicitante: string;
  categoria: string;
  tipoProblema: string;
  descricao: string;
  endereco: string;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  referencia: string | null;
  latitude: number | null;
  longitude: number | null;
}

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

export interface ErroApiBody {
  erro: string;
  detalhes?: {
    campo: string;
    mensagem: string;
  }[];
}