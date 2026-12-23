# API

[OpenAPI 3](openapi.json) contém 72 operações com exemplos de entrada e respostas gerais. [Coleção HTTP](treinoliga.http) e [testes HTTP](../services/api/tests/http.mjs) mostram sequências. Faltam esquemas detalhados de saída e validação automática de contrato.

Base /api/v1. Envie JSON UTF-8 até 64 KiB e Authorization Bearer com o access_token do login. O refresh substitui o par inteiro. Para foto envie multipart com photo. A leitura autenticada devolve JPEG em base64. Não grave os tokens no histórico do terminal. Sucesso retorna success, message, data e meta. Erros incluem code e request_id. Identificadores são internos e a autorização é verificada por usuário.

- A criação de conta exige birth no formato AAAA-MM-DD. Senha de 10 a 72 bytes. A verificação é opcional durante desenvolvimento.
- Em workout-plans, days aceita de um a sete vetores de até 30 exercícios. Cada série envia uuid, exercise, reps e kg. Reenvie a mesma chave em caso de incerteza. sync/workouts recebe uma sessão completa com plan, uuid, day e sets. Conflito de sequência retorna 409.
- Ranking usa period igual a day, week, month, year ou all. Semana começa segunda em São Paulo. A posição usa RANK por XP decrescente com empates e ID crescente para exibição. Até 100 atletas elegíveis por consulta. A data de crédito é a de recebimento. O servidor concede 100 XP pela frequência e 20 pela ficha uma vez ao dia. A validação não comprova esforço físico.
- Feed aceita before com o menor ID recebido. Página de 20. Visibilidade private, following para relação mútua ou public para autenticados. Busca por nome com q de dois ou mais caracteres. Bloqueio remove seguidores nos dois sentidos.
- Código de grupo ou desafio vale 48 horas e a renovação invalida o anterior. Desafios contam XP desde a adesão dentro dos dias locais, com início no dia de criação. Apenas membros consultam. A classificação exige adesão também no perfil.
- Perfil de atleta não acessa admin. Moderador pode consultar e remover posts públicos. Admin também pode suspender ou reativar atletas. Sem APIs para mudar o próprio papel.


## Ligas em v1

Veja [guia de uso](LEAGUES.md) e [OpenAPI](openapi.json). POST leagues devolve id, invite e season. O convite contém um código privado de uso limitado. POST invites/{code}/accept ativa o vínculo. POST seasons/{id}/join inscreve o membro, e POST seasons/{id}/start inicia a competição. O check-in elegível devolve leagues com league, season, name, xp e status. Consulte GET seasons/{id}/ranking e GET seasons/{id}/points. GET admin/leagues retorna contagens agregadas, GET admin/plans lista os planos. Ambos exigem administrador global. Os esquemas de resposta no OpenAPI ainda são genéricos.
