-- Migração 003 — endereço estruturado da reclamação (preenchido pelo CEP)
-- Aplicar em bancos que já existiam antes da versão 2.2. Idempotente: pode rodar mais de uma vez.
BEGIN;

ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS cep VARCHAR(8);
ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS logradouro VARCHAR(150);
ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS numero VARCHAR(20);
ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS complemento VARCHAR(100);
ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS bairro VARCHAR(100);
ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS cidade VARCHAR(100);
ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS uf VARCHAR(2);
ALTER TABLE reclamacoes ADD COLUMN IF NOT EXISTS referencia VARCHAR(150);

-- CEP só com 8 dígitos e UF com 2 letras maiúsculas (quando preenchidos).
ALTER TABLE reclamacoes DROP CONSTRAINT IF EXISTS ck_reclamacoes_cep;
ALTER TABLE reclamacoes ADD CONSTRAINT ck_reclamacoes_cep CHECK (cep IS NULL OR cep ~ '^[0-9]{8}$');
ALTER TABLE reclamacoes DROP CONSTRAINT IF EXISTS ck_reclamacoes_uf;
ALTER TABLE reclamacoes ADD CONSTRAINT ck_reclamacoes_uf CHECK (uf IS NULL OR uf ~ '^[A-Z]{2}$');

-- Para relatórios por bairro no futuro painel da prefeitura.
CREATE INDEX IF NOT EXISTS idx_reclamacoes_cidade_bairro ON reclamacoes(cidade, bairro);

COMMIT;
-- Reclamações antigas continuam válidas: ficam com essas colunas nulas e o texto em "endereco".
