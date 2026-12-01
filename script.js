const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const SIZE = 40;
const COLORS = ["red", "green", "yellow", "blue"];
const colorData = {
  red: {
    hex: "#ef4444",
    start: 0,
    yard: [[2,2],[4,2],[2,4],[4,4]],
    lane: [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]]
  },
  green: {
    hex: "#22a447",
    start: 13,
    yard: [[10,2],[12,2],[10,4],[12,4]],
    lane: [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
  },
  yellow: {
    hex: "#facc15",
    start: 26,
    yard: [[10,10],[12,10],[10,12],[12,12]],
    lane: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]
  },
  blue: {
    hex: "#3b82f6",
    start: 39,
    yard: [[2,10],[4,10],[2,12],[4,12]],
    lane: [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]]
  }
};
// The 52 squares around the board.
const track = [
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],[6,0]
];
const safeSquares = [0, 8, 13, 21, 26, 34, 39, 47];
let players;
let currentPlayer;
let diceValue = null;
let hasRolled = false;
let finishedPlayers = [];
let tokenCenters = [];
function newGame() {
  players = COLORS.map(color => ({
    color,
    tokens: [-1, -1, -1, -1]
  }));
  currentPlayer = 0;
  diceValue = null;
  hasRolled = false;
  finishedPlayers = [];
  tokenCenters = [];
  document.getElementById("message").textContent =
    "Red starts! Roll the dice.";
  document.getElementById("dice").textContent = "🎲";
  document.getElementById("rollBtn").disabled = false;
  updateStatus();
  drawBoard();
}
function square(x, y, color, border = "#777") {
  ctx.fillStyle = color;
  ctx.fillRect(x * SIZE, y * SIZE, SIZE, SIZE);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.strokeRect(x * SIZE, y * SIZE, SIZE, SIZE);
}
function drawBase(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * SIZE, y * SIZE, SIZE * 6, SIZE * 6);
  ctx.fillStyle = "#fff";
  ctx.fillRect((x + 1) * SIZE, (y + 1) * SIZE,
               SIZE * 4, SIZE * 4);
  ctx.strokeStyle = "#555";
  ctx.lineWidth = 2;
  ctx.strokeRect((x + 1) * SIZE, (y + 1) * SIZE,
                 SIZE * 4, SIZE * 4);
}
function drawCenter() {
  const x = 6 * SIZE;
  const y = 6 * SIZE;
  const mid = 7.5 * SIZE;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 3 * SIZE, y);
  ctx.lineTo(mid, mid);
  ctx.closePath();
  ctx.fillStyle = colorData.red.hex;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 3 * SIZE, y);
  ctx.lineTo(x + 3 * SIZE, y + 3 * SIZE);
  ctx.lineTo(mid, mid);
  ctx.closePath();
  ctx.fillStyle = colorData.green.hex;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 3 * SIZE, y + 3 * SIZE);
  ctx.lineTo(x, y + 3 * SIZE);
  ctx.lineTo(mid, mid);
  ctx.closePath();
  ctx.fillStyle = colorData.yellow.hex;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + 3 * SIZE);
  ctx.lineTo(x, y);
  ctx.lineTo(mid, mid);
  ctx.closePath();
  ctx.fillStyle = colorData.blue.hex;
  ctx.fill();
  ctx.strokeStyle = "#333";
  ctx.strokeRect(x, y, SIZE * 3, SIZE * 3);
}
function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 600, 600);
  drawBase(0, 0, colorData.red.hex);
  drawBase(9, 0, colorData.green.hex);
  drawBase(9, 9, colorData.yellow.hex);
  drawBase(0, 9, colorData.blue.hex);
  // Track squares.
  track.forEach((pos, index) => {
    const [x, y] = pos;
    let fill = "#fff";
    if (safeSquares.includes(index)) {
      fill = "#ffe9a8";
    }
    for (const color of COLORS) {
      if (colorData[color].start === index) {
        fill = colorData[color].hex;
      }
    }
    square(x, y, fill);
  });
  // Home lanes.
  COLORS.forEach(color => {
    colorData[color].lane.forEach(([x, y]) => {
      square(x, y, colorData[color].hex);
    });
  });
  drawCenter();
  // Draw tokens in their yards or on the track.
  tokenCenters = [];
  players.forEach((player, playerIndex) => {
    player.tokens.forEach((progress, tokenIndex) => {
      let x;
      let y;
      if (progress === -1) {
        [x, y] = colorData[player.color].yard[tokenIndex];
      } else if (progress <= 51) {
        const trackIndex =
          (colorData[player.color].start + progress) % 52;
        [x, y] = track[trackIndex];
      } else if (progress <= 57) {
        [x, y] = colorData[player.color].lane[progress - 52];
      } else {
        // Finished tokens are shown in the centre.
        const offsets = [
          [-0.35, -0.35],
          [0.35, -0.35],
          [-0.35, 0.35],
          [0.35, 0.35]
        ];
        x = 7.5 + offsets[tokenIndex][0];
        y = 7.5 + offsets[tokenIndex][1];
      }
      const centerX = (x + 0.5) * SIZE;
      const centerY = (y + 0.5) * SIZE;
      // Small offsets keep tokens visible when sharing a square.
      const sameSquare = tokenCenters.filter(t =>
        Math.abs(t.x - centerX) < 3 &&
        Math.abs(t.y - centerY) < 3
      ).length;
      const drawX = centerX + (sameSquare % 2 ? 9 : -9);
      const drawY = centerY + (sameSquare > 1 ? 9 : -9);
      ctx.beginPath();
      ctx.arc(drawX, drawY, 12, 0, Math.PI * 2);
      ctx.fillStyle = colorData[player.color].hex;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      if (
        hasRolled &&
        playerIndex === currentPlayer &&
        isValidMove(progress)
      ) {
        ctx.beginPath();
        ctx.arc(drawX, drawY, 17, 0, Math.PI * 2);
        ctx.strokeStyle = "#222";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      tokenCenters.push({
        x: drawX,
        y: drawY,
        playerIndex,
        tokenIndex
      });
    });
  });
}
function isValidMove(progress) {
  if (progress === 58) return false;
  if (progress === -1) return diceValue === 6;
  return progress + diceValue <= 57;
}
function rollDice() {
  if (hasRolled || finishedPlayers.length === 4) return;
  diceValue = Math.floor(Math.random() * 6) + 1;
  hasRolled = true;
  document.getElementById("dice").textContent =
    ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][diceValue - 1];
  const player = players[currentPlayer];
  const valid = player.tokens.some(isValidMove);
  if (!valid) {
    document.getElementById("message").textContent =
      `No valid move for ${player.color}.`;
    setTimeout(() => {
      nextTurn(false);
    }, 900);
  } else {
    document.getElementById("message").textContent =
      `${player.color}: choose a highlighted token.`;
  }
  drawBoard();
}
function moveToken(tokenIndex) {
  const player = players[currentPlayer];
  const oldProgress = player.tokens[tokenIndex];
  if (!isValidMove(oldProgress)) return;
  let newProgress;
  if (oldProgress === -1) {
    newProgress = 0;
  } else {
    newProgress = oldProgress + diceValue;
  }
  player.tokens[tokenIndex] = newProgress;
  // Capture an opponent on a non-safe square.
  if (newProgress <= 51) {
    const landingIndex =
      (colorData[player.color].start + newProgress) % 52;
    if (!safeSquares.includes(landingIndex)) {
      players.forEach((opponent, opponentIndex) => {
        if (opponentIndex === currentPlayer) return;
        opponent.tokens.forEach((opponentProgress, i) => {
          if (opponentProgress < 0 || opponentProgress > 51) return;
          const opponentSquare =
            (colorData[opponent.color].start + opponentProgress) % 52;
          if (opponentSquare === landingIndex) {
            opponent.tokens[i] = -1;
            document.getElementById("message").textContent =
              `${player.color} captured a ${opponent.color} token!`;
          }
        });
      });
    }
  }
  // Check whether this player has finished.
  if (player.tokens.every(position => position === 58)) {
    // This check is updated below after the final move.
  }
  if (player.tokens.every(position => position === 57)) {
    player.tokens = player.tokens.map(() => 58);
    finishedPlayers.push(player.color);
    document.getElementById("message").textContent =
      `${player.color.toUpperCase()} finished in position ${finishedPlayers.length}!`;
  } else if (newProgress === 57) {
    document.getElementById("message").textContent =
      `${player.color} token reached home!`;
  }
  updateStatus();
  drawBoard();
  if (finishedPlayers.length === 4) {
    document.getElementById("message").textContent =
      "Game over! All players have finished.";
    document.getElementById("rollBtn").disabled = true;
    hasRolled = false;
    return;
  }
  nextTurn(diceValue === 6);
}
function nextTurn(extraTurn) {
  hasRolled = false;
  diceValue = null;
  if (!extraTurn) {
    let tries = 0;
    do {
      currentPlayer = (currentPlayer + 1) % 4;
      tries++;
    } while (
      finishedPlayers.includes(COLORS[currentPlayer]) &&
      tries < 4
    );
  }
  document.getElementById("dice").textContent = "🎲";
  document.getElementById("message").textContent = extraTurn
    ? `${players[currentPlayer].color} rolled a 6! Roll again.`
    : `${players[currentPlayer].color}'s turn.`;
  updateStatus();
  drawBoard();
}
function updateStatus() {
  const color = players[currentPlayer].color;
  document.getElementById("turn").textContent =
    `${color.toUpperCase()}'S TURN`;
  COLORS.forEach(name => {
    const player = players.find(p => p.color === name);
    const homeCount = player.tokens.filter(p => p === 58).length;
    document.getElementById(`${name}Score`).textContent =
      `${homeCount}/4`;
  });
}
canvas.addEventListener("click", event => {
  if (!hasRolled) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const clickX = (event.clientX - rect.left) * scaleX;
  const clickY = (event.clientY - rect.top) * scaleY;
  const selected = tokenCenters.find(token => {
    const distance = Math.hypot(
      token.x - clickX,
      token.y - clickY
    );
    return distance < 22 &&
      token.playerIndex === currentPlayer;
  });
  if (selected) {
    moveToken(selected.tokenIndex);
  }
});
document.getElementById("rollBtn").addEventListener("click", rollDice);
document.getElementById("restartBtn").addEventListener("click", newGame);
newGame();