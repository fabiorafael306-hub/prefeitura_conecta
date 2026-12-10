-- Migração 002 — localização exata da reclamação (Google Maps)
-- Aplicar em bancos que já existiam antes desta versão. Idempotente: pode rodar mais de uma vez.
BEGIN;

ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS latitude NUMERIC(9,6);
ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS longitude NUMERIC(9,6);

-- Ou as duas coordenadas são informadas (e válidas), ou nenhuma.
ALTER TABLE reclamacoes DROP CONSTRAINT IF EXISTS ck_reclamacoes_localizacao;
ALTER TABLE reclamacoes ADD CONSTRAINT ck_reclamacoes_localizacao CHECK (
 (latitude IS NULL AND longitude IS NULL) OR
 (latitude IS NOT NULL AND longitude IS NOT NULL
  AND latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
);

COMMIT;
-- Reclamações antigas continuam válidas, apenas sem localização (latitude/longitude nulas).
