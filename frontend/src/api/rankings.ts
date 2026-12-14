import { request } from './client';

export interface ItemRanking {

    nome: string;

    quantidade: number;

}

export interface RankingAdmin {

    categorias: ItemRanking[];

    bairros: ItemRanking[];

}

export const rankingsApi = {

    listar: (signal?: AbortSignal) =>

        request<RankingAdmin>(
            '/api/admin/rankings',
            { signal }
        ),

};