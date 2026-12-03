import { describe, expect, it } from 'vitest';
import { formatarTamanho, MAX_BYTES_FOTO, validarFotos } from './fotos';

const arquivo = (nome: string, tamanho: number, tipo: string, modificado = 1) =>
  new File([new Uint8Array(tamanho)], nome, { type: tipo, lastModified: modificado });

describe('validarFotos', () => {
  it('aceita JPG, JPEG e PNG (extensão em qualquer caixa)', () => {
    const r = validarFotos([arquivo('a.jpg', 10, 'image/jpeg'), arquivo('b.JPEG', 10, 'image/jpeg'), arquivo('c.png', 10, 'image/png')], []);
    expect(r.aceitas.map((f) => f.name)).toEqual(['a.jpg', 'b.JPEG', 'c.png']);
    expect(r.erros).toEqual([]);
  });
  it('recusa outros formatos, mesmo se o nome terminar em .jpg com tipo diferente', () => {
    const r = validarFotos([arquivo('a.gif', 10, 'image/gif'), arquivo('b.heic', 10, ''), arquivo('c.jpg', 10, 'application/pdf')], []);
    expect(r.aceitas).toEqual([]);
    expect(r.erros).toHaveLength(3);
    expect(r.erros[0]).toMatch(/a\.gif: formato não aceito/);
  });
  it('recusa acima de 5 MB e arquivo vazio', () => {
    const r = validarFotos([arquivo('grande.jpg', MAX_BYTES_FOTO + 1, 'image/jpeg'), arquivo('vazio.png', 0, 'image/png'),
      arquivo('limite.jpg', MAX_BYTES_FOTO, 'image/jpeg')], []);
    expect(r.aceitas.map((f) => f.name)).toEqual(['limite.jpg']);
    expect(r.erros[0]).toMatch(/grande\.jpg: tem 5,0 MB\. O limite é 5 MB/);
    expect(r.erros[1]).toMatch(/vazio/);
  });
  it('respeita o limite de 5 contando as já selecionadas e avisa quais ficaram de fora', () => {
    const ja = [1, 2, 3].map((i) => arquivo(`ja${i}.jpg`, 10, 'image/jpeg', i));
    const novas = [4, 5, 6].map((i) => arquivo(`nova${i}.jpg`, 10, 'image/jpeg', i));
    const r = validarFotos(novas, ja);
    expect(r.aceitas.map((f) => f.name)).toEqual(['nova4.jpg', 'nova5.jpg']);
    expect(r.erros).toEqual(['Limite de 5 fotos por reclamação. Não foram adicionadas: nova6.jpg.']);
  });
  it('ignora a mesma foto escolhida duas vezes', () => {
    const f = arquivo('a.jpg', 10, 'image/jpeg', 7);
    const r = validarFotos([arquivo('a.jpg', 10, 'image/jpeg', 7)], [f]);
    expect(r.aceitas).toEqual([]);
    expect(r.erros[0]).toMatch(/já foi selecionada/);
  });
});

describe('formatarTamanho', () => {
  it('formata em B, KB e MB', () => {
    expect(formatarTamanho(500)).toBe('500 B');
    expect(formatarTamanho(2048)).toBe('2 KB');
    expect(formatarTamanho(3.5 * 1024 * 1024)).toBe('3,5 MB');
  });
});
