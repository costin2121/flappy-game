const canvas = document.getElementById("gameCanvas");
const gameOverScreen = document.getElementById("gameOverScreen");
const scoreText = document.getElementById("score");
const playAgainButton = document.getElementById("playAgainButton");

const canvasFullscreen = true;
let screenWidth, screenHeight, ctx, lastUpdate, boundaries;
let running = true;
let highScore = parseInt(localStorage.getItem("highScore")) || 0;

screenWidth = window.innerWidth;
screenHeight = window.innerHeight;

let pipeSets = [];

const player = {
  x: screenWidth * 0.1,
  y: 350,
  width: 120,
  height: 120,
  velocity: {
    x: 0,
    y: 0,
  },
  jumping: false,
  jumpForce: 90,
  gravity: 22,
  keys: [],
  useGravity: true,
  score: 0,
  highScore: highScore,
};

function setFullscreen() {
  screenWidth = window.innerWidth;
  screenHeight = window.innerHeight;

  canvas.width = screenWidth;
  canvas.height = screenHeight;

  boundaries = [-60, screenHeight - player.height + 10];
}

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function isOnMobile() {
  return window.innerWidth <= 800 && window.innerHeight <= 600;
}

function tick() {
  let now = Date.now(0);
  let dt = now - lastUpdate;
  lastUpdate = now;

  return dt / 100;
}

function init() {
  setFullscreen();

  ctx = canvas.getContext("2d");
  lastUpdate = Date.now();

  generatePipes(screenWidth / 2.5);

  if (ctx) requestAnimationFrame(loop);
}

function loop() {
  clearCanvas();
  drawBackground();

  let dt = tick();

  if (running) {
    updatePlayer(dt);
    updatePipes(dt);
    gameOverScreen.style.zIndex = -1;
    playAgainButton.disabled = true;
  } else {
    gameOverScreen.style.zIndex = 0;
    playAgainButton.disabled = false;
  }

  drawPipes();
  drawPlayer();
  drawScore();

  requestAnimationFrame(loop);
}

function drawScore() {
  ctx.fillStyle = "#000";
  ctx.font = "40px sans-serif";
  ctx.fillText(`Score: ${player.score}`, 25, 50);
  ctx.fillText(`High Score: ${player.highScore}`, 25, 100);
}

function drawBackground() {
  ctx.fillStyle = "#44ccff";
  ctx.fillRect(0, 0, screenWidth, screenHeight);
}

function drawPipes() {
  ctx.fillStyle = "#00bb00";

  for (const set of pipeSets) {
    ctx.fillRect(set.x, 0, set.pipes[0].width, set.pipes[0].height);
    ctx.fillRect(
      set.x,
      screenHeight - set.pipes[1].height,
      set.pipes[1].width,
      set.pipes[1].height
    );
  }
}

function updatePipes(dt) {
  const pipeSpeed = 50;
  for (const set of pipeSets) {
    set.x -= pipeSpeed * dt;
    if (checkCollisionWithPipeSet(set)) running = false;

    if (player.x > set.x && set.canGiveScore) {
      player.score++;
      scoreText.innerText = player.score;
      if (player.score > player.highScore) {
        player.highScore = player.score;
        localStorage.setItem("highScore", player.highScore);
      }
      set.canGiveScore = false;
    }
  }
}

function generatePipes(x0) {
  let x = x0;
  for (let i = 0; i < 1000; i++) {
    let set = generatePipeSet(x);
    pipeSets.push(set);
    x += 500;
  }
}

function generatePipeSet(x) {
  const pipe1Height = Math.floor(Math.random() * (600 - 150 + 1) + 150);
  const pipe2Height = screenHeight - pipe1Height - player.height - 200;

  return {
    x,
    canGiveScore: true,
    pipes: [
      {
        width: 100,
        height: pipe1Height,
      },
      {
        width: 100,
        height: pipe2Height,
      },
    ],
  };
}

function checkCollisionWithPipeSet(set) {
  const pipeX = set.x;
  const pipeWidth = set.pipes[0].width;

  const playerRight = player.x + player.width;
  const playerBottom = player.y + player.height;

  const collidesHorizontally =
    player.x <= pipeX + pipeWidth && playerRight >= pipeX;

  if (!collidesHorizontally) return false;

  const topPipe = set.pipes[0];
  const bottomPipe = set.pipes[1];

  const hitsTopPipe = player.y <= topPipe.height;
  const hitsBottomPipe = playerBottom >= screenHeight - bottomPipe.height;

  return hitsTopPipe || hitsBottomPipe;
}

function updatePlayer(dt) {
  input(dt);

  player.velocity.y += player.gravity * dt;
  player.y += player.velocity.y * dt;

  if (player.y <= boundaries[0] || player.y >= boundaries[1]) running = false;
}

function drawPlayer() {
  ctx.fillStyle = "#ff0000";
  ctx.fillRect(player.x, player.y, player.width, player.height);
}

function input(dt) {
  if (player.keys.includes("Space") && !player.jumping) {
    player.jumping = true;
    player.velocity.y = -player.jumpForce;

    player.keys = player.keys.filter((key) => key != "Space");

    Promise.all([
      setTimeout(() => {
        player.jumping = false;
      }, 150),
    ]);
  }
}

function restart() {
  player.x = screenWidth * 0.1;
  player.y = 350;
  player.velocity.y = 0;
  player.score = 0;
  player.jumping = false;
  running = true;

  clearCanvas();

  pipeSets = [];
  generatePipes(screenWidth / 2.5);
}

window.onload = init;
window.onresize = setFullscreen;

if (isOnMobile()) {
    window.onclick = (e) => {
        player.keys.push("Space");
        setTimeout(() => {
            player.keys = [];
        }, 100)
    }
} else {
  window.onkeydown = (e) =>
    !player.keys.includes(e.code) && player.keys.push(e.code);
  window.onkeyup = (e) => {
    player.keys = player.keys.filter((key) => key != e.code);
  };
}

playAgainButton.onclick = restart;
