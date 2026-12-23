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
