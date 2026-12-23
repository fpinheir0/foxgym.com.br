# SECURITY

## Fronteiras e limitações
Somente services/api/public é público. O roteador libera uma lista fixa de assets. Web guarda tokens em memória e usa header explícito sem cookie de sessão. Política CSP de mesma origem, sem CORS aberto. PHP usa consultas parametrizadas. Access dura 15 minutos e refresh 30 dias com rotação. Banco guarda hashes. A limitação usa IP por minuto, 30 requisições de autenticação e 240 restantes. Reavaliar proxies e redes compartilhadas.

Medidas usam AES-256-GCM com chave DATA_KEY de 32 bytes em hexadecimal e vínculo ao usuário. Proteja a chave separadamente dos backups. Trocar diretamente a chave torna registros existentes ilegíveis. Antes de produção implemente versionamento de chave, recifragem gradual com verificação e recuperação testada. Fotos no MariaDB local e cache SQLite não têm cifragem própria. Não use dados reais.

Antes da homologação externa, desative modo development, retire caixas sandbox, valide restauração, TLS, permissões de diretório, controle por recurso, revisão de conteúdo, logs, proteção de uploads e alertas. Ainda faltam limitação por conta, auditoria ampla, política de revogação para reuso de refresh e validação antifraude aprofundada.

## Resposta a incidente
Responsável operacional deve isolar o serviço afetado, revogar sessões e credenciais pertinentes, preservar evidências com acesso restrito, delimitar dados e titulares afetados e acionar responsável de privacidade e assessoria para avaliar notificações. Corrigir a origem, testar restauração em ambiente separado, registrar decisões e acompanhar recorrência.
