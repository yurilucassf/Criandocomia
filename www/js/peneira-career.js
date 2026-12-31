/**
 * Dados e regras da Etapa 1: Criação do atleta, posições de linha,
 * briefing do Olheiro (Seu Valdir), lances da Peneira e propostas Sub-20.
 */

export const SKIN_TONES = [
  { id: 'light', hex: '#f2c9a8', label: 'Clara' },
  { id: 'olive', hex: '#dfa97f', label: 'Parda clara' },
  { id: 'tan', hex: '#be7d52', label: 'Morena' },
  { id: 'brown', hex: '#8e5531', label: 'Negra média' },
  { id: 'deep', hex: '#59331d', label: 'Retinta' }
];

export const HAIR_COLORS = [
  { id: 'black', hex: '#1c1816', label: 'Preto' },
  { id: 'brown', hex: '#4a2e1d', label: 'Castanho' },
  { id: 'blonde', hex: '#d7b46a', label: 'Descolorido' },
  { id: 'auburn', hex: '#7a331d', label: 'Ruivo' },
  { id: 'silver', hex: '#c8cdd3', label: 'Prata' },
  { id: 'platinum', hex: '#f1f5f9', label: 'Platinado' },
  { id: 'pink', hex: '#f43f5e', label: 'Rosa Star' },
  { id: 'cyan', hex: '#38bdf8', label: 'Azul Star' }
];

export const BOOT_COLORS = [
  { id: 'emerald', hex: '#23c55e', label: 'Esmeralda' },
  { id: 'gold', hex: '#eab308', label: 'Dourada' },
  { id: 'chalk', hex: '#f5f2e8', label: 'Branca' },
  { id: 'crimson', hex: '#e11d48', label: 'Vermelha' },
  { id: 'cobalt', hex: '#2563eb', label: 'Azul' }
];

export const KIT_PRESETS = [
  {
    id: 'varzea-ouro',
    name: 'Amarelinha Várzea',
    shirt: '#eab308',
    trim: '#14532d',
    shorts: '#1d4ed8',
    socks: '#f5f2e8',
    numberColor: '#14532d'
  },
  {
    id: 'rubro-negro',
    name: 'Rubro-Negro',
    shirt: '#c81e1e',
    trim: '#171717',
    shorts: '#171717',
    socks: '#c81e1e',
    numberColor: '#f5f2e8'
  },
  {
    id: 'alvinegro',
    name: 'Alvinegro Clássico',
    shirt: '#f5f2e8',
    trim: '#141414',
    shorts: '#141414',
    socks: '#f5f2e8',
    numberColor: '#141414'
  },
  {
    id: 'esmeralda',
    name: 'Verde Raiz',
    shirt: '#15803d',
    trim: '#f5f2e8',
    shorts: '#f5f2e8',
    socks: '#15803d',
    numberColor: '#f5f2e8'
  }
];

export const POSITION_ARCHETYPES = {
  CA: { title: 'Matador de Área', keyAttrs: ['finish', 'physical'] },
  PON: { title: 'Velocista de Lado', keyAttrs: ['curve', 'finish'] },
  MEI: { title: 'Maestro Camisa 10', keyAttrs: ['pass', 'curve'] },
  MC: { title: 'Motor Box-to-Box', keyAttrs: ['pass', 'physical'] },
  VOL: { title: 'Cão de Guarda', keyAttrs: ['tackle', 'physical'] },
  LAT: { title: 'Ala de Apoio', keyAttrs: ['tackle', 'pass'] },
  ZAG: { title: 'Xerife da Zaga', keyAttrs: ['tackle', 'physical'] }
};

export const POSITIONS = {
  CA: {
    code: 'CA',
    name: 'Centroavante',
    attrs: { finish: 64, curve: 54, pass: 46, tackle: 32, physical: 60 },
    quote: '“Quero ver faro de gol na área! Recebeu livre, desenha a batida no canto e mostra que não treme na frente do goleiro.”',
    goals: [
      { id: 'goals', label: 'Marcar pelo menos 2 gols', target: 2, stat: 'goals' },
      { id: 'rating', label: 'Terminar com nota ≥ 7.2', target: 7.2, stat: 'rating' },
      { id: 'golaco', label: 'Fazer 1 golaço ou passe decisivo', target: 1, stat: 'highlights' }
    ],
    sequence: [
      { minute: 12, type: 'buildup', label: 'Saída de Pressão', intro: 'Deslize para quebrar a linha na zona verde ou tabelar!' },
      { minute: 28, type: 'playmaker', label: 'Pivô e Assistência', intro: 'Deslize para o ponta disparar nas costas da zaga!' },
      { minute: 44, type: 'freekick', label: 'Falta Perigosa', intro: 'Derrubaram você na entrada da área. Chance de ouro!' },
      { minute: 61, type: 'attack', label: 'Contra-Ataque Rápido', intro: 'Deslize para o colega finalizar ou bata pro gol!' },
      { minute: 76, type: 'penalty', label: 'Pênalti Decisivo', intro: 'Toque de mão na área! Todo mundo olhando para você.' },
      { minute: 88, type: 'attack', label: 'Última Bola do Jogo', intro: 'Bola no seu pé na entrada da área — decida!' }
    ]
  },
  PON: {
    code: 'PON',
    name: 'Ponta',
    attrs: { finish: 58, curve: 62, pass: 55, tackle: 36, physical: 58 },
    quote: '“Cruzar na medida ou cortar na tabela e bater chapado! Mostra visão de jogo, dá assistência e castiga o goleiro.”',
    goals: [
      { id: 'goals', label: 'Participar de 2 gols (gol ou passe)', target: 2, stat: 'contributions' },
      { id: 'rating', label: 'Terminar com nota ≥ 7.2', target: 7.2, stat: 'rating' },
      { id: 'golaco', label: 'Acertar 1 chute com curva ou assistência', target: 1, stat: 'highlights' }
    ],
    sequence: [
      { minute: 14, type: 'playmaker', label: 'Cruzamento / Enfiada', intro: 'O centroavante atacou o primeiro pau — deslize até ele!' },
      { minute: 27, type: 'attack', label: 'Tabela na Ponta', intro: 'Deslize pro colega na área ou bata colocado!' },
      { minute: 43, type: 'freekick', label: 'Falta com Curva', intro: 'Barreira armada. Bate colocado por fora!' },
      { minute: 58, type: 'buildup', label: 'Virada de Jogo', intro: 'Deslize com inteligência até a zona verde ou tabela!' },
      { minute: 74, type: 'attack', label: 'Diagonal Rápida', intro: 'Espaço aberto na ponta: finalize ou sirva o colega!' },
      { minute: 86, type: 'tackle', label: 'Recomposição e Bote', intro: 'O lateral rival puxou o contra-ataque!' }
    ]
  },
  MEI: {
    code: 'MEI',
    name: 'Meia Ofensivo',
    attrs: { finish: 56, curve: 64, pass: 66, tackle: 40, physical: 52 },
    quote: '“A camisa 10 pensa antes dos outros. Acha o passe impossível, bate falta com categoria e deixa sua marca.”',
    goals: [
      { id: 'contrib', label: 'Somar 2 gols ou assistências', target: 2, stat: 'contributions' },
      { id: 'passes', label: 'Acertar 2 passes decisivos', target: 2, stat: 'assists' },
      { id: 'rating', label: 'Terminar com nota ≥ 7.2', target: 7.2, stat: 'rating' }
    ],
    sequence: [
      { minute: 11, type: 'playmaker', label: 'Passe Entrelinhas', intro: 'Atacante escapando entre os zagueiros — deslize!' },
      { minute: 25, type: 'buildup', label: 'Construção sob Pressão', intro: 'Deslize para quebrar a marcação na zona verde!' },
      { minute: 41, type: 'freekick', label: 'Falta Frontal', intro: 'Posição perfeita para bater por cima da barreira.' },
      { minute: 59, type: 'playmaker', label: 'Lançamento Cirúrgico', intro: 'Ponta pediu a bola na corrida — deslize na medida!' },
      { minute: 72, type: 'tackle', label: 'Pressão na Saída', intro: 'Aperta o volante rival para roubar a bola!' },
      { minute: 87, type: 'attack', label: 'Bola Decisiva', intro: 'No seu pé para decidir com gol ou assistência!' }
    ]
  },
  MC: {
    code: 'MC',
    name: 'Meio-Campo',
    attrs: { finish: 50, curve: 56, pass: 64, tackle: 56, physical: 60 },
    quote: '“Motorzinho do time! Quero ver você roubando bola no meio, acelerando com passe limpo e chegando para finalizar.”',
    goals: [
      { id: 'actions', label: 'Acertar 2 ações (passe ou desarme)', target: 2, stat: 'teamActions' },
      { id: 'rating', label: 'Terminar com nota ≥ 7.0', target: 7.0, stat: 'rating' },
      { id: 'contrib', label: 'Marcar 1 gol ou assistência', target: 1, stat: 'contributions' }
    ],
    sequence: [
      { minute: 15, type: 'buildup', label: 'Saída Inteligente', intro: 'Deslize para quebrar a marcação alta na zona verde!' },
      { minute: 29, type: 'playmaker', label: 'Abertura de Jogo', intro: 'Olha o espaço livre — deslize pro ataque!' },
      { minute: 45, type: 'attack', label: 'Chegada de Trás', intro: 'Finalização limpa ou passe pro artilheiro.' },
      { minute: 63, type: 'tackle', label: 'Bote de Recuperação', intro: 'Rival ameaçou puxar o contra-ataque.' },
      { minute: 77, type: 'playmaker', label: 'Enfiada Decisiva', intro: 'Deslize para deixar o centroavante na cara do gol!' },
      { minute: 89, type: 'freekick', label: 'Falta na Intermediária', intro: 'Última chance de colocar a bola na gaveta!' }
    ]
  },
  VOL: {
    code: 'VOL',
    name: 'Volante',
    attrs: { finish: 44, curve: 48, pass: 58, tackle: 66, physical: 64 },
    quote: '“Cão de guarda que sabe jogar! Bote firme na bola sem fazer falta boba e saída de bola qualificada para o ataque.”',
    goals: [
      { id: 'tackles', label: 'Fazer pelo menos 2 desarmes limpos', target: 2, stat: 'tackles' },
      { id: 'passes', label: 'Acertar 1 passe longo / assistência', target: 1, stat: 'assists' },
      { id: 'rating', label: 'Terminar com nota ≥ 7.0', target: 7.0, stat: 'rating' }
    ],
    sequence: [
      { minute: 13, type: 'tackle', label: 'Desarme na Entrada', intro: 'Meia rival avançou com a bola no pé!' },
      { minute: 26, type: 'buildup', label: 'Saída Qualificada', intro: 'Deslize até o colega na zona verde ou tabela!' },
      { minute: 42, type: 'tackle', label: 'Cobertura Rápida', intro: 'Atacante cortou para o meio no 1x1.' },
      { minute: 60, type: 'attack', label: 'Bomba da Intermediária', intro: 'Sobra na segunda bola. Sirva ou bata pro gol!' },
      { minute: 75, type: 'tackle', label: 'Bote Decisivo', intro: 'Se passar, é gol! Acerta o tempo exato.' },
      { minute: 86, type: 'playmaker', label: 'Lançamento Final', intro: 'Deslize pro ataque fechar a vitória!' }
    ]
  },
  LAT: {
    code: 'LAT',
    name: 'Lateral',
    attrs: { finish: 44, curve: 58, pass: 60, tackle: 62, physical: 62 },
    quote: '“Avenida fechada atrás e apoio letal na frente. Marca firme no 1x1 e põe a bola na cabeça do atacante!”',
    goals: [
      { id: 'tackles', label: 'Fazer pelo menos 2 desarmes limpos', target: 2, stat: 'tackles' },
      { id: 'passes', label: 'Acertar 1 assistência / lançamento', target: 1, stat: 'assists' },
      { id: 'rating', label: 'Terminar com nota ≥ 7.0', target: 7.0, stat: 'rating' }
    ],
    sequence: [
      { minute: 14, type: 'tackle', label: 'Duelo na Lateral', intro: 'O ponta adversário partiu para o contra-ataque!' },
      { minute: 31, type: 'playmaker', label: 'Cruzamento Curvado', intro: 'Atacante invadiu a área — deslize na curva!' },
      { minute: 47, type: 'tackle', label: 'Fechando as Costas', intro: 'Rival tentou ganhar na velocidade.' },
      { minute: 64, type: 'buildup', label: 'Saída pelo Corredor', intro: 'Deslize pelo corredor até a zona verde!' },
      { minute: 78, type: 'playmaker', label: 'Apoio em Profundidade', intro: 'Deslize para o meia infiltrar!' },
      { minute: 89, type: 'tackle', label: 'Salva o Empate', intro: 'Última investida deles pela ponta!' }
    ]
  },
  ZAG: {
    code: 'ZAG',
    name: 'Zagueiro',
    attrs: { finish: 38, curve: 42, pass: 52, tackle: 68, physical: 66 },
    quote: '“Aqui não passa nada! Bote limpo no tempo exato da bola, ligação direta segura e presença lá na frente na bola parada.”',
    goals: [
      { id: 'tackles', label: 'Conseguir pelo menos 2 desarmes limpos', target: 2, stat: 'tackles' },
      { id: 'rating', label: 'Terminar com nota ≥ 7.0', target: 7.0, stat: 'rating' },
      { id: 'pass', label: 'Acertar 1 lançamento ou gol na área', target: 1, stat: 'contributions' }
    ],
    sequence: [
      { minute: 10, type: 'tackle', label: '1x1 com o Camisa 9', intro: 'O atacante veio em velocidade contra você!' },
      { minute: 29, type: 'buildup', label: 'Saída de Zaga', intro: 'Deslize com segurança para a zona verde!' },
      { minute: 46, type: 'playmaker', label: 'Ligação Direta', intro: 'Ponta disparou livre — deslize nas costas da zaga!' },
      { minute: 62, type: 'tackle', label: 'Bote Providencial', intro: 'Ele armou a finalização dentro da área!' },
      { minute: 76, type: 'freekick', label: 'Subiu para a Falta', intro: 'Você pegou a sobra na entrada da área!' },
      { minute: 90, type: 'tackle', label: 'Último Desarme', intro: 'Ataque final dos visitantes. Fecha a porta!' }
    ]
  }
};

export const NARRATION_FILLERS = [
  'A arquibancada bate palmas incentivando os garotos.',
  'Seu Valdir anota algo rápido na prancheta à beira do campo.',
  'O jogo fica truncado no meio-campo com muita disputa física.',
  'Boa troca de passes empurrando a marcação para trás.',
  'Os treinadores gritam instruções pedindo compactação.',
  'A bola corre rápida sob a luz do estádio.'
];

export const CLUB_OFFER_TEMPLATES = [
  { id: 'rubro-rj', name: 'Rubro-Negro RJ (Sub-20)', tier: 'Série A · Base', salary: 2800, role: 'Promessa' },
  { id: 'alvinegro-sp', name: 'Alvinegro SP (Sub-20)', tier: 'Série A · Base', salary: 2400, role: 'Reserva em disputa' },
  { id: 'tricolor-sul', name: 'Tricolor do Sul (Sub-20)', tier: 'Série B · Base', salary: 1900, role: 'Titular na base' }
];

export function createDefaultPlayer() {
  return {
    name: 'Lukinhas',
    age: 14,
    foot: 'right',
    position: 'CA',
    skinTone: SKIN_TONES[2].hex,
    hairStyle: 'fade',
    hairColor: HAIR_COLORS[0].hex,
    beardStyle: 'none',
    accessory: 'none',
    celebrationStyle: 'cel_slide',
    shirtStyle: 'untucked', // 'untucked' | 'tucked'
    sleeve: 'short', // 'short' | 'long'
    sockHeight: 'mid', // 'low' | 'mid' | 'high'
    bootColor: BOOT_COLORS[1].hex,
    jerseyNumber: 10,
    kitId: KIT_PRESETS[0].id
  };
}

export function getKitPreset(kitId) {
  return KIT_PRESETS.find((k) => k.id === kitId) || KIT_PRESETS[0];
}

export function evaluateGoals(positionCode, stats, rating) {
  const pos = POSITIONS[positionCode] || POSITIONS.CA;
  const derived = {
    goals: stats.goals,
    assists: stats.assists,
    tackles: stats.tackles,
    rating,
    contributions: stats.goals + stats.assists,
    highlights: stats.golacos + stats.assists,
    teamActions: stats.assists + stats.tackles
  };

  return pos.goals.map((g) => {
    const value = derived[g.stat] ?? 0;
    return {
      ...g,
      current: value,
      achieved: value >= g.target
    };
  });
}

export function buildScoutVerdict(positionCode, stats, rating, scoutInterest) {
  const goalChecks = evaluateGoals(positionCode, stats, rating);
  const passed = goalChecks.filter((g) => g.achieved).length;

  let headline = 'Aprovado na Peneira!';
  let quote = '“Você tem personalidade e talento. Separei três contatos de base Sub-20 aqui na minha prancheta. Escolhe onde quer começar sua história.”';
  let offerCount = 3;

  if (scoutInterest >= 72 || passed === 3) {
    headline = 'Destaque Absoluto!';
    quote = '“Que atuação, garoto! Fazia tempo que não via alguém tão decisivo numa peneira. Os gigantes já ligaram perguntando por você.”';
    offerCount = 3;
  } else if (scoutInterest >= 48 || passed >= 2 || rating >= 6.9) {
    headline = 'Aprovado pelo Olheiro!';
    quote = '“Gostei da sua postura em campo e da coragem nos lances quentes. Tem vaga aberta pra você provar seu valor no Sub-20.”';
    offerCount = 2;
  } else {
    headline = 'Quase Lá — Nova Chance';
    quote = '“Você mostrou lampejos bons, mas oscilou nos momentos decisivos. Um clube regional ainda quer te observar, ou você pode repetir a peneira.”';
    offerCount = 1;
  }

  const offers = CLUB_OFFER_TEMPLATES.slice(0, offerCount).map((tpl, idx) => ({
    ...tpl,
    salary: Math.round(tpl.salary * (1 + Math.max(0, scoutInterest - 50) / 140) * (idx === 0 ? 1.05 : 1))
  }));

  return {
    headline,
    quote,
    goalChecks,
    offers,
    approved: offerCount >= 2
  };
}
