# Testar no celular Android (Expo Go)

O projeto passou nas 20 verificações do `npx expo-doctor` e só usa módulos que já vêm no **Expo Go**
(expo-gl para o 3D, AsyncStorage, SVG, fontes). Para este teste não é preciso gerar APK.

## No celular

1. Instale o **Expo Go** pela Play Store.
2. Se ao abrir o app aparecer aviso de versão de SDK incompatível, atualize o Expo Go (o projeto usa o SDK 58).

## Situação desta máquina (verificado em 15/12/2026)

- Wi-Fi de casa, IP do computador **192.168.0.31**.
- **VPN corporativa ligada** (GlobalProtect, adaptador "Ethernet 2"): pode bloquear o acesso do celular ao
  computador e confundir o Expo na hora de escolher o IP.
- Firewall do Windows ativo, rede marcada como **Pública**, sem regra liberando o Node, e o usuário **não é
  administrador** (não dá para liberar a porta 8081 por conta própria).

Por isso há três caminhos, do mais simples ao mais garantido:

## Opção A — mesma rede Wi-Fi (mais simples, pode ser bloqueada)

Celular e computador no **mesmo Wi-Fi**. No PowerShell, na pasta do projeto:

```powershell
$env:REACT_NATIVE_PACKAGER_HOSTNAME = "192.168.0.31"; npx expo start --lan
```

No Expo Go, toque em **Scan QR code** e leia o QR do terminal (ou "Enter URL manually":
`exp://192.168.0.31:8081`).

- Se o Windows perguntar sobre o firewall para o Node.js, ele vai pedir administrador.
- Se o Expo Go ficar carregando e der erro de conexão, o firewall ou a VPN estão bloqueando → Opção B ou C.
- Desligar a VPN durante o teste pode resolver, mas confira antes se a política da empresa permite.

## Opção B — cabo USB (não depende de Wi-Fi, firewall nem VPN) — usada em 15/12/2026, funcionou

O adb já está em `%LOCALAPPDATA%\Android\platform-tools\adb.exe` (Xiaomi 23028RA60L autorizado).
A cada vez que religar o cabo, rode de novo o `adb reverse` abaixo.

1. No celular: **Configurações → Sobre o telefone → toque 7× em "Número da versão"** para liberar as opções
   do desenvolvedor; depois **Opções do desenvolvedor → Depuração USB** ligada.
2. No computador: baixar o **Android SDK Platform-Tools** (site oficial do Android, developer.android.com),
   extrair numa pasta do usuário (não precisa de administrador).
3. Ligar o cabo, aceitar a pergunta "Permitir depuração USB" no celular e rodar:

```powershell
adb devices
```

```powershell
adb reverse tcp:8081 tcp:8081
```

4. Iniciar o projeto e, no Expo Go, abrir manualmente `exp://127.0.0.1:8081`:

```powershell
npx expo start --localhost
```

O `adb reverse` faz o celular enxergar a porta 8081 do computador pelo cabo.

## Opção C — túnel do Expo (funciona em qualquer rede)

`npx expo start --tunnel` publica o servidor de desenvolvimento por um endereço temporário na internet
(serviço ngrok), e o celular acessa por ele, mesmo com firewall/VPN. Precisa do pacote `@expo/ngrok`.
Como expõe o servidor de desenvolvimento fora da rede, combine com a política da empresa antes de usar no
computador corporativo.

## Problema já resolvido

No Android o `@react-three/fiber` carregava o `three.cjs`, que chama `process.emitWarning` e quebrava todas
as telas com 3D. O `metro.config.js` agora redireciona `three` para `three.module.js`.

## O que testar no celular

Marque em `docs/PENDENCIAS.md` o que funcionar:

- [ ] Cadastro: teclado, validação do @usuário, escolha de base, pele e cabelo.
- [ ] Personagem 3D: aparece, gira com o dedo, a rolagem da tela continua funcionando por cima dele.
- [ ] Desempenho: o 3D fica fluido? O celular esquenta? (Início, Avatar e Studio têm 3D.)
- [ ] Trocar peças no Avatar (moletom, camiseta, puffer) e salvar o look.
- [ ] Atividade simulada (modo teste ×60) → resultado com XP, moedas e missões.
- [ ] Loja, coleções, missões, perfil (incluindo o botão de privacidade), Social e Studio.
- [ ] Fechar e abrir o app de novo: os dados continuam salvos.

O GPS real ainda não está no app (é a próxima etapa e vai exigir uma versão de desenvolvimento própria,
não o Expo Go).
