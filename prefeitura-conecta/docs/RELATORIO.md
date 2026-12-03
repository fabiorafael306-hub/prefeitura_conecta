# Relatório — Integração frontend/backend do MVP do cidadão

Data: 15/11/2026

## 1. Análise técnica do material recebido

**Recebido:** zip do backend (`prefeitura-conecta-mvp`) e `prefeitura-conecta-schema.sql` (idêntico a `src/main/resources/db/schema.sql`, conferido com `diff`).
**Não recebido:** nenhum arquivo de frontend. O frontend foi criado do zero.

### Backend original
- Java 21, Spring Boot 3.5.7, Maven, Spring Web, Spring Data JPA, Bean Validation, driver PostgreSQL.
- Arquitetura modular por domínio: `auth`, `catalogo`, `reclamacao`, `protocolo`, `config`, `shared` — cada um com `controller/dto/entity/repository/service`. **Preservada.**
- Conexão: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` com valores padrão; `ddl-auto=validate`.

### Modelo de dados
```
usuarios 1 ──< reclamacoes >── 1 categorias_problema
                   │
                   1
                   │
               protocolos (1:1 com reclamação, código único, status com CHECK)
```

### Endpoints originais
`GET /api/catalogo/categorias` · `POST/GET /api/usuarios` · `GET /api/usuarios/{id}` · `POST /api/reclamacoes` · `GET /api/protocolos/{id}` · `GET /api/protocolos/codigo/{codigo}` · `GET /api/protocolos/usuario/{usuarioId}`

### Problemas encontrados
| # | Problema | Gravidade |
|---|---|---|
| 1 | Sem autenticação: qualquer pessoa consultava protocolos de qualquer cidadão trocando o ID na URL | Crítica |
| 2 | `POST /api/reclamacoes` aceitava `usuarioId` do corpo: dava para registrar reclamação em nome de outro | Crítica |
| 3 | `GET /api/usuarios` público, devolvendo nome, CPF, e-mail e endereço de todos | Crítica |
| 4 | CORS em `WebMvcConfigurer`: ao adicionar Spring Security, o preflight com `Authorization` seria bloqueado | Alta (ao integrar) |
| 5 | `IllegalArgumentException` → 409 para tudo, inclusive erros que não são conflito | Média |
| 6 | Sem tratamento para JSON malformado, tipo errado na URL, violação de UNIQUE concorrente e erro genérico (Spring devolveria corpo fora do padrão ou stack trace) | Média |
| 7 | CPF validado só por formato (11 números), sem dígitos verificadores | Média |
| 8 | Categoria inválida respondia 404 num POST | Baixa |
| 9 | Senha padrão `COLOQUE_SUA_SENHA_AQUI` no `application.properties` e `show-sql=true` fixo | Baixa |
| 10 | Índices `idx_protocolos_reclamacao` e `idx_protocolos_codigo` duplicam os índices que as constraints `UNIQUE` já criam | Baixa (não alterado) |

Formatos JSON entre frontend e backend: não havia frontend para comparar; os tipos em `frontend/src/api/types.ts` foram escritos a partir dos records Java, campo a campo.

## 2. Alterações no backend

### Autenticação (novo)
- **Spring Security + OAuth2 Resource Server** com JWT HS256 assinado pelo segredo `JWT_SECRET` (mínimo 32 caracteres; a aplicação não sobe sem ele).
- **Senha com BCrypt** (`senha_hash`); nunca em texto puro, nunca devolvida pela API. `toString()` dos DTOs mascara a senha para não vazar em log.
- `POST /api/auth/login` (CPF ou e-mail + senha) e `GET /api/auth/me`.
- Login com mensagem genérica e comparação BCrypt mesmo quando o usuário não existe, para não revelar quais CPFs/e-mails estão cadastrados.
- Token contém só `sub` (id) e `papel`; não contém CPF/e-mail (JWT é legível por qualquer um).
- Por que JWT e não sessão: a API já era stateless e consumida por SPA em outra porta; JWT encaixa sem mudar a arquitetura e sem lidar com cookies cross-origin/CSRF.

### Isolamento entre cidadãos
- `POST /api/reclamacoes`: `usuarioId` **removido do DTO**; o dono vem do token. Justificativa: manter o campo seria manter a falha #2. Clientes antigos que ainda enviam o campo não quebram (o Jackson ignora campos desconhecidos).
- `GET /api/protocolos/{id}` e `/codigo/{codigo}`: verificação de posse no `ProtocoloService`; protocolo alheio → **404** (não confirma que existe).
- `GET /api/protocolos/usuario/{usuarioId}`: **mantido** (contrato original), mas só aceita o próprio id → senão **403**.
- `GET /api/protocolos/meus`: **novo**, atalho que dispensa passar id.
- `GET /api/usuarios/{id}`: só o próprio cidadão.
- `GET /api/usuarios`: **mantido**, mas restrito ao papel ADMIN (justificativa: falha #3). Não foi criada nenhuma tela/fluxo administrativo.

### Validação e erros
- `@CPF` (Hibernate Validator) além do padrão de 11 dígitos; mensagens em português em todos os campos.
- E-mail normalizado para minúsculas no cadastro; busca no login sem diferenciar maiúsculas.
- Nova `ConflitoException` (409) para CPF/e-mail duplicados; `IllegalArgumentException` passou a 400.
- Novos tratamentos: 401 (credenciais), 403, JSON inválido (400), tipo de parâmetro (400), `DataIntegrityViolation` (409), rota inexistente (404), método não suportado (405), genérico (500 sem detalhes, com log).
- 401/403 dos filtros de segurança também saem no formato `{"erro": ...}`.
- Categoria inválida/inativa: 404 → 400.
- Código do protocolo normalizado para maiúsculas na busca; descrição e endereço com `trim()`.

### Configuração
- CORS movido para `CorsConfigurationSource` integrado ao Spring Security; origens configuráveis (`CORS_ALLOWED_ORIGINS`), mantendo os padrões originais.
- `application.properties` sem senha padrão; lê `.env` local opcional (`spring.config.import`), com `.env.example` e `.gitignore`.
- `show-sql` controlável por `SHOW_SQL` (padrão false).

### Banco de dados
- Coluna `usuarios.senha_hash VARCHAR(100)` (nula só para cadastros antigos).
- Índice `idx_reclamacoes_categoria`.
- `database/schema.sql` (completo, para banco novo) e `database/migracao-001-autenticacao.sql` (para banco existente). Ambos idempotentes.

### Arquivos do backend
**Novos:** `config/SecurityConfig.java`, `config/JwtConfig.java`, `auth/controller/AuthController.java`, `auth/service/AuthService.java`, `auth/service/TokenService.java`, `auth/dto/LoginRequest.java`, `auth/dto/LoginResponse.java`, `shared/security/UsuarioAutenticado.java`, `shared/exception/ConflitoException.java`, `shared/exception/CredenciaisInvalidasException.java`, `db/migracao-001-autenticacao.sql`, `.env.example`, `.gitignore`, `src/test/**`.
**Alterados:** `pom.xml`, `application.properties`, `schema.sql`, `CorsConfig`, `Usuario`, `UsuarioRepository`, `UsuarioRequest`, `UsuarioService`, `UsuarioController`, `ReclamacaoRequest`, `ReclamacaoController`, `ReclamacaoService`, `ProtocoloService`, `ProtocoloController`, `ApiExceptionHandler`, `README.md`, `requests-exemplos.http`.
**Inalterados:** entidades `CategoriaProblema`, `Reclamacao`, `Protocolo`, `StatusProtocolo`; repositórios de catálogo, reclamação e protocolo; `CatalogoController`; `ProtocoloResponse`; `UsuarioResponse`.
**Removido:** nada.

## 3. Frontend (novo)
React 18 + Vite 5 + TypeScript, com camada de API isolada em `src/api/`. Telas: Entrar, Criar cadastro, Nova reclamação (área → tipo carregados do catálogo, envio de `categoriaId`), recibo do protocolo, Meus protocolos (lista, filtro por status, busca por número, atualizar) e detalhe com andamento dos três status (somente leitura). Detalhes em `frontend/README.md`.

Identidade visual baseada na sinalização urbana (placa de rua azul, fonte condensada), com Atkinson Hyperlegible no texto para facilitar a leitura. Responsivo, com foco visível de teclado, rótulos acessíveis e respeito a `prefers-reduced-motion`.

## 4. Testes — o que foi executado de verdade

> Limitação do ambiente: o acesso ao Maven Central (`repo.maven.apache.org`) estava bloqueado. Por isso **o backend não foi compilado nem executado** aqui. Tudo que depende do Spring rodando está na seção "Não executado".

### Executado ✅
| Teste | Como | Resultado |
|---|---|---|
| `schema.sql` em banco novo, rodado 2× (idempotência) | PostgreSQL 16 real | OK |
| Schema **original** + cidadão antigo → `migracao-001` rodada 2× | PostgreSQL 16 real | OK; cidadão antigo preservado com `senha_hash` nula |
| Estrutura final do banco novo = banco migrado | Comparação de `information_schema.columns` | Idênticas |
| 10 categorias carregadas pelo seed | Consulta SQL | OK |
| Sintaxe de todos os arquivos Java | `javac` sem dependências, filtrando só erros de parsing | Nenhum erro de sintaxe (erros de símbolo são esperados sem as libs) |
| Typecheck do frontend | `tsc -b` (modo strict) | OK |
| Build de produção do frontend | `vite build` | OK |
| Testes unitários do frontend (7) | `vitest run` | 7/7 passando: conversão de erro por campo, header Authorization, logout em 401 só em rota autenticada, erro de rede, agrupamento do catálogo, máscara de CPF, leitura de data com microssegundos |
| Revisão visual das telas (desktop e celular) | Chrome headless contra um **stub temporário** que imita o contrato da API | Telas renderizam e o fluxo navega. ⚠️ Isso **não** testa o backend real; o stub não foi incluído na entrega |

### Escrito, mas NÃO executado ⚠️
`backend/src/test/java/.../FluxoCidadaoIntegrationTest.java` (rode com `mvn test`). Cobre:

| # pedido | Teste | Status |
|---|---|---|
| 1 | Cadastro (validação de campos, CPF inválido, senha guardada como hash, CPF duplicado → 409) | Não executado |
| 2 | Catálogo público, só categorias ativas | Não executado |
| 4–5 | Reclamação exige token; gera protocolo `EM_ANALISE` com código `PC-AAAAMMDD-XXXXXXXX`; `usuarioId` forjado é ignorado; categoria inativa → 400 | Não executado |
| 6–7 | Consulta por ID, por código (minúsculas), `/usuario/{id}` e `/meus` | Não executado |
| 9 | Login errado → 401; token inválido → 401; id não numérico → 400 | Não executado |
| 10 | Outro cidadão: protocolo alheio → 404, `/usuario/{outro}` → 403, `/meus` vazio, `/usuarios/{outro}` → 403, `/usuarios` → 403 | Não executado |
| — | CORS: `localhost:5173` liberado, origem estranha → 403 | Não executado |

### Não executado ❌
- Item 3 (seleção de categoria) e item 8 (persistência no PostgreSQL) **ponta a ponta** — frontend + backend real + PostgreSQL juntos.
- Subida da aplicação com `mvn spring-boot:run` e validação do `ddl-auto=validate` contra o schema novo.

**Recomendação:** rode `mvn test` e depois o roteiro do `README.md` (seção 4) antes de considerar o MVP validado. Se algum teste falhar, me mande a saída.

## 5. Pendências e limitações conhecidas
1. **Backend não compilado neste ambiente** (ver seção 4).
2. **Cidadãos antigos sem senha** não conseguem entrar; não existe fluxo de "definir/recuperar senha".
3. **Sem limite de tentativas de login** (rate limiting) — necessário antes de publicar.
4. **Token em `sessionStorage`**: vulnerável se houver XSS. Alternativa mais segura para produção: cookie `HttpOnly` + `SameSite` servido no mesmo domínio.
5. **Sem refresh token**: após 60 min o cidadão precisa entrar de novo.
6. **Sem logout no servidor**: o JWT continua válido até expirar mesmo após "Sair".
7. **ADMIN só via SQL**; não há painel administrativo (fora do escopo). Sem ADMIN, nenhum status muda de `EM_ANALISE`.
8. **Datas sem fuso** (`LocalDateTime`, horário do servidor). Em produção, configure o fuso do servidor (`America/Sao_Paulo`) ou migre para `OffsetDateTime`.
9. **Código do protocolo** usa 8 caracteres de um UUID; colisão é improvável e a constraint `UNIQUE` impede duplicata, mas não há nova tentativa automática — o cidadão receberia erro 409.
10. **LGPD**: CPF é dado pessoal; falta política de privacidade, consentimento e mascaramento em telas/logs futuros.
11. **Sem migrações versionadas** (Flyway/Liquibase); scripts SQL aplicados manualmente.
12. Índices redundantes em `protocolos` (item 10 da análise) não foram removidos para não alterar o schema além do necessário.
13. Não há histórico de movimentações do protocolo, upload de fotos nem notificações (fora do escopo).

---

# Versão 2 — Localização exata da reclamação (Google Maps)

Data: 20/11/2026

## O que foi feito
Na tela **Nova reclamação**, o cidadão pode informar o ponto exato do problema de duas formas:
1. **Usar minha localização atual**: o navegador pede permissão e usa o GPS/rede. O ponto aparece no mapa, com a precisão em metros, e pode ser ajustado arrastando o marcador. Com precisão acima de 100 m, aparece um alerta para conferir.
2. **Marcar no mapa**: o cidadão clica no local, e pode arrastar ou clicar de novo para ajustar.

Também:
- Quando o ponto é definido, o endereço é obtido pelo Geocoding. Se o campo de endereço está vazio, ele é preenchido; se já tem texto, aparece só uma sugestão com o botão "Usar este endereço".
- A localização é **opcional**. O endereço em texto continua obrigatório, porque nem todo cidadão vai conseguir ou querer usar o mapa.
- O recibo e o detalhe do protocolo mostram a localização ("Ver no Google Maps", que funciona sem chave). O detalhe também mostra um mapa somente leitura.
- **Sem chave do Google**, nada quebra: o GPS continua funcionando e o "Marcar no mapa" fica desativado, com explicação. Se a chave for recusada ou o Google estiver inacessível, aparece uma mensagem específica.

## Alterações

### Banco
- `reclamacoes.latitude` e `reclamacoes.longitude` do tipo `NUMERIC(9,6)`, nulas.
- Constraint `ck_reclamacoes_localizacao`: ambas nulas, ou ambas preenchidas e dentro da faixa.
- `database/migracao-002-localizacao.sql` para bancos existentes (idempotente). O `schema.sql` também foi atualizado.

### Backend
- `Reclamacao`: campos `latitude`/`longitude` (`BigDecimal`).
- `ReclamacaoRequest`: `latitude`/`longitude` opcionais com `@DecimalMin`/`@DecimalMax`. A exigência de "as duas juntas" fica no `ReclamacaoService` (400). Os valores são arredondados para 6 casas.
- `ProtocoloResponse`: devolve `latitude`/`longitude` (ou `null`).
- `application.properties`: o `.env` agora também é procurado em `backend/.env`, que resolve o caso do IntelliJ rodando a partir da pasta raiz.
- Novo teste `localizacaoEhOpcionalMasValidada` em `FluxoCidadaoIntegrationTest`.

### Frontend
- Biblioteca `@vis.gl/react-google-maps` 1.10 (wrapper React mantido pela equipe vis.gl com o Google) e `@types/google.maps`.
- `src/config.ts`: chave, Map ID, centro e zoom do mapa via `VITE_*`.
- `src/utils/geo.ts`: geolocalização do navegador, mensagens de erro e link do Google Maps.
- `src/components/mapa/`: `SeletorLocalizacao`, `MapaSelecao`, `MapaLocalizacao`, `SugestaoEndereco`, `AvisoCarregamentoMapa`.
- `App.tsx` carrega o Google Maps uma única vez, e só quando há chave.
- **Correções de diagnóstico** (vindas dos problemas da última sessão):
  - as requisições desistem após **20 s**, com a mensagem "O servidor demorou demais para responder", em vez de carregar para sempre;
  - um 5xx sem o JSON do backend (proxy sem backend) agora mostra "Não foi possível falar com o servidor…" em vez de "O sistema está com problemas";
  - o proxy do Vite aponta para `127.0.0.1:8080`, evitando o problema do IPv6 no Windows, com timeout de 20 s.
- Novo guia: `docs/GOOGLE_MAPS.md`.

## Testes da versão 2

### Executado ✅
| Teste | Resultado |
|---|---|
| `schema.sql` novo no PostgreSQL 16, rodado 2× | OK |
| Banco da versão 1 com uma reclamação antiga → `migracao-002` rodada 2× | OK; a reclamação antiga ficou com localização nula |
| Estrutura final: banco novo = banco migrado | Idênticas (`numeric(9,6)`, nulas) |
| Constraint, 6 casos (válido, ambas nulas, só latitude, só longitude, latitude 95, longitude 181), nos dois bancos | Corretos. **Um bug foi encontrado e corrigido**: a primeira versão aceitava só a latitude, porque `CHECK` com `NULL` passa |
| Typecheck e build do frontend | OK |
| Testes unitários do frontend | 14/14: geolocalização (sucesso, permissão negada, opções de alta precisão), mensagens, link, formatação, timeout de 20 s, 5xx de proxy vs. 500 do backend |
| Fluxo no Chrome headless com stub da API e **GPS simulado** | Sem chave: GPS preenche o ponto e o recibo mostra o link. Permissão negada: mensagem correta. Com chave mas sem acesso ao Google: mensagem de falha, sem erros de JavaScript e sem quebrar a página |
| Sintaxe dos arquivos Java | Sem erros |

### Não executado ❌
- **Mapa real do Google** (desenhar o mapa, clicar, arrastar o marcador, Geocoding): os servidores do Google não são acessíveis do meu ambiente e não há chave.
- **Compilação/testes do backend**: o Maven Central continua bloqueado aqui. Rode `mvn test` na sua máquina.
- Fluxo ponta a ponta com o backend real + PostgreSQL + mapa.

## Pendências da versão 2
1. Testar com uma chave real (roteiro em `docs/GOOGLE_MAPS.md`).
2. Não há validação de que o ponto fica **dentro do município**. Poderia ser feito no backend com um retângulo (bounding box) ou polígono da cidade.
3. Para o painel administrativo futuro: mapa com todas as reclamações (agrupamento de marcadores) e filtros por região.
4. Geolocalização no celular exige **HTTPS**. Para testar no celular em rede local, é preciso um túnel HTTPS (ex.: ngrok, Cloudflare Tunnel) ou um certificado local.
5. Cada mudança de ponto faz uma consulta de Geocoding. Se o uso crescer, vale adicionar debounce ou consultar só ao enviar.

---

# Versão 2.1 — Troca do Google Maps pelo OpenStreetMap

Data: 29/11/2026

## Motivo
Ativar o Google Maps exigiu um pré-pagamento de R$ 150 na conta do Google Cloud (crédito reembolsável só ao encerrar a conta). Para um projeto de estudo, trocamos por **OpenStreetMap + Leaflet + Nominatim**, que são gratuitos e não exigem chave nem cadastro. As seções sobre Google Maps da versão 2 ficam como histórico.

## O que mudou
- **Backend e banco: nada.** Continuam salvando `latitude`/`longitude`.
- **Experiência do cidadão: igual.** "Usar minha localização atual" e "Marcar no mapa" (agora sempre disponível, sem depender de chave), marcador arrastável, endereço preenchido sozinho ou sugerido, link "Ver no Google Maps", mapa no detalhe.
- **Frontend:**
  - saíram `@vis.gl/react-google-maps` e `@types/google.maps`; entraram `leaflet` 1.9, `react-leaflet` 4.2 e `@types/leaflet`;
  - novo `src/api/geocodificacao.ts`: Nominatim com formato de endereço brasileiro ("Rua, nº - Bairro, Cidade"), no máximo 1 consulta a cada 1,1 s, timeout de 10 s e falha silenciosa;
  - novo `src/components/mapa/MapaBase.tsx`: mapa OSM com crédito obrigatório, aviso quando as imagens não carregam e marcador desenhado em CSS (evita o problema dos ícones do Leaflet com o Vite);
  - reescritos `MapaSelecao`, `MapaLocalizacao` e `SugestaoEndereco` (agora com espera de 0,7 s antes de consultar e o aviso "Buscando o endereço…"); simplificado `SeletorLocalizacao`; removido `AvisoCarregamentoMapa`;
  - removido o `APIProvider` do `App.tsx`; `config.ts` e `.env.example` sem as variáveis do Google (agora `VITE_MAPA_TILES_URL`, `VITE_MAPA_ATRIBUICAO`, `VITE_NOMINATIM_URL`, opcionais).
- `docs/GOOGLE_MAPS.md` foi substituído por `docs/MAPA.md`.

## Testes da versão 2.1

### Executado ✅
| Teste | Resultado |
|---|---|
| Typecheck e build | OK |
| Testes unitários | 20/20, incluindo 6 novos de geocodificação: formato do endereço, parâmetros da consulta, falhas (503, "não encontrado", rede) devolvendo `null`, espaçamento de 1 consulta por segundo |
| Fluxo no Chrome headless com stub da API, **blocos do mapa e Nominatim simulados** (os servidores do OSM são inacessíveis do meu ambiente) | Clicar no mapa → marcador + endereço preenchido; arrastar → coordenadas atualizadas + sugestão "Usar este endereço"; GPS → recentraliza com precisão; registrar → mapa no detalhe com o ponto; crédito "© OpenStreetMap" visível; layout celular OK |
| Falha de rede (blocos e Nominatim bloqueados) | Aviso "Algumas partes do mapa não carregaram", marcação continua funcionando, sugestão de endereço some sem erro |
| Erros de JavaScript | Nenhum. Um erro `_leaflet_pos` do Leaflet foi **encontrado e corrigido** (recentralização sem animação) |

### Não executado ❌
- Mapa e Nominatim **reais** do OpenStreetMap (bloqueados no meu ambiente). Teste na sua máquina: é a primeira vez que vão rodar contra os servidores verdadeiros.
- Precisão real dos endereços do Nominatim na sua cidade.

## Pendências
1. Os servidores públicos do OSM não servem para produção com alto volume (ver `docs/MAPA.md`).
2. Não há vista de satélite. Dá para adicionar uma camada de satélite com outro provedor, respeitando os termos de uso dele.
3. As pendências da versão 2 (validar se o ponto está dentro do município, HTTPS para celular, mapa no painel administrativo) continuam valendo.

---

# Versão 2.2 — Endereço pelo CEP no lugar da localização atual

Data: 03/12/2026

## Motivo
No computador, o "Usar minha localização atual" errava por vários quilômetros: sem GPS, o navegador estima a posição pelo IP ou pelo Wi-Fi. Esse botão foi substituído pelo preenchimento clássico do endereço a partir do **CEP**.

## Como ficou para o cidadão
1. Digita o **CEP** (máscara `00000-000`). Com 8 dígitos, o **ViaCEP** preenche rua, bairro, cidade e UF, e o cursor pula para o **número**.
2. Completa o **número** (ou marca "Sem número"), o **complemento** e o **ponto de referência** (os dois últimos são opcionais).
3. Opcional: **Marcar no mapa**. O mapa já abre **na rua informada** (o Nominatim procura a rua), e o cidadão clica no ponto exato.
- **CEP inexistente:** "CEP não encontrado", com os campos liberados para preenchimento manual.
- **CEP geral de cidade pequena:** preenche cidade/UF e pede a rua (o foco vai para "Rua").
- **ViaCEP fora do ar:** aviso e preenchimento manual.
- Todos os campos continuam editáveis, porque a base de CEPs pode estar desatualizada.
- Link **"Não sei o CEP"** para a busca dos Correios.

## Decisões
- **Endereço em colunas separadas** (`cep`, `logradouro`, `numero`, `complemento`, `bairro`, `cidade`, `uf`, `referencia`), permitindo no futuro painel relatórios como "reclamações por bairro". Índice em `(cidade, bairro)`.
- **O backend monta o texto completo** (`reclamacoes.endereco`), por exemplo `"Praça da Sé, 100 - Sé, São Paulo/SP - CEP 01001-000"`. A regra fica num lugar só, e as telas e reclamações antigas continuam funcionando.
- **ViaCEP chamado pelo frontend**, isolado em `src/api/cep.ts`, como o Nominatim.
- **Não há geocodificação reversa** (ponto → endereço): o CEP é a fonte do endereço, e o mapa serve só para o ponto exato. Isso reduz as consultas ao Nominatim.

## Alterações

### Banco
- `migracao-003-endereco-cep.sql` (idempotente): 8 colunas novas (nulas para reclamações antigas), constraints `ck_reclamacoes_cep` (8 dígitos) e `ck_reclamacoes_uf` (2 letras maiúsculas), índice `idx_reclamacoes_cidade_bairro`. O `schema.sql` também foi atualizado.

### Backend
- Novo `EnderecoOcorrencia` (`@Embeddable`), embutido em `Reclamacao`, com `textoCompleto()`.
- `ReclamacaoRequest`: **sai `endereco`**, entram os campos estruturados com validação (CEP com ou sem hífen, UF com 2 letras e tamanhos máximos).
- `ReclamacaoService.montarEndereco`: normaliza o CEP (só dígitos), a UF e o número em maiúsculas (`s/n` → `S/N`), e transforma campos opcionais vazios em `null`.
- `ProtocoloResponse`: devolve os campos estruturados (nulos nas reclamações antigas), além do `endereco`.
- **Mudança de contrato:** quem enviar só `endereco` em `POST /api/reclamacoes` recebe `400`. O único cliente é o nosso frontend, que já foi atualizado.
- Testes: os 6 envios existentes passaram para o novo formato, e há um teste novo `enderecoEstruturadoEhNormalizadoEValidado`.

### Frontend
- Novos: `src/api/cep.ts`, `src/components/endereco/CamposEndereco.tsx`, testes `cep.test.ts` e `format.test.ts`.
- `geocodificacao.ts`: agora faz **busca de endereço → coordenadas** (com número; se não achar, só pela rua), mantendo o limite de 1 consulta por segundo.
- `NovaReclamacao`: usa `CamposEndereco`; sai o "Usar meu endereço de cadastro" (o endereço do cadastro é texto livre e não encaixa nos campos).
- `SeletorLocalizacao` e `MapaSelecao`: sem GPS; o mapa abre e se reposiciona na rua do CEP.
- Removidos: GPS (`obterLocalizacaoAtual`), `SugestaoEndereco.tsx` e `geo.test.ts`.
- `CampoTexto` passou a aceitar `ref` (para o foco ir ao número).
- Recibo: mostra o "Ponto de referência", e "Localização exata" passou a se chamar "Ponto no mapa".

## Testes da versão 2.2

### Executado ✅
| Teste | Resultado |
|---|---|
| `schema.sql` novo no PostgreSQL 16, rodado 2× | OK |
| Banco da versão 2.1 com reclamação antiga → `migracao-003` rodada 2× | OK; reclamação antiga preservada (colunas novas nulas, latitude mantida) |
| Banco novo × banco migrado: colunas, constraints e índices | Idênticos |
| Constraints de CEP/UF, 6 casos (válido, nulo, 7 dígitos, com letra, UF minúscula, UF com 3 letras) | Corretos |
| Typecheck, build e testes unitários | 21/21: ViaCEP (sucesso, `erro: true`/`"true"`, 400, menos de 8 dígitos sem consultar, rede/502, CEP geral), Nominatim (com número, sem número, S/N, rede, limite de 1/s), máscara de CEP, cliente HTTP |
| Fluxo no Chrome headless com stub da API e **ViaCEP, Nominatim e mapa simulados** | Formulário vazio mostra os 9 erros; CEP inexistente avisa; CEP geral foca em "Rua"; CEP normal preenche e foca em "Número"; mapa abre na rua; clique marca o ponto; o corpo enviado ao backend tem os campos estruturados e não tem `endereco`; recibo mostra o texto montado e o ponto de referência; layout no celular |
| Erros de JavaScript | Nenhum |
| Sintaxe Java | Sem erros |

### Não executado ❌
- **Backend compilado e testado:** o Maven continua bloqueado no meu ambiente. Rode `mvn test`.
- **ViaCEP e Nominatim reais** (bloqueados aqui).
- Fluxo ponta a ponta com o backend real e o PostgreSQL.

## Pendências
1. **Validar se o endereço é do município** da prefeitura (comparar a `cidade` com a cidade configurada, no backend).
2. O cadastro do cidadão ainda usa o endereço como texto livre; dá para aplicar o mesmo formulário de CEP lá.
3. Se o ViaCEP ficar instável, adicionar um fallback (ex.: BrasilAPI) ou um endpoint no backend com cache.

---

# Versão 2.3 — Anexar fotografias à reclamação

Data: 03/12/2026

## Funcionalidade (frontend)
Nova seção **"Anexar fotografias"** no formulário de reclamação, no mesmo padrão visual das outras seções:
- seleção de fotos do aparelho, **várias de uma vez** (no celular, o sistema oferece a câmera ou a galeria);
- aceita **JPG, JPEG e PNG**; **até 5 fotos** por reclamação; **até 5 MB** por foto;
- **miniatura** e **nome** de cada arquivo (com o tamanho), e **remoção individual** antes de enviar;
- **mensagens de erro** específicas por arquivo: formato, tamanho, arquivo vazio, foto repetida e quais ficaram fora do limite;
- **indicador de carregamento** durante o envio ("Enviando 5 fotos…"), com o botão e a remoção bloqueados;
- recibo com as fotos enviadas; detalhe do protocolo com **galeria** (clique para ampliar);
- se a reclamação for registrada mas as fotos falharem, o protocolo **não se perde**: aparece o motivo, e dá para remover a foto problemática e **tentar enviar de novo**.

## Segurança das fotos (backend)
- Tipo conferido pela **assinatura do arquivo** (primeiros bytes), não só pela extensão: um `.exe` renomeado para `.jpg` é recusado.
- **Resolução conferida antes de decodificar** (máx. ~40 MP), contra "bombas de descompressão".
- **EXIF removido:** a imagem é regravada sem metadados (o EXIF de celular guarda a **localização GPS** de onde a foto foi tirada). Antes disso, a **orientação** é aplicada, para a foto não aparecer de lado.
- Reduzida para no máximo **2560 px**, o que economiza disco sem perda visível.
- **Nome do arquivo gerado pelo sistema** (UUID), com proteção contra `../`; o nome original serve só para exibição.
- **Somente o dono** (ou ADMIN) envia, lista e baixa; foto de outro cidadão responde **404**.
- Envio **tudo ou nada**: se uma foto for inválida, nenhuma é gravada, e os arquivos de uma transação desfeita são apagados.

## Alterações
- **Banco:** `migracao-004-anexos.sql`, com a tabela `anexos` (só metadados; o arquivo fica na pasta), constraints de tipo, tamanho e chave única, FK com `ON DELETE CASCADE` e índice. O `schema.sql` também foi atualizado.
- **Backend:**
  - novo módulo `anexo` (`Anexo`, `AnexoRepository`, `AnexoResponse`, `AnexoService`, `AnexoController`);
  - `anexo/imagem/ProcessadorImagem` e `OrientacaoExif`, **só com o JDK**;
  - `shared/armazenamento/ArmazenamentoService` (interface) e `ArmazenamentoLocal`;
  - `config/ArmazenamentoConfig`;
  - limites de upload no `application.properties`;
  - tratamento de `413` e erros de multipart no `ApiExceptionHandler`.
- **Frontend:**
  - `api/anexos.ts`, `utils/fotos.ts`, `components/anexos/SeletorFotos.tsx` e `GaleriaFotos.tsx`;
  - o cliente HTTP agora envia `FormData` e baixa arquivos protegidos (`requestBlob`), com tempo limite próprio para o envio (120 s);
  - `NovaReclamacao` (fases "Registrando…" / "Enviando fotos…" e nova tentativa) e `DetalheProtocolo` (galeria).

## Testes da versão 2.3

### Executado ✅
| Teste | Resultado |
|---|---|
| **`ProcessadorImagemTest` (9 testes), compilado e rodado com o JDK 21** | 9/9: assinatura × extensão, limite de 5 MB, **JPEG de celular girado pela orientação EXIF e sem o EXIF** (texto "secreto" no metadado some), orientação em little e big endian, **PNG sem blocos de texto e com transparência preservada**, resolução gigante recusada sem decodificar, redução para 2560 px, JPEG corrompido, as 8 orientações |
| **`ArmazenamentoLocalTest` (3 testes), compilado e rodado com o JDK 21** | 3/3: salvar/ler/excluir, sem arquivo temporário sobrando, **recusa de `../`, caminho absoluto e extensões não permitidas** |
| `migracao-004` no PostgreSQL 16 (2×) sobre o banco da v2.2 | OK; idêntico ao banco novo (colunas, constraints, índices). Regras: válido ✓; GIF, > 5 MB, chave repetida e reclamação inexistente recusados; cascata ✓ |
| Testes unitários do frontend | 29/29, incluindo validação das fotos (formatos, tamanho, vazio, limite de 5 com as já escolhidas, repetidas), formato do tamanho, envio `FormData` sem forçar Content-Type e download protegido |
| Fluxo no Chrome headless com stub da API | Seleção mista (2 válidas + GIF + foto de 12,8 MB) → 2 miniaturas com nome e tamanho, 2 erros claros; remover; limite de 5 com aviso de qual ficou de fora e botão desativado; indicador "Enviando 5 fotos…" com remoção bloqueada; recibo com as fotos; galeria no detalhe com as imagens baixadas com token e ampliação; **falha do servidor** (arquivo corrompido) → protocolo mantido, motivo exibido, remover e **tentar de novo** com sucesso; layout no celular |
| Erros de JavaScript | Nenhum |

### Não executado ❌
- `AnexoService`, `AnexoController` e o teste de integração `fotosSoODonoEnviaEVeComLimitesDeFormatoEQuantidade`, que dependem do Spring (Maven bloqueado no meu ambiente). Rode `mvn test`.
- Envio real do navegador para o backend Spring, e a resposta 413 do Tomcat para arquivos acima de 5 MB (o frontend já impede antes de enviar).

## Pendências
1. **Arquivos órfãos:** apagar uma reclamação no banco remove os registros das fotos (cascata), mas não os arquivos da pasta. Não há exclusão pela aplicação no MVP.
2. **Moderação** de imagens impróprias, no futuro painel administrativo.
3. **LGPD:** as fotos podem mostrar rostos e placas; vale um aviso no momento do envio e uma política de retenção.
4. JPEG em CMYK (raro, vem de alguns programas de edição) é recusado pelo `javax.imageio` com "Não foi possível ler a imagem".
5. Fotos de iPhone em **HEIC** não são aceitas (fora dos formatos pedidos). O iPhone costuma converter para JPG ao enviar pelo navegador, mas não sempre.

---

# Decisões de arquitetura do MVP

O Prefeitura Conecta é um MVP executado localmente, sem servidor dedicado. As decisões abaixo priorizam simplicidade e custo zero, mas foram tomadas de forma consciente, com as limitações conhecidas e o caminho de evolução definido. Em todas, o código isola a escolha numa camada própria, para que a troca não afete as regras de negócio.

| Tema | Decisão no MVP | Motivo | Limitação conhecida | Evolução prevista |
|---|---|---|---|---|
| **Armazenamento das fotos** | Pasta local configurável (`UPLOADS_DIR`); o banco guarda só os metadados | Roda em localhost, sem infraestrutura externa | Sem backup automático nem escalabilidade; em hospedagens, o disco pode ser apagado a cada deploy | `ArmazenamentoService` → implementação com **MinIO** (Docker) ou **Amazon S3**, trocada em `ArmazenamentoConfig` |
| **Mapa** | Imagens de mapa e busca de endereço nos servidores **públicos do OpenStreetMap** | Gratuito, sem chave nem cartão (o Google Maps exigiu R$ 150 de pré-pagamento) | Uso justo: 1 consulta/s no Nominatim, não indicado para alto volume; sem vista de satélite | Provedor de mapas OSM pago ou servidor próprio, só trocando variáveis (`VITE_MAPA_TILES_URL`, `VITE_NOMINATIM_URL`) |
| **CEP** | **ViaCEP** chamado direto pelo frontend | Gratuito, sem chave, simples | Depende da disponibilidade de um serviço de terceiros | Endpoint no backend com cache e serviço reserva (ex.: BrasilAPI) |
| **Autenticação** | JWT HS256 no `sessionStorage`, 60 min, sem refresh | Simples e adequado a uma SPA em outra porta | Vulnerável a XSS; sem logout no servidor; sem limite de tentativas | Cookie `HttpOnly` + `SameSite`, refresh token, rate limiting no login |
| **Banco de dados** | Scripts SQL aplicados manualmente (`migracao-00X`) | Didático e transparente | Depende de lembrar de rodar cada script | **Flyway** (migrações versionadas e automáticas) |
| **Datas** | `LocalDateTime` no horário do servidor | Simplicidade | Ambíguo se o servidor estiver em outro fuso | `OffsetDateTime` / fuso fixo `America/Sao_Paulo` |
| **Gestão do atendimento** | Sem painel administrativo; ADMIN só via SQL | Escopo do MVP é o cidadão | Nenhum status sai de `EM_ANALISE` pela aplicação | Painel da prefeitura (status, moderação de fotos, relatórios por bairro) |
| **Validação geográfica** | Endereço e ponto não são conferidos contra o município | Escopo | Pode-se registrar uma ocorrência de outra cidade | Validar `cidade` no backend e/ou o ponto dentro do polígono do município |
