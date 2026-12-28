# GingaSwipe

Jogo de carreira de futebol **3D mobile-first** em português, jogado por deslize (*swipe*), com início na **Peneira / Várzea** sob o olhar do olheiro, customização visual do atleta e estrutura pronta para **iOS e Android** (via **Capacitor + PWA**).

## Etapa 1 (Implementada)
- **Criação do Jogador em 3D ao vivo (girável 360°):** nome/apelido, perna boa (Destro/Canhoto), idade (15/16) e qualquer posição de linha (`CA`, `PON`, `MEI`, `MC`, `VOL`, `LAT`, `ZAG`).
- **Customização de Uniforme refletida no modelo 3D:** **camisa por dentro ou por fora do calção**, manga curta ou longa, altura do meião, cor da chuteira, número nas costas/calção e tom de pele/cabelo.
- **Motor 3D Three.js local (`www/vendor/three.module.min.js`):** gramado com faixas de corte e sombras suaves (`PCFSoftShadowMap`), refletores noturnos, rede com deformação física elástica, câmera dinâmica adaptativa e câmera lenta em golaços.
- **Controles por deslize (Pointer Events):**
  - Chutes, faltas e passes com curva real (efeito Magnus) e prévia da trajetória no campo.
  - Desarmes 1x1 com janela de tempo no gramado e carrinho animado.
- **Áudio procedural (Web Audio API):** murmúrio dinâmico de torcida, batida na bola, rede, trave, apito, carrinho e explosão do gol.
- **A Peneira com o Olheiro (Seu Valdir):** briefing com metas específicas para sua posição, narração minuto a minuto e propostas para a Base Sub-20 com salvamento local e código de backup.
- **Treino Livre 3D:** modos rápidos de Chute, Passe e Desarme.

## Executar Localmente
```bash
npm start
```
Servidor em `http://localhost:5173`.

## Rodar no iOS e Android

### Opção 1 — Instalação rápida (PWA em tela cheia)
Quando publicado no **GitHub Pages** (HTTPS):
- **iPhone (iOS / Safari):** toque em **Compartilhar** → **Adicionar à Tela de Início**.
- **Android (Chrome):** toque no menu `⋮` → **Instalar app** ou **Adicionar à tela inicial**.

### Opção 2 — App Nativo (Capacitor)
```bash
npm install
npx cap add android && npx cap sync android
npx cap add ios && npx cap sync ios
```
O workflow [mobile-and-pages.yml](.github/workflows/mobile-and-pages.yml) automatiza a publicação do PWA, a compilação do `.apk` Android e a geração do pacote Xcode iOS na nuvem do GitHub.
