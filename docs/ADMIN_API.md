# API administrativa — Prefeitura Conecta

Os endpoints abaixo exigem JWT de um usuário cujo `tipo_usuario` seja `ADMIN`.
O cadastro público continua criando somente cidadãos (`CIDADAO`).

## 1. Listar protocolos

`GET /api/admin/protocolos`

Parâmetros opcionais:
- `status`: `EM_ANALISE`, `EM_ABERTO` ou `CONCLUIDO`
- `categoria`: trecho do nome ou código da área
- `dataInicio`: data inicial no formato `YYYY-MM-DD`
- `dataFim`: data final no formato `YYYY-MM-DD` (inclusiva)
- `codigo`: trecho do código do protocolo
- `pagina`: começa em zero (padrão `0`)
- `tamanho`: entre 1 e 100 (padrão `20`)

A ordenação é sempre da demanda mais antiga para a mais recente.
Cada item inclui `diasAguardando` e `aguardandoHaMaisDeSeteDias`.
Protocolos concluídos não são marcados como aguardando.

Exemplo:
```http
GET /api/admin/protocolos?status=EM_ANALISE&categoria=INFRAESTRUTURA&pagina=0&tamanho=20
Authorization: Bearer <JWT_ADMIN>
```

## 2. Atualizar status

`PATCH /api/admin/protocolos/{id}/status`

Corpo:
```json
{"status":"EM_ABERTO"}
```

Status aceitos: `EM_ANALISE`, `EM_ABERTO`, `CONCLUIDO`.

## 3. Dashboard

`GET /api/admin/dashboard`

Retorna total de protocolos, quantidade por status, quantidade aguardando há mais de sete dias e totais por categoria. Não utiliza mapas nem serviços externos.

## 4. Criar o primeiro administrador

O cadastro público não permite escolher perfil administrativo.

1. Cadastre a conta normalmente pela aplicação.
2. No PostgreSQL, execute `database/promover-administrador.sql`, substituindo `admin@exemplo.com` pelo e-mail cadastrado.
3. Faça login novamente para emitir um JWT com a claim `papel=ADMIN`.

Exemplo de conferência:
```sql
SELECT id, nome, email, tipo_usuario
FROM usuarios
WHERE email = 'admin@exemplo.com';
```

## 5. Regras de destaque

A API sinaliza como antiga uma demanda não concluída com sete dias ou mais desde a abertura. O cálculo usa `protocolos.criado_em`. Não há pontuação automática de gravidade nesta versão.
