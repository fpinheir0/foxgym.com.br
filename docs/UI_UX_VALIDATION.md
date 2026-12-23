# TreinoLiga • validação da interface

Em 22/12/2026 o teste de Expo Web gerou [21 capturas](screenshots/treinoliga/) com dados sintéticos e movimento reduzido. As larguras foram 320, 390 e 768 px. O roteiro passou por boas-vindas, início, identidade da liga, revisão, temporada, classificação e lista de ligas. O teste verifica largura do documento, interação e presença de 100 pontos após o check-in.

A comparação manual em 320 px mostrou a classificação plana na primeira versão. A segunda rodada trouxe pódio com aro metálico e posição destacada. O ensaio tem apenas um atleta, com inicial no lugar da foto. A marca e a ação central de Ligas seguem a nova especificação. O início em 320 px exige rolagem para ver o fim do cartão de ranking. A validação das demais telas, fontes ampliadas, teclados, câmeras e áreas seguras em aparelhos físicos continua pendente. Não há comparação automática por pixels.

## Histórico do FoxGym antes da migração

[Comparação de dez telas reais na ordem da referência](screenshots/foxgym-android.png)

A referência enviada orientou a posição da marca, contraste, grid, barra fixa, destaque dos treinos e distribuição do pódio. Nenhuma tela usa o mockup como fundo. Fotos geradas para a aplicação estão em apps/mobile/assets. O retrato de Rafael pertence ao seed de QA. Todos os nomes, pontos e medidas das capturas são dados sintéticos gravados no MariaDB de teste. A raposa é uma proposta FoxGym, sem atribuição de marca oficial da StartFox.

## Ambiente e execução

Expo Go 54.0.8, Android virtual API 37 em modo somente leitura, PNG 1080 × 2400. Capturas nativas com ADB. Inspeção visual manual de miniaturas e capturas individuais. Sem alegação de equivalência pixel a pixel. O formato do emulador é mais alto que o do mockup. Não foram desenhadas molduras de telefone, notch, ícones do sistema ou horário falsos.

1. Use scripts/dev.ps1 -Visual para iniciar a base QA em loopback. O script normal usa banco separado. O seed escreve o segredo temporário de QA apenas em .local, ignorado pelo Git. Mantenha a pasta privada.
2. Com Android virtual exclusivo e Expo Go compatível, scripts/android-preview.ps1 -Start usa emulator-5554, Metro 18081 e API 8080. O script -Name e -Steps aceita coordenadas em pixels e nomes de captura. Confira o tamanho antes de repetir. -Stop encerra o emulador inteiro, use apenas no emulador criado para este ensaio.
3. Para Expo Web, exporte com pnpm exec expo export --platform web --output-dir ../../.local/preview dentro de apps/mobile. Na raiz, configure PLAYWRIGHT_PATH e rode node apps/mobile/tests/visual.cjs com a API de QA ativa. O teste serve assets locais pelo Playwright, usa endpoints reais, verifica largura e salva telas com movimento reduzido. Essa prévia mantém estado apenas na memória. As garantias de SQLite e SecureStore correspondem ao cliente nativo.
4. Para compor a folha de contato por redimensionamento uniforme, execute scripts/contact-sheet.ps1 na raiz. Preserve os PNGs originais para inspeção.

## Comparação por tela

| Tela e evidência | Resultado observado e diferenças |
|---|---|
| [Boas-vindas](screenshots/android/welcome.png) | Marca vetorial, slogan, atletas e CTA. Aumentado o peso de Inter itálico após a primeira captura. Splash nativa configurada com ícone próprio, sem validação independente no Expo Go. |
| [Login](screenshots/android/login.png) e [cadastro](screenshots/android/cadastro.png) | Formulários com campos rotulados e senha oculta. Login executado no Android. Cadastro testado ponta a ponta na web. |
| [Objetivo](screenshots/android/objetivo.png) | Seleção laranja, ícones e etapas. Inclui manutenção. A avaliação completa continua pendente. |
| [Início](screenshots/android/inicio.png) e [ação rápida](screenshots/android/acao.png) | Próxima ficha, frequência, sequência, ranking e desafio. Ação rápida no topo para preservar as cinco abas. O treino C não tem foto específica e usa tratamento neutro. |
| [Fichas](screenshots/android/treinos.png) | Sequência ABC pessoal e destaque da próxima ficha. Removida foto de puxada da ficha de quadríceps. |
| [Biblioteca](screenshots/android/biblioteca.png) | Busca e favoritos. Ícones e nomes substituem fotos indisponíveis. |
| [Supino](screenshots/android/exercicio.png) e [puxada](screenshots/android/puxada.png) | Fotografias ilustrativas. Sem player, instruções técnicas ou dicas fictícias. Histórico e alternativas substituem as abas de orientação pendentes de revisão. |
| [Execução](screenshots/android/execucao.png) | A foto original transbordava a largura. A nova altura baseada na área útil permite ver a série, os campos e o descanso. A captura registra a entrada 040, normalizada depois para 40. |
| [Descanso](screenshots/android/descanso.png), [pausa](screenshots/android/pausa.png) e [retomada](screenshots/android/retomada.png) | O encerramento forçado e a reabertura recuperaram duas séries e os 28 segundos pausados. |
| [Offline](screenshots/android/offline.png), [conclusão](screenshots/android/finalizacao.png) e [histórico](screenshots/android/historico.png) | Removido o túnel da API. Treino finalizado com dois registros de 12 × 40 kg. Reconexão confirmou 960 kg de volume e XP sem duplicar o bônus. A captura inicial de falha traz mensagem em inglês, já localizada no código. |
| [Check-in](screenshots/android/checkin.png) | Tipos, minutos, câmera e galeria. Upload privado validado por HTTP. Não houve captura com câmera física. |
| [Ranking](screenshots/android/ranking.png) | Corrigida inversão de cores de ouro e prata. Primeiro no centro, nomes abreviados e iniciais na ausência de foto. Recortes disponíveis são geral, grupos e desafios. |
| [Desafios](screenshots/android/desafios.png) | Duas capas, participantes e barra animada de dias decorridos. Ainda falta progresso por meta de treinos. |
| [Comunidade](screenshots/android/comunidade.png) | Foto do seed entregue pela API, textos e ações. Sem resumo automático de métricas pessoais nas publicações. |
| [Evolução](screenshots/android/evolucao.png) | Série de cinco medidas, datas, variação e área SVG. Sem zoom ou meta de peso. |
| [Perfil](screenshots/android/perfil.png) | Retrato, nível, estatísticas e menu real. Planos ficam ausentes enquanto não implementados. |
| [Conquistas](screenshots/android/medalhas.png) | Marcos calculados no backend com entrada animada. Faltam artes individuais. |
| [Grupos](screenshots/android/grupos.png) | Grupo privado, participante e renovação de código. |
| [Notificações](screenshots/android/notificacoes.png) | Extrato de XP. Não há entrega push nem preferências por evento. |
| [Configurações](screenshots/android/configuracoes.png) | Adesão ao ranking, foto pública, sincronização e logout. |

## Regressão e limites

A versão Expo Web apresentou largura de 1024 px em janela de 320 px por causa do tamanho intrínseco da foto de fundo. A correção limita a imagem ao contêiner. Corrigida também a leitura da primeira sessão sem cache. O ensaio de boas-vindas, acesso, início e ranking passou em 320 × 640, 390 × 844 e 768 × 1024. [Capturas do navegador](screenshots/expo-web/). A validação automatizada cobre presença de elementos e largura da página. A comparação estética foi manual. As capturas representam momentos diferentes do teste, inclusive antes de pequenos ajustes de texto.

Reanimated aplica transições, pressão de botões, barras, séries, pódio, medalhas, pontos, mudança de estado de desafios, abertura do modal e skeleton. A preferência de movimento reduzido é consultada. Ainda falta testar o encerramento de desafio em tempo real e o comportamento com leitor de tela, fontes ampliadas e movimento reduzido no aparelho. O iOS teve bundle exportado em Windows, sem simulador Apple, Dynamic Island, aparelho físico ou build assinada. A fidelidade final nessas condições segue em aberto.

## Treinos guiados

[24 capturas em Expo Web](screenshots/treinos/) nas larguras de 320, 390 e 768 px com movimento reduzido. Criação, modelos, preferências, editor, agachamento, supino, Coach e conclusão de série de exercícios. O teste verificou largura da página e interações. A inspeção manual encontrou sobreposição da cabeça com o tronco na vista diagonal do supino. O ajuste de câmera e a nova captura em 320 px melhoraram a separação. O navegador também reproduziu os nove MP4 da prévia. Validação visual parcial, sem comparação pixel a pixel, revisão biomecânica ou teste físico.

Treino guiado • [semana](screenshots/android/tl-semana.png), [execução](screenshots/android/tl-guiado.png) e [última série](screenshots/android/tl-concluir.png) no emulador. Expo Web em 320, 390 e 768 px verificou avanço, carga zerada, seis séries reais da sessão de teste e próximo dia B. O teste de término antecipado não gerou séries extras. [Business](academias-demo.html) é um protótipo com troca de perfis e sem autenticação.

## Animações e feed

Inspeção de três poses por movimento em folhas de contato. Ajustados câmera, ancoragem e ângulos dos supinos. Testes geométricos verificaram o enquadramento de 96 quadros por exercício e ângulo. Todos os 104 vídeos da prévia abriram e permitiram avanço no Chrome. Isso não comprova execução biomecânica correta. Expo Web em 320, 390 e 768 px testou puxada frontal, troca de legenda e recuperação de edição. No emulador Android, capturas da [biblioteca](screenshots/android/tl-biblioteca-3d.png), [abdominal bicicleta](screenshots/android/tl-abdominal.png) e [legendas](screenshots/android/tl-legendas.png).
