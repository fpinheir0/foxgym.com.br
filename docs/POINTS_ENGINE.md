# Pontuação

O servidor grava o check-in e avalia cada temporada elegível na mesma transação. A chave do check-in é única por atleta. A repetição não gera XP. O saldo global é separado da soma de cada liga.

Cada dia elegível rende até 100 XP. A primeira ficha concluída do dia pode acrescentar até 20 XP. O limite semanal é de 1 a 7 dias. A semana começa na segunda-feira local. O razão guarda crédito e estorno em linhas separadas. Consulte GET /seasons/{id}/points para o extrato próprio.

A fila móvel envia occurredAt em milissegundos UTC. Horários anteriores à inscrição ou ativação, mais de 24 horas atrasados ou mais de 60 segundos no futuro não geram pontos de liga. Clientes anteriores sem o campo usam a data do servidor. O saldo global mantém o dia de recepção.
