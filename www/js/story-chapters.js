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
  }
];

export function buildStreetMatch(player) {
  const isDef = player?.position === 'ZAG' || player?.position === 'LAT' || player?.position === 'VOL';
  const plays = isDef
    ? [
        { minute: 12, type: 'buildup', label: 'Saída na Calçada', intro: 'Troque 2 passes até a zona verde para sair da pressão!', startAt: 'hero', difficulty: 0.78 },
        { minute: 26, type: 'tackle', label: 'Marcação no Asfalto', intro: 'O rival da rua vizinha tentou invadir!', difficulty: 0.78 },
        { minute: 41, type: 'playmaker', label: 'Passe pro Biel', intro: 'Clique ou deslize até o Biel para armar o gol!', startAt: 'hero', difficulty: 0.78 },
        { minute: 56, type: 'attack', label: 'Golzinho Decisivo', intro: 'Combine com o time e marque o gol da vitória!', startAt: 'mate', difficulty: 0.76 }
      ]
    : [
        { minute: 11, type: 'buildup', label: 'Tabela na Calçada', intro: 'Toque em um amigo para completar 2 passes até a zona marcada!', startAt: 'hero', difficulty: 0.76 },
        { minute: 25, type: 'playmaker', label: 'Passe pro Biel', intro: 'Dê o passe pro Biel e depois finalize para a assistência!', startAt: 'hero', difficulty: 0.76 },
        { minute: 42, type: 'attack', label: 'Recebe no Facão', intro: 'Seu parceiro começa com a bola — passe pra você e guarde!', startAt: 'mate', difficulty: 0.78 },
        { minute: 58, type: 'attack', label: 'Golzinho da Rua', intro: 'Última bola antes de anoitecer! Faça o gol da vitória!', startAt: 'hero', difficulty: 0.76 }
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
        { minute: 14, type: 'buildup', label: 'Saída na Poeira', intro: 'Seu Valdir observa! Quebre a pressão com 2 passes.', startAt: 'hero', difficulty: 0.88 },
        { minute: 29, type: 'tackle', label: 'Bote no Terrão', intro: 'Atacante rival avançando no barro — desarme limpo!', difficulty: 0.86 },
        { minute: 44, type: 'playmaker', label: 'Lançamento da Várzea', intro: 'Ache o companheiro livre na área para o gol!', startAt: 'hero', difficulty: 0.86 },
        { minute: 62, type: 'tackle', label: 'Último Homem', intro: 'Se passar, é gol! Acerte o tempo exato.', difficulty: 0.88 },
        { minute: 81, type: 'attack', label: 'Sobra na Final', intro: 'Trabalhe a jogada até o fundo da rede!', startAt: 'mate', difficulty: 0.86 }
      ]
    : [
        { minute: 12, type: 'buildup', label: 'Saída na Poeira', intro: 'Seu Valdir anota! Complete 2 passes até a zona verde.', startAt: 'hero', difficulty: 0.85 },
        { minute: 28, type: 'playmaker', label: 'Assistência da Várzea', intro: 'Enfia a bola para o #9 marcar!', startAt: 'hero', difficulty: 0.86 },
        { minute: 45, type: 'freekick', label: 'Falta no Terrão', intro: 'Capricha na curva por fora da barreira!', difficulty: 0.88 },
        { minute: 64, type: 'attack', label: 'Ataque Combinado', intro: 'A jogada começa com o #8 — combine até sair o gol!', startAt: 'mate', difficulty: 0.88 },
        { minute: 83, type: 'attack', label: 'Bola do Título da Vila', intro: 'Mostre para o olheiro que você merece a Base!', startAt: 'hero', difficulty: 0.88 }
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
      pendingEpisodeId: 'ep_base_arrival',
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
      career.story.journal = [...new Set([...seedStory.journal, ...career.story.journal])].slice(0, 12);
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

  if (s.pendingEpisodeId) return s.pendingEpisodeId;

  const done = (id) => s.completedEpisodes.includes(id);
  const divId = career.season?.divisionId || 'sub20';
  const lsLevel = getLifestyleBonuses(career).level;

  if (!done('ep_base_arrival')) {
    s.pendingEpisodeId = 'ep_base_arrival';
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

  if (!career.story.completedEpisodes.includes(ep.id)) {
    career.story.completedEpisodes.push(ep.id);
  }
  career.story.pendingEpisodeId = null;
  career.story.journal.unshift(`${ep.chapterTag}: ${choice.feedback}`);
  career.story.journal = career.story.journal.slice(0, 12);

  return { ok: true, message: choice.feedback };
}
