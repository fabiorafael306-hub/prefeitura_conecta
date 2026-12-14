import { useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext';

import {
    ORDEM_STATUS,
    STATUS_INFO
} from '../utils/format';

export function PainelConvidado({
                                    painel = false
                                }: {
    painel?: boolean
}) {

    const { sair } = useAuth();

    const navigate = useNavigate();

    function criarConta() {

        sair();

        navigate('/cadastro', {
            replace: true
        });

    }

    return (

        <section className="painel-convidado">

            <div className="convidado-cabecalho">

                <div>

                    <h1 className="page-heading">

                        {painel
                            ? 'Olá, Convidado.'
                            : 'Meus Protocolos'}

                    </h1>

                    <p className="page-date">

                        {new Date().toLocaleDateString(
                            'pt-BR',
                            { dateStyle: 'long' }
                        )}

                    </p>

                </div>

                <span className="convidado-selo">

          <i className="fa-solid fa-user" />

          Modo convidado

        </span>

            </div>

            <div className="convidado-aviso">

                <i
                    className="fa-solid fa-circle-info"
                    aria-hidden="true"
                />

                <div>

                    <strong>Acesso demonstrativo</strong>

                    <p>

                        Você está navegando como convidado.
                        Crie uma conta para registrar solicitações
                        e acompanhar seus protocolos.

                    </p>

                </div>

            </div>

            <div className="status-filter-grid">

                {ORDEM_STATUS.map(status => (

                    <div
                        key={status}
                        className={`status-filter-card ${STATUS_INFO[status].classe}`}
                    >

                        <div className="status-card-top">

              <span className="status-dot-label">

                <span className="status-dot" />

                Status

              </span>

                            <span className="status-card-count">

                0

              </span>

                        </div>

                        <div className="status-card-title">

                            {STATUS_INFO[status].rotulo}

                        </div>

                    </div>

                ))}

            </div>

            <div className="card convidado-protocolos">

                <h2 className="section-card-title">

                    {painel
                        ? 'Solicitações em andamento'
                        : 'Seus protocolos'}

                </h2>

                <div className="convidado-estado-vazio">

                    <i
                        className="fa-solid fa-folder-open"
                        aria-hidden="true"
                    />

                    <h3>Nenhum protocolo encontrado</h3>

                    <p>

                        Convidados não podem registrar solicitações.
                        Cadastre-se para utilizar todos os recursos
                        da plataforma.

                    </p>

                    <button
                        type="button"
                        className="botao"
                        onClick={criarConta}
                    >

                        Criar minha conta

                    </button>

                </div>

            </div>

        </section>

    );
}