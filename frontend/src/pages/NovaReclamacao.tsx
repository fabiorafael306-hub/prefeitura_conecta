import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { agruparPorArea, catalogoApi } from '../api/catalogo';
import { ApiError } from '../api/client';
import { protocolosApi } from '../api/protocolos';
import type { Anexo, Categoria, Protocolo } from '../api/types';
import { anexosApi } from '../api/anexos';
import { liberarFotos, SeletorFotos, type FotoSelecionada } from '../components/anexos/SeletorFotos';
import { CampoAreaTexto, CampoSelecao } from '../components/Campo';
import { Aviso } from '../components/Aviso';
import { Carregando } from '../components/Carregando';
import { ReciboProtocolo } from '../components/ReciboProtocolo';
import { SeletorLocalizacao } from '../components/mapa/SeletorLocalizacao';
import {
  CamposEndereco, ENDERECO_VAZIO, validarEndereco, type CampoEndereco, type EnderecoForm,
} from '../components/endereco/CamposEndereco';
import { buscarCoordenadasPorEndereco } from '../api/geocodificacao';
import { somenteDigitos } from '../utils/format';
import type { Coordenadas } from '../utils/geo';

const MAX_DESCRICAO = 5000;
type Campos = 'area' | 'categoriaId' | 'descricao' | CampoEndereco | 'latitude' | 'longitude';
/** Espera o endereço parar de mudar antes de procurar a rua no mapa (respeita o limite do Nominatim). */
const ESPERA_MAPA_MS = 900;

function ModalReclamacao({
                           children,
                         }: {
  children: ReactNode;
}) {
  return createPortal(
      <section className="reclamacao-overlay">
        <div
            className="reclamacao-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Reclamação"
        >
          {children}
        </div>
      </section>,
      document.body
  );
}


export function NovaReclamacao() {
  const [categorias, setCategorias] = useState<Categoria[] | null>(null);
  const [erroCatalogo, setErroCatalogo] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const [area, setArea] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [descricao, setDescricao] = useState('');
  const [endereco, setEndereco] = useState<EnderecoForm>(ENDERECO_VAZIO);
  const [localizacao, setLocalizacao] = useState<Coordenadas | null>(null);
  const [centroSugerido, setCentroSugerido] = useState<Coordenadas | null>(null);
  const [erros, setErros] = useState<Partial<Record<Campos, string>>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  /** null = parado; 'registrando' = criando a reclamação; 'fotos' = enviando as fotos. */
  const [fase, setFase] = useState<null | 'registrando' | 'fotos'>(null);
  const enviando = fase !== null;
  const [protocolo, setProtocolo] = useState<Protocolo | null>(null);
  const [fotos, setFotos] = useState<FotoSelecionada[]>([]);
  const [anexosEnviados, setAnexosEnviados] = useState<Anexo[] | null>(null);
  const [erroFotos, setErroFotos] = useState<string | null>(null);
  // Libera as miniaturas (URLs locais) ao sair da tela.
  const fotosRef = useRef(fotos);
  fotosRef.current = fotos;
  useEffect(() => () => liberarFotos(fotosRef.current), []);
  const tituloResultado = useRef<HTMLHeadingElement>(null);

  // Catálogo carregado do backend sempre que a tela abre (nada fixo no frontend).
  useEffect(() => {
    const ctrl = new AbortController();
    setErroCatalogo(null); setCategorias(null);
    catalogoApi.listar(ctrl.signal)
      .then(setCategorias)
      .catch((e) => { if (e.name !== 'AbortError') setErroCatalogo(e instanceof ApiError ? e.message : 'Não foi possível carregar as opções.'); });
    return () => ctrl.abort();
  }, [tentativa]);

  const areas = useMemo(() => agruparPorArea(categorias ?? []), [categorias]);
  const tiposDaArea = areas.find((a) => a.codigoArea === area)?.tipos ?? [];

  useEffect(() => { if (protocolo) tituloResultado.current?.focus(); }, [protocolo]);

  // Com rua + cidade + UF preenchidas (pelo CEP ou à mão), procura a rua para o mapa abrir no lugar certo.
  const chaveRua = endereco.logradouro.trim() && endereco.cidade.trim() && endereco.uf
    ? `${endereco.logradouro.trim()}|${endereco.numero.trim()}|${endereco.cidade.trim()}|${endereco.uf}` : '';
  useEffect(() => {
    if (!chaveRua) { setCentroSugerido(null); return; }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      buscarCoordenadasPorEndereco(
        { logradouro: endereco.logradouro.trim(), numero: endereco.numero, cidade: endereco.cidade.trim(), uf: endereco.uf },
        ctrl.signal,
      ).then((c) => { if (c) setCentroSugerido(c); }).catch(() => { /* cancelado */ });
    }, ESPERA_MAPA_MS);
    return () => { clearTimeout(t); ctrl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveRua]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErroGeral(null);
    const locais: Partial<Record<Campos, string>> = {};
    if (!area) locais.area = 'Escolha a área.';
    if (!categoriaId) locais.categoriaId = 'Escolha o tipo de problema.';
    if (!descricao.trim()) locais.descricao = 'Descreva o problema.';
    Object.assign(locais, validarEndereco(endereco));
    setErros(locais);
    if (Object.keys(locais).length) return;

    setFase('registrando');
    let p: Protocolo;
    try {
      p = await protocolosApi.registrarReclamacao({
        categoriaId: Number(categoriaId), descricao: descricao.trim(),
        cep: somenteDigitos(endereco.cep), logradouro: endereco.logradouro.trim(), numero: endereco.numero.trim(),
        complemento: endereco.complemento.trim() || undefined, bairro: endereco.bairro.trim(),
        cidade: endereco.cidade.trim(), uf: endereco.uf, referencia: endereco.referencia.trim() || undefined,
        ...(localizacao ? { latitude: localizacao.latitude, longitude: localizacao.longitude } : {}),
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErros(err.campos as Partial<Record<Campos, string>>);
        setErroGeral(err.message);
      } else setErroGeral('Não foi possível registrar a reclamação.');
      setFase(null);
      return;
    }
    // A reclamação já está registrada. As fotos vão em seguida; se falharem, o protocolo não se perde
    // e o cidadão pode tentar enviar as fotos de novo na tela do protocolo.
    if (fotos.length) await enviarFotos(p.reclamacaoId);
    setFase(null);
    setProtocolo(p);
  }

  async function enviarFotos(reclamacaoId: number) {
    setFase('fotos'); setErroFotos(null);
    try {
      setAnexosEnviados(await anexosApi.enviar(reclamacaoId, fotos.map((f) => f.arquivo)));
    } catch (err) {
      setErroFotos(err instanceof ApiError ? err.message : 'Não foi possível enviar as fotos.');
    } finally {
      setFase(null);
    }
  }

  function novaReclamacao() {
    liberarFotos(fotos); setFotos([]); setAnexosEnviados(null); setErroFotos(null);
    setProtocolo(null); setArea(''); setCategoriaId(''); setDescricao(''); setEndereco(ENDERECO_VAZIO); setLocalizacao(null); setCentroSugerido(null); setErros({});
  }

  if (protocolo) {
    return (
        <ModalReclamacao>
          <div className="modal-header-flex">
            <span className="modal-kicker">Prefeitura Conecta</span>
            <Link to="/painel" className="modal-close-btn" aria-label="Fechar">
              <i className="fa-solid fa-xmark"/>
            </Link>
          </div>

          <h1 ref={tituloResultado} tabIndex={-1}>Reclamação registrada</h1>
        <p className="introducao">Guarde o número do protocolo para acompanhar o atendimento.</p>
        <ReciboProtocolo protocolo={protocolo} />
        {anexosEnviados && anexosEnviados.length > 0 && (
          <section className="fotos-enviadas" aria-label="Fotografias anexadas">
            <h2>Fotografias anexadas</h2>
            <ul className="galeria">
              {fotos.map((f) => (
                <li key={f.id}>
                  <img src={f.url} alt={f.arquivo.name} className="foto-miniatura galeria-estatica" />
                  <span className="foto-nome" title={f.arquivo.name}>{f.arquivo.name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {erroFotos && (
          <div className="fotos-falha">
            <Aviso tipo="erro">
              A reclamação foi registrada, mas as fotos não foram enviadas. Motivo: {erroFotos}
            </Aviso>
            <SeletorFotos fotos={fotos} onChange={setFotos} enviando={fase === 'fotos'} />
            <div className="acoes">
              <button type="button" className="botao" disabled={!fotos.length || enviando}
                onClick={() => enviarFotos(protocolo.reclamacaoId)}>
                {fase === 'fotos' ? 'Enviando fotos…' : 'Tentar enviar as fotos novamente'}
              </button>
            </div>
          </div>
        )}
          <div className="acoes">
            <Link to={`/meus-protocolos/${protocolo.id}`} className="botao">Acompanhar este protocolo</Link>
            <button type="button" className="botao-secundario" onClick={novaReclamacao}>Registrar outra reclamação</button>
          </div>
        </ModalReclamacao>
    );
  }

  return (
      <ModalReclamacao>
        <div className="modal-header-flex">
          <span className="modal-kicker">Prefeitura Conecta</span>
          <Link to="/painel" className="modal-close-btn" aria-label="Fechar">
            <i className="fa-solid fa-xmark"/>
          </Link>
        </div>

        <h1>Nova reclamação</h1>
        <p className="introducao">Escolha o tipo de problema, descreva o que está acontecendo e informe o endereço pelo CEP.</p>

      {erroCatalogo && (
        <Aviso tipo="erro">
          {erroCatalogo}{' '}
          <button type="button" className="link-botao" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
        </Aviso>
      )}
      {!categorias && !erroCatalogo && <Carregando texto="Carregando tipos de problema…" />}
      {categorias && categorias.length === 0 && <Aviso>Nenhum tipo de problema está disponível no momento.</Aviso>}

      {categorias && categorias.length > 0 && (
        <form onSubmit={enviar} noValidate className="formulario">
          {erroGeral && <Aviso tipo="erro">{erroGeral}</Aviso>}
          <div className="grade-2">
            <CampoSelecao rotulo="Área" value={area} erro={erros.area} required
              onChange={(e) => { setArea(e.target.value); setCategoriaId(''); setErros((x) => ({ ...x, area: undefined })); }}>
              <option value="">Selecione</option>
              {areas.map((a) => <option key={a.codigoArea} value={a.codigoArea}>{a.nomeArea}</option>)}
            </CampoSelecao>
            <CampoSelecao rotulo="Tipo de problema" value={categoriaId} erro={erros.categoriaId} required disabled={!area}
              ajuda={!area ? 'Escolha a área primeiro.' : undefined}
              onChange={(e) => { setCategoriaId(e.target.value); setErros((x) => ({ ...x, categoriaId: undefined })); }}>
              <option value="">Selecione</option>
              {tiposDaArea.map((t) => <option key={t.id} value={t.id}>{t.nomeTipo}</option>)}
            </CampoSelecao>
          </div>
          <CampoAreaTexto rotulo="Descrição" value={descricao} erro={erros.descricao} rows={5} maxLength={MAX_DESCRICAO} required
            placeholder="Ex.: buraco grande perto da faixa de pedestres, já causou acidente com moto."
            ajuda={`${descricao.length} de ${MAX_DESCRICAO} caracteres`}
            onChange={(e) => { setDescricao(e.target.value); setErros((x) => ({ ...x, descricao: undefined })); }} />
          <CamposEndereco valor={endereco} onChange={setEndereco} erros={erros}
            onLimparErro={(c) => setErros((x) => ({ ...x, [c]: undefined }))} />
          <SeletorLocalizacao valor={localizacao} onChange={setLocalizacao} centroSugerido={centroSugerido} />
          <SeletorFotos fotos={fotos} onChange={setFotos} enviando={fase === 'fotos'} />
          {(erros.latitude || erros.longitude) && <p className="campo-erro">{erros.latitude ?? erros.longitude}</p>}
          <div className="acoes">
            <button type="submit" className="botao" disabled={enviando}>{fase === 'registrando' ? 'Registrando…' : fase === 'fotos' ? 'Enviando fotos…' : 'Registrar reclamação'}</button>
          </div>
        </form>
      )}
      </ModalReclamacao>
  );
}