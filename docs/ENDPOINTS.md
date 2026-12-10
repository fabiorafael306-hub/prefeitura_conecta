# API — Prefeitura Conecta (painel do cidadão)

Base: `http://localhost:8080`. Todas as respostas são JSON.

**Autenticação:** endpoints marcados com 🔒 exigem o header
`Authorization: Bearer <token>`, obtido em `POST /api/auth/login`. O token expira em 60 minutos (configurável em `JWT_EXPIRACAO_MINUTOS`).

**Formato de erro (todos os endpoints):**
```json
{ "erro": "Mensagem para o usuário" }
```
Erros de validação (400) trazem também os campos:
```json
{ "erro": "Dados inválidos", "detalhes": [ { "campo": "cpf", "mensagem": "CPF inválido." } ] }
```

| Status | Quando |
|---|---|
| 400 | Campos inválidos, JSON malformado, parâmetro com tipo errado, categoria inexistente/inativa |
| 401 | Sem token, token inválido/expirado, login com credenciais erradas |
| 403 | Autenticado, mas sem permissão (ex.: listar protocolos de outro `usuarioId`) |
| 404 | Recurso não existe **ou pertence a outro cidadão** (não revela que existe) |
| 409 | CPF ou e-mail já cadastrado |
| 500 | Erro interno (detalhes só no log do servidor) |

---

## Catálogo

### `GET /api/catalogo/categorias` — público
Categorias ativas, ordenadas por área e tipo.
```json
[
  { "id": 1, "codigoArea": "INFRAESTRUTURA", "nomeArea": "Infraestrutura", "codigoTipo": "BURACO_NA_RUA", "nomeTipo": "Buraco na rua" }
]
```
O frontend agrupa por `codigoArea` e envia o `id` escolhido como `categoriaId`.

---

## Cidadão e autenticação

### `POST /api/usuarios` — público (cadastro)
```http
POST /api/usuarios
Content-Type: application/json

{"nome":"Maria Souza","email":"maria@exemplo.com","cpf":"52998224725","endereco":"Rua das Acácias, 45","senha":"minhaSenha123"}
```
Regras: `nome` obrigatório (≤150); `email` válido e único (≤180, salvo em minúsculas); `cpf` com 11 dígitos e dígitos verificadores válidos, único; `endereco` opcional (≤250); `senha` de 8 a 72 caracteres, guardada como hash BCrypt.

`201 Created`
```json
{ "id": 1, "nome": "Maria Souza", "email": "maria@exemplo.com", "cpf": "52998224725", "endereco": "Rua das Acácias, 45", "tipoUsuario": "CIDADAO" }
```
A senha e o hash nunca são devolvidos.

### `POST /api/auth/login` — público
`login` aceita CPF (com ou sem pontuação) ou e-mail.
```http
POST /api/auth/login
Content-Type: application/json

{"login":"52998224725","senha":"minhaSenha123"}
```
`200 OK`
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "tipo": "Bearer",
  "expiraEm": "2026-11-15T18:00:00Z",
  "usuario": { "id": 1, "nome": "Maria Souza", "email": "maria@exemplo.com", "cpf": "52998224725", "endereco": "Rua das Acácias, 45", "tipoUsuario": "CIDADAO" }
}
```
`401` → `{"erro":"CPF/e-mail ou senha inválidos."}` (mesma mensagem se o usuário não existir).

### `GET /api/auth/me` 🔒
Dados do cidadão dono do token. Usado pelo frontend ao recarregar a página.

### `GET /api/usuarios/{id}` 🔒
Só o próprio cidadão (ou ADMIN). Outro id → `403`.

### `GET /api/usuarios` 🔒 ADMIN
Lista todos os cidadãos. Restrito a `tipo_usuario = 'ADMIN'` porque expõe CPF e e-mail de todos. Cidadão → `403`.

---

## Reclamação e protocolo

### `POST /api/reclamacoes` 🔒
O cidadão é identificado **pelo token**. Não envie `usuarioId` (se enviado, é ignorado).
```http
POST /api/reclamacoes
Authorization: Bearer <token>
Content-Type: application/json

{
  "categoriaId": 1,
  "descricao": "Buraco grande perto da faixa de pedestres.",
  "cep": "01001000",
  "logradouro": "Praça da Sé",
  "numero": "100",
  "complemento": "em frente ao nº 120",
  "bairro": "Sé",
  "cidade": "São Paulo",
  "uf": "SP",
  "referencia": "Em frente à catedral",
  "latitude": -23.550520,
  "longitude": -46.633308
}
```
**Endereço (desde a versão 2.2):** chega estruturado. O frontend preenche pelo CEP (ViaCEP) e o cidadão confere.

| Campo | Regra |
|---|---|
| `cep` | Obrigatório. 8 dígitos, com ou sem hífen (salvo sem hífen) |
| `logradouro` | Obrigatório, até 150 caracteres |
| `numero` | Obrigatório, até 20 caracteres (use `S/N` para sem número; salvo em maiúsculas) |
| `complemento` | Opcional, até 100 caracteres |
| `bairro`, `cidade` | Obrigatórios, até 100 caracteres |
| `uf` | Obrigatório, 2 letras (salvo em maiúsculas) |
| `referencia` | Opcional, até 150 caracteres |

O campo antigo `endereco` **não é mais enviado**: o backend monta o texto completo (`"Praça da Sé, 100 - Sé, São Paulo/SP - CEP 01001-000"`) e o devolve na resposta.

`latitude` e `longitude` são **opcionais**, em graus decimais. Devem vir **as duas juntas** ou nenhuma; senão a resposta é `400` com `{"erro":"Informe latitude e longitude juntas, ou nenhuma das duas."}`. Faixas: latitude de -90 a 90 e longitude de -180 a 180 (fora disso, `400` com erro no campo). São arredondadas para 6 casas decimais (~11 cm).

`201 Created` — reclamação e protocolo são gravados na mesma transação:
```json
{
  "id": 1,
  "codigo": "PC-20261115-A1B2C3D4",
  "status": "EM_ANALISE",
  "criadoEm": "2026-11-15T14:50:12.345678",
  "reclamacaoId": 1,
  "nomeSolicitante": "Maria Souza",
  "categoria": "Infraestrutura",
  "tipoProblema": "Buraco na rua",
  "descricao": "Buraco grande perto da faixa de pedestres.",
  "endereco": "Praça da Sé, 100, em frente ao nº 120 - Sé, São Paulo/SP - CEP 01001-000",
  "cep": "01001000",
  "logradouro": "Praça da Sé",
  "numero": "100",
  "complemento": "em frente ao nº 120",
  "bairro": "Sé",
  "cidade": "São Paulo",
  "uf": "SP",
  "referencia": "Em frente à catedral",
  "latitude": -23.550520,
  "longitude": -46.633308
}
```
`cep`…`referencia` vêm `null` nas reclamações registradas antes da versão 2.2 (só `endereco` existe nelas). `latitude`/`longitude` vêm `null` quando não foram informadas. `criadoEm` é `LocalDateTime` sem fuso (horário do servidor).

### `GET /api/protocolos/meus` 🔒 (novo, recomendado)
Protocolos do cidadão do token, do mais recente para o mais antigo.

### `GET /api/protocolos/usuario/{usuarioId}` 🔒
Mantido por compatibilidade. Só aceita o `usuarioId` do próprio token (ou ADMIN); outro id → `403`.

### `GET /api/protocolos/{id}` 🔒
### `GET /api/protocolos/codigo/{codigo}` 🔒
Detalhe de um protocolo. A busca por código não diferencia maiúsculas/minúsculas. Protocolo de outro cidadão → `404`.

Status possíveis: `EM_ANALISE`, `EM_ABERTO`, `CONCLUIDO`. Não há endpoint para o cidadão alterar status.

---

## Fotografias da ocorrência (desde a versão 2.3)

Regras: só o dono da reclamação (ou ADMIN) envia e vê; **até 5 fotos por reclamação**; **JPG, JPEG ou PNG**; **até 5 MB cada**. O tipo é conferido pelo conteúdo do arquivo (assinatura), não só pela extensão. As fotos são giradas conforme a orientação do celular, reduzidas para no máximo 2560 px e regravadas **sem metadados** (o EXIF pode conter a localização GPS de onde a foto foi tirada). Se uma foto do envio for inválida, **nenhuma** é gravada.

### `POST /api/reclamacoes/{reclamacaoId}/anexos` 🔒
`multipart/form-data`, uma ou mais partes com o nome **`arquivos`**.
```bash
curl -X POST localhost:8080/api/reclamacoes/1/anexos -H "Authorization: Bearer $TOKEN" \
  -F "arquivos=@buraco.jpg" -F "arquivos=@poste.png"
```
`201 Created`
```json
[
  { "id": 1, "reclamacaoId": 1, "nomeOriginal": "buraco.jpg", "tipoConteudo": "image/jpeg", "tamanhoBytes": 184233,
    "largura": 1600, "altura": 1200, "criadoEm": "2026-12-03T10:30:00.123", "url": "/api/anexos/1/arquivo" }
]
```
| Situação | Resposta |
|---|---|
| Arquivo que não é JPG/PNG (mesmo renomeado) | `400` `{"erro":"foto.jpg: Formato não aceito. Envie fotos JPG, JPEG ou PNG."}` |
| Extensão fora de jpg/jpeg/png | `400` `{"erro":"foto.gif: formato não aceito. ..."}` |
| Arquivo corrompido | `400` `{"erro":"foto.jpg: Não foi possível ler a imagem. ..."}` |
| Resolução acima de ~40 megapixels | `400` `{"erro":"foto.png: A resolução da foto é grande demais."}` |
| Mais de 5 fotos no total | `400` `{"erro":"Cada reclamação pode ter no máximo 5 fotos. Você ainda pode enviar 3."}` |
| Foto acima de 5 MB | `413` `{"erro":"Cada foto pode ter no máximo 5 MB."}` |
| Nenhum arquivo | `400` `{"erro":"Selecione ao menos uma foto."}` |
| Reclamação de outro cidadão / inexistente | `404` |

### `GET /api/reclamacoes/{reclamacaoId}/anexos` 🔒
Lista os metadados das fotos (mesmo formato acima).

### `GET /api/anexos/{id}/arquivo` 🔒
Devolve a imagem (`image/jpeg` ou `image/png`), com `Cache-Control: private` e `X-Content-Type-Options: nosniff`. Foto de outro cidadão → `404`.
No navegador, `<img src>` não envia o token; por isso o frontend baixa com `fetch` + `Authorization` e exibe por `URL.createObjectURL`.

---

## Exemplos com curl
```bash
curl -s localhost:8080/api/catalogo/categorias

curl -s -X POST localhost:8080/api/usuarios -H 'Content-Type: application/json' \
  -d '{"nome":"Maria Souza","email":"maria@exemplo.com","cpf":"52998224725","senha":"minhaSenha123"}'

TOKEN=$(curl -s -X POST localhost:8080/api/auth/login -H 'Content-Type: application/json' \
  -d '{"login":"52998224725","senha":"minhaSenha123"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')

curl -s -X POST localhost:8080/api/reclamacoes -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"categoriaId":1,"descricao":"Buraco grande.","endereco":"Rua A, 10"}'

curl -s localhost:8080/api/protocolos/meus -H "Authorization: Bearer $TOKEN"
```
O arquivo `backend/requests-exemplos.http` tem os mesmos exemplos para o REST Client do VS Code / IntelliJ.
