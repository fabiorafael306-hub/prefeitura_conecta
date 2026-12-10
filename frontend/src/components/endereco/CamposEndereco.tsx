import { useEffect, useRef, useState } from 'react';
import { buscarCep } from '../../api/cep';
import { config } from '../../config';
import { formatarCep, somenteDigitos, UFS } from '../../utils/format';
import { CampoSelecao, CampoTexto } from '../Campo';

/** Endereço da ocorrência, como está no formulário (mesmos nomes de campo do backend). */
export interface EnderecoForm {
  cep: string; logradouro: string; numero: string; complemento: string;
  bairro: string; cidade: string; uf: string; referencia: string;
}
export const ENDERECO_VAZIO: EnderecoForm = {
  cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '', referencia: '',
};
export type CampoEndereco = keyof EnderecoForm;
const SEM_NUMERO = 'S/N';

type EstadoCep = 'inicial' | 'buscando' | 'encontrado' | 'erro';

interface Props {
  valor: EnderecoForm;
  onChange: (e: EnderecoForm) => void;
  erros: Partial<Record<CampoEndereco, string>>;
  onLimparErro: (campo: CampoEndereco) => void;
}

/**
 * Campos de endereço com preenchimento pelo CEP: ao completar os 8 dígitos, busca no ViaCEP e preenche
 * rua, bairro, cidade e UF. Todos os campos continuam editáveis (a base de CEPs pode estar desatualizada).
 */
export function CamposEndereco({ valor, onChange, erros, onLimparErro }: Props) {
  const [estadoCep, setEstadoCep] = useState<EstadoCep>('inicial');
  const [mensagemCep, setMensagemCep] = useState<string | null>(null);
  const refNumero = useRef<HTMLInputElement>(null);
  const refLogradouro = useRef<HTMLInputElement>(null);
  // Valor mais recente, para a resposta do CEP não apagar o que foi digitado enquanto a busca acontecia.
  const valorRef = useRef(valor);
  valorRef.current = valor;

  const cepDigitos = somenteDigitos(valor.cep);

  useEffect(() => {
    if (cepDigitos.length !== 8) { setEstadoCep('inicial'); setMensagemCep(null); return; }
    const ctrl = new AbortController();
    setEstadoCep('buscando'); setMensagemCep(null);
    buscarCep(cepDigitos, ctrl.signal)
      .then((r) => {
        const atual = valorRef.current;
        onChange({ ...atual, logradouro: r.logradouro, bairro: r.bairro, cidade: r.cidade, uf: r.uf });
        (['logradouro', 'bairro', 'cidade', 'uf'] as const).forEach(onLimparErro);
        setEstadoCep('encontrado');
        if (r.logradouro) {
          setMensagemCep(null);
          setTimeout(() => refNumero.current?.focus(), 0);
        } else {
          // CEP geral de cidade pequena: vem só cidade/UF.
          setMensagemCep('Este CEP vale para a cidade toda. Digite o nome da rua e o bairro.');
          setTimeout(() => refLogradouro.current?.focus(), 0);
        }
      })
      .catch((e: Error) => {
        if (ctrl.signal.aborted) return;
        setEstadoCep('erro');
        setMensagemCep(e.message); // CEP não encontrado ou serviço indisponível: libera o preenchimento manual
      });
    return () => ctrl.abort();
    // Só busca quando o CEP muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cepDigitos]);

  const mudar = (campo: CampoEndereco) => (e: { target: { value: string } }) => {
    const v = campo === 'cep' ? formatarCep(e.target.value) : e.target.value;
    onChange({ ...valor, [campo]: v });
    if (erros[campo]) onLimparErro(campo);
  };

  const semNumero = valor.numero === SEM_NUMERO;

  return (
    <fieldset className="endereco">
      <legend>Endereço da ocorrência</legend>

      <div className="endereco-cep">
        <CampoTexto rotulo="CEP" value={valor.cep} onChange={mudar('cep')} erro={erros.cep}
          inputMode="numeric" autoComplete="off" placeholder="00000-000" maxLength={9} required
          ajuda={estadoCep === 'buscando' ? 'Buscando endereço…' : undefined} />
        <a className="endereco-sem-cep" href={config.buscaCepCorreiosUrl} target="_blank" rel="noopener noreferrer">Não sei o CEP</a>
      </div>
      {mensagemCep && (
        <p className={estadoCep === 'erro' ? 'endereco-aviso endereco-aviso-erro' : 'endereco-aviso'} role="status">{mensagemCep}</p>
      )}

      <div className="endereco-linha endereco-linha-rua">
        <CampoTexto ref={refLogradouro} rotulo="Rua" value={valor.logradouro} onChange={mudar('logradouro')} erro={erros.logradouro}
          maxLength={150} autoComplete="off" required />
        <div className="endereco-numero">
          <CampoTexto ref={refNumero} rotulo="Número" value={semNumero ? '' : valor.numero} onChange={mudar('numero')}
            erro={erros.numero} maxLength={20} inputMode="numeric" autoComplete="off" disabled={semNumero} required />
          <label className="caixa">
            <input type="checkbox" checked={semNumero}
              onChange={(e) => { onChange({ ...valor, numero: e.target.checked ? SEM_NUMERO : '' }); onLimparErro('numero'); }} />
            Sem número
          </label>
        </div>
      </div>

      <div className="endereco-linha">
        <CampoTexto rotulo="Complemento" opcional value={valor.complemento} onChange={mudar('complemento')} erro={erros.complemento}
          maxLength={100} placeholder="Ex.: em frente ao nº 120" autoComplete="off" />
        <CampoTexto rotulo="Bairro" value={valor.bairro} onChange={mudar('bairro')} erro={erros.bairro} maxLength={100} autoComplete="off" required />
      </div>

      <div className="endereco-linha endereco-linha-cidade">
        <CampoTexto rotulo="Cidade" value={valor.cidade} onChange={mudar('cidade')} erro={erros.cidade} maxLength={100} autoComplete="off" required />
        <CampoSelecao rotulo="UF" value={valor.uf} onChange={mudar('uf')} erro={erros.uf} required>
          <option value="">--</option>
          {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
        </CampoSelecao>
      </div>

      <CampoTexto rotulo="Ponto de referência" opcional value={valor.referencia} onChange={mudar('referencia')} erro={erros.referencia}
        maxLength={150} placeholder="Ex.: perto da padaria, ao lado do ponto de ônibus" autoComplete="off" />
    </fieldset>
  );
}

/** Validação de preenchimento (UX). Regras de formato definitivas ficam no backend. */
export function validarEndereco(e: EnderecoForm): Partial<Record<CampoEndereco, string>> {
  const erros: Partial<Record<CampoEndereco, string>> = {};
  if (somenteDigitos(e.cep).length !== 8) erros.cep = 'O CEP tem 8 números.';
  if (!e.logradouro.trim()) erros.logradouro = 'Informe a rua.';
  if (!e.numero.trim()) erros.numero = 'Informe o número ou marque "Sem número".';
  if (!e.bairro.trim()) erros.bairro = 'Informe o bairro.';
  if (!e.cidade.trim()) erros.cidade = 'Informe a cidade.';
  if (!e.uf) erros.uf = 'Escolha a UF.';
  return erros;
}
