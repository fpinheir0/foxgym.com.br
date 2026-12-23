# MOBILE_SETUP

Cliente Expo SDK 54, React Native 0.81, TypeScript, Router, SecureStore, Crypto e SQLite. Instale Node 24 e pnpm 11 e use uma development build compatível. Configure EXPO_PUBLIC_API_URL em apps/mobile/.env com a URL completa até /api/v1, sem barra final. Nunca use secrets nesse prefixo. Um telefone não alcança o loopback do computador diretamente. Prefira homologação HTTPS isolada. Para emulador Android conectado por USB, use adb reverse tcp:8080 tcp:8080 e configure http://127.0.0.1:8080/api/v1 somente em desenvolvimento se o runtime permitir HTTP.

```sh
cd apps/mobile
pnpm install --frozen-lockfile --ignore-scripts
pnpm typecheck
pnpm start
```

Entre, sincronize, crie ABC com três códigos, inicie, desconecte e registre séries. Feche o processo e confira a recuperação após abrir de novo. Finalize e reconecte. A fila tenta novamente em primeiro plano após 5 s, 10 s e intervalos crescentes até 5 minutos. Sincronizar permite nova tentativa manual. Confirme o histórico na web. Os UUIDs persistem com as séries. O primeiro conflito interrompe a fila para preservar dados. Ainda falta interface para resolver conflitos. Não desinstale com dados pendentes.

Perfis EAS e identificadores são provisórios. Nenhuma build assinada ou submissão. A validação local gerou bundles Hermes para iOS e Android. Ainda faltam QA em aparelhos, gestão de cache cifrado, notificações e componentes da stack especificada.

Para este computador, o pnpm também pode ser chamado via node C:/Users/Administrador/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pnpm/bin/pnpm.cjs em apps/mobile. A interface utiliza Inter, Ionicons, React Native SVG, Reanimated, Expo Image Picker e Image Manipulator. Ver UI_UX_VALIDATION.md para capturas em Android e Expo Web.
