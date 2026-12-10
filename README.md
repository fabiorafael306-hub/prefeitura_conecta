# Prefeitura Conecta — MVP do painel do cidadão

Plataforma inspirada nos serviços 156 das prefeituras. Este MVP cobre **somente o painel do cidadão**: cadastro, login, registro de reclamação com protocolo automático e acompanhamento em "Meus protocolos".

```
prefeitura-conecta/
├── backend/    Java 21 + Spring Boot 3.5.7 + Spring Security (JWT) + PostgreSQL
├── frontend/   React 18 + Vite 5 + TypeScript
├── database/   schema.sql (banco novo) e migracao-001-autenticacao.sql (banco existente)
└── docs/       ENDPOINTS.md (API com exemplos) e RELATORIO.md (alterações, testes, pendências)
```

## Requisitos
- JDK 21 e Maven 3.9+
- PostgreSQL 14+
- Node.js 18+ (testado com Node 22) e npm

## 1. Banco de dados

**Banco novo:**
```bash
psql -U postgres -c "CREATE DATABASE prefeitura_conecta;"
psql -U postgres -d prefeitura_conecta -f database/schema.sql
```

**Já tinha o banco de uma versão anterior?** Rode as migrações que faltam, em ordem (podem ser rodadas de novo sem problema):
```bash
psql -U postgres -d prefeitura_conecta -f database/migracao-001-autenticacao.sql   # senha do cidadão
psql -U postgres -d prefeitura_conecta -f database/migracao-002-localizacao.sql    # latitude/longitude da reclamação
psql -U postgres -d prefeitura_conecta -f database/migracao-003-endereco-cep.sql   # endereço por CEP (rua, número, bairro...)
psql -U postgres -d prefeitura_conecta -f database/migracao-004-anexos.sql         # fotos das ocorrências (tabela anexos)
```
No pgAdmin: Query Tool no banco `prefeitura_conecta` → abrir o arquivo → F5.
> Cidadãos cadastrados antes da migração ficam sem senha e não conseguem entrar. Em desenvolvimento, apague esses registros de teste e cadastre de novo pelo frontend.

## 2. Backend
```bash
cd backend
cp .env.example .env          # preencha DB_PASSWORD e JWT_SECRET
openssl rand -base64 48       # use a saída como JWT_SECRET
mvn spring-boot:run
```
**Fotos:** ficam na pasta definida por `UPLOADS_DIR` no `.env` (padrão: `C:\Users\<você>\prefeitura-conecta-uploads`), fora do projeto. A pasta é criada sozinha.

API em `http://localhost:8080`. O `.env` está no `.gitignore` — **não envie ao GitHub**.

Sem `JWT_SECRET` (mínimo 32 caracteres) a aplicação não sobe, de propósito, com uma mensagem explicando o motivo.

Testes automatizados (usam H2 em memória, não precisam do PostgreSQL):
```bash
mvn test
```

## 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Abra `http://localhost:5173`. Em desenvolvimento, o Vite encaminha `/api` para `http://127.0.0.1:8080` (configurável em `frontend/.env.local`, veja `.env.example`).

**Endereço e mapa:** o endereço é preenchido pelo CEP (ViaCEP) e o mapa usa OpenStreetMap. Os dois são gratuitos e não precisam de chave. Para o mapa abrir na sua cidade, coloque `VITE_MAPA_CENTRO=latitude,longitude` no `frontend/.env.local`. Detalhes em [docs/MAPA.md](docs/MAPA.md).

Outros comandos: `npm test` (testes unitários), `npm run build` (gera `dist/`).

## 4. Fluxo para testar manualmente
1. Acesse `/cadastro`, crie um cidadão (CPF precisa ter dígitos verificadores válidos).
2. Você entra automaticamente e cai em **Nova reclamação**: escolha área e tipo (vêm de `GET /api/catalogo/categorias`), descreva e digite o **CEP**: rua, bairro, cidade e UF são preenchidos sozinhos; complete o número. Opcionalmente, clique em **Marcar no mapa** (ele abre na rua informada) para indicar o ponto exato e, em **Anexar fotografias**, escolha até 5 fotos (JPG/PNG, até 5 MB).
3. O protocolo gerado aparece na tela, com status **Em análise**.
4. Em **Meus protocolos**, veja a lista, filtre por status, busque pelo número e abra os detalhes (as fotos aparecem no detalhe; clique para ampliar).
5. Crie um segundo cidadão em outra janela anônima e confirme que ele não vê os protocolos do primeiro.
6. Confira no banco: `SELECT * FROM protocolos;`, `SELECT id, cep, logradouro, numero, bairro, cidade, uf, latitude, longitude FROM reclamacoes;` e `SELECT id, nome, senha_hash FROM usuarios;` (a senha aparece só como hash `$2a$...`).

**Se a tela ficar só carregando:** veja se não sobrou um Vite antigo preso na porta 5173 (`netstat -ano | findstr :5173` → `taskkill /PID <número> /F`). Agora o frontend desiste após 20 segundos e mostra uma mensagem, em vez de girar para sempre.

Detalhes da API: [docs/ENDPOINTS.md](docs/ENDPOINTS.md). O que mudou e o que falta: [docs/RELATORIO.md](docs/RELATORIO.md).
\n\n## Módulo administrativo (backend)\n\nConsulte [docs/ADMIN_API.md](docs/ADMIN_API.md) para endpoints, filtros, dashboard e criação controlada do primeiro administrador.\n
Painel administrativo: veja [docs/ADMIN_FRONTEND.md](docs/ADMIN_FRONTEND.md).
