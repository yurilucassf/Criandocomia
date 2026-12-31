/**
 * Etapa 4 — Modo História Cinematográfico (Da Rua ao Topo)
 * Cap. 1: Futebol de Rua (street) -> Cap. 2: O Terrão (terrao) -> Cap. 3: A Base (academy)
 * -> Cap. 4: Profissional BR (stadium) -> Cap. 5: Noites Europeias -> Cap. 6: Seleção & Lenda.
 */

import { getLifestyleBonuses } from './lifestyle-3d.js';

export const STORY_CHAPTERS = [
  {
    num: 1,
    id: 'rua',
    title: 'O Garoto da Rua',
    subtitle: 'Vila Esperança · 14 anos',
    venue: 'street',
    desc: 'Onde tudo começou: asfalto gasto, chinelo marcando a trave e toque de primeira com os amigos.'
  },
  {
    num: 2,
    id: 'terrao',
    title: 'Poeira e Suor no Terrão',
    subtitle: 'Terrão São Jorge · 15 anos',
    venue: 'terrao',
    desc: 'Poeira vermelha, alambrado lotado e o olheiro Seu Valdir anotando cada passe decisivo.'
  },
  {
    num: 3,
    id: 'base',
    title: 'A Promessa da Base',
    subtitle: 'CT Sub-20',
    venue: 'academy',
    desc: 'Primeiro alojamento, rotina de treino sério e a luta pela camisa titular no Sub-20.'
  },
  {
    num: 4,
    id: 'pro_br',
    title: 'Luzes do Profissional',
    subtitle: 'Futebol Brasileiro (Série C / B / A)',
    venue: 'stadium',
    desc: 'Estádios lotados, contratos profissionais, imprensa e seus primeiros grandes bens.'
  },
  {
    num: 5,
    id: 'europa',
    title: 'Noites Europeias',
    subtitle: 'Liga Europa & Superliga Champions',
    venue: 'stadium',
    desc: 'O auge tático contra os gigantes do planeta — cada assistência e gol vale ouro.'
  },
  {
    num: 6,
    id: 'lenda',
    title: 'Camisa Amarelinha & Lenda',
    subtitle: 'Seleção Brasileira & Bola de Ouro',
    venue: 'stadium',
    desc: 'Copa das Nações, estante de troféus na mansão e o nome gravado na história do futebol.'
  }
];

export const STREET_KIT = {
  id: 'street-home',
  shirt: '#38bdf8',
  trim: '#0f172a',
  shorts: '#1e293b',
  socks: '#f8fafc',
  numberColor: '#0f172a'
};

export const STREET_OPP_KIT = {
  shirtColor: '#f97316',
  trimColor: '#1e293b',
  shortsColor: '#0f172a',
  socksColor: '#f97316',
  numberColor: '#ffffff'
};

export const TERRAO_KIT = {
  id: 'terrao-vila',
  shirt: '#facc15',
  trim: '#14532d',
  shorts: '#14532d',
  socks: '#facc15',
  numberColor: '#14532d'
};

export const TERRAO_OPP_KIT = {
  shirtColor: '#dc2626',
  trimColor: '#f8fafc',
  shortsColor: '#111827',
  socksColor: '#dc2626',
  numberColor: '#f8fafc'
};

export const INTRO_EPISODES = {
  intro_rua: {
    id: 'intro_rua',
    chapterTag: 'Capítulo 1 · Futebol de Rua',
    speakerAvatar: 'DH',
    speakerName: 'Dona Helena',
    speakerRole: 'Sua mãe · Vila Esperança',
    text: '“Antes de anoitecer volta pra jantar, meu filho! O Biel já está ali na rua com a bola esperando você. Só promete que nunca vai deixar de ouvir a família e jogar com o coração.”',
    choices: [
      { label: '“Pode deixar, mãe! Um dia vou te dar uma casa linda.”', trait: 'family', tag: 'Família +10' },
      { label: '“Vou focar em cada passe e melhorar meu futebol.”', trait: 'focus', tag: 'Foco +10' },
      { label: '“Hoje a gente vai dar show de bola na rua!”', trait: 'flair', tag: 'Ousadia +10' }
    ]
  },
  intro_terrao: {
    id: 'intro_terrao',
    chapterTag: 'Capítulo 2 · O Terrão',
    speakerAvatar: 'TZ',
    speakerName: 'Tio Zeca',
    speakerRole: 'Técnico da Várzea · São Jorge',
    text: '“Olha pro alambrado, garoto! O Seu Valdir, olheiro da base, veio ver nossa final hoje. Nada de segurar a bola: tabela com os companheiros, quebra a linha e decide quando aparecer o espaço!”',
    choices: [
      { label: '“Vou jogar pro time e criar chances pros meus amigos.”', trait: 'focus', tag: 'Coletivo' },
      { label: '“Vou mostrar personalidade e bater pro gol se sobrar.”', trait: 'flair', tag: 'Decisivo' },
      { label: '“Isso é pela Vila e por todo mundo que acredita na gente.”', trait: 'family', tag: 'Líder' }
    ]
  }
};

export const CAREER_EPISODES = [
  {
    id: 'ep_base_arrival',
    chapterTag: 'Capítulo 3 · A Base',
    speakerAvatar: 'DH',
    speakerName: 'Dona Helena',
    speakerRole: 'Ligação do Alojamento',
    text: '“Filho, como tá o alojamento do clube? Dá saudade de ouvir você rindo na sala. Qual vai ser seu foco nesse começo de Sub-20?”',
    choices: [
      { label: '“Focar nos treinos e dormir cedo pra virar titular.”', effect: { coachTrust: 6, energy: 10 }, feedback: 'Prof. Marcos elogiou sua disciplina (+6 Técnico, +10 Energia).' },
      { label: '“Ajudar em casa assim que cair meu primeiro salário.”', effect: { familyJoy: 10, wallet: 400 }, feedback: 'Família unida! (+10 Família, apoio extra +R$ 400).' },
      { label: '“Conquistar a torcida da base com passes mágicos.”', effect: { fanSupport: 8, squadMorale: 5 }, feedback: 'A torcida abraçou você! (+8 Torcida, +5 Moral).' }
    ]
  },
  {
    id: 'ep_first_paycheck',
    chapterTag: 'Capítulo 3 · Primeiro Dinheiro',
    speakerAvatar: 'BI',
    speakerName: 'Biel',
    speakerRole: 'Amigo da Rua',
    text: '“Mano, você já juntou uma grana boa jogando bola! Vai deixar parado ou já quer melhorar seu estilo de vida e estrutura?”',
    choices: [
      { label: '“Mandar uma parte pra melhorar a casa da minha mãe.”', effect: { familyJoy: 14, fanSupport: 5 }, feedback: 'Dona Helena se emocionou! (+14 Família, +5 Torcida).' },
      { label: '“Guardar pra mobiliar meu quarto e comprar academia.”', effect: { wallet: 500, energy: 12 }, feedback: 'Mentalidade profissional! (+R$ 500, +12 Energia).' },
      { label: '“Chamar os caras da base pra um lanche e resenha.”', effect: { squadMorale: 10, coachTrust: 3 }, feedback: 'Vestiário fechado com você! (+10 Moral, +3 Técnico).' }
    ]
  },
  {
    id: 'ep_pro_debut',
    chapterTag: 'Capítulo 4 · Profissional',
    speakerAvatar: 'IM',
    speakerName: 'Repórter Carla',
    speakerRole: 'Entrevista Pós-Estreia',
    text: '“Você saiu da rua, passou pelo terrão e agora joga sob os refletores do profissional! Que recado você manda para a torcida?”',
    choices: [
      { label: '“Vim trabalhar humilde e ajudar o time com gols e passes.”', effect: { coachTrust: 8, fanSupport: 6 }, feedback: 'Entrevista impecável! (+8 Técnico, +6 Torcida).' },
      { label: '“Minha história é da Vila — quero ser ídolo desse clube!”', effect: { fanSupport: 14, squadMorale: 4 }, feedback: 'A arquibancada foi à loucura! (+14 Torcida, +4 Moral).' },
      { label: '“O objetivo é chegar na Europa e na Seleção Brasileira.”', effect: { callUpScore: 10, fanSupport: 4 }, feedback: 'Ambição repercutiu no país! (+10 Seleção, +4 Torcida).' }
    ]
  },
  {
    id: 'ep_first_house_car',
    chapterTag: 'Estilo de Vida · Conquista',
    speakerAvatar: 'DH',
    speakerName: 'Dona Helena',
    speakerRole: 'Visita à Sua Nova Casa',
    text: '“Meu Deus, filho… lembra daquele golzinho de chinelo no asfalto? Olha essa casa, esses móveis, esse carro na garagem! Eu tenho tanto orgulho de você!”',
    choices: [
      { label: '“Essa conquista é metade sua, mãe. Agora vamos mais longe!”', effect: { familyJoy: 16, energy: 15, fanSupport: 6 }, feedback: 'Momento inesquecível! (+16 Família, +15 Energia, +6 Torcida).' },
      { label: '“Agora é treinar dobrado na estrutura de casa!”', effect: { coachTrust: 6, wallet: 1500 }, feedback: 'Foco de astro! (+6 Técnico, +R$ 1.500 bônus de imagem).' },
      { label: '“Fazer um churrasco com o time inteiro pra comemorar.”', effect: { squadMorale: 12, coachTrust: 4 }, feedback: 'Elenco unido! (+12 Moral, +4 Técnico).' }
    ]
  },
  {
    id: 'ep_europe_dream',
    chapterTag: 'Capítulo 5 · Europa',
    speakerAvatar: 'DR',
    speakerName: 'Diretor Rodrigo',
    speakerRole: 'Boas-Vindas à Elite Europeia',
    text: '“Agora os olhos do mundo estão em você. As câmeras e os patrocinadores acompanham cada passo — dentro do gramado e no seu estilo de vida.”',
    choices: [
      { label: '“Quero conquistar a Europa e brigar pela Bola de Ouro.”', effect: { callUpScore: 12, coachTrust: 6 }, feedback: 'Moral de estrela europeia! (+12 Seleção, +6 Técnico).' },
      { label: '“Focar em contratos de imagem e crescer minha marca.”', effect: { wallet: 4000, fanSupport: 8 }, feedback: 'Bônus comercial! (+R$ 4.000, +8 Torcida).' },
      { label: '“Manter as raízes da rua mesmo nos maiores estádios.”', effect: { familyJoy: 10, fanSupport: 12 }, feedback: 'Ídolo do povo! (+10 Família, +12 Torcida).' }
    ]
  },
  {
    id: 'ep_selecao_dream',
    chapterTag: 'Capítulo 6 · Seleção Brasileira',
    speakerAvatar: 'BI',
    speakerName: 'Biel',
    speakerRole: 'Mensagem da Vila',
    text: '“IRMÃO, A RUA INTEIRA PAROU PRA VER SUA CONVOCAÇÃO! A gente pintou o asfalto de verde e amarelo. Traz a Copa das Nações pra casa!”',
    choices: [
      { label: '“Vou honrar a Amarelinha do primeiro ao último minuto!”', effect: { fanSupport: 15, energy: 15 }, feedback: 'O Brasil está com você! (+15 Torcida, +15 Energia).' },
      { label: '“Obrigado por nunca esquecer quem começou na rua!”', effect: { familyJoy: 15, squadMorale: 8 }, feedback: 'Coração gigante! (+15 Família, +8 Moral).' },
      { label: '“Agora o foco é a taça e a Bola de Ouro na galeria!”', effect: { wallet: 3000, coachTrust: 5 }, feedback: 'Espírito de campeão! (+R$ 3.000, +5 Técnico).' }
    ]
  },
  {
    id: 'ep_biel_reunion',
    chapterTag: 'Reencontro · Raízes da Rua',
    speakerAvatar: 'BI',
    speakerName: 'Biel',
    speakerRole: 'Novo Companheiro de Elenco',
    text: '“Olha pra nós dois agora, irmão! Da calçada de chinelo pro mesmo vestiário profissional. Lembra da nossa tabela?”',
    choices: [
      { label: '“Aqui é a dupla da Vila — vamos encher a rede de gols!”', effect: { squadMorale: 10, fanSupport: 8 }, feedback: 'Dupla reativada! (+10 Moral, +8 Torcida).' },
      { label: '“Vou te procurar sempre dentro da área, parceiro.”', effect: { coachTrust: 5, familyJoy: 10 }, feedback: 'Conexão especial em campo (+5 Técnico, +10 Família).' }
    ]
  },
  {
    id: 'ep_first_trophy',
    chapterTag: 'Conquista · Primeiro Título',
    speakerAvatar: 'DH',
    speakerName: 'Dona Helena',
    speakerRole: 'Abraço no Gramado',
    text: '“Eu guardei cada recorte seu desde o terrão. Segurar essa taça com você aqui é o dia mais feliz das nossas vidas!”',
    choices: [
      { label: '“Essa medalha é sua, mãe. Obrigado por nunca desistir!”', effect: { familyJoy: 18, fanSupport: 10 }, feedback: 'Momento eterno! (+18 Família, +10 Torcida).' },
      { label: '“É só o começo — quero encher a galeria da nossa casa!”', effect: { callUpScore: 10, coachTrust: 6 }, feedback: 'Mentalidade vencedora! (+10 Seleção, +6 Técnico).' }
    ]
  },
  {
    id: 'ep_tough_loss',
    chapterTag: 'Superação · Pós-Derrota',
    speakerAvatar: 'PM',
    speakerName: 'Prof. Marcos',
    speakerRole: 'Conversa no Vestiário',
    text: '“Futebol cobra caro quando a gente pisca. A derrota dói, mas é ela que separa promessa de ídolo. Como você reage?”',
    choices: [
      { label: '“Cabeça erguida! Amanhã sou o primeiro no treino.”', effect: { coachTrust: 7, energy: 10 }, feedback: 'Liderança no vestiário! (+7 Técnico, +10 Energia).' },
      { label: '“Vou assumir a culpa e responder à torcida no próximo jogo.”', effect: { fanSupport: 9, squadMorale: 5 }, feedback: 'Personalidade forte! (+9 Torcida, +5 Moral).' }
    ]
  },
  {
    id: 'ep_transfer_farewell',
    chapterTag: 'Novo Capítulo · Despedida',
    speakerAvatar: 'TO',
    speakerName: 'Torcida do Clube',
    speakerRole: 'Carta de Despedida',
    text: '“O aeroporto lotou para agradecer sua passagem. Uma nova camisa te espera agora — que recado você deixa na saída?”',
    choices: [
      { label: '“Obrigado por tudo! Essa torcida sempre estará no coração.”', effect: { fanSupport: 12, familyJoy: 8 }, feedback: 'Portas abertas para sempre! (+12 Torcida, +8 Família).' },
      { label: '“Vou levar o nome desse clube para o topo do mundo!”', effect: { callUpScore: 8, wallet: 1200 }, feedback: 'Bônus de imagem na despedida! (+8 Seleção, +R$ 1.200).' }
    ]
  }
];

export const STAGE_NARRATION_FILLERS = {
  street: [
    'Os vizinhos acompanham da calçada gritando cada drible.',
    'Dona Helena espreita da janela torcendo pelo seu lance.',
    'Um carro para na esquina esperando a bola passar.',
    'Biel pede a bola batendo palma no asfalto quente.',
    'O cachorro da vila quase entra no campinho!'
  ],
  terrao: [
    'A poeira vermelha sobe com cada arrancada no barro.',
    'Seu Valdir anota algo rápido na prancheta no alambrado.',
    'Tio Zeca grita da beira do campo pedindo tabela rápida.',
    'A torcida do bairro batuca no alambrado apoiando o time.',
    'Bola viva e muita raça no Terrão São Jorge!'
  ],
  sub20: [
    'Os olheiros do profissional acompanham da tribuna do CT.',
    'Prof. Marcos pede compactação e troca de passes rápida.',
    'A base acelera o ritmo sob os aplausos no centro de treino.',
    'Boa movimentação dos jovens abrindo espaço entrelinhas.',
    'A bola corre limpa no gramado do CT Sub-20.'
  ],
  pro: [
    'A arquibancada pulsa com cantos e bandeirões tremulando!',
    'Prof. Marcos gesticula da área técnica ajustando o ataque.',
    'Flashes da imprensa disparam a cada chegada perigosa.',
    'O estádio inteiro prende a respiração no meio-campo.',
    'Ritmo altíssimo sob os refletores do profissional!',
    'A torcida empurra o time cantando sem parar.'
  ],
  selecao: [
    'O mar verde-amarelo canta o hino nas arquibancadas!',
    'O país inteiro acompanha cada toque da Amarelinha.',
    'Clima de decisão na Copa das Nações — nervos à flor da pele.',
    'A comissão técnica pede frieza e toque rápido no campo rival.',
    'A bola corre veloz sob a pressão da camisa pentacampeã!'
  ]
};

export function getStageNarrationFillers(matchKind, divisionId = 'sub20') {
  if (matchKind === 'street') return STAGE_NARRATION_FILLERS.street;
  if (matchKind === 'terrao') return STAGE_NARRATION_FILLERS.terrao;
  if (matchKind === 'selecao') return STAGE_NARRATION_FILLERS.selecao;
  if (divisionId === 'sub20') return STAGE_NARRATION_FILLERS.sub20;
  return STAGE_NARRATION_FILLERS.pro;
}

export function buildStreetMatch(player) {
  const isDef = player?.position === 'ZAG' || player?.position === 'LAT' || player?.position === 'VOL';
  const plays = isDef
    ? [
        { minute: 12, type: 'buildup', label: 'Saída na Calçada', intro: 'Deslize para um amigo na zona verde ou tabele!', difficulty: 0.78 },
        { minute: 26, type: 'tackle', label: 'Marcação no Asfalto', intro: 'O rival da rua vizinha tentou invadir!', difficulty: 0.78 },
        { minute: 41, type: 'playmaker', label: 'Passe pro Biel', intro: 'Deslize até o Biel para ele finalizar no gol!', difficulty: 0.78 },
        { minute: 56, type: 'attack', label: 'Golzinho Decisivo', intro: 'Deslize pro colega marcar ou bata pro gol!', difficulty: 0.76 }
      ]
    : [
        { minute: 11, type: 'buildup', label: 'Tabela na Calçada', intro: 'Deslize até um amigo na zona verde ou arme tabela!', difficulty: 0.76 },
        { minute: 25, type: 'playmaker', label: 'Passe pro Biel', intro: 'Deslize até o Biel para ele bater pro gol!', difficulty: 0.76 },
        { minute: 42, type: 'attack', label: 'Chance na Rua', intro: 'Sirva seu amigo com um deslize ou chute no canto!', difficulty: 0.78 },
        { minute: 58, type: 'attack', label: 'Golzinho da Rua', intro: 'Última bola antes de anoitecer! Faça o gol da vitória!', difficulty: 0.76 }
      ];
  return {
    venue: 'street',
    homeCode: 'RUA',
    awayCode: 'VIZ',
    homeKit: STREET_KIT,
    oppKit: STREET_OPP_KIT,
    contextLabel: 'Cap. 1 · Futebol de Rua',
    sequence: plays
  };
}

export function buildTerraoMatch(player) {
  const isDef = player?.position === 'ZAG' || player?.position === 'LAT' || player?.position === 'VOL';
  const plays = isDef
    ? [
        { minute: 14, type: 'buildup', label: 'Saída na Poeira', intro: 'Seu Valdir observa! Deslize até a zona verde.', difficulty: 0.88 },
        { minute: 29, type: 'tackle', label: 'Bote no Terrão', intro: 'Atacante rival avançando no barro — desarme limpo!', difficulty: 0.86 },
        { minute: 44, type: 'playmaker', label: 'Lançamento da Várzea', intro: 'Deslize até o colega livre para o gol!', difficulty: 0.86 },
        { minute: 62, type: 'tackle', label: 'Último Homem', intro: 'Se passar, é gol! Acerte o tempo exato.', difficulty: 0.88 },
        { minute: 81, type: 'attack', label: 'Sobra na Final', intro: 'Deslize pro gol ou sirva seu companheiro!', difficulty: 0.86 }
      ]
    : [
        { minute: 12, type: 'buildup', label: 'Saída na Poeira', intro: 'Seu Valdir anota! Deslize para quebrar a linha.', difficulty: 0.85 },
        { minute: 28, type: 'playmaker', label: 'Assistência da Várzea', intro: 'Deslize para o #9 sair na cara do gol!', difficulty: 0.86 },
        { minute: 45, type: 'freekick', label: 'Falta no Terrão', intro: 'Capricha na curva por fora da barreira!', difficulty: 0.88 },
        { minute: 64, type: 'attack', label: 'Ataque Combinado', intro: 'Deslize até o parceiro ou finalize colocado!', difficulty: 0.88 },
        { minute: 83, type: 'attack', label: 'Bola do Título da Vila', intro: 'Mostre para o olheiro que você merece a Base!', difficulty: 0.88 }
      ];
  return {
    venue: 'terrao',
    homeCode: 'VIL',
    awayCode: 'MOR',
    homeKit: TERRAO_KIT,
    oppKit: TERRAO_OPP_KIT,
    contextLabel: 'Cap. 2 · Copa do Terrão',
    sequence: plays
  };
}

export function ensureStoryFields(career, seedStory = null) {
  if (!career) return career;
  if (!career.story || typeof career.story !== 'object') {
    career.story = {
      chapterNum: 3,
      completedEpisodes: [],
      pendingEpisodeId: null,
      pendingToughLoss: false,
      pendingTransferClub: null,
      traits: { family: 0, focus: 0, flair: 0 },
      journal: [
        'Você começou jogando no asfalto da Vila Esperança.',
        'Brilhou na poeira do Terrão São Jorge e chamou atenção de Seu Valdir.'
      ]
    };
  }
  if (seedStory && typeof seedStory === 'object') {
    if (seedStory.traits) {
      career.story.traits = { ...career.story.traits, ...seedStory.traits };
    }
    if (Array.isArray(seedStory.journal) && seedStory.journal.length) {
      career.story.journal = [...new Set([...seedStory.journal, ...career.story.journal])].slice(0, 14);
    }
  }
  if (!Array.isArray(career.story.completedEpisodes)) career.story.completedEpisodes = [];
  if (!Array.isArray(career.story.journal)) career.story.journal = [];
  if (!career.story.traits) career.story.traits = { family: 0, focus: 0, flair: 0 };
  updateChapterNumber(career);
  return career;
}

export function updateChapterNumber(career) {
  const divId = career?.season?.divisionId || 'sub20';
  let ch = 3;
  if (career?.nationalTeam?.tournament || (career?.nationalTeam?.titles || 0) > 0 || (career?.careerTotals?.ballonDor || 0) > 0) {
    ch = 6;
  } else if (divId === 'europaLiga' || divId === 'championsElite') {
    ch = 5;
  } else if (divId === 'serieC' || divId === 'serieB' || divId === 'serieA') {
    ch = 4;
  }
  career.story.chapterNum = ch;
  return ch;
}

export function getCurrentChapter(career) {
  const num = career ? updateChapterNumber(career) : 1;
  return STORY_CHAPTERS.find((c) => c.num === num) || STORY_CHAPTERS[2];
}

export function getVenueForCareer(career) {
  return getCurrentChapter(career).venue || 'academy';
}

export function checkAndUnlockStoryEpisodes(career) {
  ensureStoryFields(career);
  const s = career.story;
  updateChapterNumber(career);

  const done = (id) => s.completedEpisodes.includes(id);
  const divId = career.season?.divisionId || 'sub20';
  const lsLevel = getLifestyleBonuses(career).level;

  // Never trigger Sub-20 dorm call once player is already in pro or Europe!
  if (divId !== 'sub20' && !done('ep_base_arrival')) {
    s.completedEpisodes.push('ep_base_arrival');
    if (s.pendingEpisodeId === 'ep_base_arrival') s.pendingEpisodeId = null;
  }

  if (s.pendingEpisodeId) return s.pendingEpisodeId;

  if (!done('ep_base_arrival') && divId === 'sub20') {
    s.pendingEpisodeId = 'ep_base_arrival';
  } else if (!done('ep_transfer_farewell') && s.pendingTransferClub) {
    s.pendingEpisodeId = 'ep_transfer_farewell';
  } else if (!done('ep_tough_loss') && s.pendingToughLoss) {
    s.pendingEpisodeId = 'ep_tough_loss';
  } else if (!done('ep_first_trophy') && (career.trophies?.length || 0) >= 1) {
    s.pendingEpisodeId = 'ep_first_trophy';
  } else if (!done('ep_biel_reunion') && (career.squadPartners || []).some((p) => p.id === 'p7-biel')) {
    s.pendingEpisodeId = 'ep_biel_reunion';
  } else if (!done('ep_first_paycheck') && (career.wallet || 0) >= 3500) {
    s.pendingEpisodeId = 'ep_first_paycheck';
  } else if (!done('ep_pro_debut') && (divId === 'serieC' || divId === 'serieB' || divId === 'serieA')) {
    s.pendingEpisodeId = 'ep_pro_debut';
  } else if (!done('ep_first_house_car') && lsLevel >= 3) {
    s.pendingEpisodeId = 'ep_first_house_car';
  } else if (!done('ep_europe_dream') && (divId === 'europaLiga' || divId === 'championsElite')) {
    s.pendingEpisodeId = 'ep_europe_dream';
  } else if (!done('ep_selecao_dream') && (career.nationalTeam?.tournament || (career.nationalTeam?.caps || 0) > 0)) {
    s.pendingEpisodeId = 'ep_selecao_dream';
  }
  return s.pendingEpisodeId;
}

export function getPendingStoryEpisode(career) {
  ensureStoryFields(career);
  const id = career.story.pendingEpisodeId;
  if (!id) return null;
  return CAREER_EPISODES.find((ep) => ep.id === id) || null;
}

export function applyStoryEpisodeChoice(career, episodeId, choiceIndex) {
  ensureStoryFields(career);
  const ep = CAREER_EPISODES.find((e) => e.id === episodeId);
  if (!ep) return { ok: false, message: 'Episódio não encontrado.' };
  const choice = ep.choices[choiceIndex] || ep.choices[0];
  const eff = choice.effect || {};

  if (eff.coachTrust) career.coachTrust = Math.max(5, Math.min(100, (career.coachTrust || 50) + eff.coachTrust));
  if (eff.fanSupport) career.fanSupport = Math.max(5, Math.min(100, (career.fanSupport || 30) + eff.fanSupport));
  if (eff.squadMorale) career.squadMorale = Math.max(10, Math.min(100, (career.squadMorale || 50) + eff.squadMorale));
  if (eff.energy) career.energy = Math.max(15, Math.min(100, (career.energy || 70) + eff.energy));
  if (eff.wallet) career.wallet = (career.wallet || 0) + eff.wallet;
  if (eff.familyJoy && career.lifestyle) {
    career.lifestyle.familyJoy = Math.min(100, (career.lifestyle.familyJoy || 60) + eff.familyJoy);
  }
  if (eff.callUpScore && career.nationalTeam) {
    career.nationalTeam.callUpScore = Math.min(100, (career.nationalTeam.callUpScore || 18) + eff.callUpScore);
  }

  if (ep.id === 'ep_tough_loss') career.story.pendingToughLoss = false;
  if (ep.id === 'ep_transfer_farewell') career.story.pendingTransferClub = null;

  if (!career.story.completedEpisodes.includes(ep.id)) {
    career.story.completedEpisodes.push(ep.id);
  }
  career.story.pendingEpisodeId = null;
  career.story.journal.unshift(`${ep.chapterTag}: ${choice.feedback}`);
  career.story.journal = career.story.journal.slice(0, 14);

  return { ok: true, message: choice.feedback };
}
