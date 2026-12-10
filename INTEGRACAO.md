# Prefeitura Conecta — integração Admin + v.3

Projeto consolidado a partir dos ZIPs original, admin completo, correção do painel e v.3. Não contém histórico Git, credenciais, dependências instaladas ou arquivos de configuração da IDE.

## Executar em um projeto novo no IntelliJ
1. Abra esta pasta pelo File > Open. Importe backend/pom.xml como Maven e selecione JDK 21.
2. Para testar isoladamente, crie no pgAdmin um banco `prefeitura_conecta_integrado` e execute `database/schema.sql` nele. O schema já inclui as migrações 001–004. Não execute o script de promoção antes de cadastrar uma conta.
3. Copie backend/.env.example para backend/.env. Preencha DB_PASSWORD e JWT_SECRET (aleatório, mínimo 32 caracteres); ajuste DB_URL para jdbc:postgresql://localhost:5432/prefeitura_conecta_integrado. Opcional: defina UPLOADS_DIR para uma pasta de testes separada.
4. Configure Application: main class com.prefeitura.conecta.PrefeituraConectaApplication, módulo backend, JDK 21, working directory backend, arquivo de variáveis backend/.env. Execute.
5. Em frontend, use Node 22 atualizado (>=22.22.2) ou 24 LTS compatível, `npm ci`, `npm run build`, `npm test`, `npm run dev`. Abra http://localhost:5173.
6. Cadastre uma conta e promova-a pelo script database/promover-administrador.sql, substituindo o email de exemplo. Saia e entre novamente.

## Banco existente
Faça backup do banco e dos arquivos de fotos antes de qualquer alteração. Para um banco anterior com autenticação, aplique apenas as migrações faltantes 002-localizacao, 003-endereco-cep e 004-anexos em ordem. Não execute schema.sql como substituto das migrações. Preserve o .env local. Não use o banco original para os primeiros testes.

## Validação
- Cadastro/login cidadão, CEP, mapa, reclamação com foto, consulta e download de foto.
- Login admin, listagem sem filtros, filtros isolados/combinados, paginação, alteração de status e dashboard.
- Cidadão recebe 403 em /api/admin/**, inclusive PATCH; usuário sem token recebe 401.
- Status alterado aparece na conta do cidadão após atualizar a página.
- O painel admin preserva o escopo original: não ganhou visualização de fotos ou mapa próprios nesta integração.
- Backend: mvn test (configuração de teste H2 separada). Também testar com PostgreSQL real.

## Limitações da entrega
Merge de arquivos em três vias, com resolução manual de conflitos no cliente HTTP e .env.example; correção de Specifications aplicada por último. Centro do mapa aproximado de Canoas. Sem marcadores de conflito. Maven indisponível; npm ci offline falhou por pacote ausente no cache, e Node local é mais antigo que o exigido por dependências de teste. Não foi possível compilar nem executar a suíte completa. Não houve push ou merge no GitHub.

Para publicar, clone o repositório real, crie uma branch de integração a partir da branch adequada, copie os arquivos integrados sem substituir .git ou .env, revise git diff e faça commit/push e pull request após testes. Não use force push.
