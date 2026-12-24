// ---------- Constants ----------
const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];
const SYMBOLS = {
  X: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 20L80 80M80 20L20 80"/></svg>',
  O: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="33"/></svg>',
};

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);
const boardEl = $('board');
const statusEl = $('status');
const toastEl = $('toast');
const canvas = $('confetti');
const ctx = canvas.getContext('2d');
const cells = [...document.querySelectorAll('.cell')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- State ----------
let board, current, gameOver, toastTimer, frame;
let starter = 'X';
const scores = { X: 0, O: 0, draw: 0 };

// ---------- Game logic ----------
function startRound() {
  board = Array(9).fill('');
  current = starter;
  gameOver = false;
  cells.forEach((cell, i) => {
    cell.className = 'cell';
    cell.disabled = false;
    cell.innerHTML = '';
    cell.setAttribute('aria-label', `Cell ${i + 1}, empty`);
  });
  hideToast();
  stopConfetti();
  showTurn();
}

function play(index) {
  if (gameOver || board[index]) return; // blocks occupied cells and finished games

  board[index] = current;
  const cell = cells[index];
  cell.innerHTML = SYMBOLS[current];
  cell.classList.add(current.toLowerCase());
  cell.disabled = true;
  cell.setAttribute('aria-label', `Cell ${index + 1}, ${current}`);

  // A single move can complete two lines, so collect all of them
  const lines = WIN_LINES.filter((line) => line.every((i) => board[i] === current));

  if (lines.length) {
    lines.flat().forEach((i) => cells[i].classList.add('win'));
    finish(current);
  } else if (board.every(Boolean)) {
    finish('draw');
  } else {
    current = current === 'X' ? 'O' : 'X';
    showTurn();
  }
}

function finish(result) {
  gameOver = true;
  cells.forEach((cell) => (cell.disabled = true));
  scores[result] += 1;
  showScores();

  const message = result === 'draw' ? 'It’s a draw!' : `Player ${result} wins!`;
  const theme = result.toLowerCase();
  statusEl.textContent = message;
  statusEl.className = `status ${theme}`;
  toastEl.textContent = result === 'draw' ? `🤝 ${message}` : `🎉 ${message}`;
  toastEl.className = `toast show ${theme}`;
  toastTimer = setTimeout(hideToast, 3000);
  if (result !== 'draw') launchConfetti();
}

// ---------- Display helpers ----------
function showTurn() {
  statusEl.textContent = `Player ${current}’s turn`;
  statusEl.className = `status ${current.toLowerCase()}`;
}

function showScores() {
  $('score-x').textContent = scores.X;
  $('score-o').textContent = scores.O;
  $('score-draw').textContent = scores.draw;
}

function hideToast() {
  clearTimeout(toastTimer);
  toastEl.classList.remove('show');
}

// ---------- Confetti celebration ----------
function stopConfetti() {
  cancelAnimationFrame(frame);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function launchConfetti() {
  if (reducedMotion) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colours = ['#22e4ff', '#ff4fd8', '#ffd54a', '#4dffb0', '#a76bff'];
  const pieces = Array.from({ length: 140 }, (_, i) => ({
    x: canvas.width / 2,
    y: canvas.height * 0.45,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 13 - 3,
    size: Math.random() * 7 + 5,
    colour: colours[i % colours.length],
  }));
  const start = performance.now();

  function draw(now) {
    if (now - start > 2800) return stopConfetti();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28; // gravity
      ctx.fillStyle = p.colour;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.6);
    });
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}

// ---------- Floating background shapes ----------
for (let i = 0; i < 18; i++) {
  const shape = document.createElement('span');
  shape.textContent = i % 2 ? 'O' : 'X';
  shape.style.cssText = `left:${Math.random() * 100}%;` +
    `color:var(--${i % 2 ? 'o' : 'x'});` +
    `font-size:${14 + Math.random() * 30}px;` +
    `animation-duration:${14 + Math.random() * 16}s;` +
    `animation-delay:-${Math.random() * 25}s`;
  $('particles').appendChild(shape);
}

// ---------- Events ----------
cells.forEach((cell, i) => cell.addEventListener('click', () => play(i)));

// Restart: replay this round with the same starting player
$('restart').addEventListener('click', startRound);

// New Game: next round, other player starts, scores are kept
$('new-game').addEventListener('click', () => {
  starter = starter === 'X' ? 'O' : 'X';
  startRound();
});

// Reset Score: zero the scores only, the board is left as it is
$('reset').addEventListener('click', () => {
  scores.X = scores.O = scores.draw = 0;
  showScores();
});

startRound();
