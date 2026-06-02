// ===== 贪吃蛇游戏 =====

// roundRect polyfill（兼容旧浏览器）
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (typeof r === "number") r = [r, r, r, r];
    const [tl, tr, br, bl] = r;
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
    return this;
  };
}

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startBtn = document.getElementById("startBtn");
const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");

// ---------- 常量 ----------
const GRID = 20; // 格子大小（像素）
const COLS = canvas.width / GRID;
const ROWS = canvas.height / GRID;

// ---------- 游戏状态 ----------
let snake, direction, nextDirection, food, score, highScore, gameLoop, isRunning, speed;

highScore = parseInt(localStorage.getItem("snakeHighScore")) || 0;
highScoreEl.textContent = highScore;

// ===== 初始化 =====
function init() {
  const midX = Math.floor(COLS / 2);
  const midY = Math.floor(ROWS / 2);
  snake = [
    { x: midX, y: midY },
    { x: midX - 1, y: midY },
    { x: midX - 2, y: midY },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = 0;
  spawnFood();
}

// ===== 生成食物 =====
function spawnFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some((s) => s.x === pos.x && s.y === pos.y));
  food = pos;
}

// ===== 主循环 =====
function tick() {
  direction = nextDirection;

  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  // 碰墙或碰自身 → 游戏结束
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS ||
      snake.some((s) => s.x === head.x && s.y === head.y)) {
    gameOver();
    return;
  }

  snake.unshift(head);

  // 吃到食物
  if (head.x === food.x && head.y === food.y) {
    score++;
    scoreEl.textContent = score;
    if (score > highScore) {
      highScore = score;
      highScoreEl.textContent = highScore;
      localStorage.setItem("snakeHighScore", highScore);
    }
    spawnFood();
  } else {
    snake.pop();
  }

  draw();
}

// ===== 绘制 =====
function draw() {
  // 背景
  ctx.fillStyle = "#16213e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 网格线（淡）
  ctx.strokeStyle = "rgba(255,255,255,0.03)";
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * GRID, 0);
    ctx.lineTo(x * GRID, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * GRID);
    ctx.lineTo(canvas.width, y * GRID);
    ctx.stroke();
  }

  // 食物
  drawCell(food.x, food.y, "#ef4444", "🍎");

  // 蛇身
  snake.forEach((seg, i) => {
    const ratio = 1 - i / snake.length;
    const g = Math.round(180 + 75 * ratio);
    const color = i === 0 ? "#4ade80" : `rgb(30, ${g}, 80)`;
    drawCell(seg.x, seg.y, color);
  });
}

function drawCell(x, y, color, emoji) {
  const px = x * GRID;
  const py = y * GRID;
  if (emoji) {
    ctx.font = `${GRID - 2}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(emoji, px + GRID / 2, py + GRID / 2 + 1);
  } else {
    ctx.fillStyle = color;
    const pad = 1;
    ctx.beginPath();
    ctx.roundRect(px + pad, py + pad, GRID - pad * 2, GRID - pad * 2, 4);
    ctx.fill();
  }
}

// ===== 游戏结束 =====
function gameOver() {
  isRunning = false;
  clearInterval(gameLoop);
  overlayTitle.textContent = "游戏结束";
  overlayText.textContent = `得分：${score}　按空格键重新开始`;
  startBtn.textContent = "再来一局";
  overlay.classList.remove("hidden");
}

// ===== 开始 / 暂停 =====
function startGame() {
  init();
  overlay.classList.add("hidden");
  isRunning = true;
  clearInterval(gameLoop);
  gameLoop = setInterval(tick, speed);
}

function togglePause() {
  if (!isRunning) return;
  clearInterval(gameLoop);
  isRunning = false;
  overlayTitle.textContent = "暂停";
  overlayText.textContent = "按空格键继续";
  startBtn.textContent = "继续";
  overlay.classList.remove("hidden");
}

function resumeGame() {
  overlay.classList.add("hidden");
  isRunning = true;
  gameLoop = setInterval(tick, speed);
}

// ===== 键盘控制 =====
document.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();

  // 方向键
  const dirMap = {
    arrowup: { x: 0, y: -1 }, w: { x: 0, y: -1 },
    arrowdown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
    arrowleft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 }, d: { x: 1, y: 0 },
  };

  if (dirMap[key]) {
    e.preventDefault();
    const nd = dirMap[key];
    // 不允许 180° 掉头
    if (nd.x !== -direction.x || nd.y !== -direction.y) {
      nextDirection = nd;
    }
    return;
  }

  // 空格键
  if (key === " " || e.code === "Space") {
    e.preventDefault();
    if (!overlay.classList.contains("hidden")) {
      // 遮罩可见 → 开始或恢复
      if (overlayTitle.textContent === "贪吃蛇" || overlayTitle.textContent === "游戏结束") {
        startGame();
      } else {
        resumeGame();
      }
    } else {
      togglePause();
    }
  }
});

// 按钮点击
startBtn.addEventListener("click", () => {
  if (overlayTitle.textContent === "暂停") {
    resumeGame();
  } else {
    startGame();
  }
});

// 画布点击 → 暂停 / 继续
canvas.addEventListener("click", () => {
  if (isRunning) {
    togglePause();
  } else if (overlay.classList.contains("hidden")) {
    resumeGame();
  }
});

// ===== 移动端方向键 =====
document.querySelectorAll(".d-btn").forEach((btn) => {
  btn.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const map = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    };
    const nd = map[btn.dataset.dir];
    if (nd && (nd.x !== -direction.x || nd.y !== -direction.y)) {
      nextDirection = nd;
    }
  });
});

// ===== 速度选择 =====
speed = 120;
document.querySelectorAll(".speed-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".speed-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    speed = parseInt(btn.dataset.speed);
    if (isRunning) {
      clearInterval(gameLoop);
      gameLoop = setInterval(tick, speed);
    }
  });
});

// ===== 初始绘制 =====
init();
draw();
