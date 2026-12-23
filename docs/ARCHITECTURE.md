# TreinoLiga • decisão 001
Monólito modular PHP 8.2+, PDO MySQL, InnoDB, mbstring e OpenSSL. Um front controller recebe JSON. Serviços delimitam propriedade e transações. Apache serve apenas public. Sem processos persistentes em produção.

```mermaid
flowchart LR
 Web --> HTTP[API v1]
 Expo --> HTTP
 HTTP --> Autenticacao
 HTTP --> Treino
 HTTP --> Comunidade
 Autenticacao --> MariaDB
 Treino --> MariaDB
 Comunidade --> MariaDB
```

Serializar escritas do atleta na linha USUARIO. Guardar instantes UTC e determinar o dia civil em America/Sao_Paulo no servidor. Fichas pessoais imutáveis. Publicação independente e explícita. Web na mesma origem durante desenvolvimento.

## Decisão 002 • competição por adesão

A API v1 resolve a liga a partir da temporada e valida o vínculo antes da operação. Os módulos leagues.php, league_social.php e league_points.php usam a transação da requisição em READ COMMITTED. O servidor trava o atleta e as temporadas elegíveis antes de creditar pontos. Dados globais seguem o dia de São Paulo. Cada liga aplica o fuso da temporada. A rotina CLI de fechamento usa a mesma função transacional do encerramento administrativo.

## Decisão 003 • fichas e movimento

Os dois clientes usam programs.json e moves.json em apps/mobile/lib. Ao salvar, o cliente resolve nomes do catálogo em IDs. Uma alteração cria nova ficha imutável. Os modelos não alteram as regras de sincronização ou XP. pose.ts calcula os segmentos em três dimensões e a projeção ortográfica usada no SVG nativo e pelo renderizador MP4. O Coach consulta a API com a sessão atual. Nenhum dado é enviado a serviços de IA.

## Animações e sugestões locais

pose.ts e advanced.ts projetam segmentos articulares, equipamentos e apoios por movimento. O enquadramento amostra o ciclo e permanece fixo durante a reprodução. Os clientes compartilham moves.json e o módulo local captions.js. A versão web carrega o módulo por /captions.js. Nenhum serviço de geração externa recebe dados do usuário.
