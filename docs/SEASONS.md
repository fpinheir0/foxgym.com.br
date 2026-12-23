# Temporadas

Rascunhos aceitam ajustes com PATCH e incremento de versão. O início congela regras e exige exclusividade de temporada ativa na liga. Datas são inclusivas no fuso IANA da temporada. O padrão é hoje mais 29 dias. A meta semanal individual é copiada na inscrição.

Após a data final, novos treinos deixam de contar. O encerramento administrativo congela o resultado individual geral e permite duplicar a disputa. O encerramento é idempotente. O resultado geral de equipes também fica congelado. Recortes semanais e mensais são recalculados. O comando php scripts/close-seasons.php encerra temporadas vencidas sem revisões pendentes. O agendamento externo permanece desativado.
