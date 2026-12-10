/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_BACKEND_URL?: string;
  readonly VITE_MAPA_CENTRO?: string;
  readonly VITE_MAPA_ZOOM?: string;
  readonly VITE_MAPA_TILES_URL?: string;
  readonly VITE_MAPA_ATRIBUICAO?: string;
  readonly VITE_NOMINATIM_URL?: string;
  readonly VITE_VIACEP_URL?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }
