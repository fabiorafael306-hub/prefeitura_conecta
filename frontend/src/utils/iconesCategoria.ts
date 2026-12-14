const ICONES_AREA: Readonly<Record<string, string>> = {
    INFRAESTRUTURA: 'fa-road',
    ILUMINACAO: 'fa-lightbulb',
    LIMPEZA_URBANA: 'fa-trash',
    MEIO_AMBIENTE: 'fa-tree',
};

const ICONES_TIPO: Readonly<Record<string, string>> = {
    BURACO_NA_RUA: 'fa-road',
    CALCADA_DANIFICADA: 'fa-person-walking',
    ASFALTO_DANIFICADO: 'fa-road',
    BUEIRO_DANIFICADO: 'fa-road',
    POSTE_APAGADO: 'fa-lightbulb',
    LAMPADA_QUEBRADA: 'fa-lightbulb',
    DESCARTE_IRREGULAR: 'fa-trash',
    COLETA_NAO_REALIZADA: 'fa-truck',
    ARVORE_COM_RISCO: 'fa-tree',
    PODA_NECESSARIA: 'fa-leaf',
};

const ICONE_PADRAO = 'fa-file-lines';

export function iconeCategoria(
    codigoArea?: string | null,
    codigoTipo?: string | null
): string {
    const area = codigoArea ?? '';
    const tipo = codigoTipo ?? '';

    const icone =
        ICONES_TIPO[tipo] ??
        ICONES_AREA[area] ??
        ICONE_PADRAO;

    return `fa-solid ${icone}`;
}