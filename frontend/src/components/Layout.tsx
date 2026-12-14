import {
 NavLink,
 Outlet
} from 'react-router-dom';

import { useAuth } from '../auth/AuthContext';

export function Layout() {

 const { usuario, sair } = useAuth();

 const convidado =
     usuario?.tipoUsuario === 'CONVIDADO';

 return (

     <>

      <div className="app-layout">

       <aside
           className="sidebar"
           aria-label="Menu principal"
       >

        <NavLink
            to="/painel"
            className="sidebar-item"
        >

         <i className="fa-solid fa-house" />

         <span>Meu Painel</span>

        </NavLink>

        {convidado ? (

            <button
                type="button"
                className="sidebar-item sidebar-item-bloqueado"
                disabled
                title="Crie uma conta para registrar protocolos."
            >

             <i className="fa-solid fa-circle-plus" />

             <span>Novo Protocolo</span>

             <i className="fa-solid fa-lock" />

            </button>

        ) : (

            <NavLink
                to="/nova-reclamacao"
                className="sidebar-item"
            >

             <i className="fa-solid fa-circle-plus" />

             <span>Novo Protocolo</span>

            </NavLink>

        )}

        <NavLink
            to="/meus-protocolos"
            className="sidebar-item"
        >

         <i className="fa-solid fa-pen" />

         <span>Meus Protocolos</span>

        </NavLink>

        <div className="sidebar-divider" />

        {usuario ? (

            <button
                type="button"
                className="sidebar-item"
                onClick={sair}
            >

             <i className="fa-solid fa-right-from-bracket" />

             <span>Sair</span>

            </button>

        ) : (

            <>

             <NavLink
                 to="/entrar"
                 className="sidebar-item"
             >

              <i className="fa-solid fa-right-to-bracket" />

              <span>Entrar</span>

             </NavLink>

             <NavLink
                 to="/cadastro"
                 className="sidebar-item"
             >

              <i className="fa-solid fa-user-plus" />

              <span>Cadastrar</span>

             </NavLink>

            </>

        )}

        {usuario?.tipoUsuario === 'ADMIN' && (

            <>

             <div className="sidebar-divider" />

             <NavLink
                 to="/admin"
                 className="sidebar-item temp-server"
             >

              <i className="fa-solid fa-shield-halved" />

              <span>Servidor</span>

             </NavLink>

            </>

        )}

       </aside>

       <main className="main-content">

        <div className="inner-padded-view">

         <Outlet />

        </div>

       </main>

      </div>

      <footer className="app-footer">

       Projeto acadêmico de MVP para gestão
       de zeladoria urbana — 2026

      </footer>

     </>

 );
}