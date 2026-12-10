# Painel administrativo

Use o mesmo PostgreSQL e o mesmo backend/.env da instalação anterior. Não execute schema.sql novamente em um banco já inicializado. Para atualizar a instalação existente, pare backend e frontend, faça backup e copie as pastas frontend/src e backend/src da nova versão sobre as existentes. Não substitua o .env. Reinicie o backend no IntelliJ e execute npm install e npm run dev na pasta frontend.

Cadastre uma conta pelo site. No Query Tool do banco prefeitura_conecta, execute UPDATE usuarios SET tipo_usuario = 'ADMIN' WHERE email = 'seuemail@exemplo.com'; substituindo o e-mail. Saia e entre novamente para renovar o JWT. Acesse http://localhost:5173/admin. Cidadãos não têm acesso à rota administrativa nem aos endpoints protegidos.

Teste: crie uma reclamação como cidadão, entre como administrador, filtre a lista, altere o status e confira o dashboard. Entre novamente como cidadão e confira o novo status. Teste também a tentativa de acesso a /admin como cidadão.

O painel usa os endpoints existentes, sem novos pacotes ou alterações no esquema do banco. A consulta de datas recebeu casts explícitos para evitar parâmetros nulos sem tipo no PostgreSQL e ordenação estável por ID. Não foi possível executar build ou testes integrados neste ambiente.
