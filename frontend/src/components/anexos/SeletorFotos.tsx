import { useId, useRef, useState, type ChangeEvent } from 'react';
import { Aviso } from '../Aviso';
import { Carregando } from '../Carregando';
import { ACCEPT_FOTOS, formatarTamanho, MAX_FOTOS, validarFotos } from '../../utils/fotos';

/** Foto escolhida no aparelho, com a URL local da miniatura (URL.createObjectURL). */
export interface FotoSelecionada {
  id: number;
  arquivo: File;
  url: string;
}

let proximoId = 1;

/** Cria as miniaturas. Quem cria é responsável por liberar as URLs com liberarFotos(). */
export function criarFotos(arquivos: File[]): FotoSelecionada[] {
  return arquivos.map((arquivo) => ({ id: proximoId++, arquivo, url: URL.createObjectURL(arquivo) }));
}
export function liberarFotos(fotos: FotoSelecionada[]) {
  fotos.forEach((f) => URL.revokeObjectURL(f.url));
}

interface Props {
  fotos: FotoSelecionada[];
  onChange: (fotos: FotoSelecionada[]) => void;
  /** Durante o envio, a seleção fica bloqueada e aparece o indicador de carregamento. */
  enviando?: boolean;
  /** Erro devolvido pelo servidor no envio (ex.: arquivo recusado pela validação do backend). */
  erroServidor?: string | null;
}

/** Seção "Anexar fotografias": seleção múltipla, validação, miniaturas, nomes e remoção individual. */
export function SeletorFotos({ fotos, onChange, enviando = false, erroServidor }: Props) {
  const idInput = useId();
  const idAjuda = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [erros, setErros] = useState<string[]>([]);
  const cheio = fotos.length >= MAX_FOTOS;

  function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const escolhidos = Array.from(e.target.files ?? []);
    e.target.value = ''; // permite escolher de novo o mesmo arquivo depois de removê-lo
    if (!escolhidos.length) return;
    const { aceitas, erros: novosErros } = validarFotos(escolhidos, fotos.map((f) => f.arquivo));
    setErros(novosErros);
    if (aceitas.length) onChange([...fotos, ...criarFotos(aceitas)]);
  }

  function remover(foto: FotoSelecionada) {
    URL.revokeObjectURL(foto.url);
    onChange(fotos.filter((f) => f.id !== foto.id));
    setErros([]);
    inputRef.current?.focus();
  }

  return (
    <fieldset className="fotos" aria-busy={enviando}>
      <legend>Anexar fotografias <span className="campo-opcional">(opcional)</span></legend>
      <p className="campo-ajuda" id={idAjuda}>
        Até {MAX_FOTOS} fotos, nos formatos JPG, JPEG ou PNG, com no máximo 5 MB cada.
      </p>

      <div className="fotos-acoes">
        <input ref={inputRef} id={idInput} type="file" className="fotos-input" accept={ACCEPT_FOTOS} multiple
          onChange={aoEscolher} disabled={cheio || enviando} aria-describedby={idAjuda} />
        <label htmlFor={idInput} className={`botao-secundario fotos-botao${cheio || enviando ? ' fotos-botao-desativado' : ''}`}>
          {fotos.length ? 'Adicionar mais fotos' : 'Escolher fotos'}
        </label>
        <span className="fotos-contador" aria-live="polite">
          {fotos.length} de {MAX_FOTOS} {fotos.length === 1 ? 'foto selecionada' : 'fotos selecionadas'}
        </span>
      </div>

      {erros.length > 0 && (
        <Aviso tipo="erro">
          {erros.length === 1 ? erros[0] : (
            <>Algumas fotos não foram adicionadas:<ul className="fotos-erros">{erros.map((m) => <li key={m}>{m}</li>)}</ul></>
          )}
        </Aviso>
      )}
      {erroServidor && <Aviso tipo="erro">{erroServidor}</Aviso>}

      {fotos.length > 0 && (
        <ul className="fotos-lista">
          {fotos.map((f) => (
            <li key={f.id} className="foto-item">
              <Miniatura foto={f} />
              <div className="foto-info">
                <span className="foto-nome" title={f.arquivo.name}>{f.arquivo.name}</span>
                <span className="foto-tamanho">{formatarTamanho(f.arquivo.size)}</span>
              </div>
              <button type="button" className="link-botao foto-remover" onClick={() => remover(f)} disabled={enviando}
                aria-label={`Remover ${f.arquivo.name}`}>
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}

      {enviando && <Carregando texto={`Enviando ${fotos.length === 1 ? 'a foto' : `${fotos.length} fotos`}…`} />}
    </fieldset>
  );
}

/** Miniatura com aviso quando o navegador não consegue exibir o arquivo (ex.: imagem corrompida). */
function Miniatura({ foto }: { foto: FotoSelecionada }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return <span className="foto-miniatura foto-sem-previa">Prévia indisponível</span>;
  return <img src={foto.url} alt={`Pré-visualização de ${foto.arquivo.name}`} className="foto-miniatura" onError={() => setFalhou(true)} />;
}
