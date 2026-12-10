-- Prefeitura Conecta - promoção controlada de um usuário existente para ADMIN.
-- 1) Cadastre primeiro o usuário normalmente pelo fluxo público.
-- 2) Confira o e-mail e execute o UPDATE abaixo substituindo o endereço.
-- 3) Não exponha este procedimento em endpoint público.
-- O valor ADMIN é lido pelo TokenService e convertido em ROLE_ADMIN pelo Spring Security.

UPDATE usuarios
SET tipo_usuario = 'ADMIN'
WHERE email = 'admin@exemplo.com';
