# TreinoLiga by StartFox
Seu treino. Sua liga. Sua evolução.

Em desenvolvimento. Consulte [arquitetura](docs/ARCHITECTURE.md) e [estado](docs/FEATURE_STATUS.md).

[Prévia local de treinos com 10 telas e 104 vídeos](docs/treinos-local.html) · [Guia de programas](docs/TRAINING.md)

## Desenvolvimento local

Use exclusivamente dados sintéticos. Versão parcial, sem liberação para produção. A identidade da raposa é uma proposta para o produto.

Em PowerShell 7 neste computador, a partir da raiz, execute em um terminal próprio

```powershell
./scripts/dev.ps1
```

Abra [landing](http://127.0.0.1:8080/) ou [app](http://127.0.0.1:8080/app). Encerre com Ctrl+C. O script cria um MariaDB exclusivo de desenvolvimento em .local/app, escuta apenas em loopback e conserva os dados. Para outra máquina, informe -Bin com o caminho da pasta bin do MariaDB Windows 11.4 e instale PHP 8.2+ com PDO MySQL, OpenSSL, GD e mbstring. A porta do banco local é 33671. Não reutilize essa configuração em servidor.

1. Crie sua conta de teste em /app#cadastro e faça login.
2. Em Perfil, marque a participação voluntária no ranking e salve.
3. Em Treinos, dê um nome à ficha ABC, selecione exercícios em cada lista e salve. Abra a ficha e inicie A.
4. Registre pelo menos uma série por exercício. A conclusão gera o check-in e avança para B.
5. Confira XP, ranking e histórico. Use Comunidade para publicar ou criar um grupo. Compartilhe o número e o código apenas com convidados.
6. Fotos privadas e exportação JSON ficam em Perfil. Códigos de e-mail em ambiente local ficam na caixa de teste .local/app/mail. Não os publique.

[Instalação alternativa e cPanel](docs/DEPLOYMENT.md) · [Expo](docs/MOBILE_SETUP.md) · [Testes](docs/TESTING.md) · [Contrato](docs/API.md) · [Pendências](docs/FEATURE_STATUS.md)


## Interface nativa

[Guia das ligas](docs/LEAGUES.md) · [Capturas atuais do Expo Web](docs/screenshots/treinoliga/) · [Histórico Android do FoxGym](docs/screenshots/foxgym-android.png) · [Validação das telas](docs/UI_UX_VALIDATION.md)

Use ./scripts/dev.ps1 -Visual somente para QA com dados sintéticos. Essa opção usa .local/dev, separada do banco normal em .local/app. Execute um ambiente por vez.
