import { request } from './client';

import type {
  CadastroRequest,
  LoginRequest,
  LoginResponse,
  Usuario
} from './types';

export const authApi = {

  cadastrar: (dados: CadastroRequest) =>
      request<Usuario>('/api/usuarios', {
        method: 'POST',
        body: dados,
        publica: true
      }),

  login: (dados: LoginRequest) =>
      request<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: dados,
        publica: true
      }),

  convidado: () =>
      request<LoginResponse>('/api/auth/convidado', {
        method: 'POST',
        publica: true
      }),

  me: () =>
      request<Usuario>('/api/auth/me'),

};