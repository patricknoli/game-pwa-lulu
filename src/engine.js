import { GIRLS, PETS } from './characters.js';
import { sound } from './audio.js';
import {
  drawBackground,
  drawPlatform,
  drawBreakable,
  drawTallWall,
  drawSpring,
  drawCritter,
  drawCollectible,
  drawGoal,
  drawGirl,
  drawPetHelper,
  drawSonicWave,
  drawHintBubble
} from './sprites.js';

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const GRAVITY = 1450;

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class PlatformerEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = GAME_WIDTH;
    this.canvas.height = GAME_HEIGHT;

    this.callbacks = callbacks; // onHudUpdate, onLevelComplete
    this.running = false;
    this.rafId = null;
    this.lastTs = 0;
    this.time = 0;

    this.keys = { left: false, right: false, jump: false };
    this.jumpBufferTimer = 0;

    this.level = null;
    this.girlId = 'lulu';
    this.petId = 'mackenzie';
    this.cameraX = 0;
    this.particles = [];
    this.floatingTexts = [];
    this.petHelper = { active: false, id: 'mackenzie', x: 0, y: 0, vx: 0, vy: 0, facing: 1, timer: 0 };
    this.levelWon = false;
  }

  loadLevel(levelData, girlId, petId) {
    this.girlId = girlId;
    this.petId = petId;
    this.levelWon = false;
    this.time = 0;
    this.particles = [];
    this.floatingTexts = [];

    // Deep clone mutable level entities
    this.level = {
      ...levelData,
      platforms: levelData.platforms.map((p) => ({ ...p })),
      breakables: levelData.breakables.map((b) => ({ ...b, broken: false })),
      tallWalls: levelData.tallWalls.map((w) => ({ ...w })),
      springs: levelData.springs.map((s) => ({ ...s, bounceTimer: 0 })),
      movingPlatforms: (levelData.movingPlatforms || []).map((m) => ({
        ...m,
        dir: 1,
        prevX: m.x,
        prevY: m.y
      })),
      critters: (levelData.critters || []).map((c) => ({
        ...c,
        vx: 55,
        scared: false,
        vy: 0
      })),
      collectibles: levelData.collectibles.map((c) => ({ ...c, collected: false }))
    };

    this.player = {
      girlId,
      x: levelData.spawn.x,
      y: levelData.spawn.y,
      w: 40,
      h: 64,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      ridingPlatform: null,
      coyoteTimer: 0,
      squashX: 1,
      squashY: 1,
      lastSafePos: { x: levelData.spawn.x, y: levelData.spawn.y },
      girlUses: GIRLS[girlId].powerUses,
      petUses: PETS[petId].powerUses,
      wildCatTimer: 0,
      sonicWave: { active: false, x: 0, y: 0, radius: 0, maxRadius: 330 },
      mackenzieBoostTimer: 0,
      bacoPhaseTimer: 0,
      bacoStartX: 0,
      bacoTargetX: 0,
      bacoDuration: 0.65,
      score: 0,
      totalCollectibles: levelData.collectibles.length
    };

    this.petHelper = {
      active: false,
      id: petId,
      x: levelData.spawn.x - 40,
      y: levelData.spawn.y + 60,
      vx: 0,
      vy: 0,
      facing: 1,
      timer: 0,
      mode: 'idle'
    };

    this.cameraX = 0;
    this.tutorialStep = levelData.isTutorial ? 'move' : null;
    this.notifyHud();
    if (this.callbacks.onTutorialStep) {
      this.callbacks.onTutorialStep(this.tutorialStep, this.girlId, this.petId);
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    const loop = (ts) => {
      if (!this.running) return;
      const dt = Math.min(0.035, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.keys.left = false;
    this.keys.right = false;
    this.keys.jump = false;
  }

  setInput(action, pressed) {
    if (action === 'left') this.keys.left = pressed;
    if (action === 'right') this.keys.right = pressed;
    if (action === 'jump') {
      if (pressed && !this.keys.jump) {
        this.jumpBufferTimer = 0.17;
      }
      this.keys.jump = pressed;
    }
  }

  triggerGirlPower() {
    if (!this.level || this.levelWon) return;
    const p = this.player;
    if (p.girlUses <= 0) {
      if (this.level.isTutorial && this.level.breakables.some((b) => !b.broken)) {
        p.girlUses = 1;
        this.spawnText(p.x + p.w / 2, p.y - 42, 'Recarga de treino! ✨', '#4ade80');
      } else {
        sound.playEmptyPower();
        this.spawnText(p.x + p.w / 2, p.y - 16, `Poder já usado ${GIRLS[p.girlId].powerUses}x! 🔄`, '#f87171');
        return;
      }
    }
    if (p.girlId === 'lulu' && p.wildCatTimer > 0.5) {
      // Already in Wild Cat mode, don't waste second charge accidentally!
      return;
    }

    p.girlUses -= 1;
    this.notifyHud();
    if (this.callbacks.onPowerUsed) {
      this.callbacks.onPowerUsed('girl', p.girlId);
    }

    if (p.girlId === 'lulu') {
      p.wildCatTimer = 6.8;
      sound.playWildCat();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#fbbf24', 24);
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#c084fc', 12);
      this.spawnText(p.x + p.w / 2, p.y - 24, 'GATO SELVAGEM! 🐾', '#f59e0b');
    } else {
      // Lala: Supersonic Scream!
      p.sonicWave = {
        active: true,
        x: p.x + p.w / 2,
        y: p.y + 18,
        radius: 18,
        maxRadius: 340
      };
      sound.playSonicScream();
      this.spawnBurst(p.x + p.w / 2, p.y + 18, '#f472b6', 22);
      this.spawnText(p.x + p.w / 2, p.y - 26, 'GRITO SUPER SÔNICO! 🔊', '#ec4899');
    }
  }

  triggerPetPower() {
    if (!this.level || this.levelWon) return;
    const p = this.player;
    if (p.petUses <= 0) {
      const wall = this.level.tallWalls[0];
      if (this.level.isTutorial && wall && p.x < wall.x + wall.w) {
        p.petUses = 1;
        this.spawnText(p.x + p.w / 2, p.y - 42, 'Recarga de treino! ✨', '#4ade80');
      } else {
        sound.playEmptyPower();
        this.spawnText(p.x + p.w / 2, p.y - 16, `Bichinho já ajudou ${PETS[this.petId].powerUses}x! 🔄`, '#f87171');
        return;
      }
    }
    if (p.bacoPhaseTimer > 0 || p.mackenzieBoostTimer > 0.4) {
      return; // Avoid accidental double-tap
    }

    p.petUses -= 1;
    this.notifyHud();
    if (this.callbacks.onPowerUsed) {
      this.callbacks.onPowerUsed('pet', this.petId);
    }

    if (this.petId === 'mackenzie') {
      sound.playMackenzie();
      // Auto-face a nearby tall wall if standing right next to one
      const nearbyWall = this.findNearbyTallWall(150);
      if (nearbyWall) {
        p.facing = nearbyWall.x + nearbyWall.w / 2 >= p.x + p.w / 2 ? 1 : -1;
      }

      p.vy = -905;
      p.vx = p.facing * 270;
      p.onGround = false;
      p.ridingPlatform = null;
      p.mackenzieBoostTimer = 1.05;
      p.squashX = 0.82;
      p.squashY = 1.24;

      this.petHelper = {
        active: true,
        id: 'mackenzie',
        x: p.x + p.w / 2 - p.facing * 18,
        y: p.y + p.h,
        vx: p.facing * 265,
        vy: -870,
        facing: p.facing,
        timer: 1.55,
        mode: 'jump'
      };

      this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#38bdf8', 22);
      this.spawnText(p.x + p.w / 2, p.y - 24, 'SUPER SALTO DO MACKENZIE! 🐶', '#0284c7');
    } else {
      // BACO: Phase through walls!
      sound.playBaco();
      const nearbyWall = this.findNearbyTallWall(165);
      if (nearbyWall) {
        p.facing = nearbyWall.x + nearbyWall.w / 2 >= p.x + p.w / 2 ? 1 : -1;
      }

      let targetX = p.x + p.facing * 175;
      // If there's a tall wall along our path, emerge cleanly right on the far side!
      for (const wall of this.level.tallWalls) {
        const overlapsY = p.y + p.h > wall.y && p.y < wall.y + wall.h;
        if (!overlapsY) continue;
        if (p.facing > 0 && wall.x >= p.x - 10 && wall.x <= p.x + 210) {
          targetX = wall.x + wall.w + 22;
          break;
        } else if (p.facing < 0 && wall.x + wall.w <= p.x + p.w + 10 && wall.x + wall.w >= p.x - 170) {
          targetX = wall.x - p.w - 22;
          break;
        }
      }
      targetX = Math.max(16, Math.min(this.level.width - p.w - 16, targetX));

      p.bacoStartX = p.x;
      p.bacoTargetX = targetX;
      p.bacoDuration = 0.65;
      p.bacoPhaseTimer = 0.65;
      p.ridingPlatform = null;
      p.vy = 0;

      this.petHelper = {
        active: true,
        id: 'baco',
        x: p.x + p.w / 2 + p.facing * 24,
        y: p.y + p.h - 10,
        vx: 0,
        vy: 0,
        facing: p.facing,
        timer: 1.15,
        mode: 'phase'
      };

      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#fb923c', 26);
      this.spawnText(p.x + p.w / 2, p.y - 24, 'BACO ATRAVESSA PAREDES! 🐱', '#ea580c');
    }
  }

  findNearbyTallWall(maxDist) {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    let closest = null;
    let best = maxDist;
    for (const w of this.level.tallWalls) {
      const dist = Math.abs((w.x + w.w / 2) - pcx);
      if (dist < best) {
        best = dist;
        closest = w;
      }
    }
    return closest;
  }

  spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 4 + Math.random() * 5,
        color,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85
      });
    }
  }

  spawnText(x, y, text, color = '#f59e0b') {
    this.floatingTexts.push({ x, y, text, color, life: 1.45, maxLife: 1.45 });
  }

  notifyHud() {
    if (this.callbacks.onHudUpdate && this.player && this.level) {
      this.callbacks.onHudUpdate({
        levelId: this.level.id,
        isTutorial: Boolean(this.level.isTutorial),
        levelName: this.level.name,
        girlId: this.girlId,
        petId: this.petId,
        girlUses: this.player.girlUses,
        petUses: this.player.petUses,
        wildCatTimer: this.player.wildCatTimer,
        score: this.player.score,
        totalCollectibles: this.player.totalCollectibles
      });
    }
  }

  update(dt) {
    if (!this.level) return;
    this.time += dt;
    const p = this.player;

    // 1. Update moving platforms & smoothly carry player if riding one!
    for (const m of this.level.movingPlatforms) {
      m.prevX = m.x;
      m.prevY = m.y;
      if (m.axis === 'x') {
        m.x += m.dir * m.speed * dt;
        if (m.x <= m.min) { m.x = m.min; m.dir = 1; }
        if (m.x >= m.max) { m.x = m.max; m.dir = -1; }
      } else {
        m.y += m.dir * m.speed * dt;
        if (m.y <= m.min) { m.y = m.min; m.dir = 1; }
        if (m.y >= m.max) { m.y = m.max; m.dir = -1; }
      }
    }

    if (p.ridingPlatform && !this.levelWon && p.bacoPhaseTimer <= 0) {
      const m = p.ridingPlatform;
      p.x += m.x - m.prevX;
      p.y = m.y - p.h;
      p.x = Math.max(10, Math.min(this.level.width - p.w - 10, p.x));
    }

    // 2. Update springs bounce animation
    for (const s of this.level.springs) {
      if (s.bounceTimer > 0) s.bounceTimer = Math.max(0, s.bounceTimer - dt);
    }

    // 3. Relax squash & stretch smoothly
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 12);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 12);

    // 4. Power timers
    if (p.wildCatTimer > 0) {
      p.wildCatTimer = Math.max(0, p.wildCatTimer - dt);
      if (Math.random() < 0.35) {
        this.particles.push({
          x: p.x + Math.random() * p.w,
          y: p.y + Math.random() * p.h,
          vx: (Math.random() - 0.5) * 40,
          vy: -30 - Math.random() * 40,
          size: 4,
          color: '#fde047',
          life: 0.4,
          maxLife: 0.4
        });
      }
      if (p.wildCatTimer === 0) this.notifyHud();
    }

    if (p.mackenzieBoostTimer > 0) {
      p.mackenzieBoostTimer = Math.max(0, p.mackenzieBoostTimer - dt);
    }

    // 5. Update Lala's Supersonic Wave
    if (p.sonicWave.active) {
      p.sonicWave.x = p.x + p.w / 2;
      p.sonicWave.y = p.y + 18;
      p.sonicWave.radius += 620 * dt;

      // Shatter breakable obstacles inside sonic wave!
      for (const b of this.level.breakables) {
        if (b.broken) continue;
        const bcx = b.x + b.w / 2;
        const bcy = b.y + b.h / 2;
        const dist = Math.hypot(bcx - p.sonicWave.x, bcy - p.sonicWave.y);
        if (dist <= p.sonicWave.radius + 36) {
          b.broken = true;
          sound.playBreak();
          this.spawnBurst(bcx, bcy, '#f472b6', 24);
          this.spawnBurst(bcx, bcy, '#fde047', 12);
        }
      }

      // Awaken Sonic Flowers inside sonic wave!
      for (const s of this.level.springs) {
        if (s.kind === 'sonicFlower' && !s.active) {
          const dist = Math.hypot(s.x + s.w / 2 - p.sonicWave.x, s.y - p.sonicWave.y);
          if (dist <= p.sonicWave.radius + 40) {
            s.active = true;
            s.bounceTimer = 0.5;
            this.spawnBurst(s.x + s.w / 2, s.y, '#f472b6', 18);
            this.spawnText(s.x + s.w / 2, s.y - 24, 'Flor-Mola acordou! 🌸', '#ec4899');
          }
        }
      }

      // Scare away critters joyfully!
      for (const c of this.level.critters) {
        if (c.scared) continue;
        const dist = Math.hypot(c.x + c.w / 2 - p.sonicWave.x, c.y - p.sonicWave.y);
        if (dist <= p.sonicWave.radius + 30) {
          c.scared = true;
          c.vy = -420;
          c.vx = (c.x >= p.x ? 1 : -1) * 260;
          this.spawnBurst(c.x + c.w / 2, c.y, '#a78bfa', 14);
        }
      }

      if (p.sonicWave.radius >= p.sonicWave.maxRadius) {
        p.sonicWave.active = false;
      }
    }

    // 6. Player Movement (Baco phasing vs Normal Platforming)
    if (p.bacoPhaseTimer > 0) {
      p.bacoPhaseTimer = Math.max(0, p.bacoPhaseTimer - dt);
      const t = 1 - p.bacoPhaseTimer / p.bacoDuration;
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      p.x = p.bacoStartX + (p.bacoTargetX - p.bacoStartX) * ease;
      p.vx = 0;
      p.vy = 0;

      // Orange magic trail during wall phasing
      if (Math.random() < 0.7) {
        this.particles.push({
          x: p.x + p.w / 2 + (Math.random() - 0.5) * 24,
          y: p.y + Math.random() * p.h,
          vx: -p.facing * 45,
          vy: (Math.random() - 0.5) * 35,
          size: 5,
          color: '#fb923c',
          life: 0.35,
          maxLife: 0.35
        });
      }

      // Keep Baco right ahead of the player while phasing!
      if (this.petHelper.active && this.petHelper.id === 'baco') {
        this.petHelper.x = p.x + p.w / 2 + p.facing * 32;
        this.petHelper.y = p.y + p.h - 14 + Math.sin(this.time * 16) * 4;
      }
    } else if (!this.levelWon) {
      // Standard kid-friendly horizontal control
      const maxSpeed = p.wildCatTimer > 0 ? 305 : 250;
      const moveDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);

      if (moveDir !== 0) {
        p.facing = moveDir;
        const accel = p.onGround ? 1900 : 1350;
        p.vx += moveDir * accel * dt;
        if (Math.abs(p.vx) > maxSpeed && p.mackenzieBoostTimer <= 0) {
          p.vx = moveDir * maxSpeed;
        }
      } else if (p.mackenzieBoostTimer > 0 && !p.onGround) {
        // Auto-carry forward gracefully during Mackenzie's Super Jump so 5yo kids clear tall walls with 1 tap!
        p.vx = p.facing * 235;
      } else {
        const friction = p.onGround ? 1800 : 600;
        if (Math.abs(p.vx) <= friction * dt) p.vx = 0;
        else p.vx -= Math.sign(p.vx) * friction * dt;
      }

      // Coyote time + jump buffer
      if (p.onGround) p.coyoteTimer = 0.18;
      else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

      if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

      if (this.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        const isWild = p.girlId === 'lulu' && p.wildCatTimer > 0;
        p.vy = isWild ? -735 : -565;
        p.onGround = false;
        p.ridingPlatform = null;
        p.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        p.squashX = 0.85;
        p.squashY = 1.2;
        sound.playJump(isWild);
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, isWild ? '#fde047' : '#ffffff', 7);
      }

      // Gravity
      p.vy = Math.min(920, p.vy + GRAVITY * dt);

      // Separate full 4-sided solids from one-way floating & moving platforms!
      // Keeping moving/floating platforms one-way prevents horizontal side-snapping/teleporting bugs.
      const fullSolids = [
        ...this.level.platforms.filter((pl) => pl.h >= 100),
        ...this.level.tallWalls,
        ...this.level.breakables.filter((b) => !b.broken)
      ];
      const oneWayPlatforms = [
        ...this.level.platforms.filter((pl) => pl.h < 100),
        ...this.level.movingPlatforms
      ];

      // Wild Cat proximity break check BEFORE horizontal collision so Lulu smashes seamlessly!
      if (p.girlId === 'lulu' && p.wildCatTimer > 0) {
        const smashBox = { x: p.x - 16, y: p.y - 8, w: p.w + 32, h: p.h + 12 };
        for (const b of this.level.breakables) {
          if (!b.broken && rectsOverlap(smashBox, b)) {
            b.broken = true;
            sound.playBreak();
            this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#fbbf24', 24);
            this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#a8a29e', 14);
            this.spawnText(b.x + b.w / 2, b.y, 'CRACK! 🐾', '#f59e0b');
          }
        }
      }

      // Horizontal move & collide (only against full 4-sided solids!)
      p.x += p.vx * dt;
      p.x = Math.max(10, Math.min(this.level.width - p.w - 10, p.x));
      for (const s of fullSolids) {
        if (s.broken) continue;
        if (rectsOverlap(p, s)) {
          if (p.vx > 0) p.x = s.x - p.w;
          else if (p.vx < 0) p.x = s.x + s.w;
          p.vx = 0;
        }
      }

      // Vertical move & collide
      const wasOnGround = p.onGround;
      const wasRiding = p.ridingPlatform;
      const prevBottom = p.y + p.h;
      p.onGround = false;
      p.ridingPlatform = null;
      p.y += p.vy * dt;

      for (const s of fullSolids) {
        if (s.broken) continue;
        if (rectsOverlap(p, s)) {
          if (p.vy > 0) {
            p.y = s.y - p.h;
            p.vy = 0;
            p.onGround = true;
            if (!wasOnGround) {
              p.squashX = 1.18;
              p.squashY = 0.85;
            }
            // Save safe checkpoint on ground platforms
            if (s.h >= 100) {
              p.lastSafePos = { x: p.x, y: p.y - 4 };
            }
          } else if (p.vy < 0) {
            p.y = s.y + s.h;
            p.vy = 0;
          }
        }
      }

      // One-way top landing for floating shelves & moving platforms!
      if (p.vy >= 0) {
        for (const plat of oneWayPlatforms) {
          const horizOverlap = p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2;
          if (!horizOverlap) continue;
          const platTopBefore = plat.prevY !== undefined ? plat.prevY : plat.y;
          const crossedTop = prevBottom <= platTopBefore + 14 && p.y + p.h >= plat.y - (wasRiding === plat ? 6 : 0);
          if (crossedTop) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
            if (plat.prevX !== undefined) {
              p.ridingPlatform = plat;
            }
            if (!wasOnGround) {
              p.squashX = 1.18;
              p.squashY = 0.85;
            }
            break;
          }
        }
      }

      // Springs / Mushrooms / Sonic Flowers
      for (const s of this.level.springs) {
        if (!s.active) continue;
        if (rectsOverlap(p, s) && p.vy >= -80) {
          p.vy = s.kind === 'sonicFlower' ? -770 : -720;
          p.onGround = false;
          s.bounceTimer = 0.4;
          p.squashX = 0.82;
          p.squashY = 1.25;
          sound.playBounce();
          this.spawnBurst(s.x + s.w / 2, s.y, s.kind === 'sonicFlower' ? '#f472b6' : '#fde047', 12);
        }
      }

      // Friendly Fall Rescue (never frustrating!)
      if (p.y > GAME_HEIGHT + 45) {
        p.x = p.lastSafePos.x;
        p.y = p.lastSafePos.y - 25;
        p.vx = 0;
        p.vy = -180;
        sound.playRescue();
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#ffffff', 16);
        this.spawnText(p.x + p.w / 2, p.y - 12, 'Opa! De volta! ☁️', '#38bdf8');
      }
    }

    // 7. Update Critters (gentle friendly bumps!)
    for (const c of this.level.critters) {
      if (c.scared) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 900 * dt;
        continue;
      }
      c.x += c.vx * dt;
      if (c.x <= c.patrolMin) { c.x = c.patrolMin; c.vx = Math.abs(c.vx); }
      if (c.x >= c.patrolMax) { c.x = c.patrolMax; c.vx = -Math.abs(c.vx); }

      if (p.bacoPhaseTimer <= 0 && rectsOverlap(p, c)) {
        if ((p.girlId === 'lulu' && p.wildCatTimer > 0) || (p.vy > 80 && p.y + p.h - c.y < 26)) {
          // Bounced on top or Wild Cat playfully scares them off!
          c.scared = true;
          c.vy = -380;
          c.vx = p.facing * 220;
          p.vy = -440;
          sound.playBounce();
          this.spawnBurst(c.x + c.w / 2, c.y, '#fde047', 14);
        } else {
          // Gentle boing knockback (no health loss!)
          const dir = p.x + p.w / 2 < c.x + c.w / 2 ? -1 : 1;
          p.vx = dir * 240;
          p.vy = -330;
          sound.playBounce();
          this.spawnText(c.x + c.w / 2, c.y - 16, 'Boing! 🐸', '#4ade80');
        }
      }
    }

    // 8. Collectibles (strawberries & stars!)
    const pCenterX = p.x + p.w / 2;
    const pCenterY = p.y + p.h / 2;
    for (const item of this.level.collectibles) {
      if (item.collected) continue;
      if (Math.hypot(item.x - pCenterX, item.y - pCenterY) < 42) {
        item.collected = true;
        p.score += 1;
        sound.playCollect();
        this.spawnBurst(item.x, item.y, item.kind === 'berry' ? '#fb7185' : '#facc15', 12);
        this.notifyHud();
      }
    }

    // 9. Pet Helper Animation (appears only when summoned!)
    if (this.petHelper.active) {
      this.petHelper.timer -= dt;
      if (this.petHelper.mode === 'jump') {
        this.petHelper.x += this.petHelper.vx * dt;
        this.petHelper.y += this.petHelper.vy * dt;
        this.petHelper.vy += GRAVITY * dt;
        if (this.petHelper.y > 460) {
          this.petHelper.y = 460;
          this.petHelper.vy = 0;
          this.petHelper.vx *= 0.85;
        }
      }
      if (this.petHelper.timer <= 0) {
        this.spawnBurst(this.petHelper.x, this.petHelper.y - 18, '#fde047', 12);
        this.petHelper.active = false;
      }
    }

    // 10. Goal Check (Seed of Light!)
    if (!this.levelWon) {
      const g = this.level.goal;
      const goalBox = { x: g.x, y: g.y, w: 72, h: 90 };
      if (rectsOverlap(p, goalBox)) {
        this.levelWon = true;
        p.vx = 0;
        sound.playWin();
        this.spawnBurst(g.x + 36, g.y + 36, '#fde047', 35);
        this.spawnBurst(g.x + 36, g.y + 36, '#f472b6', 20);
        this.spawnBurst(g.x + 36, g.y + 36, '#4ade80', 20);
        setTimeout(() => {
          if (this.callbacks.onLevelComplete) {
            this.callbacks.onLevelComplete({
              levelId: this.level.id,
              isTutorial: Boolean(this.level.isTutorial),
              score: p.score,
              totalCollectibles: p.totalCollectibles,
              storyAfter: this.level.storyAfter
            });
          }
        }, 900);
      }
    }

    // 11. Interactive Tutorial step tracking
    if (this.level.isTutorial && !this.levelWon) {
      const rock = this.level.breakables[0];
      const wall = this.level.tallWalls[0];
      let nextStep = 'move';
      if (wall && p.x >= wall.x + wall.w - 6) nextStep = 'goal';
      else if (rock && rock.broken) nextStep = 'petPower';
      else if (p.x >= 840) nextStep = 'girlPower';
      else if (p.x >= 355) nextStep = 'jump';

      if (nextStep !== this.tutorialStep) {
        this.tutorialStep = nextStep;
        if (this.callbacks.onTutorialStep) {
          this.callbacks.onTutorialStep(nextStep, this.girlId, this.petId);
        }
      }
    }

    // 12. Particles & floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 360 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 36 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // 12. Smooth Camera with gentle forward look-ahead
    const targetCam = p.x - GAME_WIDTH * 0.34 + p.facing * 55;
    const clampedCam = Math.max(0, Math.min(this.level.width - GAME_WIDTH, targetCam));
    this.cameraX += (clampedCam - this.cameraX) * Math.min(1, dt * 6.5);
  }

  render() {
    if (!this.level) return;
    const ctx = this.ctx;
    const p = this.player;

    drawBackground(ctx, GAME_WIDTH, GAME_HEIGHT, this.cameraX, this.level.theme, this.time);

    ctx.save();
    ctx.translate(-Math.round(this.cameraX), 0);

    // Platforms
    for (const plat of this.level.platforms) {
      drawPlatform(ctx, plat, this.time);
    }
    for (const m of this.level.movingPlatforms) {
      drawPlatform(ctx, m, this.time);
    }

    // Springs & Sonic Flowers
    for (const s of this.level.springs) {
      drawSpring(ctx, s, this.time);
    }

    // Breakables
    for (const b of this.level.breakables) {
      if (!b.broken) drawBreakable(ctx, b, this.time);
    }

    // Tall Walls
    for (const w of this.level.tallWalls) {
      drawTallWall(ctx, w, this.time);
    }

    // Collectibles
    for (const c of this.level.collectibles) {
      if (!c.collected) drawCollectible(ctx, c, this.time);
    }

    // Goal Seed of Light
    drawGoal(ctx, this.level.goal, this.time);

    // Friendly Critters
    for (const c of this.level.critters) {
      if (c.y < GAME_HEIGHT + 80) drawCritter(ctx, c, this.time);
    }

    // Pet helper (when summoned)
    drawPetHelper(ctx, this.petHelper, this.time);

    // Girl character
    drawGirl(ctx, p, this.time);

    // Lala's Supersonic Wave
    drawSonicWave(ctx, p.sonicWave);

    // Friendly kid-readable hint bubbles when near an obstacle!
    const girlMeta = GIRLS[this.girlId];
    const petMeta = PETS[this.petId];

    for (const b of this.level.breakables) {
      if (b.broken) continue;
      if (Math.abs((b.x + b.w / 2) - (p.x + p.w / 2)) < 175) {
        const msg = p.girlUses > 0
          ? `Use ${girlMeta.powerIcon} ${girlMeta.powerName}!`
          : `Sem poder! Toque em 🔄`;
        drawHintBubble(ctx, b.x + b.w / 2, b.y, msg, this.time);
      }
    }

    for (const w of this.level.tallWalls) {
      if (Math.abs((w.x + w.w / 2) - (p.x + p.w / 2)) < 185) {
        const msg = p.petUses > 0
          ? `Chame ${petMeta.name} ${petMeta.powerIcon}!`
          : `Sem poder! Toque em 🔄`;
        drawHintBubble(ctx, w.x + w.w / 2, w.y + 8, msg, this.time);
      }
    }

    // Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Comic Pop Texts
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = '800 20px "Fredoka", "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }
}
