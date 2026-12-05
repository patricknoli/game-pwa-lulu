// Collectible Cards catalog for "Lulu no Mundo Selvagem"
// Each card is earned once and persisted in localStorage.

export const ALL_DUOS = [
  'lulu+mackenzie',
  'lulu+baco',
  'lala+mackenzie',
  'lala+baco'
];

export const CARDS = [
  {
    id: 'lulu_gato_selvagem',
    num: '#01',
    name: 'Lulu Gato Selvagem',
    category: 'poder',
    rarity: 'especial',
    rarityLabel: '⭐ Especial',
    emoji: '🐾',
    c1: '#9b6bff',
    c2: '#f59e0b',
    art: './assets/cards/lulu-gato-selvagem.jpg',
    unlockText: 'Use o poder da Lulu pela primeira vez.',
    lore: 'Quando a bússola dourada brilha, Lulu ganha orelhinhas mágicas, pula super alto e quebra pedras num piscar de olhos!'
  },
  {
    id: 'lala_grito_supersonico',
    num: '#02',
    name: 'Lala Grito Supersônico',
    category: 'poder',
    rarity: 'especial',
    rarityLabel: '⭐ Especial',
    emoji: '🔊',
    c1: '#f472b6',
    c2: '#a855f7',
    art: './assets/cards/lala-grito-supersonico.jpg',
    unlockText: 'Use o poder da Lala pela primeira vez.',
    lore: 'A voz musical da Lala solta ondas coloridas cheias de estrelinhas que quebram cristais e acordam flores-mola!'
  },
  {
    id: 'mackenzie_saltitante',
    num: '#03',
    name: 'Mackenzie Saltitante',
    category: 'poder',
    rarity: 'especial',
    rarityLabel: '⭐ Especial',
    emoji: '🐶',
    c1: '#38bdf8',
    c2: '#2563eb',
    art: './assets/cards/mackenzie-saltitante.jpg',
    unlockText: 'Use o poder do Mackenzie pela primeira vez.',
    lore: 'Au-au! Nenhum muro é alto demais para o Mackenzie! Com um latido alegre, ele dá um super salto até as nuvens!'
  },
  {
    id: 'baco_magico',
    num: '#04',
    name: 'Baco Mágico',
    category: 'poder',
    rarity: 'especial',
    rarityLabel: '⭐ Especial',
    emoji: '🐱',
    c1: '#fb923c',
    c2: '#ea580c',
    art: './assets/cards/baco-magico.jpg',
    unlockText: 'Use o poder do Baco pela primeira vez.',
    lore: 'Miau! Envolto em faíscas douradas, o gatinho Baco encontra passagens secretas e atravessa paredes sólidas!'
  },
  {
    id: 'dupla_felina',
    num: '#05',
    name: 'Dupla Felina',
    category: 'dupla',
    rarity: 'rare',
    rarityLabel: '✨ Raro',
    emoji: '🐾🐱',
    c1: '#8b5cf6',
    c2: '#fb923c',
    art: './assets/cards/dupla-felina.jpg',
    unlockText: 'Conclua uma fase com Lulu e Baco.',
    lore: 'Gato Selvagem + Gatinho Mágico! Juntos, Lulu e Baco formam a dupla mais ágil e misteriosa do Mundo Selvagem!'
  },
  {
    id: 'dupla_do_barulho',
    num: '#06',
    name: 'Dupla do Barulho',
    category: 'dupla',
    rarity: 'rare',
    rarityLabel: '✨ Raro',
    emoji: '🔊🐶',
    c1: '#ec4899',
    c2: '#0ea5e9',
    art: './assets/cards/dupla-do-barulho.jpg',
    unlockText: 'Conclua uma fase com Lala e Mackenzie.',
    lore: 'Grito Supersônico + Latido Saltitante! Onde Lala e Mackenzie passam, a floresta inteira entra na festa!'
  },
  {
    id: 'uniao_faz_a_forca',
    num: '#07',
    name: 'A União Faz a Força',
    category: 'dupla',
    rarity: 'legendary',
    rarityLabel: '👑 Lendário',
    emoji: '🌈',
    c1: '#f59e0b',
    c2: '#ec4899',
    art: './assets/cards/uniao-faz-a-forca.jpg',
    unlockText: 'Conclua missões com todas as 4 duplas possíveis.',
    lore: 'Lulu, Lala, Mackenzie e Baco provaram que juntos qualquer aventura fica ainda mais divertida e especial!'
  },
  {
    id: 'explorador_iniciante',
    num: '#08',
    name: 'Explorador(a) Iniciante',
    category: 'extra',
    rarity: 'comum',
    rarityLabel: '🌿 Comum',
    emoji: '🧭',
    c1: '#22c55e',
    c2: '#0d9488',
    art: './assets/cards/explorador-iniciante.jpg',
    unlockText: 'Conclua o Tutorial (Trilha de Treino).',
    lore: 'Com a bússola brilhante na mão e coragem no coração, sua grande jornada pelo Mundo Selvagem começou!'
  },
  {
    id: 'festa_dos_morangos',
    num: '#09',
    name: 'Festa dos Morangos',
    category: 'extra',
    rarity: 'rare',
    rarityLabel: '✨ Raro',
    emoji: '🍓',
    c1: '#f43f5e',
    c2: '#f59e0b',
    art: './assets/cards/festa-dos-morangos.jpg',
    unlockText: 'Colete todas as frutinhas e estrelas de uma fase.',
    lore: 'A raposinha, os esquilos e os passarinhos prepararam um piquenique mágico com os morangos mais doces da floresta!'
  },
  {
    id: 'guardiao_da_luz',
    num: '#10',
    name: 'Guardião do Mundo Selvagem',
    category: 'extra',
    rarity: 'legendary',
    rarityLabel: '👑 Lendário',
    emoji: '🌳✨',
    c1: '#14b8a6',
    c2: '#f59e0b',
    art: './assets/cards/guardiao-da-luz.jpg',
    unlockText: 'Conclua as 4 fases da Parte 1 e acenda a Grande Árvore.',
    lore: 'As 4 Sementes de Luz voltaram para a Grande Árvore! Você é oficialmente Guardião do Mundo Selvagem!'
  },
  {
    id: 'explorador_terras',
    num: '#11',
    name: 'Explorador(a) das 4 Terras',
    category: 'extra',
    rarity: 'rare',
    rarityLabel: '✨ Raro',
    emoji: '🏖️🌈',
    c1: '#06b6d4',
    c2: '#f472b6',
    art: './assets/cards/explorador-terras.jpg',
    unlockText: 'Conclua qualquer fase da Parte 2 (Fases 5 a 8).',
    lore: 'Depois de atravessar o Portal do Arco-Íris, você explorou praias brilhantes, montanhas nevadas e jardins encantados!'
  },
  {
    id: 'mestre_arco_iris',
    num: '#12',
    name: 'Mestre do Arco-Íris',
    category: 'extra',
    rarity: 'legendary',
    rarityLabel: '👑 Lendário',
    emoji: '🏰🌈',
    c1: '#f59e0b',
    c2: '#8b5cf6',
    art: './assets/cards/mestre-arco-iris.jpg',
    unlockText: 'Conclua todas as 8 fases da aventura completa!',
    lore: 'Lulu, Lala, Mackenzie e Baco brilharam no Castelo nas Nuvens! Você completou toda a jornada do Mundo Selvagem!'
  }
];

export function getCardById(id) {
  return CARDS.find((c) => c.id === id) || null;
}
