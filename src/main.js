import { GIRLS, PETS, CHARACTER_PORTRAITS } from './characters.js';
import { LEVELS } from './levels.js';
import { STORIES } from './story.js';
import { CARDS, ALL_DUOS, getCardById } from './cards.js';
import { PlatformerEngine } from './engine.js';
import { sound } from './audio.js';

const STORAGE_KEY = 'lulu_mundo_selvagem_save_v1';

// Load saved progress safely (backwards-compatible with older saves!)
function loadProgress() {
  const base = {
    completedLevels: [],
    bestScores: {},
    unlockedCards: [],
    completedDuos: []
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
        unlockedCards: Array.isArray(parsed.unlockedCards) ? parsed.unlockedCards : [],
        completedDuos: Array.isArray(parsed.completedDuos) ? parsed.completedDuos : []
      };
    }
  } catch {
    // Ignore storage errors
  }
  return base;
}

function saveProgress(prog) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // Ignore storage errors
  }
}

const state = {
  progress: loadProgress(),
  currentLevelIndex: 0,
  selectedGirl: 'lulu',
  selectedPet: 'mackenzie',
  currentStoryKey: 'intro',
  storySlideIndex: 0,
  storyOnFinish: null,
  cardsFilter: 'all',
  inspectedCard: null,
  deferredInstallPrompt: null
};

// DOM references
const screens = {
  title: document.getElementById('screen-title'),
  levels: document.getElementById('screen-levels'),
  cards: document.getElementById('screen-cards'),
  story: document.getElementById('screen-story'),
  select: document.getElementById('screen-select'),
  game: document.getElementById('screen-game')
};

const overlayWin = document.getElementById('overlay-win');
const overlayCard = document.getElementById('overlay-card');
const canvas = document.getElementById('game-canvas');

const engine = new PlatformerEngine(canvas, {
  onHudUpdate: updateGameHud,
  onLevelComplete: handleLevelComplete,
  onTutorialStep: handleTutorialStep,
  onPowerUsed: handlePowerUsed
});

const spokenTutorialSteps = new Set();

function clearTutorialUI() {
  const banner = document.getElementById('tutorial-banner');
  if (banner) banner.classList.add('hidden');
  ['ctrl-left', 'ctrl-right', 'ctrl-jump', 'ctrl-girl-power', 'ctrl-pet-power'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('tutorial-highlight');
  });
}

function handleTutorialStep(step, girlId, petId) {
  clearTutorialUI();
  if (!step) return;

  const girl = GIRLS[girlId];
  const pet = PETS[petId];

  const stepsInfo = {
    move: {
      badge: 'Passo 1/5',
      text: 'Segure ➡️ para andar até os morangos!',
      voice: 'Passo 1! Segure a setinha para a direita para andar até os morangos!',
      highlight: ['ctrl-right']
    },
    jump: {
      badge: 'Passo 2/5',
      text: 'Aperte ⬆️ Pular para subir na plataforma e no cogumelo!',
      voice: 'Passo 2! Aperte o botão Pular para subir na plataforma e pular no cogumelo!',
      highlight: ['ctrl-jump']
    },
    girlPower: {
      badge: 'Passo 3/5',
      text:
        girlId === 'lulu'
          ? `Pedra no caminho! Aperte ${girl.powerIcon} Gato Selvagem e avance para quebrar!`
          : `Pedra no caminho! Aperte ${girl.powerIcon} Grito Super Sônico para quebrar!`,
      voice:
        girlId === 'lulu'
          ? 'Passo 3! Uma pedra no caminho! Aperte o poder Gato Selvagem da Lulu e avance para quebrar!'
          : 'Passo 3! Uma pedra no caminho! Aperte o Grito Super Sônico da Lala para quebrar!',
      highlight: ['ctrl-girl-power']
    },
    petPower: {
      badge: 'Passo 4/5',
      text:
        petId === 'mackenzie'
          ? `Muro bem alto! Chame ${pet.powerIcon} Mackenzie para dar um Super Salto!`
          : `Muro fechado! Chame ${pet.powerIcon} Baco para atravessar a parede!`,
      voice:
        petId === 'mackenzie'
          ? 'Passo 4! Olha que muro alto! Aperte o botão do Mackenzie para dar um super salto por cima!'
          : 'Passo 4! Um muro fechado! Aperte o botão do Baco para atravessar direto pela parede!',
      highlight: ['ctrl-pet-power']
    },
    goal: {
      badge: 'Passo 5/5',
      text: 'Muito bem! Agora ande até a ✨ Semente de Luz para finalizar!',
      voice: 'Muito bem! Agora ande até a Semente de Luz brilhante para terminar o treino!',
      highlight: ['ctrl-right']
    }
  };

  const info = stepsInfo[step];
  if (!info) return;

  const banner = document.getElementById('tutorial-banner');
  document.getElementById('tutorial-step-badge').textContent = info.badge;
  document.getElementById('tutorial-text').textContent = info.text;
  banner.classList.remove('hidden');

  info.highlight.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add('tutorial-highlight');
  });

  if (!spokenTutorialSteps.has(step)) {
    spokenTutorialSteps.add(step);
    sound.speak(info.voice);
  }
}

function showScreen(name) {
  Object.entries(screens).forEach(([k, el]) => {
    el.classList.toggle('active', k === name);
  });
  if (name === 'title') {
    syncPlayButtonLabel();
  }
  if (name !== 'game') {
    engine.stop();
    clearTutorialUI();
  }
  if (name !== 'story' && name !== 'game') {
    sound.stopSpeech();
  }
}

// --- STORYBOOK FLOW ---
function openStory(storyKey, onFinish) {
  state.currentStoryKey = storyKey;
  state.storySlideIndex = 0;
  state.storyOnFinish = onFinish;
  showScreen('story');
  renderStorySlide();
}

function renderStorySlide() {
  const story = STORIES[state.currentStoryKey];
  const slide = story.slides[state.storySlideIndex];

  const storyBgMap = {
    forest: './assets/backgrounds/bg-forest.jpg',
    crystal: './assets/backgrounds/bg-crystal.jpg',
    canopy: './assets/backgrounds/bg-canopy.jpg',
    temple: './assets/backgrounds/bg-temple.jpg',
    beach: './assets/backgrounds/bg-beach.jpg',
    snow: './assets/backgrounds/bg-snow.jpg',
    mushroom: './assets/backgrounds/bg-mushroom.jpg',
    rainbow: './assets/backgrounds/bg-rainbow.jpg',
    finale: './assets/backgrounds/bg-rainbow.jpg'
  };
  document.getElementById('story-bg').style.backgroundImage =
    `url('${storyBgMap[story.bgTheme] || storyBgMap.forest}')`;

  document.getElementById('story-chapter').textContent = story.chapter;
  document.getElementById('story-title').textContent = story.title;
  document.getElementById('story-portrait').src = CHARACTER_PORTRAITS[slide.portrait] || CHARACTER_PORTRAITS.lulu;
  document.getElementById('story-speaker').textContent = slide.speaker;
  document.getElementById('story-text').textContent = slide.text;

  const isLast = state.storySlideIndex >= story.slides.length - 1;
  document.getElementById('btn-story-next').textContent = isLast ? 'Vamos lá! ✨' : 'Próximo ➜';

  const dots = document.getElementById('story-dots');
  dots.innerHTML = '';
  story.slides.forEach((_, idx) => {
    const dot = document.createElement('span');
    dot.className = 'story-dot' + (idx === state.storySlideIndex ? ' active' : '');
    dots.appendChild(dot);
  });

  // Read story aloud for 5-8 year olds!
  sound.speak(`${slide.speaker} diz: ${slide.text}`);
}

document.getElementById('btn-story-next').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  const story = STORIES[state.currentStoryKey];
  if (state.storySlideIndex < story.slides.length - 1) {
    state.storySlideIndex += 1;
    renderStorySlide();
  } else {
    sound.stopSpeech();
    if (state.storyOnFinish) state.storyOnFinish();
  }
});

document.getElementById('btn-story-skip').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  sound.stopSpeech();
  if (state.storyOnFinish) state.storyOnFinish();
});

document.getElementById('btn-story-home').addEventListener('click', () => {
  sound.playClick();
  sound.stopSpeech();
  showScreen('title');
});

document.getElementById('btn-story-speak').addEventListener('click', () => {
  sound.ensureContext();
  const story = STORIES[state.currentStoryKey];
  const slide = story.slides[state.storySlideIndex];
  sound.speak(`${slide.speaker} diz: ${slide.text}`);
});

// --- LEVEL MAP ---
function openLevelSelect() {
  const grid = document.getElementById('level-grid');
  grid.innerHTML = '';
  const emojis = ['🎓', '🍓', '💎', '🌳', '🌟', '🏖️', '❄️', '🍄', '🌈'];

  LEVELS.forEach((lvl, idx) => {
    const done = state.progress.completedLevels.includes(lvl.id);
    const best = state.progress.bestScores[lvl.id] || 0;
    const btn = document.createElement('button');
    btn.className = 'level-tile' + (done ? ' completed' : '');
    const titleLabel = lvl.isTutorial ? `Tutorial: ${lvl.name}` : `Fase ${lvl.id}: ${lvl.name}`;
    btn.innerHTML = `
      <div class="lvl-emoji">${emojis[idx] || '✨'} ${done ? '⭐' : ''}</div>
      <h3>${titleLabel}</h3>
      <p>${lvl.subtitle}</p>
      <p>${done ? `Melhor: 🍓 ${best}/${lvl.collectibles.length}` : (lvl.isTutorial ? 'Aprenda a jogar!' : 'Pronta para explorar!')}</p>
    `;
    btn.addEventListener('click', () => {
      sound.ensureContext();
      sound.playClick();
      state.currentLevelIndex = idx;
      openCharacterSelect();
    });
    grid.appendChild(btn);
  });

  showScreen('levels');
}

// --- CHARACTER + PET SELECTION ---
function openCharacterSelect() {
  const lvl = LEVELS[state.currentLevelIndex];
  document.getElementById('select-level-badge').textContent = lvl.isTutorial ? '🎓 Tutorial' : `Fase ${lvl.id}`;
  document.getElementById('select-level-name').textContent = lvl.name;
  document.getElementById('btn-start-level').textContent = lvl.isTutorial ? '🎓 Começar Tutorial!' : '🚀 Começar Fase!';

  renderChoiceCards('girl-cards', Object.values(GIRLS), state.selectedGirl, (id) => {
    state.selectedGirl = id;
    sound.playClick();
    openCharacterSelect();
  });

  renderChoiceCards('pet-cards', Object.values(PETS), state.selectedPet, (id) => {
    state.selectedPet = id;
    sound.playClick();
    openCharacterSelect();
  });

  showScreen('select');
}

function renderChoiceCards(containerId, items, selectedId, onSelect) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  items.forEach((item) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'choice-card' + (item.id === selectedId ? ' selected' : '');
    card.style.setProperty('--card-color', item.color);
    card.innerHTML = `
      <img src="${item.portrait}" alt="${item.name}" />
      <div class="choice-info">
        <div class="choice-header">
          <span class="choice-name">${item.name}</span>
          <span class="choice-check">✅</span>
        </div>
        <span class="choice-power">${item.powerIcon} ${item.powerName} (${item.powerUses}x)</span>
        <p class="choice-desc">${item.powerShort}</p>
      </div>
    `;
    card.addEventListener('click', () => {
      sound.ensureContext();
      onSelect(item.id);
    });
    container.appendChild(card);
  });
}

// --- START GAMEPLAY ---
function startCurrentLevel() {
  const lvl = LEVELS[state.currentLevelIndex];
  spokenTutorialSteps.clear();
  overlayWin.classList.add('hidden');
  showScreen('game');
  sound.ensureContext();
  sound.startMusic();
  engine.loadLevel(lvl, state.selectedGirl, state.selectedPet);
  engine.start();
}

function updateGameHud(info) {
  const girl = GIRLS[info.girlId];
  const pet = PETS[info.petId];

  document.getElementById('hud-level').textContent = info.isTutorial
    ? `🎓 Tutorial: ${info.levelName}`
    : `Fase ${info.levelId}: ${info.levelName}`;
  document.getElementById('hud-score').textContent = `🍓 ${info.score} / ${info.totalCollectibles}`;

  const wildBadge = document.getElementById('hud-wildcat');
  if (info.girlId === 'lulu' && info.wildCatTimer > 0) {
    wildBadge.classList.remove('hidden');
    wildBadge.textContent = `🐾 Gato Selvagem! ${Math.ceil(info.wildCatTimer)}s`;
  } else {
    wildBadge.classList.add('hidden');
  }

  // Update Girl Power button
  const girlBtn = document.getElementById('ctrl-girl-power');
  document.getElementById('hud-girl-img').src =
    info.girlId === 'lulu' && info.wildCatTimer > 0 ? girl.powerPortrait : girl.portrait;
  document.getElementById('hud-girl-power-name').textContent = `${girl.powerIcon} ${girl.powerName}`;
  document.getElementById('hud-girl-dots').textContent =
    '●'.repeat(info.girlUses) + '○'.repeat(Math.max(0, girl.powerUses - info.girlUses));
  girlBtn.classList.toggle('empty', info.girlUses <= 0);
  girlBtn.style.background =
    info.girlId === 'lulu'
      ? 'linear-gradient(180deg, #c084fc, #7c3aed)'
      : 'linear-gradient(180deg, #f472b6, #db2777)';

  // Update Pet Power button
  const petBtn = document.getElementById('ctrl-pet-power');
  document.getElementById('hud-pet-img').src = pet.portrait;
  document.getElementById('hud-pet-power-name').textContent = `${pet.powerIcon} ${pet.name}`;
  document.getElementById('hud-pet-dots').textContent =
    '●'.repeat(info.petUses) + '○'.repeat(Math.max(0, pet.powerUses - info.petUses));
  petBtn.classList.toggle('empty', info.petUses <= 0);
  petBtn.style.background =
    info.petId === 'mackenzie'
      ? 'linear-gradient(180deg, #38bdf8, #0284c7)'
      : 'linear-gradient(180deg, #fb923c, #ea580c)';
}

function handleLevelComplete(result) {
  // Save progress
  if (!state.progress.completedLevels.includes(result.levelId)) {
    state.progress.completedLevels.push(result.levelId);
  }
  const prevBest = state.progress.bestScores[result.levelId] || 0;
  state.progress.bestScores[result.levelId] = Math.max(prevBest, result.score);

  // Track completed duos & check card achievements (each card unlocked only once!)
  const duoKey = `${state.selectedGirl}+${state.selectedPet}`;
  if (result.isTutorial) {
    unlockCard('explorador_iniciante');
  } else {
    if (!state.progress.completedDuos.includes(duoKey)) {
      state.progress.completedDuos.push(duoKey);
    }
    if (state.selectedGirl === 'lulu' && state.selectedPet === 'baco') {
      unlockCard('dupla_felina');
    }
    if (state.selectedGirl === 'lala' && state.selectedPet === 'mackenzie') {
      unlockCard('dupla_do_barulho');
    }
    if (ALL_DUOS.every((d) => state.progress.completedDuos.includes(d))) {
      unlockCard('uniao_faz_a_forca');
    }
    if (result.totalCollectibles > 0 && result.score >= result.totalCollectibles) {
      unlockCard('festa_dos_morangos');
    }
    if ([1, 2, 3, 4].every((id) => state.progress.completedLevels.includes(id))) {
      unlockCard('guardiao_da_luz');
    }
    if (result.levelId >= 5) {
      unlockCard('explorador_terras');
    }
    if ([1, 2, 3, 4, 5, 6, 7, 8].every((id) => state.progress.completedLevels.includes(id))) {
      unlockCard('mestre_arco_iris');
    }
  }
  saveProgress(state.progress);

  const girl = GIRLS[state.selectedGirl];
  const pet = PETS[state.selectedPet];

  const ratio = result.score / Math.max(1, result.totalCollectibles);
  const starCount = ratio >= 0.7 ? 3 : ratio >= 0.35 ? 2 : 1;
  clearTutorialUI();
  sound.stopSpeech();

  document.getElementById('win-stars').textContent = '⭐'.repeat(starCount);
  const winHeading = overlayWin.querySelector('h2');
  if (result.isTutorial) {
    winHeading.textContent = 'Ebaaa! Treino Concluído! 🎓';
    document.getElementById('win-summary').textContent =
      `Muito bem! Você aprendeu a andar, pular e usar os poderes de ${girl.name} e ${pet.name}!`;
  } else {
    winHeading.textContent = 'Ebaaa! Fase Concluída!';
    const prize = result.levelId >= 5 ? 'o Cristal do Arco-Íris' : 'a Semente de Luz';
    document.getElementById('win-summary').textContent =
      `${girl.name} e ${pet.name} coletaram ${result.score} frutinhas e estrelas e salvaram ${prize}!`;
  }
  document.getElementById('win-girl-img').src = girl.portrait;
  document.getElementById('win-pet-img').src = pet.portrait;

  const nextBtn = document.getElementById('btn-win-next');
  if (result.isTutorial) {
    nextBtn.textContent = '📖 Começar Aventura (Fase 1)! ➜';
  } else {
    nextBtn.textContent =
      state.currentLevelIndex < LEVELS.length - 1 ? '📖 Próxima Historinha ➜' : '🎉 Ver Final Feliz! ➜';
  }

  overlayWin.classList.remove('hidden');
}

// --- COLLECTIBLE CARDS SYSTEM (unlock once + toast queue + 3D album!) ---
const cardToastQueue = [];
let cardToastBusy = false;

function syncCardsCountUI() {
  const count = state.progress.unlockedCards.length;
  const badge = document.getElementById('title-cards-count');
  if (badge) badge.textContent = `${count}/${CARDS.length}`;
  const pill = document.getElementById('cards-progress-pill');
  if (pill) pill.textContent = `⭐ ${count} / ${CARDS.length}`;
}

function processCardToastQueue() {
  if (cardToastBusy || cardToastQueue.length === 0) return;
  cardToastBusy = true;
  const card = cardToastQueue.shift();
  const toast = document.getElementById('card-unlock-toast');
  document.getElementById('card-toast-img').src = card.art;
  document.getElementById('card-toast-title').textContent = card.name;
  document.getElementById('card-toast-sub').textContent = 'Adicionado à sua Coleção de Cards!';
  sound.playCardUnlock();
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      cardToastBusy = false;
      processCardToastQueue();
    }, 380);
  }, 3000);
}

function unlockCard(cardId) {
  if (state.progress.unlockedCards.includes(cardId)) return false;
  const card = getCardById(cardId);
  if (!card) return false;
  state.progress.unlockedCards.push(cardId);
  saveProgress(state.progress);
  syncCardsCountUI();
  cardToastQueue.push(card);
  processCardToastQueue();
  return true;
}

function handlePowerUsed(role, id) {
  if (role === 'girl' && id === 'lulu') unlockCard('lulu_gato_selvagem');
  if (role === 'girl' && id === 'lala') unlockCard('lala_grito_supersonico');
  if (role === 'pet' && id === 'mackenzie') unlockCard('mackenzie_saltitante');
  if (role === 'pet' && id === 'baco') unlockCard('baco_magico');
}

function openCardsAlbum() {
  syncCardsCountUI();
  renderCardsGrid();
  showScreen('cards');
}

function renderCardsGrid() {
  const grid = document.getElementById('cards-grid');
  grid.innerHTML = '';
  const list = CARDS.filter((c) => state.cardsFilter === 'all' || c.category === state.cardsFilter);

  list.forEach((card) => {
    const isUnlocked = state.progress.unlockedCards.includes(card.id);
    const el = document.createElement('article');
    el.className = `collect-card rarity-${card.rarity}${isUnlocked ? '' : ' locked'}`;
    el.style.setProperty('--c1', card.c1);
    el.style.setProperty('--c2', card.c2);

    el.innerHTML = `
      <div class="card-inner">
        <div class="card-meta-top">
          <span class="card-num">${card.num}</span>
          <span class="rarity-tag">${card.rarityLabel}</span>
        </div>
        <div class="card-art-frame">
          <img src="${card.art}" alt="${isUnlocked ? card.name : 'Card bloqueado'}" loading="lazy" />
          ${
            isUnlocked
              ? ''
              : '<div class="lock-badge"><span class="lock-icon">🔒</span><span class="lock-hint">Bloqueado</span></div>'
          }
        </div>
        <h3 class="card-title">${isUnlocked ? card.name : '???'}</h3>
        <p class="card-unlock-desc">${card.unlockText}</p>
      </div>
    `;

    el.addEventListener('click', () => {
      sound.ensureContext();
      if (!isUnlocked) {
        sound.playEmptyPower();
        el.classList.remove('shake');
        void el.offsetWidth;
        el.classList.add('shake');
        sound.speak(`Para ganhar este card: ${card.unlockText}`);
        return;
      }
      sound.playClick();
      openCardInspector(card);
    });

    grid.appendChild(el);
  });
}

function openCardInspector(card) {
  state.inspectedCard = card;
  const flipInner = document.getElementById('card-flip-inner');
  flipInner.classList.remove('flipped');

  const front = document.getElementById('card-modal-front');
  front.className = `flip-face flip-front rarity-${card.rarity}`;
  front.style.setProperty('--c1', card.c1);
  front.style.setProperty('--c2', card.c2);

  document.getElementById('card-modal-num').textContent = card.num;
  document.getElementById('card-modal-rarity').textContent = card.rarityLabel;
  document.getElementById('card-modal-img').src = card.art;
  document.getElementById('card-modal-title').textContent = card.name;
  document.getElementById('card-modal-short').textContent = card.unlockText;
  document.getElementById('card-modal-emoji').textContent = card.emoji;
  document.getElementById('card-modal-back-title').textContent = card.name;
  document.getElementById('card-modal-lore').textContent = card.lore;
  document.getElementById('card-modal-mission').textContent = `🏆 Conquista: ${card.unlockText}`;

  overlayCard.classList.remove('hidden');
}

function closeCardInspector() {
  overlayCard.classList.add('hidden');
  sound.stopSpeech();
}

document.getElementById('btn-cards').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  openCardsAlbum();
});

document.getElementById('btn-cards-back').addEventListener('click', () => {
  sound.playClick();
  sound.stopSpeech();
  showScreen('title');
});

document.querySelectorAll('#cards-filter-bar .btn-filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playClick();
    document.querySelectorAll('#cards-filter-bar .btn-filter').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.cardsFilter = btn.dataset.filter;
    renderCardsGrid();
  });
});

document.getElementById('card-flip-scene').addEventListener('click', () => {
  sound.playClick();
  document.getElementById('card-flip-inner').classList.toggle('flipped');
});

document.getElementById('btn-card-flip').addEventListener('click', () => {
  sound.playClick();
  document.getElementById('card-flip-inner').classList.toggle('flipped');
});

document.getElementById('btn-card-speak').addEventListener('click', () => {
  if (!state.inspectedCard) return;
  sound.ensureContext();
  sound.speak(`${state.inspectedCard.name}! ${state.inspectedCard.lore}`);
});

document.getElementById('btn-card-close').addEventListener('click', () => {
  sound.playClick();
  closeCardInspector();
});

overlayCard.addEventListener('click', (e) => {
  if (e.target === overlayCard) closeCardInspector();
});

function getNextAdventureStep() {
  const completed = state.progress.completedLevels;
  const hasPlayedAnyPhase = completed.some((id) => id >= 1);
  const tutorialDone = completed.includes(0);

  if (!tutorialDone && !hasPlayedAnyPhase) {
    return { levelIndex: 0, storyKey: null, label: '▶ Jogar Aventura' };
  }

  const nextIdx = LEVELS.findIndex((lvl) => !lvl.isTutorial && !completed.includes(lvl.id));
  if (nextIdx === -1) {
    // All 8 phases completed -> restart adventure from Phase 1
    return { levelIndex: 1, storyKey: 'intro', label: '▶ Jogar Aventura' };
  }

  const nextLevel = LEVELS[nextIdx];
  const prevLevel = LEVELS[nextIdx - 1];
  const storyKey = nextIdx === 1 ? 'intro' : (prevLevel && prevLevel.storyAfter) || null;
  const label = nextIdx === 1 ? '▶ Jogar Aventura' : `▶ Continuar • Fase ${nextLevel.id}`;
  return { levelIndex: nextIdx, storyKey, label };
}

function syncPlayButtonLabel() {
  const btn = document.getElementById('btn-play');
  if (!btn) return;
  btn.textContent = getNextAdventureStep().label;
}

syncCardsCountUI();
syncPlayButtonLabel();

// --- NAVIGATION LISTENERS ---
document.getElementById('btn-play').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  const next = getNextAdventureStep();
  state.currentLevelIndex = next.levelIndex;

  if (next.levelIndex === 0) {
    // First time clicking "Jogar Aventura": jump straight into the guided tutorial!
    state.selectedGirl = 'lulu';
    state.selectedPet = 'mackenzie';
    startCurrentLevel();
  } else if (next.storyKey) {
    openStory(next.storyKey, () => openCharacterSelect());
  } else {
    openCharacterSelect();
  }
});

document.getElementById('btn-levels').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  openLevelSelect();
});

document.getElementById('btn-levels-back').addEventListener('click', () => {
  sound.playClick();
  showScreen('title');
});

document.getElementById('btn-select-home').addEventListener('click', () => {
  sound.playClick();
  showScreen('title');
});

document.getElementById('btn-start-level').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  startCurrentLevel();
});

document.getElementById('btn-restart').addEventListener('click', () => {
  sound.playClick();
  startCurrentLevel();
});

document.getElementById('btn-switch-duo').addEventListener('click', () => {
  sound.playClick();
  openCharacterSelect();
});

document.getElementById('btn-game-home').addEventListener('click', () => {
  sound.playClick();
  showScreen('title');
});

document.getElementById('btn-win-home').addEventListener('click', () => {
  sound.playClick();
  overlayWin.classList.add('hidden');
  showScreen('title');
});

document.getElementById('btn-win-replay').addEventListener('click', () => {
  sound.playClick();
  startCurrentLevel();
});

document.getElementById('btn-win-next').addEventListener('click', () => {
  sound.playClick();
  overlayWin.classList.add('hidden');
  const lvl = LEVELS[state.currentLevelIndex];
  const isFinal = state.currentLevelIndex >= LEVELS.length - 1;

  if (isFinal) {
    openStory('finale', () => {
      showScreen('title');
    });
  } else if (lvl.isTutorial) {
    // After completing tutorial -> start Story 1 ("A Bússola Brilhante") then Phase 1!
    state.currentLevelIndex = 1;
    openStory('intro', () => openCharacterSelect());
  } else if (lvl.storyAfter) {
    state.currentLevelIndex += 1;
    openStory(lvl.storyAfter, () => openCharacterSelect());
  } else {
    state.currentLevelIndex += 1;
    openCharacterSelect();
  }
});

// Mute buttons sync
function syncMuteButtons() {
  const muted = sound.muted;
  document.getElementById('btn-mute').textContent = muted ? '🔇' : '🔊';
  document.getElementById('btn-title-mute').textContent = muted ? '🔇 Mudo' : '🔊 Som';
}

document.getElementById('btn-mute').addEventListener('click', () => {
  sound.toggleMute();
  syncMuteButtons();
});

document.getElementById('btn-title-mute').addEventListener('click', () => {
  sound.toggleMute();
  syncMuteButtons();
});

// Fullscreen button (great for Android tablets & phones!)
const btnFullscreen = document.getElementById('btn-fullscreen');
if (btnFullscreen) {
  const canFullscreen = Boolean(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!canFullscreen) {
    btnFullscreen.classList.add('hidden');
  } else {
    btnFullscreen.addEventListener('click', async () => {
      sound.playClick();
      try {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          const req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
          await req.call(document.documentElement);
          if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
          }
        } else {
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          if (exit) await exit.call(document);
        }
      } catch {
        // Ignore if blocked by browser policy
      }
    });
  }
}

// Prevent iOS Safari text-selection / magnifying glass / pinch-zoom while playing
screens.game.addEventListener('selectstart', (e) => e.preventDefault());
screens.game.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

// --- KEYBOARD & MULTI-TOUCH CONTROLS (iOS Safari + Android + Desktop) ---
function bindHoldButton(id, action) {
  const el = document.getElementById(id);
  const activeTouches = new Set();
  let mouseDown = false;

  const updateState = () => {
    const active = activeTouches.size > 0 || mouseDown;
    el.classList.toggle('pressed', active);
    engine.setInput(action, active);
  };

  // Dedicated Touch events with { passive: false } completely stop iOS Safari long-press text selection!
  el.addEventListener('touchstart', (e) => {
    e.preventDefault();
    sound.ensureContext();
    for (const t of e.changedTouches) activeTouches.add(t.identifier);
    updateState();
  }, { passive: false });

  const endTouch = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) activeTouches.delete(t.identifier);
    updateState();
  };
  el.addEventListener('touchend', endTouch, { passive: false });
  el.addEventListener('touchcancel', endTouch, { passive: false });

  // Mouse fallback for desktop click-and-hold
  el.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    sound.ensureContext();
    mouseDown = true;
    updateState();
  });
  window.addEventListener('mouseup', () => {
    if (!mouseDown) return;
    mouseDown = false;
    updateState();
  });

  el.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => {
    activeTouches.clear();
    mouseDown = false;
    updateState();
  });
}

function bindTapButton(id, handler) {
  const el = document.getElementById(id);
  let touchHandled = false;

  el.addEventListener('touchstart', (e) => {
    e.preventDefault();
    touchHandled = true;
    sound.ensureContext();
    el.classList.add('pressed');
    handler();
    setTimeout(() => el.classList.remove('pressed'), 120);
  }, { passive: false });

  el.addEventListener('mousedown', (e) => {
    if (touchHandled) {
      touchHandled = false;
      return;
    }
    if (e.button !== 0) return;
    e.preventDefault();
    sound.ensureContext();
    handler();
  });

  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

bindHoldButton('ctrl-left', 'left');
bindHoldButton('ctrl-right', 'right');
bindHoldButton('ctrl-jump', 'jump');
bindTapButton('ctrl-girl-power', () => engine.triggerGirlPower());
bindTapButton('ctrl-pet-power', () => engine.triggerPetPower());

window.addEventListener('keydown', (e) => {
  if (!screens.game.classList.contains('active')) return;
  if (!overlayWin.classList.contains('hidden')) return;

  const code = e.code;
  if (code === 'ArrowLeft' || code === 'KeyA') {
    e.preventDefault();
    engine.setInput('left', true);
  } else if (code === 'ArrowRight' || code === 'KeyD') {
    e.preventDefault();
    engine.setInput('right', true);
  } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
    e.preventDefault();
    engine.setInput('jump', true);
  } else if ((code === 'KeyE' || code === 'KeyZ' || code === 'ShiftLeft') && !e.repeat) {
    e.preventDefault();
    engine.triggerGirlPower();
  } else if ((code === 'KeyQ' || code === 'KeyX') && !e.repeat) {
    e.preventDefault();
    engine.triggerPetPower();
  } else if (code === 'KeyR' && !e.repeat) {
    startCurrentLevel();
  }
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (code === 'ArrowLeft' || code === 'KeyA') engine.setInput('left', false);
  if (code === 'ArrowRight' || code === 'KeyD') engine.setInput('right', false);
  if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') engine.setInput('jump', false);
});

// --- PWA SERVICE WORKER & INSTALL PROMPT ---
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredInstallPrompt = e;
  document.getElementById('btn-install').classList.remove('hidden');
});

document.getElementById('btn-install').addEventListener('click', async () => {
  if (!state.deferredInstallPrompt) return;
  state.deferredInstallPrompt.prompt();
  await state.deferredInstallPrompt.userChoice;
  state.deferredInstallPrompt = null;
  document.getElementById('btn-install').classList.add('hidden');
});
