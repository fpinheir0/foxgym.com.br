# DEPLOYMENT

## Instalação alternativa

Use PHP 8.2+, PDO MySQL, mbstring, OpenSSL e GD para imagens locais. Crie banco vazio utf8mb4. Copie .env.example para .env na raiz privada e configure DB_DSN entre aspas, DB_USER, DB_PASSWORD e DATA_KEY aleatória com 64 dígitos hexadecimais gerada por gerenciador seguro. Não use valores de exemplo em servidor. Variáveis do processo prevalecem. Em desenvolvimento indique MAIL_TEST_DIR absoluto privado para simular caixa de correio.

```sh
composer install --working-dir=services/api
php scripts/migrate.php
php -S 127.0.0.1:8080 -t services/api/public services/api/public/router.php
```

O runtime atual usa extensões nativas. Composer é necessário para ferramentas PHP adicionais. O servidor embutido destina-se ao desenvolvimento.

## Homologação HostGator cPanel

1. Verifique suporte a DocumentRoot dedicado, PHP CLI e web compatíveis, mod_rewrite, AllowOverride e certificado. Crie banco e usuários separados de produção. Separe o usuário de migração com DDL do usuário de runtime com DML mínimo.
2. Envie uma release para diretório privado fora de public_html. Exclua .local, .git, node_modules, testes e segredos locais. No cPanel, aponte uat.treinoliga.com.br para services/api/public. A versão integrada depende de mesma origem para web e API. Se adicionar uat-api, mantenha a API também na origem da web. Teste o encaminhamento de Authorization pelo Apache.
3. Configure APP_ENV=uat, HTTPS, display_errors desativado e logs fora do diretório servido. MAIL_ENABLED=0 mantém o envio desligado até validar o transporte PHP mail. Não habilite armazenamento local. O B2 ainda precisa de implementação. Use credenciais próprias por ambiente.
4. Com instalação Composer disponível, valide o manifesto, fixe dependências antes de promover, instale sem dev e sem scripts desnecessários. Faça backup lógico com mariadb-dump --single-transaction e arquivo de acesso restrito. Cifre a cópia e valide uma restauração em outro banco. Execute php scripts/migrate.php uma vez por versão. DDL pode confirmar parcialmente. Se falhar, investigue e restaure o backup em vez de repetir cegamente.
5. Cadastre cron diário com caminho absoluto do PHP e de scripts/cleanup.php. Restrinja logs e monitore falhas. Teste GET /api/v1/health e valide que /.env, /database/schema.sql e /scripts não são servidos. Repita a matriz de TESTING.md em cópia descartável.

## Produção e rollback
Publicação bloqueada até homologação, aprovação manual e resolução dos riscos em SECURITY.md. Os domínios www, app, admin e api são planejados. Não há roteamento separado validado. Desative escrita, preserve evidências, retorne à release anterior e, se incompatível, restaure o banco correspondente em instância separada. Reconcilie escritas recentes antes de reabrir. Nenhum deploy foi executado.

## Recursos locais de treinos

O roteador lê apps/mobile/lib/programs.json, apps/mobile/lib/moves.json e apps/web/movements/*.mp4 fora da raiz pública. Inclua esses recursos no pacote de homologação. Teste requisições parciais HTTP 206 e reprodução no Safari antes da publicação.

Incluir apps/mobile/lib/captions.js no pacote da web. Antes de publicar, confirmar acesso ao script pelo roteador e validar as 104 animações com profissional habilitado.
