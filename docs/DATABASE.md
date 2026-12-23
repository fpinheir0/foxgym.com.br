# DATABASE

As migrations são a fonte de verdade. O snapshot database/schema.sql concatena os sete scripts para inspeção. Evite combinar importação manual com o migrador. MIGRACAO guarda nome e SHA-256 dos arquivos, portanto mantenha finais de linha estáveis. O bootstrap foi revisado antes da primeira publicação para declarar as chaves estrangeiras explicitamente. Validado em MariaDB 11.4.10.

```mermaid
erDiagram
 USUARIO ||--o{ USUARIO_SESSAO : autentica
 USUARIO ||--o{ USUARIO_CODIGO : verifica
 USUARIO ||--o{ USUARIO_MEDIDA : registra
 USUARIO ||--o{ FICHA_TREINO : cria
 FICHA_TREINO ||--o{ TREINO_SESSAO : orienta
 TREINO_SESSAO ||--o{ TREINO_SESSAO_SERIE : contem
 EXERCICIO ||--o{ TREINO_SESSAO_SERIE : identifica
 TREINO_SESSAO o|--o| USUARIO_CHECKIN : gera
 USUARIO ||--o{ USUARIO_CHECKIN : registra
 USUARIO_CHECKIN ||--o{ USUARIO_PONTUACAO : origina
 USUARIO_CHECKIN ||--o| CHECKIN_MIDIA : guarda
 USUARIO ||--o{ PUBLICACAO : escreve
 PUBLICACAO ||--o{ PUBLICACAO_CURTIDA : recebe
 PUBLICACAO ||--o{ PUBLICACAO_COMENTARIO : recebe
 USUARIO ||--o{ GRUPO_MEMBRO : participa
 GRUPO ||--o{ GRUPO_MEMBRO : reune
 USUARIO ||--o{ GRUPO : organiza
 USUARIO ||--o{ USUARIO_BLOQUEIO : bloqueia
 USUARIO ||--o{ USUARIO_SEGUIDOR : segue
 USUARIO ||--o{ EXERCICIO_FAVORITO : seleciona
 EXERCICIO ||--o{ EXERCICIO_FAVORITO : recebe
 PUBLICACAO ||--o| PUBLICACAO_MIDIA : inclui
 USUARIO o|--o{ AUDITORIA : opera
```

001 cria identidade, sessões e limite de chamadas. 002 inclui catálogo e treino. TX_TREINOS guarda dias ordenados como listas de IDs validados pela API, sem FK dentro do JSON. NR_PROXIMO começa em zero. 003 reúne modalidades de grupos e desafios em GRUPO. A chave única do ledger combina usuário, data civil e evento. Só há inserção de XP via aplicação, com exclusão em cascata na eliminação de conta. 004 adiciona mídia de desenvolvimento, suspensão e auditoria. 005 adiciona códigos de confirmação. 006 registra objetivo privado, meta e favoritos. 007 inclui avatar e foto de publicação explícita em desenvolvimento. Demais tabelas propostas seguem no roadmap.


## Migrações 008 e 009

Aplique com php scripts/migrate.php. Não reaplique schema.sql sobre uma base existente. A 008 acrescenta ligas e o plano padrão free. A 009 congela a classificação coletiva. Dados de grupos e pontos anteriores permanecem separados.

```mermaid
erDiagram
 LIGA ||--o{ LIGA_MEMBRO : inclui
 LIGA ||--o{ LIGA_TEMPORADA : organiza
 LIGA_TEMPORADA ||--o{ LIGA_PARTICIPANTE : inscreve
 LIGA_TEMPORADA ||--o{ LIGA_EVENTO : recebe
 LIGA_EVENTO ||--o{ LIGA_PONTUACAO : movimenta
 LIGA_TEMPORADA ||--o{ LIGA_RESULTADO : classifica
 LIGA_TEMPORADA ||--o{ LIGA_RESULTADO_EQUIPE : consolida
```

A migração 010 adiciona FICHA_TREINO.TX_METAS JSON opcional. Fichas existentes mantêm seus dados sem conversão.
