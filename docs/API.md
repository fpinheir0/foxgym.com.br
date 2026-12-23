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

## Histórico por exercício

GET /api/v1/exercises/{id}/history exige autenticação. Retorna até 30 sessões finalizadas do atleta, da mais recente à mais antiga. Campos ID, DH_FIM em UTC, series, maxKg, reps e volume. Retorna lista vazia sem registros e 404 para exercício inexistente. O editor reutiliza POST /workout-plans sem alteração de contrato.

POST /workout-plans aceita goals opcional, alinhado com days por posição. Cada item contém weekday (0 livre, 1 segunda até 7 domingo) e targets na ordem dos exercícios, com sets e reps inteiros positivos. Limites de 200 séries por dia e 500 repetições por série. A resposta individual devolve TX_METAS ou null nas fichas anteriores. A sincronização preserva exclusivamente séries registradas.

Os 104 vídeos usam a rota de arquivos /movements/{slug}.mp4 com suporte a intervalos. O script público /captions.js gera texto no dispositivo. Não houve alteração nos contratos autenticados de posts, comentários ou mídia.
