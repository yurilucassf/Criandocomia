# GingaSwipe

Jogo de carreira de futebol **3D mobile-first** em português, jogado por deslize (*swipe*), com início na **Peneira / Várzea** sob o olhar do olheiro, customização visual do atleta e estrutura pronta para **iOS e Android** (via **Capacitor + PWA**).

## Etapa 1 (Implementada)
- **Criação do Jogador em 3D ao vivo (girável 360°):** nome/apelido, perna boa (Destro/Canhoto), idade (15/16) e qualquer posição de linha (`CA`, `PON`, `MEI`, `MC`, `VOL`, `LAT`, `ZAG`).
- **Customização de Uniforme refletida no modelo 3D:** **camisa por dentro ou por fora do calção**, manga curta ou longa, altura do meião, cor da chuteira, número nas costas/calção e tom de pele/cabelo (incluindo estilos vibrantes Superstar).
- **Motor 3D Three.js local (`www/vendor/three.module.min.js`):** estádio diurno ensolarado com gramado em faixas de corte e sombras suaves (`PCFSoftShadowMap`), câmera broadcast alta, trilha 3D curva com estrela dourada no alvo, rede com deformação física elástica e câmera lenta em golaços.
- **Controles por deslize (Pointer Events):**
  - Chutes, faltas e passes com curva real (efeito Magnus) e prévia da trajetória no campo.
  - Condução/drible por deslize no estilo *Star Soccer / Soccer Superstar* com corrida animada contínua, marcador ativo e rebote vivo da trave/espalma do goleiro.
  - Desarmes 1x1 com janela de tempo no gramado e carrinho animado.
- **Áudio procedural (Web Audio API):** murmúrio dinâmico de torcida, batida na bola, rede, trave, apito, carrinho e explosão do gol.
- **A Peneira com o Olheiro (Seu Valdir):** briefing com metas específicas para sua posição, narração minuto a minuto e propostas para a Base Sub-20 com salvamento local e código de backup.
- **Treino Livre 3D:** modos rápidos de Chute, Falta, Passe, Drible e Desarme.

## Etapa 2 (Implementada)
- **Central da Carreira com temporadas completas:** `Sub-20` → `Série C` → `Série B` → `Série A` (8 clubes, 14 rodadas em turno e returno + mata-mata G4).
- **Calendário semanal e fôlego natural:** recuperação descansando dias entre treinos e jogos (sem compra de energia).
- **Evolução de Atributos:** treinos simulados (1 dia) ou **Campo 3D (2× XP)**.
- **Técnico (Prof. Marcos):** confiança, titularidade, moral do elenco, conversas semanais, metas e nomes de clubes editáveis na tabela.

## Etapa 3 (Implementada)
- **Contratos & Diretor Rodrigo:** salários semanais, bônus por gol/vitória, negociação (`Renovar +15%`, `Pedir +35%`, `Estrela +60%`) e luvas — 100% com dinheiro ganho jogando.
- **Mercado & Europa:** pedidos de empréstimo (com vaga de titular garantida e retorno ao clube-mãe) e transferências definitivas para `Liga Europa Elite` e `Superliga Europeia` (Champions), com uniformes 3D por clube e nomes editáveis.
- **Idolatria da Torcida:** níveis (`Desconhecido` → `Lenda Eterna`) com multiplicador de imagem nos patrocínios e faixa dinâmica 3D na arquibancada atrás do gol.
- **Patrocinadores & Loja de Chuteiras 3D:** 4 faixas de patrocínio e 6 chuteiras com cor 3D real e bônus efetivos de atributo/OVR.
- **Seleção Brasileira & Prêmios:** barra de convocação, **Copa das Nações** em mata-mata (Quartas → Semifinal → Final com uniforme Amarelinho contra seleções rivais), **Galeria de Troféus** e **Bola de Ouro Superstar**.

## Etapa 4 (Implementada)
- **Jogabilidade Score! Hero (sem drible):** lances em *freeze-frame* tático com passes encadeados até o fim da jogada (gol, objetivo tático de construção, interceptação, defesa ou bola fora). Toque direto no companheiro para passar ou deslize com curva para enfiar no espaço, cruzar (voleio/cabeceio) ou finalizar no gol.
- **Assistências reais e jogadas sem gol (`buildup`):** passe com seu jogador (`★ VOCÊ`) para o companheiro finalizar credita gol + assistência; jogadas de saída de pressão possuem **Zona Alvo 3D** brilhante no gramado.
- **Modo História (`Rua → Terrão → Base → Profissional → Europa → Seleção`):** **Futebol de Rua (`street`)**, **O Terrão (`terrao`)**, **CT Sub-20 (`academy`)** e **Estádio FC27 (`stadium`)**, com episódios e escolhas narrativas interativas na aba **Jornada**.
- **Visual & Animações inspiradas no EA FC27:** estádio noturno/crepúsculo *obsidian* & *electric lime* (`#a3e635`), gramado profundo realista e poses `aimReady`, `callForBall`, `trap`, `passPush` e `header`.
- **Estilo de Vida & Casa 3D Interativa (`Casa 3D`):** 4 imóveis (`Casa da Família` → `Mansão Superstar`), 15 móveis em 5 cômodos (com taças 3D na galeria!), 6 veículos (`Bicicleta` → `Hypercar V12`) com escolha de pintura e rotação 360°. Melhora energia diária, XP de treino e bônus de patrocínio.

## Etapa 5 — `v7` (Implementada)
- **Gráficos EA FC27 & Atmosfera Viva:** 5 padrões de uniforme (liso, listras, faixas, transversal, meio a meio) com nome nas costas, novos cabelos (`Raspado`, `Cachos`, `Coque`), barbas, acessórios, travas metálicas, torcida colorida com cores do mandante, flashes de câmera, fotógrafos, painéis LED animados, refletores volumétricos e clima dinâmico (`Noite`, `Fim de Tarde`, `Chuva` com poças e spray).
- **Jogabilidade Score! Hero 2.0:** câmera lenta tática viva (`0.18×`) durante a mira, passe longo por toque segurado (`≥ 250ms`), comando **De Primeira** engatilhado durante o voo do passe, *cavadinha* (`chipShot`), *trivela*, domínio no peito, bicicleta, novos lances (`Escanteio` e `Contra-ataque 2×1` após desarme limpo), **4 comemorações** interativas, **Replay Action-Cam** e **Visão de Craque** (1 rewind por partida).
- **Casa 3D Viva:** seu avatar e visitante (Biel/Dona Helena) dentro da casa, mural de até 5 camisas históricas emolduradas, modo **Dia/Noite** (luzes quentes, piscina brilhando, tela gamer e faróis acesos), aba **Barbearia/Visual** ao vivo e **Investimentos** que geram renda passiva semanal.
- **Mundo Vivo da Carreira (`world-career.js`):** **GingaGram** (seguidores + feed pós-jogo + coletivas/dilemas), seletor de dificuldade (`Casual` / `Craque` / `Lenda`), **Empresários & Agenciamento**, **Química de Dupla** em campo (com reencontro com o Biel na Série A/Europa), **Artilharia & Garçons** da liga, alerta médico com recuperação no Spa/Crioterapia e **Museu / Histórico de Temporadas**.

## Etapa 7 — `v9`
- **Passe 100% por deslize**: clique curto mostra dica sem desperdiçar o lance; arrastar para um colega destaca `PASSE →` e executa o passe/tabela.
- **Física realista de chute e goleiro**: velocidade calibrada (55–106 km/h), rasteiro real, dispersão em força máxima e tempo de reação humano do goleiro (engano por curva Magnus, visão na falta, contrapé).
- **Gols do adversário**: ataques rivais reais durante a partida entre os lances do jogador, com placares autênticos e narração adaptada por fase (Rua, Terrão, Base, Profissional e Seleção).
- **Casa 3D sem cortes & Bens 3D**: projeção `setViewOffset` enquadrando toda a casa, piscina e garagem sem cortes, modo Dia ensolarado, botão `⛶ Ampliar` e catálogo expandido (7 casas e 9 carros com Patrimônio Total).
- **Janela de Transferências & Contrato Animado**: pedidos de venda/empréstimo só dentro da janela, propostas chegando gradualmente ao avançar dias/jogos e modal oficial de contrato com assinatura SVG e carimbo ao assinar ou recusar.
- **UX direta**: botões normais em grade no Criador, Treino Livre (com sequência/recorde), Bens 3D e Clube, `@GingaGram` interativo, Diário da Carreira, prévia de backup e correção de G4/artilharia.

## Etapa 6 — `v8` (Implementada)
- **Controle 100% do Seu Atleta & Assistência IA:** você sempre controla apenas o seu jogador (`★ VOCÊ #N`), inclusive em ataques e escanteios. Ao tocar em um companheiro (`⚽`), ele finaliza automaticamente para o gol (gerando sua assistência real!), ou devolve uma **tabela 1-2** (`⇄`) no meio-campo na saída de pressão. Badges maiores e sensíveis ao toque direto no nome do colega.
- **Nova Navegação UX/UI Mobile (Bottom Navigation Bar):** dock inferior ergonômico com 6 ícones SVG e pontos de notificação ao vivo (`Jornada`, `Treinos`, `Casa 3D`, `Mercado`, `Loja`, `Clube`), cabeçalho compacto de 2 linhas, **Matchday Hero Card** sem rolagem na aba `Jornada`, CTA de retorno prioritário na tela inicial, stepper guiado `1 → 2 → 3` no Criador, paleta **Obsidian Slate & Electric Lime** unificada e transições suaves.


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
