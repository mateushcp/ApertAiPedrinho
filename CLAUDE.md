# Apertai App - CLAUDE.md

App de replays da Apertai (React Native 0.81 + Expo SDK 54 + TypeScript).
Bundle/package: `com.apertai.app` (iOS e Android). EAS project: `@mateushcp/apertai`.

## REGRAS OBRIGATORIAS

### Classificacao OTA vs Nativa (antes de qualquer commit)
- **OTA (automatico)**: mudanca so-JS/assets (telas, logica, estilos, texto, imagens). NAO bumpa versao.
  Push no `main` publica sozinho via `.github/workflows/ota-update.yml` (`eas update --channel production`).
- **Nativa (manual)**: nova lib com codigo nativo, permissoes, config nativa no app.json, icone/splash, upgrade de SDK.
  EXIGE bump de `expo.version` no app.json -> push na main dispara `.github/workflows/native-release.yml`
  (eas build iOS+Android -> auto-submit nas lojas -> fastlane envia iOS pra revisao).
- Na duvida se uma lib e nativa: se tem pasta android/ios no node_modules dela, e nativa.
- Mudanca nativa sem bump/build = OTA para de chegar nos binarios antigos (fingerprint muda).

### Versionamento
- So `expo.version` no app.json (e package.json). Build number / versionCode sao REMOTOS no EAS
  (`appVersionSource: remote` + `autoIncrement`) — nao editar a mao.
- Antes de release nativa, perguntar ao usuario patch/minor/major.

### OTA / fingerprint
- `runtimeVersion.policy = fingerprint`. O update so chega em binarios com o mesmo fingerprint.
- `.fingerprintignore` exclui eas.json e credentials — nao remover.
- O app checa update ao abrir; se baixar enquanto o splash esta na tela, recarrega na hora
  (`src/hooks/useOtaUpdates.ts`). Senao aplica no proximo launch.
- Conferir: `eas update:list --branch production`.

### Nativo
- NAO existe `ios/` nem `android/` no repo (CNG): o EAS gera no build a partir do app.json.
  Local: `npx expo run:ios` / `npx expo run:android` (gerados ficam gitignorados).

### Credenciais (gitignoradas, em `credentials/`)
- `credentials/ios/AuthKey_2J825FH6P6.p8` — chave App Store Connect (team WNNJ4KX4AX)
- `credentials/android/service-account.json` — service account do Play (mesma do ArenAi)
- Secrets do GitHub: EXPO_TOKEN, ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_CONTENT (.p8 base64), GOOGLE_SERVICE_ACCOUNT_KEY

### Commits
- Portugues sem acentos, `tipo: descricao` (feat, fix, chore).

## ARQUITETURA
- Auth: Firebase Auth (projeto `apertai`, mesmo do site) — email/senha, cadastro, reset, exclusao de conta.
- API de videos: `https://apertai.uc.r.appspot.com` (`/arena`, `/videos/hours`, `/videos/byhour`) — `src/api/apertai.ts`.
  URLs de video sao assinadas e expiram em ~45 min.
- Cidades do seletor: `src/utils/constants.ts` (`CITIES_BY_STATE`) — manter em sincronia com
  `apertai-site-react/src/pages/Videos/components/SearchForm/index.tsx` (cidade nova = so OTA).
- Favoritos ficam no AsyncStorage (`FavoritesContext`).
- Login social: Google nativo (@react-native-google-signin) + Sign in with Apple (so iOS, exigido pela Apple). Android exige SHA-1 das chaves (upload EAS + app signing do Play) cadastrados no app Android do Firebase.
