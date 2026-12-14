import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';

import { authApi } from '../api/auth';

import {
  tokenStorage,
  setUnauthorizedHandler
} from '../api/client';

import type { Usuario } from '../api/types';

interface AuthState {
  usuario: Usuario | null;
  carregando: boolean;
  sessaoExpirada: boolean;

  entrar: (
      login: string,
      senha: string
  ) => Promise<void>;

  entrarConvidado: () => Promise<void>;

  sair: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({
                               children
                             }: {
  children: ReactNode
}) {

  const [usuario, setUsuario] =
      useState<Usuario | null>(null);

  const [carregando, setCarregando] =
      useState(true);

  const [sessaoExpirada, setSessaoExpirada] =
      useState(false);

  const sair = useCallback(() => {

    tokenStorage.clear();

    setUsuario(null);

    setSessaoExpirada(false);

  }, []);

  useEffect(() => {

    setUnauthorizedHandler(() => {

      tokenStorage.clear();

      setUsuario(null);

      setSessaoExpirada(true);

    });

    return () => setUnauthorizedHandler(null);

  }, []);

  useEffect(() => {

    if (!tokenStorage.get()) {
      setCarregando(false);
      return;
    }

    authApi.me()
        .then(setUsuario)
        .catch(() => {
          tokenStorage.clear();
          setUsuario(null);
        })
        .finally(() => {
          setCarregando(false);
        });

  }, []);

  const entrar = useCallback(
      async (login: string, senha: string) => {

        const resposta = await authApi.login({
          login,
          senha
        });

        tokenStorage.set(resposta.token);

        setSessaoExpirada(false);

        setUsuario(resposta.usuario);

      },
      []
  );

  const entrarConvidado = useCallback(
      async () => {

        const resposta = await authApi.convidado();

        tokenStorage.set(resposta.token);

        setSessaoExpirada(false);

        setUsuario(resposta.usuario);

      },
      []
  );

  const value = useMemo(
      () => ({
        usuario,
        carregando,
        sessaoExpirada,
        entrar,
        entrarConvidado,
        sair
      }),
      [
        usuario,
        carregando,
        sessaoExpirada,
        entrar,
        entrarConvidado,
        sair
      ]
  );

  return (
      <AuthContext.Provider value={value}>
        {children}
      </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {

  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error(
        'useAuth deve ser usado dentro de <AuthProvider>.'
    );
  }

  return ctx;
}