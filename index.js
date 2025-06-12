const canvas = document.getElementById("gameCanvas");
const gameOverScreen = document.getElementById("gameOverScreen");
const scoreText = document.getElementById("score");
const playAgainButton = document.getElementById("playAgainButton");
const devMenu = document.getElementById("devMenu");
const canDieCheckbox = document.getElementById("canDieBox");
const mainMenu = document.getElementById("mainMenu")
const easyDifficulty = document.getElementById("easyButton");
const normalDifficulty = document.getElementById("normalButton");
const hardDifficulty = document.getElementById("hardButton");
const playerSpeedInput = document.getElementById("playerSpeedInput");
const backgroundSpeedInput = document.getElementById("backgroundSpeedInput");
const jumpForceInput = document.getElementById("jumpForceInput");
const gravityInput = document.getElementById("gravityInput");
const playerSpeed = document.getElementById("playerSpeed");
const backgroundSpeed = document.getElementById("backgroundSpeed");
const jumpForce = document.getElementById("jumpForce");
const gravity = document.getElementById("gravity");
const closeBtn = document.getElementById("close");

const canvasFullscreen = true;
let screenWidth, screenHeight, ctx, lastUpdate;
const boundaries = [0, 0]
let running = false;
let hasGameStarted = false;
let devMenuShown = false;
let debugInfoShown = false;
let highScore = parseInt(localStorage.getItem("highScore")) || 0;

let backgroundScrollSpeed = 40;
let pipeSpeed = 50;
let pipeSpeedDifficultyMultiplier = 1;

canDieCheckbox.checked = true;

const birdSprite = new Image();
birdSprite.src = "sprites/bird-nobg.png";

const bgSprite = new Image();
bgSprite.src = "sprites/background.jpg";

screenWidth = window.innerWidth;
screenHeight = window.innerHeight;

let pipeSets = [];

const player = {
  x: screenWidth * 0.1,
  y: 350,
  width: 120,
  height: 120,
  spriteWidth: 150,
  spriteHeight: 150,
  center: {
    x: 0,
    y: 0
  },
  hitbox: {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  },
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
  rotation: 0,
  rotationSpeed: 1,
  canDie: true,
};

backgroundSpeedInput.value = backgroundScrollSpeed;
playerSpeedInput.value = pipeSpeed;
gravityInput.value = player.gravity;
jumpForceInput.value = player.jumpForce;

const background = [
  { x: 0 },
  { x: screenWidth }
]

function setFullscreen() {
  screenWidth = window.innerWidth;
  screenHeight = window.innerHeight;

  canvas.width = screenWidth;
  canvas.height = screenHeight;

  boundaries[0] = -60;
  boundaries[1] = screenHeight - player.height + 10;
}

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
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

function startGame(difficulty) {
  setDevProperties();
  
  backgroundScrollSpeed *= difficulty;
  pipeSpeed *= difficulty;

  running = true;
  hasGameStarted = true;

  toggleMainMenu();
}

function loop() {
  clearCanvas();
  drawBackground();

  let dt = tick();

  if (running && hasGameStarted) {
    devMenu.style.zIndex = -1;
    devMenuShown = false;
    updateBackground(dt);
    updatePlayer(dt);
    updatePipes(dt);
    gameOverScreen.style.zIndex = -1;
    playAgainButton.disabled = true;
  } else if (!running && !hasGameStarted) {
    gameOverScreen.style.zIndex = -1;
    playAgainButton.disabled = true;
  } else if (!running && hasGameStarted) {
    gameOverScreen.style.zIndex = 0;
    playAgainButton.disabled = false;
  }

  drawBackground();
  drawPipes();
  drawPlayer();
  drawScore();
  if (debugInfoShown) drawDevStuff();

  requestAnimationFrame(loop);
}

function drawScore() {
  ctx.fillStyle = "#000";
  ctx.font = "40px sans-serif";
  ctx.fillText(`Score: ${player.score}`, 25, 50);
  ctx.fillText(`High Score: ${player.highScore}`, 25, 100);
}

function drawDevStuff() {
  ctx.fillStyle = "#000";
  ctx.font = "40px sans-serif";
  ctx.fillText(`Y Velocity: ${Math.floor(player.velocity.y)}`, 25, 150);

  ctx.strokeStyle = "#ff0000";
  ctx.strokeRect(player.hitbox.x, player.hitbox.y, player.hitbox.width, player.hitbox.height);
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
  for (const set of pipeSets) {
    set.x -= pipeSpeed * dt;
    if (checkCollisionWithPipeSet(set) && player.canDie) running = false;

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

function getPlayerHitbox() {
  const hitboxWidth = player.width;
  const hitboxHeight = player.height;

  const hitboxX = player.center.x - hitboxWidth / 2;
  const hitboxY = player.center.y - hitboxHeight / 2;

  return {
    x: hitboxX,
    y: hitboxY,
    width: hitboxWidth,
    height: hitboxHeight
  }
}

function checkCollisionWithPipeSet(set) {
  const pipeX = set.x;
  const pipeWidth = set.pipes[0].width;

  player.hitbox = getPlayerHitbox();

  const playerRight = player.hitbox.x + player.hitbox.width;
  const playerBottom = player.hitbox.y + player.hitbox.height;

  const collidesHorizontally =
    player.x <= pipeX + pipeWidth && playerRight >= pipeX;

  if (!collidesHorizontally) return false;

  const topPipe = set.pipes[0];
  const bottomPipe = set.pipes[1];

  const hitsTopPipe = player.hitbox.y <= topPipe.height;
  const hitsBottomPipe = playerBottom >= screenHeight - bottomPipe.height;

  return hitsTopPipe || hitsBottomPipe;
}

function updatePlayer(dt) {
  input(dt);

  player.velocity.y += player.gravity * dt;
  player.y += player.velocity.y * dt;

  if ((player.y <= boundaries[0] || player.y >= boundaries[1]) && player.canDie) running = false;

  const maxDownRotation = Math.PI / 3; // 90deg
  const maxUpRotation = -Math.PI / 6; // -30deg
  const targetRotation = Math.max(maxUpRotation, Math.min(maxDownRotation, player.velocity.y * .02));

  player.rotation += (targetRotation - player.rotation) * player.rotationSpeed;
}

function drawPlayer() {
  ctx.save();

  player.center.x = player.x + player.width / 2;
  player.center.y = player.y + player.height / 2;

  ctx.translate(player.center.x, player.center.y)
  ctx.rotate(player.rotation)

  ctx.fillStyle = "#ff0000";

  const rotatedPlayerX = -player.width / 2;
  const rotatedPlayerY = -player.height / 2;

  ctx.drawImage(birdSprite, rotatedPlayerX, rotatedPlayerY, player.spriteWidth, player.spriteHeight);

  ctx.restore();
}

function updateBackground(dt) {
  if (background[0].x < -screenWidth) background[0].x = screenWidth;
  if (background[1].x < -screenWidth) background[1].x = screenWidth;

  background[0].x -= backgroundScrollSpeed * dt;
  background[1].x -= backgroundScrollSpeed * dt;
}

function drawBackground() {
  ctx.drawImage(bgSprite, background[0].x, 0, screenWidth, screenHeight);
  ctx.drawImage(bgSprite, background[1].x, 0, screenWidth, screenHeight);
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
  player.rotation = 0;
  player.score = 0;
  player.jumping = false;
  background[0].x = 0;
  background[1].x = screenWidth;
  running = false;
  hasGameStarted = false;

  toggleMainMenu();

  clearCanvas();

  pipeSets = [];
  generatePipes(screenWidth / 2.5);
}

function toggleMainMenu() {
  mainMenu.style.zIndex = mainMenu.style.zIndex >= 0 ? -1 : 0;
  easyDifficulty.disabled = !easyDifficulty.disabled;
  normalDifficulty.disabled = !normalDifficulty.disabled;
  hardDifficulty.disabled = !hardDifficulty.disabled;
}

function setDevProperties() {
  player.canDie = canDieCheckbox.checked;
  pipeSpeed = playerSpeedInput.value;
  backgroundScrollSpeed = backgroundSpeedInput.value;
  player.jumpForce = jumpForceInput.value;
  player.gravity = gravityInput.value;
}

window.onload = init;
window.onresize = setFullscreen;

window.onkeydown = (e) => {
  if (!player.keys.includes(e.code)) player.keys.push(e.code);
}
window.onkeyup = (e) => {
  player.keys = player.keys.filter((key) => key != e.code);
  if (e.code == "Insert" && !hasGameStarted) {
    if (!devMenuShown) {
      devMenu.style.zIndex = 0;
      devMenuShown = true;
    } else {
      devMenu.style.zIndex = -1;  
      devMenuShown = false;

      console.log(devMenu.style.zIndex, running, devMenuShown)
    }
  }
};
canvas.onclick = (e) => {
  if (!player.keys.includes("Space") && running) player.keys.push("Space");
}

playAgainButton.onclick = restart;

easyDifficulty.onclick = () => startGame(0.8);
normalDifficulty.onclick = () => startGame(1);
hardDifficulty.onclick = () => startGame(1.5);

playerSpeedInput.oninput = () => playerSpeed.innerText =  playerSpeedInput.value;
backgroundSpeedInput.oninput = () => backgroundSpeed.innerText = backgroundSpeedInput.value;
jumpForceInput.oninput = () => jumpForce.innerText =  jumpForceInput.value;
gravityInput.oninput = () => gravity.innerText = gravityInput.value;
closeBtn.onclick = () => setDevProperties();