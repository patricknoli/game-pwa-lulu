// 4 carefully balanced levels designed for kids 5-8 years old.
// Every level is 100% completable with ANY combination of (Lulu | Lala) + (Mackenzie | Baco)
// using at most 2 of the 3 available Girl Power uses and 3 Pet Power uses!
//
// Physics reference:
// - Ground top: y = 460
// - Normal jump height: ~108 px
// - Lulu Wild Cat jump height: ~183 px (breaks `breakable` obstacles on contact)
// - Lala Sonic Scream radius: 310 px (breaks `breakable`, wakes `sonicFlower` trampolines, cheers away `critter`s)
// - Mackenzie Super Jump height: ~279 px (clears `tallWall` height 210-220 px easily!)
// - Baco Wall Phase: smoothly passes through `tallWall` (width 80-100 px) at ground level!

export const LEVELS = [
  {
    id: 0,
    isTutorial: true,
    name: 'Trilha de Treino',
    subtitle: 'Tutorial • Aprenda a Jogar!',
    theme: 'forest',
    storyAfter: null,
    width: 2250,
    spawn: { x: 80, y: 390 },
    goal: { x: 2040, y: 372, label: 'Semente de Treino' },
    // Continuous safe ground (zero pits!) so 5-8yo kids learn without frustration
    platforms: [
      { x: 0, y: 460, w: 2250, h: 120, style: 'grass' },
      // Gentle jump practice platform
      { x: 460, y: 382, w: 175, h: 28, style: 'wood' },
      // Bonus ledge next to the breakable rock
      { x: 965, y: 330, w: 155, h: 28, style: 'wood' }
    ],
    // 1 breakable rock to teach Girl Power (Lulu Gato Selvagem / Lala Grito Super Sônico)
    breakables: [
      { id: 'tut_b1', x: 1120, y: 310, w: 68, h: 150, kind: 'rock', hint: 'girl' }
    ],
    // 1 tall wall to teach Pet Power (Mackenzie Super Salto / Baco Atravessar Paredes)
    tallWalls: [
      { id: 'tut_w1', x: 1620, y: 245, w: 84, h: 215, kind: 'stone', hint: 'pet' }
    ],
    // Friendly mushroom bounce + sonic flower demo
    springs: [
      { x: 740, y: 432, w: 46, h: 28, kind: 'mushroom', active: true },
      { x: 990, y: 432, w: 46, h: 28, kind: 'sonicFlower', active: false }
    ],
    movingPlatforms: [],
    critters: [],
    collectibles: [
      // Move practice berries
      { x: 245, y: 415, kind: 'berry' },
      { x: 350, y: 415, kind: 'berry' },
      // Jump practice star on wooden platform
      { x: 548, y: 336, kind: 'star' },
      // Mushroom bounce practice star
      { x: 763, y: 310, kind: 'star' },
      // Girl power bonus star
      { x: 1042, y: 284, kind: 'star' },
      // Path to pet wall
      { x: 1380, y: 415, kind: 'berry' },
      // Bonus on top (Mackenzie) & inside (Baco) the tall wall!
      { x: 1662, y: 195, kind: 'star' },
      { x: 1662, y: 405, kind: 'star' },
      // Celebration berry right before the goal
      { x: 1885, y: 415, kind: 'berry' }
    ]
  },

  {
    id: 1,
    name: 'Floresta dos Morangos',
    subtitle: 'Fase 1 • Dia Ensolarado',
    theme: 'forest',
    storyAfter: 'after1',
    width: 2850,
    spawn: { x: 90, y: 390 },
    goal: { x: 2660, y: 372, label: '1ª Semente de Luz' },
    platforms: [
      // Starting ground
      { x: 0, y: 460, w: 680, h: 120, style: 'grass' },
      // Gentle low step + wide gap-free meadow
      { x: 260, y: 380, w: 150, h: 28, style: 'wood' },
      // Safe grassy bridge over small brook
      { x: 740, y: 460, w: 940, h: 120, style: 'grass' },
      // Bonus high branch near Obstacle 1 (Wild Cat jumps up OR Lala wakes sonicFlower!)
      { x: 820, y: 325, w: 170, h: 28, style: 'wood' },
      // Second meadow after Tall Wall 1
      { x: 1740, y: 460, w: 1110, h: 120, style: 'grass' },
      // High cheerful treehouse platforms near Obstacle 2
      { x: 1850, y: 375, w: 150, h: 28, style: 'wood' },
      { x: 2040, y: 300, w: 170, h: 28, style: 'wood' }
    ],
    // Breakable obstacles (Girl power #1 and #2)
    breakables: [
      { id: 'f1_b1', x: 950, y: 310, w: 68, h: 150, kind: 'rock', hint: 'girl' },
      { id: 'f1_b2', x: 2150, y: 310, w: 68, h: 150, kind: 'log', hint: 'girl' }
    ],
    // Tall walls (Pet power #1 and #2: Mackenzie jumps over OR Baco phases through!)
    tallWalls: [
      { id: 'f1_w1', x: 1380, y: 245, w: 84, h: 215, kind: 'stone', hint: 'pet' },
      { id: 'f1_w2', x: 2430, y: 245, w: 84, h: 215, kind: 'tree', hint: 'pet' }
    ],
    // Bouncy mushrooms (always active) & Sonic Flowers (wake up with Lala's scream)
    springs: [
      { x: 635, y: 432, w: 46, h: 28, kind: 'mushroom', active: true },
      { x: 845, y: 432, w: 46, h: 28, kind: 'sonicFlower', active: false }
    ],
    movingPlatforms: [],
    critters: [
      // Sleepy little forest beetle in front of f1_b2 (friendly, bounces you back gently, scared away by Lala or jumped over)
      { x: 2060, y: 422, w: 48, h: 38, kind: 'beetle', patrolMin: 1990, patrolMax: 2110 }
    ],
    collectibles: [
      { x: 325, y: 335, kind: 'berry' },
      { x: 520, y: 410, kind: 'berry' },
      { x: 705, y: 350, kind: 'star' },
      { x: 900, y: 278, kind: 'star' },
      { x: 1180, y: 410, kind: 'berry' },
      // Bonus on top of Wall 1 (for Mackenzie) & inside Wall 1 (for Baco)
      { x: 1422, y: 195, kind: 'star' },
      { x: 1422, y: 405, kind: 'star' },
      { x: 1620, y: 410, kind: 'berry' },
      { x: 1920, y: 330, kind: 'berry' },
      { x: 2120, y: 255, kind: 'star' },
      // Bonus on top & inside Wall 2
      { x: 2472, y: 195, kind: 'star' },
      { x: 2472, y: 405, kind: 'star' }
    ]
  },

  {
    id: 2,
    name: 'Caverna dos Cristais',
    subtitle: 'Fase 2 • Brilho Musical',
    theme: 'crystal',
    storyAfter: 'after2',
    width: 3050,
    spawn: { x: 90, y: 390 },
    goal: { x: 2860, y: 372, label: '2ª Semente de Luz' },
    platforms: [
      { x: 0, y: 460, w: 720, h: 120, style: 'crystal' },
      { x: 300, y: 370, w: 160, h: 28, style: 'crystalShelf' },
      { x: 530, y: 300, w: 150, h: 28, style: 'crystalShelf' },
      // Second cavern floor
      { x: 800, y: 460, w: 860, h: 120, style: 'crystal' },
      { x: 1140, y: 335, w: 160, h: 28, style: 'crystalShelf' },
      // Third cavern floor
      { x: 1750, y: 460, w: 1300, h: 120, style: 'crystal' },
      { x: 2160, y: 365, w: 160, h: 28, style: 'crystalShelf' },
      { x: 2370, y: 290, w: 150, h: 28, style: 'crystalShelf' }
    ],
    breakables: [
      { id: 'f2_b1', x: 1020, y: 310, w: 70, h: 150, kind: 'crystal', hint: 'girl' },
      { id: 'f2_b2', x: 2040, y: 310, w: 70, h: 150, kind: 'crystal', hint: 'girl' }
    ],
    tallWalls: [
      { id: 'f2_w1', x: 1410, y: 242, w: 88, h: 218, kind: 'crystalWall', hint: 'pet' },
      { id: 'f2_w2', x: 2590, y: 242, w: 88, h: 218, kind: 'crystalWall', hint: 'pet' }
    ],
    springs: [
      { x: 660, y: 432, w: 46, h: 28, kind: 'mushroom', active: true },
      { x: 1150, y: 432, w: 46, h: 28, kind: 'sonicFlower', active: false },
      { x: 1600, y: 432, w: 46, h: 28, kind: 'mushroom', active: true }
    ],
    movingPlatforms: [
      { x: 1660, y: 390, w: 105, h: 24, axis: 'y', min: 340, max: 430, speed: 65, style: 'crystalShelf' }
    ],
    critters: [
      { x: 920, y: 422, w: 48, h: 38, kind: 'frog', patrolMin: 860, patrolMax: 980 },
      { x: 1940, y: 422, w: 48, h: 38, kind: 'beetle', patrolMin: 1860, patrolMax: 2000 }
    ],
    collectibles: [
      { x: 375, y: 325, kind: 'berry' },
      { x: 600, y: 255, kind: 'star' },
      { x: 755, y: 340, kind: 'berry' },
      { x: 1215, y: 290, kind: 'star' },
      { x: 1454, y: 190, kind: 'star' },
      { x: 1454, y: 405, kind: 'star' },
      { x: 1710, y: 315, kind: 'berry' },
      { x: 2235, y: 320, kind: 'berry' },
      { x: 2445, y: 245, kind: 'star' },
      { x: 2634, y: 190, kind: 'star' },
      { x: 2634, y: 405, kind: 'star' },
      { x: 2770, y: 410, kind: 'berry' }
    ]
  },

  {
    id: 3,
    name: 'Copa das Árvores Gigantes',
    subtitle: 'Fase 3 • Pôr do Sol nas Nuvens',
    theme: 'canopy',
    storyAfter: 'after3',
    width: 3180,
    spawn: { x: 90, y: 390 },
    goal: { x: 2990, y: 372, label: '3ª Semente de Luz' },
    platforms: [
      { x: 0, y: 460, w: 620, h: 120, style: 'canopy' },
      { x: 260, y: 380, w: 145, h: 28, style: 'wood' },
      // Elevated canopy island
      { x: 720, y: 420, w: 690, h: 160, style: 'canopy' },
      { x: 870, y: 295, w: 160, h: 28, style: 'wood' },
      // Mid sky branch
      { x: 1580, y: 460, w: 740, h: 120, style: 'canopy' },
      { x: 1760, y: 365, w: 145, h: 28, style: 'wood' },
      // Final cloud-top island
      { x: 2440, y: 460, w: 740, h: 120, style: 'canopy' },
      { x: 2540, y: 330, w: 160, h: 28, style: 'wood' }
    ],
    breakables: [
      { id: 'f3_b1', x: 980, y: 270, w: 68, h: 150, kind: 'log', hint: 'girl' },
      { id: 'f3_b2', x: 2050, y: 310, w: 68, h: 150, kind: 'rock', hint: 'girl' }
    ],
    tallWalls: [
      { id: 'f3_w1', x: 1230, y: 205, w: 86, h: 215, kind: 'tree', hint: 'pet' },
      { id: 'f3_w2', x: 2740, y: 245, w: 86, h: 215, kind: 'tree', hint: 'pet' }
    ],
    springs: [
      { x: 560, y: 432, w: 46, h: 28, kind: 'mushroom', active: true },
      { x: 865, y: 392, w: 46, h: 28, kind: 'sonicFlower', active: false },
      { x: 2255, y: 432, w: 46, h: 28, kind: 'mushroom', active: true }
    ],
    movingPlatforms: [
      { x: 1435, y: 415, w: 120, h: 24, axis: 'x', min: 1415, max: 1490, speed: 60, style: 'cloud' },
      { x: 2335, y: 380, w: 105, h: 24, axis: 'y', min: 340, max: 435, speed: 65, style: 'cloud' }
    ],
    critters: [
      { x: 1900, y: 422, w: 48, h: 38, kind: 'frog', patrolMin: 1840, patrolMax: 1990 }
    ],
    collectibles: [
      { x: 330, y: 335, kind: 'berry' },
      { x: 645, y: 320, kind: 'star' },
      { x: 945, y: 250, kind: 'star' },
      { x: 1273, y: 155, kind: 'star' },
      { x: 1273, y: 365, kind: 'star' },
      { x: 1495, y: 360, kind: 'berry' },
      { x: 1830, y: 320, kind: 'berry' },
      { x: 2165, y: 410, kind: 'berry' },
      { x: 2615, y: 285, kind: 'star' },
      { x: 2783, y: 195, kind: 'star' },
      { x: 2783, y: 405, kind: 'star' },
      { x: 2900, y: 410, kind: 'berry' }
    ]
  },

  {
    id: 4,
    name: 'Templo da Cachoeira Estrelada',
    subtitle: 'Fase 4 • Noite Mágica',
    theme: 'temple',
    storyAfter: 'finale',
    width: 3300,
    spawn: { x: 90, y: 390 },
    goal: { x: 3100, y: 372, label: 'Grande Árvore de Luz' },
    platforms: [
      { x: 0, y: 460, w: 660, h: 120, style: 'temple' },
      { x: 290, y: 375, w: 150, h: 28, style: 'templeShelf' },
      { x: 750, y: 460, w: 840, h: 120, style: 'temple' },
      { x: 920, y: 325, w: 165, h: 28, style: 'templeShelf' },
      { x: 1730, y: 460, w: 720, h: 120, style: 'temple' },
      { x: 1930, y: 345, w: 165, h: 28, style: 'templeShelf' },
      { x: 2560, y: 460, w: 740, h: 120, style: 'temple' }
    ],
    breakables: [
      { id: 'f4_b1', x: 1060, y: 310, w: 72, h: 150, kind: 'crystal', hint: 'girl' },
      { id: 'f4_b2', x: 2210, y: 310, w: 72, h: 150, kind: 'rock', hint: 'girl' }
    ],
    tallWalls: [
      { id: 'f4_w1', x: 1380, y: 242, w: 88, h: 218, kind: 'templeWall', hint: 'pet' },
      { id: 'f4_w2', x: 2820, y: 242, w: 88, h: 218, kind: 'templeWall', hint: 'pet' }
    ],
    springs: [
      { x: 600, y: 432, w: 46, h: 28, kind: 'mushroom', active: true },
      { x: 940, y: 432, w: 46, h: 28, kind: 'sonicFlower', active: false },
      { x: 1950, y: 432, w: 46, h: 28, kind: 'sonicFlower', active: false }
    ],
    movingPlatforms: [
      { x: 1605, y: 405, w: 110, h: 24, axis: 'y', min: 350, max: 430, speed: 65, style: 'templeShelf' },
      { x: 2465, y: 415, w: 100, h: 24, axis: 'x', min: 2445, max: 2515, speed: 60, style: 'cloud' }
    ],
    critters: [
      { x: 850, y: 422, w: 48, h: 38, kind: 'frog', patrolMin: 790, patrolMax: 910 },
      { x: 2100, y: 422, w: 48, h: 38, kind: 'beetle', patrolMin: 2040, patrolMax: 2170 }
    ],
    collectibles: [
      { x: 365, y: 330, kind: 'star' },
      { x: 690, y: 335, kind: 'berry' },
      { x: 1000, y: 280, kind: 'star' },
      { x: 1424, y: 190, kind: 'star' },
      { x: 1424, y: 405, kind: 'star' },
      { x: 1655, y: 325, kind: 'star' },
      { x: 2010, y: 300, kind: 'star' },
      { x: 2330, y: 410, kind: 'berry' },
      { x: 2505, y: 360, kind: 'berry' },
      { x: 2864, y: 190, kind: 'star' },
      { x: 2864, y: 405, kind: 'star' },
      { x: 2990, y: 405, kind: 'star' }
    ]
  }
];
