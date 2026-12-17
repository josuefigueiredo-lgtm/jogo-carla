/* =========================================================================
   SUPER AMOR BROS. - A JORNADA ATÉ JOSUÉ (+ FASE 2: DRAGÃO DE 3 CABEÇAS)
   Jogo 2D de Plataforma Retrô em HTML5 Canvas + Web Audio API
   ========================================================================= */

// =========================================================================
// 1. CONFIGURAÇÃO DO CANVAS E RESPONSIVIDADE
// =========================================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const LOGICAL_WIDTH = 800;
const LOGICAL_HEIGHT = 450;
const GROUND_Y = 370;

function resizeCanvas() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const aspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;
  let drawW = vw;
  let drawH = vw / aspect;
  if (drawH > vh) {
    drawH = vh;
    drawW = vh * aspect;
  }
  canvas.style.width = Math.floor(drawW) + 'px';
  canvas.style.height = Math.floor(drawH) + 'px';
}
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', resizeCanvas);
resizeCanvas();

// =========================================================================
// 2. SISTEMA DE ÁUDIO 8-BIT (WEB AUDIO API - SEM ARQUIVOS EXTERNOS)
// =========================================================================
const Sound = {
  ctx: null,
  muted: false,
  bgmTimer: null,
  bgmStep: 0,

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  playTone(freq, duration, type = 'square', volume = 0.08, slideTo = null) {
    if (this.muted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      const now = this.ctx.currentTime;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (e) {}
  },

  jump() { this.playTone(260, 0.16, 'square', 0.07, 560); },
  coin() {
    this.playTone(987, 0.07, 'square', 0.07);
    setTimeout(() => this.playTone(1318, 0.18, 'square', 0.07), 65);
  },
  stomp() { this.playTone(220, 0.12, 'triangle', 0.12, 90); },
  hurt() {
    this.playTone(300, 0.12, 'sawtooth', 0.09, 120);
    setTimeout(() => this.playTone(180, 0.18, 'sawtooth', 0.09, 80), 100);
  },
  quizOpen() {
    this.playTone(523, 0.08, 'triangle', 0.09);
    setTimeout(() => this.playTone(659, 0.12, 'triangle', 0.09), 80);
  },
  wrong() {
    this.playTone(220, 0.14, 'sawtooth', 0.09, 170);
    setTimeout(() => this.playTone(165, 0.25, 'sawtooth', 0.09, 110), 140);
  },
  correct() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => setTimeout(() => this.playTone(n, 0.14, 'square', 0.08), i * 85));
  },
  bridgeLower() {
    this.playTone(180, 0.35, 'triangle', 0.08, 320);
  },
  roar() {
    this.playTone(150, 0.35, 'sawtooth', 0.11, 65);
    setTimeout(() => this.playTone(125, 0.4, 'sawtooth', 0.1, 52), 160);
  },
  dogBark() {
    this.playTone(520, 0.06, 'square', 0.07, 760);
    setTimeout(() => this.playTone(430, 0.07, 'square', 0.06, 620), 65);
  },
  bossHit() {
    this.playTone(200, 0.1, 'sawtooth', 0.12, 85);
    setTimeout(() => this.playTone(460, 0.08, 'square', 0.08, 280), 40);
  },
  fireWarn() {
    this.playTone(440, 0.1, 'triangle', 0.08, 620);
    setTimeout(() => this.playTone(580, 0.14, 'triangle', 0.09, 820), 130);
  },
  fireBlast() {
    this.playTone(240, 0.28, 'sawtooth', 0.1, 75);
  },
  lightning() {
    this.playTone(980, 0.06, 'sawtooth', 0.11, 220);
    setTimeout(() => this.playTone(1450, 0.09, 'square', 0.09, 140), 45);
    setTimeout(() => this.playTone(320, 0.18, 'sawtooth', 0.08, 70), 90);
  },
  gameOver() {
    const notes = [392, 349, 330, 261];
    notes.forEach((n, i) => setTimeout(() => this.playTone(n, 0.22, 'sawtooth', 0.08), i * 190));
  },
  victory() {
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    const times = [0, 120, 240, 360, 520, 640, 780];
    notes.forEach((n, i) => setTimeout(() => this.playTone(n, 0.22, 'square', 0.08), times[i]));
  },

  startBGM(mode = 'normal') {
    this.stopBGM();
    this.bgmStep = 0;

    if (mode === 'boss') {
      const melody = [
        440, 0, 523, 554, 0, 523, 440, 0,
        392, 0, 466, 523, 0, 440, 349, 0,
        330, 440, 523, 659, 0, 622, 587, 0,
        523, 466, 440, 0, 392, 415, 440, 0
      ];
      const bass = [
        110, 110, 110, 130, 147, 147, 110, 110,
        98, 98, 116, 116, 110, 110, 82, 82
      ];
      this.bgmTimer = setInterval(() => {
        if (this.muted || !this.ctx || gameState !== 'BOSS') return;
        const note = melody[this.bgmStep % melody.length];
        if (note > 0) this.playTone(note, 0.1, 'square', 0.03);
        if (this.bgmStep % 2 === 0) {
          const bNote = bass[(this.bgmStep / 2) % bass.length];
          this.playTone(bNote, 0.13, 'sawtooth', 0.038);
        }
        this.bgmStep++;
      }, 135);
      return;
    }

    // Melodia chiptune alegre e romântica em loop (Fase 1)
    const melody = [
      523, 0, 659, 784, 0, 659, 523, 0,
      587, 0, 698, 880, 0, 784, 659, 0,
      523, 659, 784, 1046, 0, 880, 784, 0,
      659, 587, 523, 0, 587, 659, 523, 0
    ];
    const bass = [
      261, 261, 196, 196, 220, 220, 196, 196,
      174, 174, 220, 220, 196, 196, 247, 247
    ];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || gameState !== 'PLAYING') return;
      const note = melody[this.bgmStep % melody.length];
      if (note > 0) this.playTone(note, 0.13, 'square', 0.032);
      if (this.bgmStep % 2 === 0) {
        const bNote = bass[(this.bgmStep / 2) % bass.length];
        this.playTone(bNote, 0.16, 'triangle', 0.04);
      }
      this.bgmStep++;
    }, 175);
  },

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
};

// =========================================================================
// 3. AS 5 PERGUNTAS EXATAS (1 POR PONTE, EMBARALHADAS COM FISHER-YATES)
// =========================================================================
const QUIZ_QUESTIONS = [
  {
    question: 'Qual é a cor favorita de Josué?',
    correct: 'Preto',
    wrong: ['Azul', 'Vermelho', 'Verde', 'Branco']
  },
  {
    question: 'Quando Josué te pediu em namoro?',
    correct: '06 de julho de 2026',
    wrong: ['12 de junho de 2026', '06 de junho de 2026', '16 de junho de 2026', '06 de maio de 2026']
  },
  {
    question: 'O que seria sua vida sem Josué?',
    correct: 'Nada',
    wrong: ['Muito tranquila', 'Igual a antes', 'Mais ou menos', 'Um pouco sem graça']
  },
  {
    question: 'Quem é o melhor dançarino que você conhece?',
    correct: 'Josué',
    wrong: ['Michael Jackson', 'Bruno Mars', 'Chris Brown', 'O cara do TikTok']
  },
  {
    question: 'Se Josué mandar você fazer alguma coisa, o que você faz?',
    correct: 'Fazer sem pensar',
    wrong: ['Perguntar o porquê', 'Fingir que não ouviu', 'Negociar antes', 'Dizer "depois eu faço"']
  }
];

const FUNNY_WRONG_MESSAGES = [
  'Eita! Josué vai cobrar essa depois... 👀💔 Tenta de novo!',
  'Hmm... certeza mesmo?! Os cachorrinhos até olharam torto! 🐶😂',
  'Quase! (Ou nem tanto 😂) Perdeu 1 coração, tenta de novo!',
  'Opa! Resposta errada! Josué está de olho lá do castelo! 👀🏰'
];

// Embaralhamento Fisher-Yates garantindo variedade real (sem concentrar na letra A)
function shuffleOptions(questionObj, bridgeIndex) {
  const items = [
    { text: questionObj.correct, isCorrect: true },
    ...questionObj.wrong.map(w => ({ text: w, isCorrect: false }))
  ];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  if (items[0].isCorrect && (bridgeIndex % 2 === 0 || Math.random() < 0.75)) {
    const swapIdx = 1 + Math.floor(Math.random() * 4);
    [items[0], items[swapIdx]] = [items[swapIdx], items[0]];
  }
  return items;
}

// =========================================================================
// 4. ESTADO GLOBAL DO JOGO E CONTROLES
// =========================================================================
// START | PLAYING | QUIZ | CUTSCENE_DRAGON | BOSS | GAMEOVER | VICTORY
let gameState = 'START';
let currentPhase = 1;
let failedInBoss = false;
let scoreAtBossStart = 0;

let cameraX = 0;
let frameCount = 0;
let lastTime = 0;
let screenShake = 0;

let lives = 3;
let score = 0;
let bridgesSolved = 0;
let activeBridgeIndex = -1;

const LEVEL_END_X = 5950;
const FLAG_X = 5420;
const JOSUE_X = 5550;
const CASTLE_X = 5620;

const keys = { left: false, right: false, jump: false };
let jumpPressedBuffer = 0;

// Entidades da Fase 1
let groundSegments = [];
let platforms = [];
let bridges = [];
let collectibles = [];
let enemies = [];
let particles = [];
let confetti = [];
let clouds = [];
let hills = [];

// Entidades da Cutscene e Fase 2 (Chefão Dragão)
let cutsceneTimer = 0;
let cutsceneDragonX = 0;
let cutsceneDragonY = 0;
let cutsceneJosueY = GROUND_Y;
let cutsceneJosueGrabbed = false;
let bossBannerTimer = 0;
let dogAttackCooldown = 0;
let fireballs = [];
let lightnings = [];         // Raios do jogador / cachorros
let bossLightnings = [];     // Raios que caem do céu na arena do Dragão
let lightningCooldown = 0;   // Tempo de recarga do seu raio
let arenaEmbers = [];
let freedJosueY = 160;

const dragon = {
  x: 535,
  y: GROUND_Y - 195,
  baseY: GROUND_Y - 195,
  w: 185,
  h: 195,
  hp: 60,
  maxHp: 60, // 6 de dano por cabeça (3 cabeças)
  attackTimer: 0,
  attackInterval: 2.5, // ataca exatamente de 5 em 5 segundos
  warningAt: 1.3,      // aviso visual e sonoro 1.2s antes do fogo
  warningActive: false,
  warningPlayed: false,
  lightningTimer: 0,
  lightningInterval: 5.0, // joga raios exatamente de 5 em 5 segundos
  hitFlash: 0,
  dead: false,
  deathTimer: 0
};

// Jogadora (inspirada na moça do print)
const player = {
  x: 90,
  y: GROUND_Y - 46,
  w: 28,
  h: 46,
  vx: 0,
  vy: 0,
  facing: 1,
  onGround: false,
  coyoteTimer: 0,
  invincibleTimer: 0,
  walkCycle: 0,
  safeX: 90,
  safeY: GROUND_Y - 46
};

// Os 2 cachorros companheiros (atacam cogumelos na Fase 1 e o dragão na Fase 2!)
// dog[0]: Caramelo com peitoral marrom
// dog[1]: Preto e branco com coleira colorida
const dogs = [
  { name: 'caramelo', x: 185, y: GROUND_Y - 28, w: 34, h: 28, vy: 0, leadDist: 85, bob: 0, facing: 1, state: 'FOLLOW', targetEnemy: null, attackTargetX: 0 },
  { name: 'pretoBranco', x: 245, y: GROUND_Y - 30, w: 36, h: 30, vy: 0, leadDist: 145, bob: 1.8, facing: 1, state: 'FOLLOW', targetEnemy: null, attackTargetX: 0 }
];

// =========================================================================
// 5. CONSTRUÇÃO DA FASE 1 (5 PONTES LEVADIÇAS + PLATAFORMAS + INIMIGOS)
// =========================================================================
function buildLevel() {
  groundSegments = [
    { x: 0, w: 900 },
    { x: 1060, w: 840 },
    { x: 2060, w: 840 },
    { x: 3060, w: 840 },
    { x: 4060, w: 840 },
    { x: 5060, w: 960 }
  ];

  bridges = [
    { index: 0, x: 900, w: 160, y: GROUND_Y, state: 'UP', angle: Math.PI / 2, solved: false },
    { index: 1, x: 1900, w: 160, y: GROUND_Y, state: 'UP', angle: Math.PI / 2, solved: false },
    { index: 2, x: 2900, w: 160, y: GROUND_Y, state: 'UP', angle: Math.PI / 2, solved: false },
    { index: 3, x: 3900, w: 160, y: GROUND_Y, state: 'UP', angle: Math.PI / 2, solved: false },
    { index: 4, x: 4900, w: 160, y: GROUND_Y, state: 'UP', angle: Math.PI / 2, solved: false }
  ];

  platforms = [
    // Seção 1
    { x: 260, y: 285, w: 120, h: 24, type: 'brick' },
    { x: 460, y: 235, w: 96, h: 24, type: 'heartBlock' },
    { x: 640, y: 285, w: 120, h: 24, type: 'brick' },
    // Seção 2
    { x: 1230, y: 280, w: 120, h: 24, type: 'brick' },
    { x: 1430, y: 225, w: 120, h: 24, type: 'heartBlock' },
    { x: 1650, y: 280, w: 110, h: 24, type: 'brick' },
    // Seção 3
    { x: 2220, y: 285, w: 110, h: 24, type: 'brick' },
    { x: 2400, y: 220, w: 130, h: 24, type: 'heartBlock' },
    { x: 2620, y: 270, w: 110, h: 24, type: 'brick' },
    // Seção 4
    { x: 3220, y: 280, w: 120, h: 24, type: 'brick' },
    { x: 3420, y: 220, w: 120, h: 24, type: 'heartBlock' },
    { x: 3630, y: 280, w: 120, h: 24, type: 'brick' },
    // Seção 5
    { x: 4230, y: 280, w: 120, h: 24, type: 'brick' },
    { x: 4440, y: 220, w: 120, h: 24, type: 'heartBlock' },
    { x: 4640, y: 275, w: 110, h: 24, type: 'brick' }
  ];

  collectibles = [];
  const addRow = (startX, y, count, spacing, type) => {
    for (let i = 0; i < count; i++) {
      collectibles.push({
        x: startX + i * spacing,
        y,
        type,
        collected: false,
        bobOffset: i * 0.6
      });
    }
  };

  addRow(280, 248, 3, 36, 'coin');
  addRow(490, 195, 2, 36, 'heart');
  addRow(665, 248, 3, 36, 'coin');

  addRow(1250, 242, 3, 36, 'coin');
  addRow(1465, 185, 2, 40, 'heart');
  addRow(1675, 242, 2, 38, 'coin');

  addRow(2240, 248, 3, 34, 'coin');
  addRow(2435, 182, 2, 42, 'heart');
  addRow(2645, 232, 3, 34, 'coin');

  addRow(3245, 242, 3, 36, 'coin');
  addRow(3455, 182, 2, 40, 'heart');
  addRow(3655, 242, 3, 36, 'coin');

  addRow(4255, 242, 3, 36, 'coin');
  addRow(4475, 182, 2, 40, 'heart');
  addRow(4665, 238, 2, 38, 'coin');

  addRow(5160, 325, 5, 42, 'heart');

  enemies = [
    { x: 520, y: GROUND_Y - 28, w: 30, h: 28, vx: -1.2, minX: 350, maxX: 810, alive: true },
    { x: 1450, y: GROUND_Y - 28, w: 30, h: 28, vx: -1.35, minX: 1130, maxX: 1810, alive: true },
    { x: 1700, y: GROUND_Y - 28, w: 30, h: 28, vx: 1.2, minX: 1420, maxX: 1830, alive: true },
    { x: 2450, y: GROUND_Y - 28, w: 30, h: 28, vx: -1.4, minX: 2130, maxX: 2820, alive: true },
    { x: 3420, y: GROUND_Y - 28, w: 30, h: 28, vx: -1.45, minX: 3130, maxX: 3820, alive: true },
    { x: 3680, y: GROUND_Y - 28, w: 30, h: 28, vx: 1.3, minX: 3400, maxX: 3830, alive: true },
    { x: 4480, y: GROUND_Y - 28, w: 30, h: 28, vx: -1.5, minX: 4130, maxX: 4820, alive: true }
  ];

  clouds = [];
  for (let i = 0; i < 24; i++) {
    clouds.push({
      x: i * 280 + Math.random() * 120,
      y: 35 + Math.random() * 110,
      scale: 0.75 + Math.random() * 0.6
    });
  }

  hills = [];
  for (let i = 0; i < 22; i++) {
    hills.push({
      x: i * 320,
      w: 190 + (i % 3) * 60,
      h: 85 + (i % 2) * 45,
      color: i % 2 === 0 ? '#38b764' : '#257942'
    });
  }

  arenaEmbers = [];
  for (let i = 0; i < 28; i++) {
    arenaEmbers.push({
      x: Math.random() * LOGICAL_WIDTH,
      y: Math.random() * GROUND_Y,
      speed: 0.4 + Math.random() * 0.9,
      size: 2 + Math.random() * 2.5
    });
  }

  particles = [];
  confetti = [];
  fireballs = [];
  lightnings = [];
  bossLightnings = [];
}

function setAttackButtonVisible(visible) {
  const btn = document.getElementById('btn-attack');
  if (!btn) return;
  if (visible) btn.classList.remove('hidden');
  else btn.classList.add('hidden');
}

function resetGame() {
  currentPhase = 1;
  failedInBoss = false;
  lives = 3;
  score = 0;
  bridgesSolved = 0;
  activeBridgeIndex = -1;
  cameraX = 0;
  screenShake = 0;
  dogAttackCooldown = 0;
  bossBannerTimer = 0;

  player.x = 90;
  player.y = GROUND_Y - player.h;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.onGround = false;
  player.invincibleTimer = 0;
  player.safeX = 90;
  player.safeY = GROUND_Y - player.h;

  dogs[0].x = 185; dogs[0].y = GROUND_Y - dogs[0].h; dogs[0].vy = 0; dogs[0].state = 'FOLLOW'; dogs[0].facing = 1; dogs[0].targetEnemy = null;
  dogs[1].x = 245; dogs[1].y = GROUND_Y - dogs[1].h; dogs[1].vy = 0; dogs[1].state = 'FOLLOW'; dogs[1].facing = 1; dogs[1].targetEnemy = null;

  setAttackButtonVisible(true);
  buildLevel();
  updateHUD();
}

// =========================================================================
// 6. ATUALIZAÇÃO DA HUD E INTERFACE
// =========================================================================
const hudHeartsEl = document.getElementById('hud-hearts');
const hudProgressLabelEl = document.getElementById('hud-progress-label');
const hudBridgesEl = document.getElementById('hud-bridges');
const hudScoreEl = document.getElementById('hud-score');

function updateHUD() {
  hudHeartsEl.textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, 3 - lives));
  if (currentPhase === 2) {
    hudProgressLabelEl.textContent = 'Fase 2:';
    hudBridgesEl.textContent = 'Dragão 🐉';
  } else {
    hudProgressLabelEl.textContent = 'Pontes:';
    hudBridgesEl.textContent = `${bridgesSolved}/5`;
  }
  hudScoreEl.textContent = score;
}

// =========================================================================
// 7. SISTEMA DO QUIZ DAS PONTES (FASE 1)
// =========================================================================
const quizOverlay = document.getElementById('quiz-overlay');
const quizCard = document.getElementById('quiz-card');
const quizBadge = document.getElementById('quiz-badge');
const quizQuestionEl = document.getElementById('quiz-question');
const quizOptionsEl = document.getElementById('quiz-options');
const quizFeedbackEl = document.getElementById('quiz-feedback');

function openBridgeQuiz(bridgeIdx) {
  gameState = 'QUIZ';
  activeBridgeIndex = bridgeIdx;
  keys.left = false;
  keys.right = false;
  keys.jump = false;
  Sound.quizOpen();

  const q = QUIZ_QUESTIONS[bridgeIdx];
  const shuffled = shuffleOptions(q, bridgeIdx);
  const letters = ['A', 'B', 'C', 'D', 'E'];

  quizBadge.textContent = `🌉 Ponte ${bridgeIdx + 1} de 5`;
  quizQuestionEl.textContent = q.question;
  quizFeedbackEl.textContent = '';
  quizFeedbackEl.className = '';
  quizOptionsEl.innerHTML = '';

  shuffled.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt';
    btn.innerHTML = `<span class="letter">${letters[i]}</span><span>${opt.text}</span>`;
    btn.addEventListener('click', () => handleQuizAnswer(btn, opt.isCorrect));
    quizOptionsEl.appendChild(btn);
  });

  quizOverlay.classList.remove('hidden');
}

function handleQuizAnswer(btn, isCorrect) {
  if (gameState !== 'QUIZ') return;

  if (isCorrect) {
    Array.from(quizOptionsEl.children).forEach(b => b.disabled = true);
    btn.classList.add('correct');
    quizFeedbackEl.textContent = '💖 Acertou em cheio! Abaixando a ponte...';
    quizFeedbackEl.className = 'success';
    Sound.correct();

    setTimeout(() => {
      quizOverlay.classList.add('hidden');
      const bridge = bridges[activeBridgeIndex];
      bridge.state = 'LOWERING';
      bridge.solved = true;
      bridgesSolved++;
      updateHUD();
      Sound.bridgeLower();
      spawnParticles(bridge.x, GROUND_Y - 30, '#ff4081', 16);
      gameState = 'PLAYING';
    }, 700);
  } else {
    btn.classList.add('wrong');
    btn.disabled = true;
    lives--;
    updateHUD();
    Sound.wrong();

    quizCard.classList.remove('shake');
    void quizCard.offsetWidth;
    quizCard.classList.add('shake');

    if (lives <= 0) {
      failedInBoss = false;
      quizFeedbackEl.textContent = '💔 Ops! Acabaram os corações!';
      setTimeout(() => {
        quizOverlay.classList.add('hidden');
        triggerGameOver();
      }, 650);
    } else {
      const msg = FUNNY_WRONG_MESSAGES[Math.floor(Math.random() * FUNNY_WRONG_MESSAGES.length)];
      quizFeedbackEl.textContent = msg;
    }
  }
}

// =========================================================================
// 8. ATAQUE DOS CACHORROS, CUTSCENE E FASE 2 (DRAGÃO DE 3 CABEÇAS)
// =========================================================================
function findNearestEnemyForDogs(nextRaisedBridge) {
  let best = null;
  let bestDist = Infinity;
  for (const e of enemies) {
    if (!e.alive) continue;
    // Não atravessa uma ponte ainda levantada
    if (nextRaisedBridge && e.x >= nextRaisedBridge.x - 10) continue;
    // Foca nos inimigos visíveis na tela
    const onScreen = e.x + e.w > cameraX - 20 && e.x < cameraX + LOGICAL_WIDTH + 40;
    if (!onScreen) continue;
    const dist = Math.abs((e.x + e.w / 2) - (player.x + player.w / 2));
    if (dist < bestDist) {
      bestDist = dist;
      best = e;
    }
  }
  return best;
}

function triggerDogAttack() {
  if (gameState !== 'BOSS' && gameState !== 'PLAYING') return;
  if (gameState === 'BOSS' && dragon.dead) return;
  if (dogAttackCooldown > 0) return;

  const ready = dogs.every(d => d.state === 'FOLLOW');
  if (!ready) return;

  Sound.dogBark();

  if (gameState === 'BOSS') {
    dogs.forEach((dog, idx) => {
      dog.state = 'ATTACK';
      dog.targetEnemy = null;
      dog.facing = 1;
      dog.vy = idx === 0 ? -4.8 : -6.2;
      spawnParticles(dog.x + dog.w / 2, dog.y + dog.h, '#ffe082', 5);
    });
    return;
  }

  // Fase 1: mira no bicho mais próximo visível antes da próxima ponte levantada
  const nextRaisedBridge = bridges.find(b => b.state !== 'DOWN');
  const maxAttackX = nextRaisedBridge ? nextRaisedBridge.x - 24 : JOSUE_X - 24;
  const target = findNearestEnemyForDogs(nextRaisedBridge);

  dogs.forEach((dog, idx) => {
    dog.state = 'ATTACK';
    dog.targetEnemy = target;
    if (target) {
      dog.facing = (target.x + target.w / 2) >= (dog.x + dog.w / 2) ? 1 : -1;
      dog.attackTargetX = target.x;
    } else {
      const dir = player.facing || 1;
      dog.facing = dir;
      dog.attackTargetX = Math.max(16, Math.min(dog.x + dir * 135, maxAttackX - idx * 24));
    }
    // Pulinho curto para não passar por cima do cogumelo sem acertar
    dog.vy = idx === 0 ? -3.2 : -3.8;
    spawnParticles(dog.x + dog.w / 2, dog.y + dog.h, '#ffe082', 5);
  });
}
function triggerLightningAttack() {
  if (gameState !== 'PLAYING' && gameState !== 'BOSS') return;
  if (gameState === 'BOSS' && dragon.dead) return;
  if (lightningCooldown > 0) return;

  lightningCooldown = 0.65; // pode atirar a cada 0.65s
  Sound.lightning();
  screenShake = 4;

  const dir = gameState === 'BOSS' ? 1 : (player.facing || 1);
  const startX = dir === 1 ? player.x + player.w : player.x - 28;
  const startY = player.y + 18;

  lightnings.push({
    x: startX,
    y: startY,
    w: 34,
    h: 12,
    vx: dir * 11.5,
    life: 55
  });

  spawnParticles(startX, startY + 6, '#40c4ff', 8);
}
function startDragonCutscene() {
  gameState = 'CUTSCENE_DRAGON';
  keys.left = false;
  keys.right = false;
  keys.jump = false;
  jumpPressedBuffer = 0;

  player.vx = 0;
  player.vy = 0;
  player.y = GROUND_Y - player.h;
  player.facing = 1;

  dogs.forEach(d => {
    d.y = GROUND_Y - d.h;
    d.vy = 0;
    d.facing = 1;
    d.state = 'FOLLOW';
    d.targetEnemy = null;
  });

  cutsceneTimer = 0;
  cutsceneDragonX = JOSUE_X + 320;
  cutsceneDragonY = -180;
  cutsceneJosueY = GROUND_Y;
  cutsceneJosueGrabbed = false;
  screenShake = 6;

  Sound.stopBGM();
  Sound.roar();
}

function startBossPhase() {
  currentPhase = 2;
  gameState = 'BOSS';
  cameraX = 0;
  keys.left = false;
  keys.right = false;
  keys.jump = false;
  jumpPressedBuffer = 0;

  scoreAtBossStart = score;

  player.x = 110;
  player.y = GROUND_Y - player.h;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.onGround = true;
  player.invincibleTimer = 50;

  dogs[0].x = 195; dogs[0].y = GROUND_Y - dogs[0].h; dogs[0].vy = 0; dogs[0].state = 'FOLLOW'; dogs[0].facing = 1; dogs[0].targetEnemy = null;
  dogs[1].x = 250; dogs[1].y = GROUND_Y - dogs[1].h; dogs[1].vy = 0; dogs[1].state = 'FOLLOW'; dogs[1].facing = 1; dogs[1].targetEnemy = null;

  dragon.x = 535;
  dragon.y = GROUND_Y - 195;
  dragon.baseY = GROUND_Y - 195;
  dragon.hp = dragon.maxHp;
  dragon.attackTimer = 0;
  dragon.warningActive = false;
  dragon.warningPlayed = false;
  dragon.lightningTimer = 0;
  dragon.hitFlash = 0;
  dragon.dead = false;
  dragon.deathTimer = 0;

  fireballs = [];
  lightnings = [];
  bossLightnings = [];
  particles = [];
  dogAttackCooldown = 0;
  bossBannerTimer = 3.5;
  freedJosueY = 165;

  setAttackButtonVisible(true);
  updateHUD();
  Sound.startBGM('boss');
}

function retryBossPhase() {
  lives = 3;
  score = scoreAtBossStart;
  failedInBoss = false;
  document.getElementById('gameover-overlay').classList.add('hidden');
  startBossPhase();
}

function triggerGameOver() {
  gameState = 'GAMEOVER';
  Sound.stopBGM();
  Sound.gameOver();
  setAttackButtonVisible(false);

  const titleEl = document.getElementById('gameover-title');
  const msgEl = document.getElementById('gameover-msg');
  const retryBtn = document.getElementById('btn-retry');
  const retryFullBtn = document.getElementById('btn-retry-full');

  if (failedInBoss) {
    titleEl.textContent = 'O dragão venceu essa rodada! 🐉😂';
    msgEl.textContent = 'Não deixa o Josué preso nessa gaiola! Pula o fogo a cada 5s e aperta Espaço / ATACAR para os doguinhos vencerem! 🐾🔥';
    retryBtn.textContent = '🐉 ENFRENTAR O DRAGÃO DE NOVO';
    retryFullBtn.classList.remove('hidden');
  } else {
    titleEl.textContent = 'Ops! O amor exige mais uma tentativa! 😂';
    msgEl.textContent = 'Os dois cachorrinhos e o Josué ainda estão te esperando lá na frente! Respira fundo, ajeita o tênis e tenta de novo! 🐾💖';
    retryBtn.textContent = '🔄 TENTAR NOVAMENTE';
    retryFullBtn.classList.add('hidden');
  }

  document.getElementById('gameover-overlay').classList.remove('hidden');
}

function triggerVictory() {
  gameState = 'VICTORY';
  Sound.stopBGM();
  Sound.victory();
  setAttackButtonVisible(false);

  document.getElementById('final-score').textContent = score;
  document.getElementById('final-lives').textContent = lives;
  document.getElementById('victory-overlay').classList.remove('hidden');

  confetti = [];
  const colors = ['#ff4081', '#ffd54f', '#4fc3f7', '#69f0ae', '#ff80ab', '#ffffff'];
  for (let i = 0; i < 95; i++) {
    confetti.push({
      x: Math.random() * LOGICAL_WIDTH,
      y: -Math.random() * LOGICAL_HEIGHT,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 1.5 + Math.random() * 2.5,
      size: 6 + Math.random() * 6,
      color: colors[i % colors.length],
      isHeart: i % 3 === 0,
      rot: Math.random() * Math.PI * 2
    });
  }
}

// =========================================================================
// 9. PARTÍCULAS
// =========================================================================
function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 5.5,
      vy: -1.5 - Math.random() * 4,
      life: 24 + Math.random() * 18,
      maxLife: 42,
      size: 3 + Math.random() * 4,
      color
    });
  }
}
function updateLightnings(dt) {
  const scale = dt * 60;
  if (lightningCooldown > 0) lightningCooldown = Math.max(0, lightningCooldown - dt);

  // --- Raios da Jogadora ---
  for (let i = lightnings.length - 1; i >= 0; i--) {
    const bolt = lightnings[i];
    bolt.x += bolt.vx * scale;
    bolt.life -= scale;

    if (Math.random() < 0.5) {
      spawnParticles(bolt.x + bolt.w / 2, bolt.y + bolt.h / 2, '#80d8ff', 1);
    }

    let hit = false;

    // Acerta cogumelos na Fase 1
    if (gameState === 'PLAYING') {
      for (const e of enemies) {
        if (!e.alive) continue;
        if (
          bolt.x < e.x + e.w &&
          bolt.x + bolt.w > e.x &&
          bolt.y < e.y + e.h &&
          bolt.y + bolt.h > e.y
        ) {
          e.alive = false;
          hit = true;
          score += 15;
          updateHUD();
          Sound.stomp();
          spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#00e5ff', 14);
          break;
        }
      }
    }

    // Acerta o Dragão na Fase 2
    if (!hit && gameState === 'BOSS' && !dragon.dead) {
      if (
        bolt.x + bolt.w >= dragon.x + 20 &&
        bolt.x <= dragon.x + dragon.w &&
        bolt.y + bolt.h >= dragon.y &&
        bolt.y <= dragon.y + dragon.h
      ) {
        hit = true;
        dragon.hp = Math.max(0, dragon.hp - 2); // Raio tira 2 de vida!
        dragon.hitFlash = 8;
        screenShake = 6;
        score += 3;
        updateHUD();
        Sound.bossHit();
        spawnParticles(bolt.x + bolt.w, bolt.y + 6, '#00e5ff', 14);

        if (dragon.hp <= 0 && !dragon.dead) {
          dragon.dead = true;
          dragon.deathTimer = 0;
          fireballs = [];
          bossLightnings = [];
          Sound.roar();
          screenShake = 16;
        }
      }
    }

    if (hit || bolt.life <= 0) {
      lightnings.splice(i, 1);
    }
  }

  // --- Raios do Céu (Ataque especial do Dragão na Fase 2) ---
  for (let i = bossLightnings.length - 1; i >= 0; i--) {
    const strike = bossLightnings[i];
    strike.timer -= dt;

    // Fase 1: Alerta no chão (0.9s antes de cair o raio)
    if (strike.timer > 0) continue;

    // Fase 2: Raio caiu! (dura 0.25s)
    if (!strike.struck) {
      strike.struck = true;
      Sound.lightning();
      screenShake = 9;
      spawnParticles(strike.x, GROUND_Y - 10, '#ffea00', 16);

      // Verifica se acertou a jogadora
      if (
        player.x + player.w > strike.x - 16 &&
        player.x < strike.x + 16 &&
        player.y + player.h > GROUND_Y - 120
      ) {
        hurtPlayer(player.x < strike.x ? -1 : 1);
      }
    }

    if (strike.timer <= -0.25) {
      bossLightnings.splice(i, 1);
    }
  }
}
function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += 0.18;
    pt.life--;
    if (pt.life <= 0) particles.splice(i, 1);
  }
}

// =========================================================================
// 10. FÍSICA E ATUALIZAÇÃO DO JOGO (FASE 1, CUTSCENE E FASE 2)
// =========================================================================
function getSolidGroundAt(x, w) {
  for (const seg of groundSegments) {
    if (x + w > seg.x && x < seg.x + seg.w) return true;
  }
  for (const b of bridges) {
    if (b.state === 'DOWN' && x + w > b.x && x < b.x + b.w) return true;
  }
  return false;
}

function hurtPlayer(knockDir = -1) {
  if (player.invincibleTimer > 0) return;
  lives--;
  updateHUD();
  Sound.hurt();
  screenShake = 8;
  spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#ff1744', 12);

  if (lives <= 0) {
    failedInBoss = (currentPhase === 2);
    triggerGameOver();
    return;
  }
  player.invincibleTimer = 110;
  player.vy = -6.5;
  player.vx = knockDir * 4.2;
}

function updateCutscene(dt) {
  cutsceneTimer += dt;
  const targetCamX = Math.max(0, Math.min(JOSUE_X - LOGICAL_WIDTH * 0.56, LEVEL_END_X - LOGICAL_WIDTH));
  cameraX += (targetCamX - cameraX) * 0.12;

  if (cutsceneTimer < 1.25) {
    const t = Math.min(1, cutsceneTimer / 1.25);
    const ease = 1 - Math.pow(1 - t, 3);
    cutsceneDragonX = (JOSUE_X + 300) + ((JOSUE_X - 78) - (JOSUE_X + 300)) * ease;
    cutsceneDragonY = -180 + ((GROUND_Y - 195) - (-180)) * ease;
  } else if (cutsceneTimer < 2.25) {
    if (!cutsceneJosueGrabbed) {
      cutsceneJosueGrabbed = true;
      screenShake = 10;
      spawnParticles(JOSUE_X + 14, GROUND_Y - 30, '#ff9800', 18);
    }
    cutsceneDragonY = (GROUND_Y - 195) - Math.sin((cutsceneTimer - 1.25) * 6) * 8;
    cutsceneJosueY = GROUND_Y - (cutsceneTimer - 1.25) * 42;
  } else if (cutsceneTimer < 4.1) {
    const t = (cutsceneTimer - 2.25) / 1.85;
    cutsceneDragonX += 320 * dt;
    cutsceneDragonY -= 155 * dt;
    cutsceneJosueY = cutsceneDragonY + 180;
    if (Math.random() < 0.35) {
      spawnParticles(cutsceneDragonX + 40, cutsceneDragonY + 140, '#ff5722', 2);
    }
    if (t > 0.99) {
      startBossPhase();
      return;
    }
  } else {
    startBossPhase();
    return;
  }

  updateParticles();
}

function updateBoss(dt) {
  const scale = dt * 60;

  if (bossBannerTimer > 0) bossBannerTimer = Math.max(0, bossBannerTimer - dt);
  if (dogAttackCooldown > 0) dogAttackCooldown = Math.max(0, dogAttackCooldown - dt);
  if (dragon.hitFlash > 0) dragon.hitFlash = Math.max(0, dragon.hitFlash - scale);

  for (const em of arenaEmbers) {
    em.y -= em.speed * scale;
    em.x += Math.sin(frameCount * 0.03 + em.y * 0.02) * 0.4 * scale;
    if (em.y < -10) {
      em.y = GROUND_Y;
      em.x = Math.random() * LOGICAL_WIDTH;
    }
  }

  if (dragon.dead) {
    dragon.deathTimer += dt;
    dragon.y += 45 * dt;
    if (Math.random() < 0.65) {
      spawnParticles(
        dragon.x + Math.random() * dragon.w,
        Math.min(GROUND_Y - 10, dragon.y + Math.random() * 140),
        Math.random() < 0.5 ? '#ff9800' : '#ff4081',
        4
      );
    }
    freedJosueY = Math.min(GROUND_Y, freedJosueY + 170 * dt);
    if (dragon.deathTimer >= 2.0) {
      triggerVictory();
    }
    updateParticles();
    return;
  }

  dragon.y = dragon.baseY + Math.sin(frameCount * 0.05) * 6;

  // --- 1. Movimento da Jogadora na Arena ---
  const speed = 4.0;
  if (keys.left) {
    player.vx = -speed;
    player.facing = -1;
  } else if (keys.right) {
    player.vx = speed;
    player.facing = 1;
  } else {
    player.vx *= Math.pow(0.72, scale);
    if (Math.abs(player.vx) < 0.15) player.vx = 0;
  }

  if (player.onGround) {
    player.coyoteTimer = 8;
  } else if (player.coyoteTimer > 0) {
    player.coyoteTimer -= scale;
  }
  if (jumpPressedBuffer > 0) jumpPressedBuffer -= scale;

  if (jumpPressedBuffer > 0 && player.coyoteTimer > 0) {
    player.vy = -10.8;
    player.onGround = false;
    player.coyoteTimer = 0;
    jumpPressedBuffer = 0;
    Sound.jump();
    spawnParticles(player.x + player.w / 2, player.y + player.h, '#ffffff', 5);
  }

  player.vy += 0.52 * scale;
  if (player.vy > 12) player.vy = 12;

  player.x += player.vx * scale;
  if (player.x < 16) player.x = 16;
  if (player.x > 420) player.x = 420;

  player.y += player.vy * scale;
  if (player.y + player.h >= GROUND_Y) {
    player.y = GROUND_Y - player.h;
    player.vy = 0;
    player.onGround = true;
  }

  if (Math.abs(player.vx) > 0.3 && player.onGround) {
    player.walkCycle += 0.22 * scale;
  } else {
    player.walkCycle = 0;
  }
  if (player.invincibleTimer > 0) player.invincibleTimer = Math.max(0, player.invincibleTimer - scale);

  // --- 2. Movimento e Ataque dos 2 Cachorros ---
  const prevHeads = Math.ceil(dragon.hp / 6);

  dogs.forEach((dog, idx) => {
    const desiredFollowX = Math.min(player.x + dog.leadDist, 455 - idx * 35);

    if (dog.state === 'FOLLOW') {
      const dx = desiredFollowX - dog.x;
      if (Math.abs(dx) > 4) {
        dog.x += Math.sign(dx) * Math.min(Math.abs(dx) * 0.16, 4.8) * scale;
        dog.facing = dx >= 0 ? 1 : -1;
        dog.bob += 0.28 * scale;
      } else {
        dog.facing = 1;
        dog.bob += 0.12 * scale;
      }

      const dangerFire = fireballs.some(fb => fb.x > dog.x - 10 && fb.x < dog.x + 85);
      if (dangerFire && dog.y >= GROUND_Y - dog.h - 1) {
        dog.vy = -8.6;
      }
    } else if (dog.state === 'ATTACK') {
      dog.x += 9.5 * scale;
      dog.facing = 1;
      dog.bob += 0.55 * scale;

      if (dog.x + dog.w >= dragon.x + 16) {
        dragon.hp = Math.max(0, dragon.hp - 1);
        dragon.hitFlash = 8;
        screenShake = 5;
        score += 2;
        updateHUD();
        Sound.bossHit();
        spawnParticles(dragon.x + 20, dog.y + 8, '#ffca28', 10);

        const newHeads = Math.ceil(dragon.hp / 6);
        if (newHeads < prevHeads && dragon.hp > 0) {
          Sound.roar();
          screenShake = 12;
          spawnParticles(dragon.x + 40, dragon.y + 70, '#ff5722', 26);
        }

        if (dragon.hp <= 0) {
          dragon.dead = true;
          dragon.deathTimer = 0;
          Sound.roar();
          screenShake = 14;
          spawnParticles(dragon.x + 80, dragon.y + 90, '#ff4081', 35);
          fireballs = [];
          bossLightnings = [];
        }

        dog.state = 'RETURN';
        dog.facing = -1;
        dog.vy = -5.8;
      }
    } else if (dog.state === 'RETURN') {
      const dx = desiredFollowX - dog.x;
      dog.x += Math.sign(dx) * Math.min(Math.abs(dx), 7.6 * scale);
      dog.facing = dx >= 0 ? 1 : -1;
      dog.bob += 0.35 * scale;

      if (Math.abs(dx) <= 10) {
        dog.state = 'FOLLOW';
        dog.facing = 1;
        if (dogs.every(d => d.state === 'FOLLOW')) {
          dogAttackCooldown = 0.22;
        }
      }
    }

    dog.vy += 0.55 * scale;
    dog.y += dog.vy * scale;
    if (dog.y >= GROUND_Y - dog.h) {
      dog.y = GROUND_Y - dog.h;
      dog.vy = 0;
    }
  });

  // --- 3. Ataque do Dragão de 5 em 5 segundos ---
  dragon.attackTimer += dt;

  if (dragon.attackTimer >= dragon.warningAt && dragon.attackTimer < dragon.attackInterval) {
    dragon.warningActive = true;
    if (!dragon.warningPlayed) {
      dragon.warningPlayed = true;
      Sound.fireWarn();
    }
    if (Math.random() < 0.45) {
      spawnParticles(dragon.x + 15, dragon.y + 152, '#ff9800', 1);
    }
  }

  if (dragon.attackTimer >= dragon.attackInterval) {
    dragon.attackTimer -= dragon.attackInterval;
    dragon.warningActive = false;
    dragon.warningPlayed = false;
    Sound.fireBlast();
    screenShake = 6;

    const headsAlive = Math.max(1, Math.ceil(dragon.hp / 6));
    const fireSpeed = headsAlive === 3 ? -5.5 : (headsAlive === 2 ? -6.1 : -6.6);

    fireballs.push({
      x: dragon.x - 14,
      y: GROUND_Y - 28,
      w: 38,
      h: 26,
      vx: fireSpeed
    });
    spawnParticles(dragon.x + 6, GROUND_Y - 16, '#ffeb3b', 12);
  }

  // --- 3b. Ataque de Raios do Dragão de 5 em 5 segundos ---
  if (!dragon.dead) {
    dragon.lightningTimer += dt;
    if (dragon.lightningTimer >= dragon.lightningInterval) {
      dragon.lightningTimer -= dragon.lightningInterval;
      const targetX = Math.max(30, Math.min(player.x + player.w / 2, 434));
      bossLightnings.push({
        x: targetX,
        timer: 0.9,
        struck: false
      });
      Sound.fireWarn();
    }
  }

  // --- 4. Atualização das Chamas e Colisão ---
  for (let i = fireballs.length - 1; i >= 0; i--) {
    const fb = fireballs[i];
    fb.x += fb.vx * scale;
    if (Math.random() < 0.45) {
      spawnParticles(fb.x + fb.w, fb.y + 10 + Math.random() * 12, '#ff9100', 1);
    }

    const hit =
      player.x + player.w - 5 > fb.x + 5 &&
      player.x + 5 < fb.x + fb.w - 5 &&
      player.y + player.h - 4 > fb.y + 4 &&
      player.y + 4 < fb.y + fb.h;

    if (hit) {
      hurtPlayer(-1);
    }

    if (fb.x + fb.w < -40) {
      fireballs.splice(i, 1);
    }
  }

  updateLightnings(dt);
  updateParticles();
}

function update(dt) {
  frameCount++;
  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);

  if (gameState === 'VICTORY') {
    for (const c of confetti) {
      c.x += c.vx;
      c.y += c.vy;
      c.rot += 0.06;
      if (c.y > LOGICAL_HEIGHT + 20) {
        c.y = -15;
        c.x = Math.random() * LOGICAL_WIDTH;
      }
    }
    return;
  }

  if (gameState === 'CUTSCENE_DRAGON') {
    updateCutscene(dt);
    return;
  }

  if (gameState === 'BOSS') {
    updateBoss(dt);
    return;
  }

  if (gameState !== 'PLAYING') return;

  if (dogAttackCooldown > 0) dogAttackCooldown = Math.max(0, dogAttackCooldown - dt);

  // --- 1. Movimento da Jogadora (Fase 1) ---
  const speed = 3.9;
  if (keys.left) {
    player.vx = -speed;
    player.facing = -1;
  } else if (keys.right) {
    player.vx = speed;
    player.facing = 1;
  } else {
    player.vx *= 0.72;
    if (Math.abs(player.vx) < 0.15) player.vx = 0;
  }

  if (player.onGround) {
    player.coyoteTimer = 8;
  } else if (player.coyoteTimer > 0) {
    player.coyoteTimer--;
  }
  if (jumpPressedBuffer > 0) jumpPressedBuffer--;

  if (jumpPressedBuffer > 0 && player.coyoteTimer > 0) {
    player.vy = -10.8;
    player.onGround = false;
    player.coyoteTimer = 0;
    jumpPressedBuffer = 0;
    Sound.jump();
    spawnParticles(player.x + player.w / 2, player.y + player.h, '#ffffff', 5);
  }

  player.vy += 0.52;
  if (player.vy > 12) player.vy = 12;

  player.x += player.vx;
  if (player.x < 10) player.x = 10;
  if (player.x > LEVEL_END_X) player.x = LEVEL_END_X;

  // Bloqueio por pontes levantadas + gatilho do Quiz
  for (const b of bridges) {
    if (b.state === 'UP') {
      if (player.x + player.w > b.x - 16 && player.x < b.x + 20) {
        player.x = b.x - 16 - player.w;
        player.vx = 0;
        openBridgeQuiz(b.index);
        return;
      }
    }
  }

  const prevY = player.y;
  player.y += player.vy;
  player.onGround = false;

  if (player.vy >= 0 && prevY + player.h <= GROUND_Y + 8 && player.y + player.h >= GROUND_Y) {
    if (getSolidGroundAt(player.x + 4, player.w - 8)) {
      player.y = GROUND_Y - player.h;
      player.vy = 0;
      player.onGround = true;
      if (player.x < 850 || (player.x > 1080 && player.x < 1850) ||
          (player.x > 2080 && player.x < 2850) || (player.x > 3080 && player.x < 3850) ||
          (player.x > 4080 && player.x < 4850) || player.x > 5080) {
        player.safeX = player.x;
        player.safeY = GROUND_Y - player.h;
      }
    }
  }

  for (const p of platforms) {
    if (player.x + player.w - 4 > p.x && player.x + 4 < p.x + p.w) {
      if (player.vy >= 0 && prevY + player.h <= p.y + 8 && player.y + player.h >= p.y) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0 && prevY >= p.y + p.h - 8 && player.y <= p.y + p.h) {
        player.y = p.y + p.h;
        player.vy = 1;
        if (p.type === 'heartBlock' && !p.hit) {
          p.hit = true;
          score += 5;
          updateHUD();
          Sound.coin();
          spawnParticles(p.x + p.w / 2, p.y, '#ff4081', 12);
        }
      }
    }
  }

  if (player.y > LOGICAL_HEIGHT + 40) {
    lives--;
    updateHUD();
    Sound.hurt();
    if (lives <= 0) {
      failedInBoss = false;
      triggerGameOver();
      return;
    }
    player.x = Math.max(40, player.safeX - 30);
    player.y = player.safeY - 20;
    player.vx = 0;
    player.vy = 0;
    player.invincibleTimer = 110;
  }

  if (Math.abs(player.vx) > 0.3 && player.onGround) {
    player.walkCycle += 0.22;
  } else {
    player.walkCycle = 0;
  }
  if (player.invincibleTimer > 0) player.invincibleTimer--;

  // --- 2. Animação das Pontes Abaixando ---
  for (const b of bridges) {
    if (b.state === 'LOWERING') {
      b.angle -= 0.055;
      if (b.angle <= 0) {
        b.angle = 0;
        b.state = 'DOWN';
        spawnParticles(b.x + b.w, GROUND_Y, '#ffd54f', 12);
      }
    }
  }

  // --- 3. Atualização e Ataque dos 2 Cachorros na Fase 1 ---
  const nextRaisedBridge = bridges.find(b => b.state !== 'DOWN');
  const maxDogX = nextRaisedBridge ? nextRaisedBridge.x - 36 : JOSUE_X - 30;
  const maxAttackX = nextRaisedBridge ? nextRaisedBridge.x - 24 : JOSUE_X - 24;

  dogs.forEach((dog, idx) => {
    const desiredX = Math.min(player.x + dog.leadDist, maxDogX - idx * 42);

    if (dog.state === 'FOLLOW') {
      const dx = desiredX - dog.x;
      if (Math.abs(dx) > 4) {
        dog.x += Math.sign(dx) * Math.min(Math.abs(dx) * 0.14, 4.4);
        dog.facing = dx >= 0 ? 1 : -1;
        dog.bob += 0.28;
      } else {
        dog.facing = player.x < dog.x ? -1 : 1;
        dog.bob += 0.12;
      }
    } else if (dog.state === 'ATTACK') {
      // Se o alvo já foi derrotado pelo outro cachorro, retorna
      if (dog.targetEnemy && !dog.targetEnemy.alive) {
        dog.targetEnemy = null;
        dog.state = 'RETURN';
        dog.vy = Math.min(dog.vy, -3.5);
      } else {
        const targetX = dog.targetEnemy ? dog.targetEnemy.x : dog.attackTargetX;
        const dx = targetX - dog.x;

        if (Math.abs(dx) > 6) {
          dog.x += Math.sign(dx) * Math.min(Math.abs(dx), 9.5);
          dog.facing = dx >= 0 ? 1 : -1;
          dog.bob += 0.55;
        }
        dog.x = Math.max(12, Math.min(dog.x, maxAttackX));

        // Colisão com qualquer inimigo vivo no caminho do ataque
        let hitAny = false;
        for (const e of enemies) {
          if (!e.alive) continue;
          const hitEnemy =
            dog.x + dog.w + 6 > e.x &&
            dog.x - 6 < e.x + e.w &&
            dog.y + dog.h + 12 > e.y &&
            dog.y < e.y + e.h;

          if (hitEnemy) {
            e.alive = false;
            score += 3;
            updateHUD();
            Sound.stomp();
            screenShake = 3;
            spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#d7ccc8', 12);
            spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#ff80ab', 6);
            dog.targetEnemy = null;
            dog.state = 'RETURN';
            dog.vy = -4.2;
            hitAny = true;
            break;
          }
        }

        // Chegou ao ponto/limite sem atingir nada -> retorna
        if (!hitAny && (Math.abs(targetX - dog.x) <= 10 || dog.x <= 12 || dog.x >= maxAttackX)) {
          dog.targetEnemy = null;
          dog.state = 'RETURN';
          dog.vy = -3.8;
        }
      }
    } else if (dog.state === 'RETURN') {
      const dx = desiredX - dog.x;
      if (Math.abs(dx) <= 10) {
        dog.state = 'FOLLOW';
        dog.facing = player.x < dog.x ? -1 : 1;
        if (dogs.every(d => d.state === 'FOLLOW')) {
          dogAttackCooldown = 0.22;
        }
      } else {
        dog.x += Math.sign(dx) * Math.min(Math.abs(dx), 7.6);
        dog.facing = dx >= 0 ? 1 : -1;
        dog.bob += 0.35;
      }
    }

    // Gravidade durante ataque/retorno; no modo FOLLOW mantém no chão (com pulinho na ponte)
    if (dog.state !== 'FOLLOW' || dog.vy !== 0) {
      dog.vy += 0.55;
      dog.y += dog.vy;
      if (dog.y >= GROUND_Y - dog.h) {
        dog.y = GROUND_Y - dog.h;
        dog.vy = 0;
      }
    } else {
      dog.y = GROUND_Y - dog.h;
      if (nextRaisedBridge && Math.abs(dog.x - (maxDogX - idx * 42)) < 12) {
        dog.y -= Math.abs(Math.sin(frameCount * 0.12 + idx)) * 9;
        if (frameCount % 95 === idx * 45) {
          spawnParticles(dog.x + dog.w / 2, dog.y - 4, '#ff80ab', 3);
        }
      }
    }
  });

  // --- 4. Coletáveis ---
  for (const c of collectibles) {
    if (c.collected) continue;
    const dist = Math.hypot((player.x + player.w / 2) - c.x, (player.y + player.h / 2) - c.y);
    if (dist < 28) {
      c.collected = true;
      score += c.type === 'heart' ? 2 : 1;
      updateHUD();
      Sound.coin();
      spawnParticles(c.x, c.y, c.type === 'heart' ? '#ff4081' : '#ffd54f', 8);
    }
  }

  // --- 5. Inimigos ---
  for (const e of enemies) {
    if (!e.alive) continue;
    e.x += e.vx;
    if (e.x < e.minX || e.x > e.maxX) e.vx *= -1;

    const hit =
      player.x + player.w - 4 > e.x &&
      player.x + 4 < e.x + e.w &&
      player.y + player.h > e.y &&
      player.y < e.y + e.h;

    if (hit) {
      if (player.vy > 0 && player.y + player.h - player.vy <= e.y + 14) {
        e.alive = false;
        player.vy = -8.2;
        score += 3;
        updateHUD();
        Sound.stomp();
        spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#d7ccc8', 12);
      } else {
        hurtPlayer(player.x < e.x ? -1 : 1);
      }
    }
  }

  // --- 6. Partículas ---
  updateParticles();

  // --- 7. Câmera Suave ---
  const targetCamX = Math.max(0, Math.min(player.x - LOGICAL_WIDTH * 0.34, LEVEL_END_X - LOGICAL_WIDTH));
  cameraX += (targetCamX - cameraX) * 0.12;

  // --- 8. Chegada no Josué -> Cutscene do Dragão! ---
  if (player.x + player.w >= JOSUE_X - 24) {
    startDragonCutscene();
  }
}

// =========================================================================
// 11. RENDERIZAÇÃO EM PIXEL ART (HTML5 CANVAS)
// =========================================================================
function drawHeart(cx, cy, size, color = '#ff2a6d') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.3);
  ctx.bezierCurveTo(cx, cy, cx - size, cy, cx - size, cy + size * 0.45);
  ctx.bezierCurveTo(cx - size, cy + size * 0.9, cx, cy + size * 1.25, cx, cy + size * 1.45);
  ctx.bezierCurveTo(cx, cy + size * 1.25, cx + size, cy + size * 0.9, cx + size, cy + size * 0.45);
  ctx.bezierCurveTo(cx + size, cy, cx, cy, cx, cy + size * 0.3);
  ctx.fill();
}

function drawSpeechBubble(cx, cy, text, bg = '#ffffff', color = '#2b1329') {
  ctx.save();
  ctx.font = 'bold 12px Courier New, monospace';
  const tw = ctx.measureText(text).width;
  const bw = tw + 16;
  const bh = 24;
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#2b1329';
  ctx.lineWidth = 2;
  ctx.fillRect(cx - bw / 2, cy - bh, bw, bh);
  ctx.strokeRect(cx - bw / 2, cy - bh, bw, bh);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy - bh / 2);
  ctx.restore();
}

function drawBackground() {
  ctx.fillStyle = '#5C94FC';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  for (const cl of clouds) {
    const sx = cl.x - cameraX * 0.25;
    if (sx < -120 || sx > LOGICAL_WIDTH + 120) continue;
    ctx.fillStyle = '#ffffff';
    const r = 18 * cl.scale;
    ctx.beginPath();
    ctx.arc(sx, cl.y, r, 0, Math.PI * 2);
    ctx.arc(sx + r * 0.9, cl.y - r * 0.35, r * 1.1, 0, Math.PI * 2);
    ctx.arc(sx + r * 1.9, cl.y, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const h of hills) {
    const sx = h.x - cameraX * 0.45;
    if (sx + h.w < -40 || sx > LOGICAL_WIDTH + 40) continue;
    ctx.fillStyle = h.color;
    ctx.beginPath();
    ctx.arc(sx + h.w / 2, GROUND_Y, h.w / 2, Math.PI, 0);
    ctx.fill();
  }
}

function drawBossBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, '#1f0d36');
  grad.addColorStop(0.55, '#591845');
  grad.addColorStop(1, '#a62c38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.fillStyle = '#ffecb3';
  ctx.beginPath();
  ctx.arc(140, 115, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 236, 179, 0.16)';
  ctx.beginPath();
  ctx.arc(140, 115, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d0f2b';
  for (let i = 0; i < 6; i++) {
    const mx = i * 160;
    ctx.beginPath();
    ctx.moveTo(mx - 40, GROUND_Y);
    ctx.lineTo(mx + 60, GROUND_Y - 120 - (i % 2) * 35);
    ctx.lineTo(mx + 180, GROUND_Y);
    ctx.fill();
  }

  for (const em of arenaEmbers) {
    ctx.fillStyle = 'rgba(255, 193, 7, 0.65)';
    ctx.fillRect(em.x, em.y, em.size, em.size);
  }

  ctx.fillStyle = '#3c2a4d';
  ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, LOGICAL_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#6d4c7d';
  ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, 10);

  ctx.strokeStyle = '#1f122b';
  ctx.lineWidth = 2;
  for (let y = GROUND_Y + 24; y < LOGICAL_HEIGHT; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LOGICAL_WIDTH, y);
    ctx.stroke();
  }
  for (let x = 0; x < LOGICAL_WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 10);
    ctx.lineTo(x, LOGICAL_HEIGHT);
    ctx.stroke();
  }
}

function drawGroundAndPlatforms() {
  for (const seg of groundSegments) {
    const sx = seg.x - cameraX;
    if (sx + seg.w < -20 || sx > LOGICAL_WIDTH + 20) continue;

    ctx.fillStyle = '#c84c0c';
    ctx.fillRect(sx, GROUND_Y, seg.w, LOGICAL_HEIGHT - GROUND_Y);

    ctx.fillStyle = '#43a047';
    ctx.fillRect(sx, GROUND_Y, seg.w, 12);
    ctx.fillStyle = '#66bb6a';
    ctx.fillRect(sx, GROUND_Y, seg.w, 4);

    ctx.strokeStyle = '#7f2c00';
    ctx.lineWidth = 2;
    for (let y = GROUND_Y + 24; y < LOGICAL_HEIGHT; y += 20) {
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx + seg.w, y);
      ctx.stroke();
    }
    for (let x = 0; x < seg.w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(sx + x, GROUND_Y + 12);
      ctx.lineTo(sx + x, LOGICAL_HEIGHT);
      ctx.stroke();
    }
  }

  for (const p of platforms) {
    const sx = p.x - cameraX;
    if (sx + p.w < -20 || sx > LOGICAL_WIDTH + 20) continue;

    if (p.type === 'heartBlock') {
      ctx.fillStyle = p.hit ? '#bcaaa4' : '#ffb300';
      ctx.fillRect(sx, p.y, p.w, p.h);
      ctx.strokeStyle = '#6d4c41';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, p.y, p.w, p.h);
      if (!p.hit) {
        drawHeart(sx + p.w / 2, p.y + 4, 7, '#e91e63');
      }
    } else {
      ctx.fillStyle = '#d86018';
      ctx.fillRect(sx, p.y, p.w, p.h);
      ctx.strokeStyle = '#5d2200';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, p.y, p.w, p.h);
      for (let x = 24; x < p.w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(sx + x, p.y);
        ctx.lineTo(sx + x, p.y + p.h);
        ctx.stroke();
      }
    }
  }
}

function drawBridges() {
  for (const b of bridges) {
    const sx = b.x - cameraX;
    if (sx + b.w < -60 || sx > LOGICAL_WIDTH + 60) continue;

    ctx.fillStyle = '#5d4037';
    ctx.fillRect(sx - 14, GROUND_Y - 52, 8, 52);
    drawHeart(sx - 10, GROUND_Y - 68, 9, b.solved ? '#4caf50' : '#ff1744');

    ctx.save();
    ctx.translate(sx, GROUND_Y);
    ctx.rotate(-b.angle);

    ctx.fillStyle = '#8d5524';
    ctx.fillRect(0, 0, b.w, 16);
    ctx.strokeStyle = '#4e2a0c';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, b.w, 16);
    for (let i = 16; i < b.w; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 16);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(b.w * 0.75, 0);
    ctx.stroke();

    ctx.restore();
  }
}

function drawCollectibles() {
  for (const c of collectibles) {
    if (c.collected) continue;
    const sx = c.x - cameraX;
    if (sx < -30 || sx > LOGICAL_WIDTH + 30) continue;
    const bob = Math.sin(frameCount * 0.09 + c.bobOffset) * 4;

    if (c.type === 'heart') {
      drawHeart(sx, c.y - 8 + bob, 9, '#ff2a6d');
    } else {
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(sx, c.y + bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f57f17';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff59d';
      ctx.fillRect(sx - 2, c.y - 4 + bob, 4, 8);
    }
  }
}

function drawEnemies() {
  for (const e of enemies) {
    if (!e.alive) continue;
    const sx = e.x - cameraX;
    if (sx < -40 || sx > LOGICAL_WIDTH + 40) continue;
    const step = Math.sin(frameCount * 0.2) * 2;

    ctx.fillStyle = '#8d4925';
    ctx.beginPath();
    ctx.arc(sx + e.w / 2, e.y + 12, 14, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f5cba7';
    ctx.fillRect(sx + 6, e.y + 12, 18, 11);
    ctx.fillStyle = '#000';
    ctx.fillRect(sx + 9, e.y + 13, 3, 4);
    ctx.fillRect(sx + 18, e.y + 13, 3, 4);
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(sx + 4, e.y + 23 + step, 8, 5);
    ctx.fillRect(sx + 18, e.y + 23 - step, 8, 5);
  }
}

function drawJosueSprite(jx, groundBottomY, waveSpeed = 0.15, showHeart = true) {
  const wave = Math.sin(frameCount * waveSpeed) * 6;
  if (showHeart) {
    drawHeart(jx + 14, groundBottomY - 70 + Math.sin(frameCount * 0.1) * 4, 8, '#ff1744');
  }
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(jx + 5, groundBottomY - 48, 18, 6);
  ctx.fillStyle = '#e0ac69';
  ctx.fillRect(jx + 6, groundBottomY - 42, 16, 13);
  ctx.fillStyle = '#111';
  ctx.fillRect(jx + 9, groundBottomY - 38, 3, 3);
  ctx.fillRect(jx + 16, groundBottomY - 38, 3, 3);
  ctx.fillStyle = '#fff';
  ctx.fillRect(jx + 10, groundBottomY - 33, 8, 2);
  ctx.fillStyle = '#111111';
  ctx.fillRect(jx + 5, groundBottomY - 29, 18, 16);
  ctx.fillStyle = '#e0ac69';
  ctx.fillRect(jx - 2, groundBottomY - 34 + wave, 6, 10);
  ctx.fillRect(jx + 23, groundBottomY - 34 - wave, 6, 10);
  ctx.fillStyle = '#263238';
  ctx.fillRect(jx + 6, groundBottomY - 13, 6, 13);
  ctx.fillRect(jx + 16, groundBottomY - 13, 6, 13);
}

function drawPlayer() {
  if (player.invincibleTimer > 0 && Math.floor(player.invincibleTimer / 5) % 2 === 0) {
    return;
  }
  const sx = player.x - cameraX;
  const sy = player.y;
  const legSwing = Math.sin(player.walkCycle) * 5;

  ctx.save();
  ctx.translate(sx + player.w / 2, sy);
  ctx.scale(player.facing, 1);

  ctx.fillStyle = '#3e2418';
  ctx.fillRect(-11, 2, 22, 18);

  ctx.fillStyle = '#ffdbac';
  ctx.fillRect(-8, 4, 16, 13);

  ctx.fillStyle = '#3e2418';
  ctx.fillRect(-10, 0, 20, 6);
  ctx.fillRect(-10, 4, 4, 10);

  ctx.fillStyle = '#22110b';
  ctx.fillRect(2, 8, 3, 3);
  ctx.fillStyle = '#e91e63';
  ctx.fillRect(1, 13, 5, 2);

  ctx.fillStyle = '#f46524';
  ctx.fillRect(-8, 17, 16, 14);
  ctx.fillStyle = '#ff8a50';
  ctx.fillRect(-4, 17, 8, 3);

  ctx.fillStyle = '#ffdbac';
  ctx.fillRect(-3 - legSwing * 0.5, 22, 5, 8);

  ctx.fillStyle = '#3b6ea5';
  ctx.fillRect(-7 + legSwing * 0.5, 31, 6, 10);
  ctx.fillRect(1 - legSwing * 0.5, 31, 6, 10);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-8 + legSwing * 0.5, 41, 8, 5);
  ctx.fillRect(1 - legSwing * 0.5, 41, 8, 5);

  ctx.restore();
}

function drawDogs() {
  dogs.forEach((dog) => {
    const sx = dog.x - cameraX;
    if (sx < -60 || sx > LOGICAL_WIDTH + 60) return;
    const sy = dog.y;
    const leg = Math.sin(dog.bob) * 4;
    const tailWag = Math.sin(frameCount * 0.35 + dog.bob) * 4;
    const isAttacking = dog.state === 'ATTACK';

    ctx.save();
    ctx.translate(sx + dog.w / 2, sy);
    ctx.scale(dog.facing, 1);
    if (isAttacking) ctx.rotate(0.18);

    if (dog.name === 'caramelo') {
      ctx.strokeStyle = '#d99b43';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, 12);
      ctx.lineTo(-21, 5 + tailWag);
      ctx.stroke();

      ctx.fillStyle = '#e0a44f';
      ctx.fillRect(-14, 10, 24, 12);
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(-5, 10, 4, 12);
      ctx.fillRect(2, 10, 4, 12);
      ctx.fillStyle = '#e0a44f';
      ctx.fillRect(6, 2, 13, 12);
      ctx.fillStyle = '#b87d2e';
      ctx.fillRect(6, 3, 5, 7);
      ctx.fillStyle = '#111';
      ctx.fillRect(14, 5, 2, 2);
      ctx.fillRect(17, 8, 3, 2);
      if (isAttacking) {
        ctx.fillStyle = '#4e2a0c';
        ctx.fillRect(12, 3, 5, 2);
      }
      ctx.fillStyle = '#ff6b9d';
      ctx.fillRect(16, 11, 3, 3);
      ctx.fillStyle = '#c88b37';
      ctx.fillRect(-12 + leg * 0.5, 22, 4, 6);
      ctx.fillRect(-4 - leg * 0.5, 22, 4, 6);
      ctx.fillRect(4 + leg * 0.5, 22, 4, 6);
    } else {
      ctx.strokeStyle = '#262626';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-15, 12);
      ctx.lineTo(-22, 6 + tailWag);
      ctx.stroke();

      ctx.fillStyle = '#262626';
      ctx.fillRect(-15, 10, 25, 13);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 12, 7, 10);
      ctx.fillStyle = '#ff4081';
      ctx.fillRect(5, 10, 6, 3);
      ctx.fillStyle = '#4fc3f7';
      ctx.fillRect(7, 10, 2, 3);
      ctx.fillStyle = '#262626';
      ctx.fillRect(6, 2, 14, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14, 7, 7, 6);
      ctx.fillStyle = '#262626';
      ctx.fillRect(7, -3, 4, 6);
      ctx.fillRect(13, -3, 4, 6);
      ctx.fillStyle = '#fff';
      ctx.fillRect(13, 5, 2, 2);
      if (isAttacking) {
        ctx.fillStyle = '#ffeb3b';
        ctx.fillRect(12, 3, 5, 2);
      }
      ctx.fillStyle = '#ff6b9d';
      ctx.fillRect(17, 12, 3, 3);
      ctx.fillStyle = '#262626';
      ctx.fillRect(-12 + leg * 0.5, 23, 4, 4);
      ctx.fillRect(4 - leg * 0.5, 23, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-12 + leg * 0.5, 27, 4, 3);
      ctx.fillRect(4 - leg * 0.5, 27, 4, 3);
    }

    ctx.restore();
  });
}

function drawDragonSprite(sx, sy, headsAlive = 3, warning = false, flash = false) {
  const wingFlap = Math.sin(frameCount * 0.14) * 14;
  const bodyColor = flash ? '#fff3e0' : '#4a148c';
  const bodyDark = flash ? '#ffe0b2' : '#2c0a54';
  const bellyColor = flash ? '#ffffff' : '#ffb74d';
  const spikeColor = '#ff5722';

  ctx.save();

  ctx.fillStyle = bodyDark;
  ctx.beginPath();
  ctx.moveTo(sx + 115, sy + 95);
  ctx.lineTo(sx + 165, sy + 18 + wingFlap);
  ctx.lineTo(sx + 215, sy + 52 + wingFlap * 1.15);
  ctx.lineTo(sx + 190, sy + 102 + wingFlap * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ff7043';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(sx + 165, sy + 148);
  ctx.quadraticCurveTo(sx + 212, sy + 162, sx + 216, sy + 118 + Math.sin(frameCount * 0.1) * 6);
  ctx.stroke();

  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(sx + 128, sy + 128, 48, 52, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bellyColor;
  ctx.beginPath();
  ctx.ellipse(sx + 104, sy + 132, 22, 38, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e65100';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const ry = sy + 108 + i * 16;
    ctx.beginPath();
    ctx.moveTo(sx + 85, ry);
    ctx.lineTo(sx + 120, ry);
    ctx.stroke();
  }

  ctx.fillStyle = bodyDark;
  ctx.fillRect(sx + 92, sy + 168, 26, 26);
  ctx.fillRect(sx + 138, sy + 168, 26, 26);
  ctx.fillStyle = '#fff3e0';
  ctx.fillRect(sx + 88, sy + 188, 10, 6);
  ctx.fillRect(sx + 134, sy + 188, 10, 6);

  const headConfigs = [
    { baseX: sx + 100, baseY: sy + 92,  headX: sx + 34, headY: sy + 20 + Math.sin(frameCount * 0.08) * 6,       alive: headsAlive >= 3 },
    { baseX: sx + 94,  baseY: sy + 114, headX: sx + 8,  headY: sy + 82 + Math.sin(frameCount * 0.09 + 1.5) * 6, alive: headsAlive >= 2 },
    { baseX: sx + 96,  baseY: sy + 140, headX: sx + 22, headY: sy + 142 + Math.sin(frameCount * 0.1 + 3) * 5,   alive: headsAlive >= 1 }
  ];

  headConfigs.forEach((h, i) => {
    const hx = h.alive ? h.headX : h.baseX - 30;
    const hy = h.alive ? h.headY : h.baseY + 8;

    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = h.alive ? 18 : 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(h.baseX, h.baseY);
    ctx.lineTo(hx + 24, hy + 16);
    ctx.stroke();

    if (!h.alive) {
      ctx.fillStyle = bodyDark;
      ctx.fillRect(hx + 6, hy + 6, 24, 18);
      ctx.strokeStyle = '#ffab91';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx + 11, hy + 11); ctx.lineTo(hx + 19, hy + 19);
      ctx.moveTo(hx + 19, hy + 11); ctx.lineTo(hx + 11, hy + 19);
      ctx.stroke();
      return;
    }

    ctx.fillStyle = spikeColor;
    ctx.beginPath();
    ctx.moveTo(hx + 28, hy + 4); ctx.lineTo(hx + 40, hy - 12); ctx.lineTo(hx + 42, hy + 8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx + 18, hy + 4); ctx.lineTo(hx + 26, hy - 9); ctx.lineTo(hx + 30, hy + 6);
    ctx.fill();

    const jawOpen = warning ? 11 + Math.sin(frameCount * 0.6) * 3 : (i === 2 ? 3 : 0);

    if (warning) {
      ctx.fillStyle = '#ffeb3b';
      ctx.fillRect(hx - 6, hy + 16, 28, 8 + jawOpen);
      ctx.fillStyle = '#ff5722';
      ctx.fillRect(hx - 2, hy + 18, 18, 4 + jawOpen * 0.6);
    }

    ctx.fillStyle = bodyColor;
    ctx.fillRect(hx, hy + 2, 42, 18);
    ctx.fillRect(hx - 12, hy + 6, 18, 12);

    ctx.fillStyle = bodyDark;
    ctx.fillRect(hx - 8, hy + 19 + jawOpen, 42, 9);

    ctx.fillStyle = '#fff';
    ctx.fillRect(hx - 6, hy + 16, 4, 4);
    ctx.fillRect(hx + 4, hy + 16, 4, 4);

    ctx.fillStyle = warning ? '#ff1744' : '#ffea00';
    ctx.fillRect(hx + 16, hy + 6, 7, 6);
    ctx.fillStyle = '#000';
    ctx.fillRect(hx + 17, hy + 7, 3, 4);

    ctx.fillStyle = '#1a062e';
    ctx.fillRect(hx - 8, hy + 8, 4, 3);
  });

  ctx.restore();
}

function drawBossUIAndCage() {
  const cageX = 728;
  const cageY = dragon.dead ? 140 : 140 + Math.sin(frameCount * 0.06) * 5;

  if (!dragon.dead) {
    ctx.strokeStyle = '#90a4ae';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cageX + 27, 0);
    ctx.lineTo(cageX + 27, cageY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(20, 12, 34, 0.55)';
    ctx.fillRect(cageX, cageY, 54, 72);

    drawJosueSprite(cageX + 13, cageY + 69, 0.28, false);

    ctx.strokeStyle = '#cfd8dc';
    ctx.lineWidth = 3;
    ctx.strokeRect(cageX, cageY, 54, 72);
    for (let x = 14; x < 54; x += 13) {
      ctx.beginPath();
      ctx.moveTo(cageX + x, cageY);
      ctx.lineTo(cageX + x, cageY + 72);
      ctx.stroke();
    }

    if (Math.floor(frameCount / 90) % 2 === 0) {
      drawSpeechBubble(cageX - 18, cageY - 10, 'Vai amor! ❤️', '#fff5f8', '#c2185b');
    }
  } else {
    drawJosueSprite(640, freedJosueY, 0.35, true);
    drawSpeechBubble(654, freedJosueY - 82, 'Você conseguiu! 💖', '#fff5f8', '#c2185b');
  }

  const barW = 360;
  const barH = 18;
  const barX = (LOGICAL_WIDTH - barW) / 2;
  const barY = 74;

  ctx.fillStyle = 'rgba(20, 10, 35, 0.85)';
  ctx.fillRect(barX - 8, barY - 24, barW + 16, 56);
  ctx.strokeStyle = '#ffab40';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX - 8, barY - 24, barW + 16, 56);

  const headsAlive = Math.max(0, Math.ceil(dragon.hp / 20));
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Courier New, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`🐉 DRAGÃO (${headsAlive}/3 cabeças)`, barX, barY - 9);

  const timeLeft = Math.max(0, dragon.attackInterval - dragon.attackTimer);
  ctx.fillStyle = dragon.warningActive ? '#ff5252' : '#ffe082';
  ctx.textAlign = 'right';
  ctx.fillText(
    dragon.dead ? 'DERROTADO!' : "Salve o seu amado, Carla Ayany",
    barX + barW,
    barY - 9
  );

  ctx.fillStyle = '#371722';
  ctx.fillRect(barX, barY, barW, barH);
  const ratio = Math.max(0, dragon.hp / dragon.maxHp);
  const hpGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  hpGrad.addColorStop(0, '#ff1744');
  hpGrad.addColorStop(1, '#ff9100');
  ctx.fillStyle = hpGrad;
  ctx.fillRect(barX, barY, barW * ratio, barH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 11px Courier New, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('W / ↑ : Pular o fogo   •   ESPAÇO / F / ATACAR : Cachorros atacam!', LOGICAL_WIDTH / 2, barY + barH + 10);

  if (bossBannerTimer > 0 && !dragon.dead) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, bossBannerTimer);
    drawSpeechBubble(LOGICAL_WIDTH / 2, 185, '⚔️ FASE 2: DERROTE O DRAGÃO E SALVE O JOSUÉ! ⚔️', '#ffecb3', '#4e2a0c');
    ctx.restore();
  }
}

function drawFireballs() {
  for (const fb of fireballs) {
    const flicker = Math.sin(frameCount * 0.7 + fb.x * 0.1) * 3;
    ctx.fillStyle = '#ff3d00';
    ctx.beginPath();
    ctx.ellipse(fb.x + fb.w * 0.5, fb.y + fb.h * 0.5, fb.w * 0.55 + flicker, fb.h * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9100';
    ctx.fillRect(fb.x + fb.w * 0.45, fb.y + 4, fb.w * 0.65, fb.h - 8);
    ctx.fillStyle = '#ffea00';
    ctx.beginPath();
    ctx.ellipse(fb.x + fb.w * 0.35, fb.y + fb.h * 0.5, fb.w * 0.3, fb.h * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fb.x + 8, fb.y + 9, 8, 8);
  }
}

function drawBossLightnings() {
  for (const strike of bossLightnings) {
    if (strike.timer > 0) {
      // Aviso antes do raio cair (0.9s)
      const pulse = 0.45 + Math.sin(frameCount * 0.45) * 0.35;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 234, 0, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(strike.x, 0);
      ctx.lineTo(strike.x, GROUND_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = `rgba(255, 234, 0, ${pulse * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(strike.x, GROUND_Y - 2, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffea00';
      ctx.font = 'bold 16px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', strike.x, GROUND_Y - 58 - Math.sin(frameCount * 0.3) * 4);
      ctx.restore();
    } else {
      // Raio caindo do céu
      ctx.save();
      const segs = 10;
      const stepY = GROUND_Y / segs;
      const seed = Math.floor(frameCount / 2);
      const points = [{ x: strike.x, y: 0 }];
      for (let s = 1; s < segs; s++) {
        points.push({
          x: strike.x + Math.sin(seed * 1.7 + s * 2.3) * 14,
          y: s * stepY
        });
      }
      points.push({ x: strike.x, y: GROUND_Y });

      const strokeBolt = (color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let p = 1; p < points.length; p++) {
          ctx.lineTo(points[p].x, points[p].y);
        }
        ctx.stroke();
      };

      strokeBolt('#00e5ff', 12);
      strokeBolt('#ffea00', 6);
      strokeBolt('#ffffff', 2.5);

      ctx.fillStyle = 'rgba(255, 234, 0, 0.7)';
      ctx.beginPath();
      ctx.ellipse(strike.x, GROUND_Y - 4, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawGoalArea() {
  const fx = FLAG_X - cameraX;
  if (fx > -60 && fx < LOGICAL_WIDTH + 60) {
    ctx.fillStyle = '#eceff1';
    ctx.fillRect(fx, GROUND_Y - 140, 6, 140);
    ctx.fillStyle = '#ff4081';
    ctx.fillRect(fx + 6, GROUND_Y - 134, 42, 26);
    drawHeart(fx + 27, GROUND_Y - 129, 7, '#ffffff');
  }

  const cx = CASTLE_X - cameraX;
  if (cx > -200 && cx < LOGICAL_WIDTH + 200) {
    ctx.fillStyle = '#f8bbd0';
    ctx.fillRect(cx, GROUND_Y - 115, 140, 115);
    ctx.fillStyle = '#f06292';
    ctx.fillRect(cx + 22, GROUND_Y - 160, 96, 45);
    for (let i = 0; i < 140; i += 28) {
      ctx.fillRect(cx + i, GROUND_Y - 127, 16, 12);
    }
    ctx.fillStyle = '#4a148c';
    ctx.beginPath();
    ctx.arc(cx + 70, GROUND_Y - 35, 24, Math.PI, 0);
    ctx.lineTo(cx + 94, GROUND_Y);
    ctx.lineTo(cx + 46, GROUND_Y);
    ctx.fill();
    drawHeart(cx + 70, GROUND_Y - 148, 11, '#ffffff');
  }

  const jx = (gameState === 'CUTSCENE_DRAGON' && cutsceneJosueGrabbed
    ? cutsceneDragonX + 102
    : JOSUE_X) - cameraX;
  const jy = gameState === 'CUTSCENE_DRAGON' ? cutsceneJosueY : GROUND_Y;

  if (jx > -60 && jx < LOGICAL_WIDTH + 60) {
    drawJosueSprite(jx, jy, gameState === 'CUTSCENE_DRAGON' ? 0.4 : 0.15, gameState !== 'CUTSCENE_DRAGON');
    if (gameState === 'CUTSCENE_DRAGON' && cutsceneJosueGrabbed) {
      drawSpeechBubble(jx + 14, jy - 62, 'SOCORRO, MEU AMOR! 😱', '#fff', '#c62828');
    }
  }
}

function drawParticles() {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - cameraX, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  if (gameState === 'VICTORY') {
    for (const c of confetti) {
      if (c.isHeart) {
        drawHeart(c.x, c.y, c.size * 0.7, c.color);
      } else {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
        ctx.restore();
      }
    }
  }
}

function render() {
  ctx.save();
  if (screenShake > 0) {
    const sx = (Math.random() - 0.5) * screenShake * 1.4;
    const sy = (Math.random() - 0.5) * screenShake * 1.4;
    ctx.translate(sx, sy);
  }

  if (gameState === 'BOSS' || (gameState === 'VICTORY' && currentPhase === 2) || (gameState === 'GAMEOVER' && failedInBoss)) {
    drawBossBackground();
    drawBossUIAndCage();
    if (!dragon.dead || dragon.deathTimer < 2.0) {
      const headsAlive = Math.max(0, Math.ceil(dragon.hp / 6));
      drawDragonSprite(dragon.x, dragon.y, headsAlive, dragon.warningActive, dragon.hitFlash > 0);
    }
    drawDogs();
    drawPlayer();
    drawFireballs();
    drawBossLightnings();
    drawParticles();
  } else {
    drawBackground();
    drawGroundAndPlatforms();
    drawBridges();
    drawCollectibles();
    drawGoalArea();
    drawEnemies();
    drawDogs();
    drawPlayer();

    if (gameState === 'CUTSCENE_DRAGON') {
      const dsx = cutsceneDragonX - cameraX;
      drawDragonSprite(dsx, cutsceneDragonY, 3, cutsceneTimer < 2.2, false);
      if (cutsceneTimer > 0.5 && cutsceneTimer < 2.3) {
        drawSpeechBubble(dsx + 70, cutsceneDragonY - 8, 'ROAAAR! Agora o Josué é meu! 🐉', '#ffecb3', '#4e2a0c');
      }
    }

    drawParticles();
  }

  ctx.restore();
}

// =========================================================================
// 12. LOOP PRINCIPAL (COM DELTA TIME PARA OS 5 SEGUNDOS EXATOS)
// =========================================================================
function gameLoop(now) {
  if (!lastTime) lastTime = now || performance.now();
  const dt = Math.min(((now || performance.now()) - lastTime) / 1000, 0.05);
  lastTime = now || performance.now();

  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

// =========================================================================
// 13. EVENTOS DE TECLADO, TOQUE E BOTÕES DA INTERFACE
// =========================================================================
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' '].includes(e.key)) {
    e.preventDefault();
  }

  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;

  // Controles unificados nas Fases 1 e 2:
  // W / ↑ pulam  •  Espaço (ou F / Enter) mandam os cachorros atacarem!
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
    if (!keys.jump) jumpPressedBuffer = 9;
    keys.jump = true;
  }
  if ((e.key === ' ' || e.key === 'f' || e.key === 'F' || e.key === 'Enter') && !e.repeat) {
    Sound.init();
    triggerDogAttack();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.jump = false;
});

function bindTouchButton(id, onDown, onUp) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = (e) => {
    e.preventDefault();
    el.classList.add('pressed');
    onDown();
  };
  const end = (e) => {
    e.preventDefault();
    el.classList.remove('pressed');
    onUp();
  };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('pointerleave', end);
}

bindTouchButton('btn-left', () => keys.left = true, () => keys.left = false);
bindTouchButton('btn-right', () => keys.right = true, () => keys.right = false);
bindTouchButton('btn-jump', () => {
  jumpPressedBuffer = 9;
  keys.jump = true;
}, () => keys.jump = false);
bindTouchButton('btn-attack', () => {
  Sound.init();
  triggerDogAttack();
}, () => {});

// Botões de início, retry, vitória, som e tela cheia
document.getElementById('btn-start').addEventListener('click', () => {
  Sound.init();
  resetGame();
  document.getElementById('start-overlay').classList.add('hidden');
  gameState = 'PLAYING';
  Sound.startBGM('normal');
});

document.getElementById('btn-retry').addEventListener('click', () => {
  Sound.init();
  if (failedInBoss) {
    retryBossPhase();
  } else {
    resetGame();
    document.getElementById('gameover-overlay').classList.add('hidden');
    gameState = 'PLAYING';
    Sound.startBGM('normal');
  }
});

document.getElementById('btn-retry-full').addEventListener('click', () => {
  Sound.init();
  resetGame();
  document.getElementById('gameover-overlay').classList.add('hidden');
  gameState = 'PLAYING';
  Sound.startBGM('normal');
});

document.getElementById('btn-play-again').addEventListener('click', () => {
  Sound.init();
  resetGame();
  document.getElementById('victory-overlay').classList.add('hidden');
  gameState = 'PLAYING';
  Sound.startBGM('normal');
});

const btnMute = document.getElementById('btn-mute');
btnMute.addEventListener('click', () => {
  Sound.init();
  Sound.muted = !Sound.muted;
  btnMute.textContent = Sound.muted ? '🔇 Mudo' : '🔊 Som';
});

document.getElementById('btn-fullscreen').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

document.getElementById('close-tip').addEventListener('click', () => {
  document.getElementById('landscape-tip').classList.remove('show');
});

window.onload = () => {
  resetGame();
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
};