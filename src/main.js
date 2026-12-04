import { GIRLS, PETS, CHARACTER_PORTRAITS } from './characters.js';
import { LEVELS } from './levels.js';
import { STORIES } from './story.js';
import { PlatformerEngine } from './engine.js';
import { sound } from './audio.js';

const STORAGE_KEY = 'lulu_mundo_selvagem_save_v1';

// Load saved progress safely
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return { completedLevels: [], bestScores: {} };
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
  deferredInstallPrompt: null
};

// DOM references
const screens = {
  title: document.getElementById('screen-title'),
  levels: document.getElementById('screen-levels'),
  story: document.getElementById('screen-story'),
  select: document.getElementById('screen-select'),
  game: document.getElementById('screen-game')
};

const overlayWin = document.getElementById('overlay-win');
const canvas = document.getElementById('game-canvas');

const engine = new PlatformerEngine(canvas, {
  onHudUpdate: updateGameHud,
  onLevelComplete: handleLevelComplete,
  onTutorialStep: handleTutorialStep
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
    finale: './assets/backgrounds/bg-forest.jpg'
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
  const emojis = ['🎓', '🍓', '💎', '🌳', '🌟'];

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
    document.getElementById('win-summary').textContent =
      `${girl.name} e ${pet.name} coletaram ${result.score} frutinhas e estrelas e salvaram a Semente de Luz!`;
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

// --- NAVIGATION LISTENERS ---
document.getElementById('btn-play').addEventListener('click', () => {
  sound.ensureContext();
  sound.playClick();
  const tutorialDone = state.progress.completedLevels.includes(0);
  if (!tutorialDone) {
    // First time clicking "Jogar Aventura": jump straight into the guided tutorial!
    state.currentLevelIndex = 0;
    state.selectedGirl = 'lulu';
    state.selectedPet = 'mackenzie';
    startCurrentLevel();
  } else {
    // Already completed tutorial: start adventure from Story 1 -> Phase 1!
    state.currentLevelIndex = 1;
    openStory('intro', () => openCharacterSelect());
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
