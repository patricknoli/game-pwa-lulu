// Illustrated Storybook 2D Canvas Renderer for "Lulu no Mundo Selvagem"
// Uses full-body hand-illustrated character sprites matching the reference images,
// painted parallax world backdrops, warm brown cartoon ink outlines (#4a3228),
// and painterly textured platforms, obstacles, springs, critters, and collectibles.

const INK = '#4a3228';

const ART_MANIFEST = {
  sprites: {
    lulu: './assets/sprites/lulu.png',
    luluBody: './assets/sprites/lulu-body.png',
    luluLegBack: './assets/sprites/lulu-leg-back.png',
    luluLegFront: './assets/sprites/lulu-leg-front.png',
    luluWild: './assets/sprites/lulu-wild.png',
    luluWildBody: './assets/sprites/lulu-wild-body.png',
    luluWildLegBack: './assets/sprites/lulu-wild-leg-back.png',
    luluWildLegFront: './assets/sprites/lulu-wild-leg-front.png',
    lala: './assets/sprites/lala.png',
    lalaBody: './assets/sprites/lala-body.png',
    lalaLegBack: './assets/sprites/lala-leg-back.png',
    lalaLegFront: './assets/sprites/lala-leg-front.png',
    mackenzie: './assets/sprites/mackenzie.png',
    mackenzieBody: './assets/sprites/mackenzie-body.png',
    mackenzieLegBack: './assets/sprites/mackenzie-leg-back.png',
    mackenzieLegFront: './assets/sprites/mackenzie-leg-front.png',
    baco: './assets/sprites/baco.png',
    bacoBody: './assets/sprites/baco-body.png',
    bacoLegBack: './assets/sprites/baco-leg-back.png',
    bacoLegFront: './assets/sprites/baco-leg-front.png'
  },
  backgrounds: {
    forest: './assets/backgrounds/bg-forest.jpg',
    crystal: './assets/backgrounds/bg-crystal.jpg',
    canopy: './assets/backgrounds/bg-canopy.jpg',
    temple: './assets/backgrounds/bg-temple.jpg',
    beach: './assets/backgrounds/bg-beach.jpg',
    snow: './assets/backgrounds/bg-snow.jpg',
    mushroom: './assets/backgrounds/bg-mushroom.jpg',
    rainbow: './assets/backgrounds/bg-rainbow.jpg'
  }
};

// Exact hip/shoulder pivot coordinates (in source PNG pixels) for articulated leg animation
const RIG_CONFIG = {
  lulu: {
    body: 'luluBody',
    legBack: 'luluLegBack',
    legFront: 'luluLegFront',
    backPivot: { x: 58, y: 193 },
    frontPivot: { x: 86, y: 194 },
    anchorX: 0.5
  },
  luluWild: {
    body: 'luluWildBody',
    legBack: 'luluWildLegBack',
    legFront: 'luluWildLegFront',
    backPivot: { x: 112, y: 201 },
    frontPivot: { x: 154, y: 194 },
    anchorX: 0.57
  },
  lala: {
    body: 'lalaBody',
    legBack: 'lalaLegBack',
    legFront: 'lalaLegFront',
    backPivot: { x: 86, y: 202 },
    frontPivot: { x: 118, y: 200 },
    anchorX: 0.5
  },
  mackenzie: {
    body: 'mackenzieBody',
    legBack: 'mackenzieLegBack',
    legFront: 'mackenzieLegFront',
    backPivot: { x: 116, y: 192 },
    frontPivot: { x: 285, y: 190 },
    anchorX: 0.5
  },
  baco: {
    body: 'bacoBody',
    legBack: 'bacoLegBack',
    legFront: 'bacoLegFront',
    backPivot: { x: 68, y: 190 },
    frontPivot: { x: 212, y: 190 },
    anchorX: 0.5
  }
};

function drawPartRotated(ctx, img, pivotX, pivotY, offsetX, offsetY, scale, targetW, targetH, angle, liftY = 0) {
  const lx = offsetX + pivotX * scale;
  const ly = offsetY + pivotY * scale - liftY;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(angle);
  ctx.drawImage(img, -pivotX * scale, -pivotY * scale, targetW, targetH);
  ctx.restore();
}

export const ART = {
  sprites: {},
  backgrounds: {},
  patterns: {},
  loaded: false
};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Kick off image preloading immediately on module load
export const artReady = (async () => {
  const spriteEntries = await Promise.all(
    Object.entries(ART_MANIFEST.sprites).map(async ([k, src]) => [k, await loadImage(src)])
  );
  for (const [k, img] of spriteEntries) {
    if (img) ART.sprites[k] = img;
  }

  const bgEntries = await Promise.all(
    Object.entries(ART_MANIFEST.backgrounds).map(async ([k, src]) => [k, await loadImage(src)])
  );
  for (const [k, img] of bgEntries) {
    if (img) ART.backgrounds[k] = img;
  }

  ART.loaded = true;
})();

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

// Build reusable painted Canvas textures (stone, soil, wood grain, crystal)
function getTexturePattern(ctx, kind) {
  if (ART.patterns[kind]) return ART.patterns[kind];
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const t = tile.getContext('2d');

  if (kind === 'earth') {
    t.fillStyle = '#9c6644';
    t.fillRect(0, 0, 96, 96);
    // Warm storybook soil & smooth mossy stones
    const spots = [
      [18, 22, 14, 9, '#825032'],
      [64, 18, 16, 10, '#b07954'],
      [42, 52, 18, 11, '#7c4c2f'],
      [80, 62, 12, 8, '#8a5838'],
      [14, 74, 15, 9, '#b5805c'],
      [56, 82, 14, 7, '#75462b']
    ];
    for (const [sx, sy, rx, ry, col] of spots) {
      t.fillStyle = col;
      t.beginPath();
      t.ellipse(sx, sy, rx, ry, 0.15, 0, Math.PI * 2);
      t.fill();
      t.strokeStyle = 'rgba(74, 50, 40, 0.25)';
      t.lineWidth = 1.5;
      t.stroke();
    }
  } else if (kind === 'wood') {
    t.fillStyle = '#b0723b';
    t.fillRect(0, 0, 96, 96);
    t.strokeStyle = 'rgba(92, 51, 23, 0.35)';
    t.lineWidth = 2;
    for (let y = 8; y < 96; y += 14) {
      t.beginPath();
      t.moveTo(0, y);
      t.bezierCurveTo(32, y - 4, 64, y + 4, 96, y);
      t.stroke();
    }
    // Wood knot
    t.strokeStyle = 'rgba(74, 42, 18, 0.42)';
    t.beginPath();
    t.ellipse(54, 44, 10, 5, 0.1, 0, Math.PI * 2);
    t.stroke();
  } else if (kind === 'crystal') {
    t.fillStyle = '#3b2d7a';
    t.fillRect(0, 0, 96, 96);
    // Faceted crystal planes
    t.fillStyle = 'rgba(139, 92, 246, 0.28)';
    t.beginPath();
    t.moveTo(0, 0); t.lineTo(48, 22); t.lineTo(24, 68); t.lineTo(0, 48);
    t.closePath(); t.fill();
    t.fillStyle = 'rgba(45, 212, 191, 0.22)';
    t.beginPath();
    t.moveTo(48, 22); t.lineTo(96, 0); t.lineTo(96, 56); t.lineTo(62, 82);
    t.closePath(); t.fill();
    t.strokeStyle = 'rgba(224, 231, 255, 0.2)';
    t.lineWidth = 1.5;
    t.strokeRect(1, 1, 94, 94);
  } else if (kind === 'temple') {
    t.fillStyle = '#475b69';
    t.fillRect(0, 0, 96, 96);
    // Warm storybook carved temple bricks
    t.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    t.lineWidth = 2;
    t.strokeRect(2, 2, 44, 28);
    t.strokeRect(48, 2, 46, 28);
    t.strokeRect(20, 32, 48, 28);
    t.strokeRect(2, 62, 40, 30);
    t.strokeRect(44, 62, 50, 30);
    // Soft moss tint
    t.fillStyle = 'rgba(52, 211, 153, 0.16)';
    t.beginPath();
    t.arc(46, 30, 12, 0, Math.PI * 2);
    t.arc(16, 64, 10, 0, Math.PI * 2);
    t.fill();
  } else if (kind === 'sand') {
    t.fillStyle = '#eab668';
    t.fillRect(0, 0, 96, 96);
    const grains = [
      [16, 20, 14, 7, '#f6d186'],
      [62, 18, 16, 8, '#d99b4e'],
      [40, 52, 18, 9, '#f8dc9b'],
      [78, 66, 12, 7, '#d49448'],
      [22, 78, 15, 8, '#f6d186']
    ];
    for (const [sx, sy, rx, ry, col] of grains) {
      t.fillStyle = col;
      t.beginPath();
      t.ellipse(sx, sy, rx, ry, 0.1, 0, Math.PI * 2);
      t.fill();
    }
  } else if (kind === 'snow') {
    t.fillStyle = '#93c5fd';
    t.fillRect(0, 0, 96, 96);
    t.fillStyle = 'rgba(255, 255, 255, 0.35)';
    t.beginPath();
    t.moveTo(0, 0); t.lineTo(52, 18); t.lineTo(20, 62); t.closePath(); t.fill();
    t.beginPath();
    t.moveTo(52, 18); t.lineTo(96, 0); t.lineTo(96, 56); t.lineTo(66, 86); t.closePath(); t.fill();
  } else if (kind === 'mushroomGround') {
    t.fillStyle = '#5b3b75';
    t.fillRect(0, 0, 96, 96);
    t.fillStyle = 'rgba(244, 114, 182, 0.22)';
    t.beginPath();
    t.arc(24, 28, 14, 0, Math.PI * 2);
    t.arc(72, 64, 16, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = 'rgba(94, 234, 212, 0.22)';
    t.beginPath();
    t.arc(68, 22, 10, 0, Math.PI * 2);
    t.arc(28, 76, 12, 0, Math.PI * 2);
    t.fill();
  } else if (kind === 'rainbowCloud') {
    t.fillStyle = '#fef3c7';
    t.fillRect(0, 0, 96, 96);
    t.fillStyle = 'rgba(255, 255, 255, 0.65)';
    t.beginPath();
    t.arc(24, 24, 22, 0, Math.PI * 2);
    t.arc(72, 48, 24, 0, Math.PI * 2);
    t.arc(32, 80, 20, 0, Math.PI * 2);
    t.fill();
  }

  const pat = ctx.createPattern(tile, 'repeat');
  ART.patterns[kind] = pat;
  return pat;
}

export function drawBackground(ctx, width, height, cameraX, theme, time) {
  const bgImg = ART.backgrounds[theme] || ART.backgrounds.forest;

  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    // Seamless mirrored storybook parallax!
    const drawH = height;
    const drawW = Math.round((bgImg.naturalWidth / bgImg.naturalHeight) * drawH);
    const scroll = (cameraX * 0.22) % (drawW * 2);
    const startTile = Math.floor((cameraX * 0.22) / drawW) - 1;

    ctx.save();
    for (let i = startTile; i <= startTile + 3; i++) {
      const tileX = i * drawW - cameraX * 0.22;
      const flipped = Math.abs(i) % 2 === 1;
      ctx.save();
      if (flipped) {
        ctx.translate(tileX + drawW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(bgImg, 0, 0, drawW + 1, drawH);
      } else {
        ctx.drawImage(bgImg, tileX, 0, drawW + 1, drawH);
      }
      ctx.restore();
    }

    // Soft storybook atmospheric wash so foreground characters & platforms always pop crisply!
    const wash = ctx.createLinearGradient(0, 0, 0, height);
    if (theme === 'forest') {
      wash.addColorStop(0, 'rgba(255, 250, 220, 0.08)');
      wash.addColorStop(0.75, 'rgba(220, 252, 231, 0.16)');
      wash.addColorStop(1, 'rgba(20, 83, 45, 0.24)');
    } else if (theme === 'crystal') {
      wash.addColorStop(0, 'rgba(30, 27, 75, 0.18)');
      wash.addColorStop(1, 'rgba(17, 94, 89, 0.28)');
    } else if (theme === 'canopy') {
      wash.addColorStop(0, 'rgba(254, 240, 138, 0.10)');
      wash.addColorStop(1, 'rgba(120, 53, 15, 0.20)');
    } else if (theme === 'beach') {
      wash.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
      wash.addColorStop(1, 'rgba(14, 116, 144, 0.16)');
    } else if (theme === 'snow') {
      wash.addColorStop(0, 'rgba(224, 242, 254, 0.08)');
      wash.addColorStop(1, 'rgba(59, 130, 246, 0.16)');
    } else if (theme === 'mushroom') {
      wash.addColorStop(0, 'rgba(88, 28, 135, 0.14)');
      wash.addColorStop(1, 'rgba(19, 78, 74, 0.22)');
    } else if (theme === 'rainbow') {
      wash.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
      wash.addColorStop(1, 'rgba(254, 240, 138, 0.14)');
    } else {
      wash.addColorStop(0, 'rgba(15, 23, 42, 0.26)');
      wash.addColorStop(1, 'rgba(19, 78, 74, 0.22)');
    }
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  } else {
    // Graceful warm storybook gradient fallback while loading
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#93c5fd');
    grad.addColorStop(1, '#dcfce7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Animated sunbeams (Forest / Canopy / Beach / Rainbow), falling snow (Snow), or twinkling stars (Temple / Crystal / Mushroom)
  ctx.save();
  if (theme === 'forest' || theme === 'canopy' || theme === 'beach' || theme === 'rainbow') {
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const rx = ((i * 290 - cameraX * 0.14 + Math.sin(time * 0.4 + i) * 18) % (width + 240) + width + 240) % (width + 240) - 120;
      const beam = ctx.createLinearGradient(rx, 0, rx + 90, height * 0.85);
      beam.addColorStop(0, 'rgba(255, 248, 200, 0.20)');
      beam.addColorStop(1, 'rgba(255, 248, 200, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 68, 0);
      ctx.lineTo(rx + 170, height * 0.88);
      ctx.lineTo(rx + 60, height * 0.88);
      ctx.closePath();
      ctx.fill();
    }
  } else if (theme === 'snow') {
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 83 - cameraX * 0.2 + Math.sin(time * 1.4 + i) * 18) % width + width) % width;
      const sy = ((i * 47 + time * (32 + (i % 3) * 12)) % height + height) % height;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 32; i++) {
      const sx = ((i * 97 - cameraX * 0.08) % width + width) % width;
      const sy = 18 + ((i * 53) % 210);
      const twinkle = 0.4 + 0.6 * Math.sin(time * 2.6 + i * 1.9);
      ctx.fillStyle = theme === 'crystal'
        ? `rgba(165, 243, 252, ${twinkle})`
        : `rgba(254, 243, 199, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) + 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (theme === 'temple') {
      // Soft glowing storybook moon
      const mg = ctx.createRadialGradient(820, 82, 8, 820, 82, 65);
      mg.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
      mg.addColorStop(0.5, 'rgba(254, 240, 138, 0.25)');
      mg.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(820, 82, 65, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(820, 82, 28, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Ambient floating magical fireflies / drifting petals
  for (let i = 0; i < 18; i++) {
    const fx = ((i * 137 + time * 18 - cameraX * 0.5) % (width + 60) + width + 60) % (width + 60) - 30;
    const fy = 100 + ((i * 71) % 320) + Math.sin(time * 2.1 + i) * 14;
    const glow = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 8);
    const col = theme === 'crystal'
      ? 'rgba(103, 232, 249, 0.85)'
      : theme === 'canopy'
        ? 'rgba(254, 215, 170, 0.85)'
        : 'rgba(254, 240, 138, 0.9)';
    glow.addColorStop(0, col);
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, fy, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPlatform(ctx, p, time) {
  const { x, y, w, h, style } = p;
  ctx.save();

  if (style === 'cloud') {
    // Soft painted storybook cloud platform with warm outline
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = '#c4a484';
    ctx.lineWidth = 2.6;
    roundRect(ctx, x, y + 2, w, h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 22, y + 6, 15, 0, Math.PI * 2);
    ctx.arc(x + w * 0.5, y + 1, 20, 0, Math.PI * 2);
    ctx.arc(x + w - 22, y + 6, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const configs = {
    grass: { tex: 'earth', topA: '#65b84f', topB: '#3f8f3b', rim: '#b7eb8f', foliage: true },
    wood: { tex: 'wood', topA: '#d49a56', topB: '#a66b32', rim: '#fde68a', foliage: false },
    crystal: { tex: 'crystal', topA: '#5eead4', topB: '#14b8a6', rim: '#ccfbf1', foliage: false },
    crystalShelf: { tex: 'crystal', topA: '#d8b4fe', topB: '#9333ea', rim: '#faf5ff', foliage: false },
    canopy: { tex: 'wood', topA: '#57b857', topB: '#2f8545', rim: '#bbf7d0', foliage: true },
    temple: { tex: 'temple', topA: '#38b2ac', topB: '#1d7a74', rim: '#99f6e4', foliage: true },
    templeShelf: { tex: 'temple', topA: '#fbbf24', topB: '#b45309', rim: '#fef3c7', foliage: false },
    sand: { tex: 'sand', topA: '#fde68a', topB: '#f59e0b', rim: '#fffbeb', foliage: false },
    snow: { tex: 'snow', topA: '#ffffff', topB: '#dbeafe', rim: '#ffffff', foliage: false },
    iceShelf: { tex: 'snow', topA: '#bae6fd', topB: '#38bdf8', rim: '#f0f9ff', foliage: false },
    mushroomGround: { tex: 'mushroomGround', topA: '#34d399', topB: '#0d9488', rim: '#a7f3d0', foliage: true },
    mushroomCap: { tex: 'mushroomGround', topA: '#f472b6', topB: '#db2777', rim: '#fbcfe8', foliage: false },
    rainbowCloud: { tex: 'rainbowCloud', topA: '#f9a8d4', topB: '#c084fc', rim: '#fef08a', foliage: false }
  };
  const cfg = configs[style] || configs.grass;

  // Soft drop shadow for floating shelves
  if (h < 60) {
    ctx.fillStyle = 'rgba(30, 20, 15, 0.22)';
    roundRect(ctx, x + 3, y + 6, w, h, 12);
    ctx.fill();
  }

  // Painted textured body
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = getTexturePattern(ctx, cfg.tex);
  ctx.fillRect(x, y, w, h);

  // Warm storybook shading gradient inside body
  const shade = ctx.createLinearGradient(x, y, x, y + h);
  shade.addColorStop(0, 'rgba(255, 245, 225, 0.14)');
  shade.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(1, 'rgba(42, 24, 16, 0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Warm brown storybook outline around body
  roundRect(ctx, x, y, w, h, 14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Lush scalloped painterly grass/moss/wood top cap!
  const capH = Math.min(20, h * 0.65);
  const topGrad = ctx.createLinearGradient(x, y, x, y + capH);
  topGrad.addColorStop(0, cfg.topA);
  topGrad.addColorStop(1, cfg.topB);
  ctx.fillStyle = topGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;

  ctx.beginPath();
  ctx.moveTo(x + 10, y);
  ctx.lineTo(x + w - 10, y);
  ctx.quadraticCurveTo(x + w + 3, y, x + w + 2, y + capH * 0.65);

  // Organic scalloped overhanging grass/moss edge!
  const step = 28;
  for (let gx = x + w; gx > x; gx -= step) {
    const nextX = Math.max(x, gx - step);
    const midX = (gx + nextX) / 2;
    const dip = cfg.foliage ? capH + 7 + (Math.sin(midX * 0.12) * 3) : capH + 1;
    ctx.quadraticCurveTo(midX, y + dip, nextX, y + capH * 0.72);
  }
  ctx.quadraticCurveTo(x - 3, y, x + 10, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft sunlit rim highlight along the top
  ctx.fillStyle = cfg.rim;
  ctx.globalAlpha = 0.65;
  roundRect(ctx, x + 10, y + 3, Math.max(0, w - 20), 4.5, 3);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Hand-drawn wildflowers & little grass blades on ground platforms
  if (cfg.foliage && h > 50) {
    for (let fx = x + 36; fx < x + w - 36; fx += 96) {
      const sway = Math.sin(time * 2 + fx * 0.04) * 2;
      // Grass blades
      ctx.strokeStyle = '#2f8545';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - 5, y);
      ctx.quadraticCurveTo(fx - 9, y - 8, fx - 12 + sway, y - 12);
      ctx.moveTo(fx + 5, y);
      ctx.quadraticCurveTo(fx + 8, y - 7, fx + 10 + sway, y - 11);
      ctx.stroke();

      // Cute storybook flower
      if (Math.floor(fx / 96) % 2 === 0) {
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, y);
        ctx.lineTo(fx + sway, y - 11);
        ctx.stroke();

        const petalCol = Math.floor(fx) % 3 === 0 ? '#f9a8d4' : '#fef08a';
        ctx.fillStyle = petalCol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(fx + sway, y - 13, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(fx + sway, y - 13, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

export function drawBreakable(ctx, b, time) {
  const { x, y, w, h, kind } = b;
  ctx.save();

  const pulse = 0.72 + 0.28 * Math.sin(time * 4.2);

  if (kind === 'rock') {
    // Painted mossy cracked boulder stack
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#b5aba0');
    grad.addColorStop(0.55, '#8c8277');
    grad.addColorStop(1, '#665d55');
    roundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Soft highlight & stone texture patches
    ctx.fillStyle = 'rgba(255, 250, 240, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.34, y + 26, 14, 18, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Glowing golden cracks
    ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 22);
    ctx.lineTo(x + 38, y + 58);
    ctx.lineTo(x + 22, y + 98);
    ctx.lineTo(x + 50, y + 132);
    ctx.moveTo(x + 38, y + 58);
    ctx.lineTo(x + 56, y + 76);
    ctx.stroke();
  } else if (kind === 'log') {
    // Hand-painted mossy hollow log barricade
    ctx.save();
    roundRect(ctx, x, y, w, h, 14);
    ctx.clip();
    ctx.fillStyle = getTexturePattern(ctx, 'wood');
    ctx.fillRect(x, y, w, h);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, 'rgba(255, 235, 200, 0.18)');
    g.addColorStop(1, 'rgba(55, 25, 10, 0.38)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    roundRect(ctx, x, y, w, h, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Glowing crack line
    ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.52, y + 16);
    ctx.lineTo(x + w * 0.34, y + 62);
    ctx.lineTo(x + w * 0.64, y + 102);
    ctx.lineTo(x + w * 0.44, y + h - 16);
    ctx.stroke();
  } else {
    // Painted storybook faceted crystal barrier
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#f9a8d4');
    grad.addColorStop(0.5, '#c084fc');
    grad.addColorStop(1, '#67e8f9');
    roundRect(ctx, x, y, w, h, 16);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Glossy facet planes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 10);
    ctx.lineTo(x + w * 0.55, y + 10);
    ctx.lineTo(x + w * 0.3, y + h - 14);
    ctx.lineTo(x + 8, y + h - 30);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 255, 255, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 26);
    ctx.lineTo(x + 44, y + 70);
    ctx.lineTo(x + 24, y + 116);
    ctx.stroke();
  }

  // Cute storybook badge showing it can be smashed
  const bob = Math.sin(time * 3.5) * 3;
  ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2 + bob, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💥', x + w / 2, y + h / 2 + bob + 1);

  ctx.restore();
}

export function drawTallWall(ctx, wall, time) {
  const { x, y, w, h, kind } = wall;
  ctx.save();

  const styleMap = {
    stone: { tex: 'temple', top: '#57b857', rim: '#bbf7d0' },
    tree: { tex: 'wood', top: '#4ea84e', rim: '#bbf7d0' },
    crystalWall: { tex: 'crystal', top: '#5eead4', rim: '#ccfbf1' },
    templeWall: { tex: 'temple', top: '#f59e0b', rim: '#fef08a' }
  };
  const st = styleMap[kind] || styleMap.stone;

  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.clip();
  ctx.fillStyle = getTexturePattern(ctx, st.tex);
  ctx.fillRect(x, y, w, h);

  // Painterly cylindrical shading for depth
  const cyl = ctx.createLinearGradient(x, y, x + w, y);
  cyl.addColorStop(0, 'rgba(255, 245, 225, 0.22)');
  cyl.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  cyl.addColorStop(1, 'rgba(30, 20, 15, 0.36)');
  ctx.fillStyle = cyl;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  roundRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Lush mossy/leafy cap on top of the tall wall
  roundRect(ctx, x - 5, y, w + 10, 18, 9);
  ctx.fillStyle = st.top;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.fillStyle = st.rim;
  ctx.globalAlpha = 0.6;
  roundRect(ctx, x + 4, y + 3, w - 8, 4, 3);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Decorative hanging storybook vine
  ctx.strokeStyle = '#2f8545';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 18);
  ctx.quadraticCurveTo(x + 24, y + 52, x + 12, y + 84);
  ctx.stroke();

  // Glowing magical orange Baco arch at the base (shows Baco can walk straight through!)
  const pulse = 0.58 + 0.34 * Math.sin(time * 3.5);
  ctx.fillStyle = `rgba(251, 146, 60, ${pulse * 0.26})`;
  ctx.strokeStyle = `rgba(251, 146, 60, ${pulse})`;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - 42, 24, Math.PI, 0);
  ctx.lineTo(x + w / 2 + 24, y + h - 4);
  ctx.lineTo(x + w / 2 - 24, y + h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upward leap emblem near top (shows Mackenzie can leap right over!)
  const upBob = Math.sin(time * 3.8) * 4;
  ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 44 + upBob, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⬆️', x + w / 2, y + 44 + upBob + 1);

  ctx.restore();
}

export function drawSpring(ctx, s, time) {
  ctx.save();
  const cx = s.x + s.w / 2;
  const bottom = s.y + s.h;
  const bounceSquash = s.bounceTimer > 0 ? Math.sin(s.bounceTimer * 25) * 6 : 0;

  if (s.kind === 'mushroom') {
    // Storybook spotted bouncy mushroom with warm brown ink outline
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    roundRect(ctx, cx - 11, bottom - 20, 22, 20, 6);
    ctx.fill();
    ctx.stroke();

    const capGrad = ctx.createLinearGradient(cx, bottom - 34, cx, bottom - 14);
    capGrad.addColorStop(0, '#fb7185');
    capGrad.addColorStop(1, '#e11d48');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.ellipse(cx, bottom - 18 - bounceSquash, 26, 15, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream spots
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(cx - 10, bottom - 24 - bounceSquash, 4.2, 0, Math.PI * 2);
    ctx.arc(cx + 9, bottom - 25 - bounceSquash, 3.8, 0, Math.PI * 2);
    ctx.arc(cx, bottom - 29 - bounceSquash, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Storybook Sonic Flower
    ctx.strokeStyle = '#2f8545';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, bottom);
    ctx.lineTo(cx, bottom - 16);
    ctx.stroke();

    if (s.active) {
      const glow = 0.8 + 0.2 * Math.sin(time * 5);
      ctx.fillStyle = `rgba(244, 114, 182, ${glow})`;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(cx + i * 9, bottom - 22 - bounceSquash, 10, 7, i * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, bottom - 22 - bounceSquash, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fbcfe8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, bottom - 18, 13, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎵', cx, bottom - 34 + Math.sin(time * 3) * 3);
    }
  }
  ctx.restore();
}

export function drawCritter(ctx, c, time) {
  ctx.save();
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  const hop = Math.abs(Math.sin(time * 4 + c.x * 0.02)) * 4;

  // Ground shadow
  ctx.fillStyle = 'rgba(42, 24, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx, c.y + c.h - 2, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy - hop);
  if (c.vx < 0) ctx.scale(-1, 1);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;

  if (c.kind === 'frog') {
    const g = ctx.createRadialGradient(-4, -2, 3, 0, 4, 24);
    g.addColorStop(0, '#86efac');
    g.addColorStop(1, '#22c55e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute storybook frog eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8, -10, 7, 0, Math.PI * 2);
    ctx.arc(8, -10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-6.5, -10, 3.2, 0, Math.PI * 2);
    ctx.arc(9.5, -10, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-7.5, -11.5, 1.2, 0, Math.PI * 2);
    ctx.arc(8.5, -11.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.beginPath();
    ctx.arc(-13, 3, 4, 0, Math.PI * 2);
    ctx.arc(13, 3, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const g = ctx.createRadialGradient(-4, -4, 3, 0, 4, 22);
    g.addColorStop(0, '#a5b4fc');
    g.addColorStop(1, '#4f46e5');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 4, 19, Math.PI, 0);
    ctx.lineTo(19, 14);
    ctx.lineTo(-19, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-6, -2, 4, 0, Math.PI * 2);
    ctx.arc(5, -5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(12, 2, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(13.5, 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCollectible(ctx, item, time) {
  const bob = Math.sin(time * 4 + item.x * 0.03) * 5;
  const x = item.x;
  const y = item.y + bob;
  ctx.save();

  if (item.kind === 'berry') {
    // Soft warm glow
    ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();

    // Storybook strawberry with warm outline (matches Lulu's shirt strawberry!)
    const g = ctx.createRadialGradient(x - 3, y - 3, 2, x, y, 14);
    g.addColorStop(0, '#fb7185');
    g.addColorStop(1, '#e11d48');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y + 13);
    ctx.bezierCurveTo(x - 14, y + 2, x - 12, y - 10, x, y - 8);
    ctx.bezierCurveTo(x + 12, y - 10, x + 14, y + 2, x, y + 13);
    ctx.fill();
    ctx.stroke();

    // Leaf crown
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(x - 5, y - 9, 5.5, 3.2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 5, y - 9, 5.5, 3.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Seeds
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x - 4, y - 2, 2.2, 2.2);
    ctx.fillRect(x + 2, y - 1, 2.2, 2.2);
    ctx.fillRect(x - 1, y + 4, 2.2, 2.2);
  } else {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.34)';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 2.5 + item.x) * 0.16);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const r = 14;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawGoal(ctx, goal, time) {
  ctx.save();
  const cx = goal.x + 36;
  const cy = goal.y + 42;
  const bob = Math.sin(time * 3) * 7;

  // Storybook wooden/mossy shrine pedestal
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  roundRect(ctx, goal.x + 6, goal.y + 70, 60, 18, 8);
  ctx.fillStyle = '#a66b32';
  ctx.fill();
  ctx.stroke();

  roundRect(ctx, goal.x + 12, goal.y + 62, 48, 12, 6);
  ctx.fillStyle = '#fde047';
  ctx.fill();
  ctx.stroke();

  if (goal.kind === 'rainbowCrystal') {
    // Radiant Rainbow Crystal for Parte 2 (Phases 5 to 8)!
    const halo = ctx.createRadialGradient(cx, cy + bob, 6, cx, cy + bob, 72);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    halo.addColorStop(0.45, 'rgba(244, 114, 182, 0.5)');
    halo.addColorStop(0.75, 'rgba(56, 189, 248, 0.28)');
    halo.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, 72, 0, Math.PI * 2);
    ctx.fill();

    const cg = ctx.createLinearGradient(cx - 20, cy - 28 + bob, cx + 20, cy + 28 + bob);
    cg.addColorStop(0, '#fde047');
    cg.addColorStop(0.35, '#f472b6');
    cg.addColorStop(0.7, '#38bdf8');
    cg.addColorStop(1, '#a855f7');
    ctx.fillStyle = cg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30 + bob);
    ctx.lineTo(cx + 22, cy - 2 + bob);
    ctx.lineTo(cx, cy + 28 + bob);
    ctx.lineTo(cx - 22, cy - 2 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner crystal facet gleam
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26 + bob);
    ctx.lineTo(cx + 9, cy - 2 + bob);
    ctx.lineTo(cx, cy + 16 + bob);
    ctx.lineTo(cx - 8, cy - 2 + bob);
    ctx.closePath();
    ctx.fill();
  } else {
    // Radiant golden light halo + Seed of Light (Tutorial & Phases 1 to 4)
    const halo = ctx.createRadialGradient(cx, cy + bob, 6, cx, cy + bob, 68);
    halo.addColorStop(0, 'rgba(254, 249, 195, 0.96)');
    halo.addColorStop(0.5, 'rgba(250, 204, 21, 0.48)');
    halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, 68, 0, Math.PI * 2);
    ctx.fill();

    // Magical Seed of Light!
    const seedGrad = ctx.createRadialGradient(cx - 4, cy - 6 + bob, 3, cx, cy + bob, 28);
    seedGrad.addColorStop(0, '#ffffff');
    seedGrad.addColorStop(0.45, '#fef08a');
    seedGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = seedGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26 + bob);
    ctx.bezierCurveTo(cx + 22, cy - 4 + bob, cx + 18, cy + 22 + bob, cx, cy + 26 + bob);
    ctx.bezierCurveTo(cx - 18, cy + 22 + bob, cx - 22, cy - 4 + bob, cx, cy - 26 + bob);
    ctx.fill();
    ctx.stroke();

    // Sprout leaves
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(cx + 8, cy - 26 + bob, 9, 4.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx - 7, cy - 25 + bob, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawGirl(ctx, player, time) {
  ctx.save();
  const cx = player.x + player.w / 2;
  const bottom = player.y + player.h;

  // Soft storybook ground contact shadow
  if (player.onGround) {
    ctx.fillStyle = 'rgba(42, 24, 16, 0.26)';
    ctx.beginPath();
    ctx.ellipse(cx, bottom - 2, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const isWildCat = player.girlId === 'lulu' && player.wildCatTimer > 0;
  const moving = Math.abs(player.vx) > 18 && player.onGround;
  const runSpeed = isWildCat ? 16 : 13.5;
  const stridePhase = Math.sin(time * runSpeed);

  // Articulated leg swing angles (radians: negative = swing forward, positive = swing back)
  let backLegAngle = -0.14;
  let frontLegAngle = 0.14;
  let backLift = 0;
  let frontLift = 0;

  if (moving) {
    frontLegAngle = stridePhase * 0.46;
    backLegAngle = -stridePhase * 0.46;
    frontLift = Math.max(0, -frontLegAngle) * 7;
    backLift = Math.max(0, -backLegAngle) * 7;
  } else if (!player.onGround) {
    if (player.vy < -40) {
      // Energetic upward jump stride!
      frontLegAngle = -0.34;
      backLegAngle = 0.28;
      frontLift = 3;
    } else {
      // Soft landing pose
      frontLegAngle = -0.12;
      backLegAngle = 0.14;
    }
  }

  // Lively body motion synced to leg stride!
  const walkBob = moving ? Math.abs(Math.cos(time * runSpeed)) * 4.5 : 0;
  const breath = !moving && player.onGround ? Math.sin(time * 3.4) * 0.022 : 0;
  let bodyTilt = 0;
  if (moving) bodyTilt = stridePhase * 0.035 + 0.035;
  else if (!player.onGround) bodyTilt = Math.max(-0.12, Math.min(0.12, player.vy * 0.00018));

  ctx.translate(cx, bottom - walkBob);

  // Wild Cat magical golden aura behind Lulu
  if (isWildCat) {
    const aura = ctx.createRadialGradient(0, -44, 8, 0, -44, 56);
    aura.addColorStop(0, 'rgba(254, 249, 195, 0.65)');
    aura.addColorStop(0.55, 'rgba(245, 158, 11, 0.35)');
    aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -44, 56 + Math.sin(time * 11) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Baco ghost-phase bubble wrapping the girl!
  if (player.bacoPhaseTimer > 0) {
    const bubble = ctx.createRadialGradient(0, -42, 8, 0, -42, 54);
    bubble.addColorStop(0, 'rgba(254, 215, 170, 0.22)');
    bubble.addColorStop(0.75, 'rgba(251, 146, 60, 0.45)');
    bubble.addColorStop(1, 'rgba(251, 146, 60, 0.05)');
    ctx.fillStyle = bubble;
    ctx.beginPath();
    ctx.arc(0, -42, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.82;
  }

  const scaleX = player.facing * (player.squashX || 1) * (1 - breath * 0.5);
  const scaleY = (player.squashY || 1) * (1 + breath);
  ctx.scale(scaleX, scaleY);

  const spriteKey = isWildCat ? 'luluWild' : player.girlId === 'lulu' ? 'lulu' : 'lala';
  const rig = RIG_CONFIG[spriteKey];
  const bodyImg = ART.sprites[rig.body];
  const legBackImg = ART.sprites[rig.legBack];
  const legFrontImg = ART.sprites[rig.legFront];
  const fallbackImg = ART.sprites[spriteKey];

  if (bodyImg && legBackImg && legFrontImg && bodyImg.complete && bodyImg.naturalWidth > 0) {
    const targetH = isWildCat ? 94 : 88;
    const scale = targetH / bodyImg.naturalHeight;
    const targetW = bodyImg.naturalWidth * scale;
    const offsetX = -targetW * rig.anchorX;
    const offsetY = -targetH + 3;

    // 1. Back leg (behind shorts/dress!)
    drawPartRotated(
      ctx,
      legBackImg,
      rig.backPivot.x,
      rig.backPivot.y,
      offsetX,
      offsetY,
      scale,
      targetW,
      targetH,
      backLegAngle,
      backLift
    );

    // 2. Front leg (behind shorts/dress hem!)
    drawPartRotated(
      ctx,
      legFrontImg,
      rig.frontPivot.x,
      rig.frontPivot.y,
      offsetX,
      offsetY,
      scale,
      targetW,
      targetH,
      frontLegAngle,
      frontLift
    );

    // 3. Upper body (shorts/dress hem cleanly overlaps both hip joints!)
    ctx.save();
    ctx.translate(0, offsetY + targetH * 0.68);
    ctx.rotate(bodyTilt);
    ctx.drawImage(bodyImg, offsetX, -targetH * 0.68, targetW, targetH);
    ctx.restore();
  } else if (fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth > 0) {
    const targetH = isWildCat ? 94 : 88;
    const targetW = (fallbackImg.naturalWidth / fallbackImg.naturalHeight) * targetH;
    const offsetX = -targetW * rig.anchorX;
    ctx.drawImage(fallbackImg, offsetX, -targetH + 3, targetW, targetH);
  } else {
    ctx.fillStyle = player.girlId === 'lulu' ? '#9b6bff' : '#f472b6';
    roundRect(ctx, -18, -64, 36, 64, 14);
    ctx.fill();
  }

  ctx.restore();
}

export function drawPetHelper(ctx, pet, time) {
  if (!pet || !pet.active) return;
  ctx.save();
  ctx.translate(pet.x, pet.y);

  // Magical glow behind pet when summoned!
  const glowColor = pet.id === 'mackenzie' ? 'rgba(56, 189, 248, 0.42)' : 'rgba(251, 146, 60, 0.52)';
  const glow = ctx.createRadialGradient(0, -32, 6, 0, -32, 48);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -32, 48, 0, Math.PI * 2);
  ctx.fill();

  const rig = RIG_CONFIG[pet.id];
  const bodyImg = ART.sprites[rig.body];
  const legBackImg = ART.sprites[rig.legBack];
  const legFrontImg = ART.sprites[rig.legFront];
  const fallbackImg = ART.sprites[pet.id];

  const pitch = pet.mode === 'jump'
    ? Math.max(-0.26, Math.min(0.26, pet.vy * 0.00032))
    : Math.sin(time * 14) * 0.05;
  const gait = Math.sin(time * (pet.id === 'baco' ? 18 : 15));

  ctx.scale(pet.facing, 1);
  ctx.rotate(pitch);

  if (bodyImg && legBackImg && legFrontImg && bodyImg.complete && bodyImg.naturalWidth > 0) {
    const targetH = pet.id === 'mackenzie' ? 76 : 60;
    const scale = targetH / bodyImg.naturalHeight;
    const targetW = bodyImg.naturalWidth * scale;
    const offsetX = -targetW * 0.5;
    const offsetY = -targetH + 6;

    // Articulated gallop/trot paws!
    drawPartRotated(ctx, legBackImg, rig.backPivot.x, rig.backPivot.y, offsetX, offsetY, scale, targetW, targetH, gait * 0.34);
    drawPartRotated(ctx, legFrontImg, rig.frontPivot.x, rig.frontPivot.y, offsetX, offsetY, scale, targetW, targetH, -gait * 0.36);
    ctx.drawImage(bodyImg, offsetX, offsetY, targetW, targetH);
  } else if (fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth > 0) {
    const targetH = pet.id === 'mackenzie' ? 76 : 60;
    const targetW = (fallbackImg.naturalWidth / fallbackImg.naturalHeight) * targetH;
    ctx.drawImage(fallbackImg, -targetW * 0.5, -targetH + 6, targetW, targetH);
  } else {
    ctx.fillStyle = pet.id === 'mackenzie' ? '#94a3b8' : '#fb923c';
    ctx.beginPath();
    ctx.arc(0, -24, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawSonicWave(ctx, wave) {
  if (!wave || !wave.active) return;
  ctx.save();
  const progress = wave.radius / wave.maxRadius;
  const alpha = Math.max(0, 1 - progress * 0.9);

  for (let i = 0; i < 3; i++) {
    const r = Math.max(8, wave.radius - i * 28);
    ctx.strokeStyle =
      i === 0
        ? `rgba(244, 114, 182, ${alpha})`
        : i === 1
          ? `rgba(192, 132, 252, ${alpha * 0.85})`
          : `rgba(253, 224, 71, ${alpha * 0.78})`;
    ctx.lineWidth = 8 - i * 2;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cheerful floating musical notes on the sonic ring!
  ctx.font = '700 22px sans-serif';
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 0; n < 4; n++) {
    const ang = n * (Math.PI / 2) + progress * 2.5;
    ctx.fillText(n % 2 === 0 ? '♪' : '♫', wave.x + Math.cos(ang) * wave.radius, wave.y + Math.sin(ang) * wave.radius);
  }

  ctx.restore();
}

export function drawHintBubble(ctx, x, y, text, time) {
  ctx.save();
  const bob = Math.sin(time * 4) * 4;
  const padding = 15;
  ctx.font = '700 15px "Fredoka", "Nunito", sans-serif';
  const metrics = ctx.measureText(text);
  const bw = metrics.width + padding * 2;
  const bh = 36;
  const bx = x - bw / 2;
  const by = y - bh - 12 + bob;

  ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  roundRect(ctx, bx, by, bw, bh, 18);
  ctx.fill();
  ctx.stroke();

  // Speech pointer
  ctx.fillStyle = 'rgba(255, 253, 245, 0.96)';
  ctx.beginPath();
  ctx.moveTo(x - 7, by + bh - 1);
  ctx.lineTo(x + 7, by + bh - 1);
  ctx.lineTo(x, by + bh + 9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, by + bh / 2 + 1);
  ctx.restore();
}
