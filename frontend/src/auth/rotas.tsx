import {
  Navigate,
  Outlet,
  useLocation
} from 'react-router-dom';

import { useAuth } from './AuthContext';

import { Carregando } from '../components/Carregando';

export function RotaProtegida() {

  const { usuario, carregando } = useAuth();

  const location = useLocation();

  if (carregando) {
    return (
        <Carregando texto="Verificando sua sessão…" />
    );
  }

  if (!usuario) {
    return (
        <Navigate
            to="/entrar"
            replace
            state={{ de: location.pathname }}
        />
    );
  }

  return <Outlet />;
}

export function RotaPublica() {

  const { usuario, carregando } = useAuth();

  if (carregando) {
    return <Carregando texto="Carregando…" />;
  }

  if (usuario) {
    return (
        <Navigate
            to={
              usuario.tipoUsuario === 'ADMIN'
                  ? '/admin'
                  : '/painel'
            }
            replace
        />
    );
  }

  return <Outlet />;
}

export function RotaAdmin() {

  const { usuario } = useAuth();

  return usuario?.tipoUsuario === 'ADMIN'
      ? <Outlet />
      : <Navigate to="/meus-protocolos" replace />;
}

export function RotaCidadao() {

  const { usuario, carregando } = useAuth();

  if (carregando) {
    return <Carregando />;
  }

  if (!usuario) {
    return <Navigate to="/entrar" replace />;
  }

  if (
      usuario.tipoUsuario !== 'CIDADAO' &&
      usuario.tipoUsuario !== 'ADMIN'
  ) {
    return <Navigate to="/painel" replace />;
  }

  return <Outlet />;
}