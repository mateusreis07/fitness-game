# APK de desenvolvimento (EAS Build)

O Expo Go não mede GPS com a tela bloqueada nem exporta imagem do Studio. Para isso o app precisa de uma
**versão de desenvolvimento** própria: um APK gerado na nuvem do Expo (EAS Build) e instalado no celular.
Ele funciona como o Expo Go, mas é só deste app e inclui os módulos nativos dele.

## O que já está pronto no projeto

- `expo-dev-client` (o "Expo Go próprio"), `expo-location` e `expo-task-manager` (GPS, também em segundo plano)
  e `react-native-view-shot` (exportar o card do Studio). Ficam no APK desde já, para não precisar gerar outro
  quando essas funções forem programadas.
- `app.json`: pacote `com.mateusreis07.fitnessfashiongame` e textos das permissões de localização.
- `eas.json`: perfil `development` (APK de desenvolvimento), `preview` (APK normal para testar sem o
  computador) e `production`.

## Passo a passo (uma vez)

1. Crie uma conta gratuita em **expo.dev**.
2. No PowerShell, na pasta do projeto, faça login (a senha você digita no terminal, não passe para o Claude):

```powershell
npx eas-cli login
```

3. Ligue o projeto à sua conta (cria o projeto no expo.dev e grava o `projectId` no `app.json`):

```powershell
npx eas-cli init
```

4. Gere o APK de desenvolvimento (o código é enviado para os servidores do Expo; no plano gratuito pode haver
   fila de alguns minutos até mais de uma hora). Se perguntar sobre criar a chave de assinatura do Android
   (keystore), responda **sim**: ela fica guardada no Expo.

```powershell
npx eas-cli build --platform android --profile development
```

5. Ao terminar, o EAS mostra um link e um QR code do APK. Instale de um destes jeitos:
   - abrir o link no celular e instalar (o Android vai pedir para permitir instalar de fonte desconhecida), ou
   - baixar o APK no computador e, com o cabo ligado, pedir ao Claude para instalar pelo `adb install`.

## Dia a dia com o APK instalado

```powershell
npx expo start --localhost
```

```powershell
& "$env:LOCALAPPDATA\Android\platform-tools\adb.exe" reverse tcp:8081 tcp:8081
```

Abra o app **Fitness Fashion Game** (não o Expo Go) e escolha o servidor `http://127.0.0.1:8081`.
Mudanças de código aparecem na hora, como no Expo Go. Só é preciso gerar outro APK quando entrar um novo
módulo nativo ou mudar permissões no `app.json`.

## APK sem cabo (perfil "preview")

Para usar o app no dia a dia, sem computador, existe o perfil `preview`: o código vai embutido no APK.
Ele é instalado **ao lado** do APK de desenvolvimento, com outro nome ("Fitness Fashion (teste)"), outro
pacote (`com.mateusreis07.fitnessfashiongame.teste`) e dados próprios (`app.config.js` + `APP_VARIANT`
no `eas.json`). Cada mudança de código só chega nele gerando outro APK:

```powershell
npx eas-cli build --platform android --profile preview
```

O APK `preview` é minificado (R8), e o R8 apagava o construtor da tela 3D do `expo-gl`, que não traz
regras próprias: o app fechava ao abrir o Início (`Didn't find a correct constructor`). As regras
`-keep` ficam no plugin `expo-build-properties` do `app.json`; não remova. Ao ver o app de teste fechar
sozinho, ligue o cabo e leia o erro com `adb logcat -b crash -d`.

## Expo Go continua funcionando

Com o `expo-dev-client` instalado, o `npx expo start` passa a abrir no APK próprio por padrão. Para usar o
Expo Go como antes, acrescente `--go`:

```powershell
npx expo start --localhost --go
```

## Rede da empresa (Netskope): erro "self-signed certificate in certificate chain"

No computador da Softplan o Netskope inspeciona o HTTPS com certificado próprio. O Windows confia nele, mas o
Node.js não, e o upload do EAS falha. Os dois certificados públicos (raiz Netskope + CA Softplan) foram
exportados para `%USERPROFILE%\.certs\netskope-softplan.pem`. Antes dos comandos do EAS, no mesmo PowerShell:

```powershell
$env:NODE_EXTRA_CA_CERTS = "$env:USERPROFILE\.certs\netskope-softplan.pem"
```

Isso só acrescenta certificados confiáveis; não desliga a verificação.

## Histórico

- 16/12/2026: projeto `@mateusreis/fitness-fashion-game` criado no expo.dev; keystore gerada na nuvem;
  primeiro build de desenvolvimento enviado.
- 16/12/2026: novo APK de desenvolvimento (entrou `expo-notifications` para o lembrete da ofensiva) e
  primeiro APK `preview` sem cabo.
- 16/12/2026: o 1º APK `preview` fechava sozinho (R8 x `expo-gl`); corrigido com regras ProGuard e novo APK.
- 18/12/2026: novo APK de desenvolvimento: entrou `react-native-health-connect` (importar treinos do relógio pelo
  Health Connect; permissões `health.READ_EXERCISE` e `health.READ_EXERCISE_ROUTES`; Android mínimo 8.0/SDK 26).
  Fica na versão 5.2.0: a 6.x exige React Native 0.89.
