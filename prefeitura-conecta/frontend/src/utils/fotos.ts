/**
 * Regras das fotos no navegador (para avisar o cidadão ANTES de enviar).
 * O backend valida tudo de novo, inclusive o conteúdo real do arquivo: estas regras são só de usabilidade.
 */
export const MAX_FOTOS = 5;
export const MAX_BYTES_FOTO = 5 * 1024 * 1024;
export const EXTENSOES_FOTO = ['jpg', 'jpeg', 'png'];
export const TIPOS_FOTO = ['image/jpeg', 'image/png'];
/** Valor do atributo accept do <input type="file">. */
export const ACCEPT_FOTOS = 'image/jpeg,image/png,.jpg,.jpeg,.png';

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

const extensao = (nome: string) => (nome.includes('.') ? nome.split('.').pop()!.toLowerCase() : '');

export interface ResultadoValidacao {
  aceitas: File[];
  erros: string[];
}

/**
 * Filtra os arquivos escolhidos: formato (JPG/JPEG/PNG), tamanho (até 5 MB), repetidos e limite total de 5.
 * @param jaSelecionadas fotos que já estão na lista (contam para o limite e para detectar repetidas)
 */
export function validarFotos(novas: File[], jaSelecionadas: File[]): ResultadoValidacao {
  const aceitas: File[] = [];
  const erros: string[] = [];
  const chave = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;
  const existentes = new Set(jaSelecionadas.map(chave));
  const foraDoLimite: string[] = [];

  for (const f of novas) {
    const formatoOk = EXTENSOES_FOTO.includes(extensao(f.name)) && (f.type === '' || TIPOS_FOTO.includes(f.type));
    if (!formatoOk) { erros.push(`${f.name}: formato não aceito. Use JPG, JPEG ou PNG.`); continue; }
    if (f.size > MAX_BYTES_FOTO) { erros.push(`${f.name}: tem ${formatarTamanho(f.size)}. O limite é 5 MB por foto.`); continue; }
    if (f.size === 0) { erros.push(`${f.name}: o arquivo está vazio.`); continue; }
    if (existentes.has(chave(f))) { erros.push(`${f.name}: esta foto já foi selecionada.`); continue; }
    if (jaSelecionadas.length + aceitas.length >= MAX_FOTOS) { foraDoLimite.push(f.name); continue; }
    existentes.add(chave(f));
    aceitas.push(f);
  }
  if (foraDoLimite.length) {
    erros.push(`Limite de ${MAX_FOTOS} fotos por reclamação. Não foram adicionadas: ${foraDoLimite.join(', ')}.`);
  }
  return { aceitas, erros };
}
