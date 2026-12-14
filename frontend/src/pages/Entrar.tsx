import { useState, type FormEvent } from 'react';

import {
  Link,
  useLocation,
  useNavigate
} from 'react-router-dom';

import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import { CampoTexto } from '../components/Campo';
import { Aviso } from '../components/Aviso';

export function Entrar() {

  const {
    entrar,
    entrarConvidado,
    sessaoExpirada
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const destino =
      (location.state as { de?: string } | null)?.de ?? '/';

  const recemCadastrado =
      (location.state as {
        cadastrado?: boolean
      } | null)?.cadastrado;

  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');

  const [erro, setErro] =
      useState<string | null>(null);

  const [enviando, setEnviando] =
      useState(false);

  const [enviandoConvidado, setEnviandoConvidado] =
      useState(false);

  const ocupado = enviando || enviandoConvidado;

  async function enviar(e: FormEvent) {

    e.preventDefault();

    if (ocupado) return;

    if (!login.trim() || !senha) {

      setErro(
          'Informe seu CPF ou e-mail e sua senha.'
      );

      return;
    }

    setErro(null);
    setEnviando(true);

    try {

      await entrar(login.trim(), senha);

      navigate(destino, { replace: true });

    } catch (err) {

      setErro(
          err instanceof ApiError
              ? err.message
              : 'Não foi possível entrar.'
      );

    } finally {

      setEnviando(false);

    }
  }

  async function acessarComoConvidado() {

    if (ocupado) return;

    setErro(null);
    setEnviandoConvidado(true);

    try {

      await entrarConvidado();

      navigate('/painel', {
        replace: true
      });

    } catch (err) {

      setErro(
          err instanceof ApiError
              ? err.message
              : 'Não foi possível iniciar a sessão de convidado.'
      );

    } finally {

      setEnviandoConvidado(false);

    }
  }

  return (

      <section className="auth-shell">

        <div className="auth-card">

        <span className="auth-header-badge">

          <i className="fa-solid fa-city" />

          {' Prefeitura Conecta • Conexão Cidade'}

        </span>

          <h1 className="auth-title">
            Entrar na plataforma
          </h1>

          <p className="auth-subtitle">
            Acompanhe suas solicitações e registre
            novos problemas na sua rua ou bairro.
          </p>

          {sessaoExpirada && (
              <Aviso>
                Sua sessão expirou.
                Entre novamente para continuar.
              </Aviso>
          )}

          {recemCadastrado && (
              <Aviso tipo="sucesso">
                Cadastro concluído.
                Entre com seu CPF ou e-mail e a senha
                que você criou.
              </Aviso>
          )}

          {erro && (
              <Aviso tipo="erro">
                {erro}
              </Aviso>
          )}

          <form onSubmit={enviar} noValidate>

            <CampoTexto
                rotulo="CPF ou e-mail"
                value={login}
                onChange={e => setLogin(e.target.value)}
                autoComplete="username"
                disabled={ocupado}
                required
                autoFocus
            />

            <CampoTexto
                rotulo="Senha"
                type="password"
                value={senha}
                onChange={e => setSenha(e.target.value)}
                autoComplete="current-password"
                disabled={ocupado}
                required
            />

            <button
                type="submit"
                className="btn btn-full btn-top-gap"
                disabled={ocupado}
            >

              {enviando ? 'Entrando…' : 'Entrar'}

            </button>

          </form>

          <div className="auth-convidado-divider">
            <span>ou</span>
          </div>

          <button
              type="button"
              className="auth-convidado-button"
              disabled={ocupado}
              onClick={() => void acessarComoConvidado()}
          >

            <svg
                viewBox="0 0 48 48"
                width="20"
                height="20"
                aria-hidden="true"
            >

              <path
                  fill="#4285F4"
                  d="M43.61 24.46c0-1.36-.12-2.66-.35-3.93H24v7.44h11a9.4 9.4 0 0 1-4.08 6.17v5.14h6.62c3.87-3.56 6.07-8.81 6.07-14.82z"
              />

              <path
                  fill="#34A853"
                  d="M24 44c5.51 0 10.13-1.83 13.5-4.72l-6.62-5.14c-1.83 1.23-4.17 1.96-6.88 1.96-5.32 0-9.83-3.59-11.44-8.42H5.74v5.3A20 20 0 0 0 24 44z"
              />

              <path
                  fill="#FBBC05"
                  d="M12.56 27.68a12 12 0 0 1 0-7.36v-5.3H5.74a20 20 0 0 0 0 17.96z"
              />

              <path
                  fill="#EA4335"
                  d="M24 11.9c3 0 5.69 1.03 7.81 3.05l5.86-5.86A19.25 19.25 0 0 0 24 4 20 20 0 0 0 5.74 15.02l6.82 5.3C14.17 15.49 18.68 11.9 24 11.9z"
              />

            </svg>

            <span>

            {enviandoConvidado
                ? 'Entrando…'
                : 'Entrar com Google (demonstração)'}

          </span>

          </button>

          <p className="auth-convidado-nota">
            Acesso demonstrativo como convidado,
            sem autenticação pelo Google.
          </p>

          <p className="auth-footer-link">

            Ainda não tem cadastro?{' '}

            <Link to="/cadastro">
              Criar cadastro
            </Link>

          </p>

        </div>

      </section>

  );
}