# TESTING

Na raiz, com PowerShell 7, PHP, Node 24 e MariaDB 11.4 para Windows

```powershell
./scripts/test.ps1
```

Passe -Bin com a pasta dos executáveis se necessário. Para incluir o Chrome, configure PLAYWRIGHT_PATH no processo com o caminho de playwright-core. Nesta máquina use

```powershell
$env:PLAYWRIGHT_PATH="$env:USERPROFILE/AppData/Local/Temp/foxvector-playwright"
./scripts/test.ps1
```

Execute em terminal próprio. O harness cria um MariaDB com senha aleatória e banco test em diretório descartável, sobe dois servidores PHP nas portas 18761 e 18762 e remove o diretório ao terminar. Nunca execute o cliente HTTP de testes contra dados reais. O teste de papéis modifica apenas usuários sintéticos no banco test. O navegador usa Chrome headless a 390 × 844.

Passaram em Windows cadastro adulto e recusa de menor, login, rotação, revogação, ficha ABC, catálogo, deduplicação de série, medidas, finalização, reenvio offline e conflito, privacidade entre contas, check-ins concorrentes, XP, ranking semanal, convites, desafio, foto privada, feed, likes, comentários, bloqueio, exportação, exclusão, logout, RBAC e códigos sandbox. O teste no navegador cria conta e ficha, registra série, conclui, consulta ranking e publica. O teste de instalação com -Smoke foi executado duas vezes.

Faltam PHPUnit, carga, virada de dia e fuso, pausa e cronômetro em segundo plano, testes em aparelho, expiração real de convites, B2, isolamento empresarial e webhooks. Meta preliminar para homologação de p95 inferior a 500 ms em leituras simples com 10 clientes simultâneos, ainda sem medição. CI configurada, sem execução remota confirmada.

Rodada adicional com migrations 006 e 007. Passaram preferências, favoritos por usuário, sequência, feed com foto e bloqueio do acesso à foto. node --test apps/mobile/tests/queue.mjs passou nos três casos de cronômetro, preservação da ordem e conflito. Testes no emulador Android e no navegador detalhados em UI_UX_VALIDATION.md. PHPUnit não executado. Composer ausente e o endereço do checksum do PHAR retornou 404.

## TreinoLiga

Defina PLAYWRIGHT_PATH para a instalação do playwright-core com Chrome disponível. Execute ./scripts/test.ps1 para HTTP e web. Para testar a interface em banco separado, exporte Expo Web de apps/mobile para ../../.local/preview com EXPO_PUBLIC_API_URL=/api/v1 e rode ./scripts/test.ps1 -VisualOnly na raiz. A captura usa a API local e contas descartáveis. O teste HTTP verifica encerramento automático com vencimento simulado no banco test.

## Fichas guiadas

Com Node 24 e PLAYWRIGHT_PATH configurado, rode node apps/mobile/tests/programs.cjs para verificar nomes e projeções. Após exportar Expo Web em .local/preview com EXPO_PUBLIC_API_URL=/api/v1, execute ./scripts/test.ps1 -TrainingOnly. O roteiro usa banco descartável, cria liga e desafio, edita a ficha, conclui o treino e verifica sincronização, XP, desafio, histórico e importação. Execute ./scripts/test.ps1 separadamente para regressão HTTP e web. Para regenerar os filmes com Chrome e FFmpeg, use node scripts/render-training.cjs. Para remontar a prévia portátil após os testes, use node scripts/training-preview.cjs.

Testes adicionais com node apps/mobile/tests/captions.cjs e node apps/mobile/tests/videos.cjs após gerar a prévia. Com PLAYWRIGHT_PATH configurado, node scripts/render-training.cjs --sheet produz folhas de contato locais para inspeção. Para renderização parcial, informe os códigos de moves.json como argumentos.
