"use strict";

const picker = document.getElementById("gamePicker");
const sudokuView = document.getElementById("sudokuView");
const ticView = document.getElementById("ticView");
const countView = document.getElementById("countView");
const addView = document.getElementById("addView");
const orderView = document.getElementById("orderView");
const shapesView = document.getElementById("shapesView");
const gameViews = { sudoku: sudokuView, tic: ticView, count: countView, add: addView, order: orderView, shapes: shapesView };
const sudokuBoard = document.getElementById("sudokuBoard");
const sudokuStatus = document.getElementById("sudokuStatus");
const sudokuTime = document.getElementById("sudokuTime");
const sudokuWinBanner = document.getElementById("sudokuWinBanner");
const sudokuWinTime = document.getElementById("sudokuWinTime");
const gamePlayerHost = document.getElementById("gamePlayerHost");
const gamePlayerPanel = document.getElementById("gamePlayerPanel");
const gameWinEntry = document.getElementById("gameWinEntry");
let pendingGameKey = "";
let gameWinRecorded = false;
const GAME_LABELS = { sudoku: "Sudoku", tic: "Tic-Tac-Toe", count: "Count the Critters", add: "Fruit Basket Add-Up", order: "Number Hop", shapes: "Shape Safari", nonogram: "Nonograms", minesweeper: "Minesweeper", "2048": "2048", wordguess: "Word Guess", connections: "Connections", crossword: "Mini Crossword", wordtiles: "Word Tiles", klondike: "Klondike Solitaire", spider: "Spider Solitaire", mahjong: "Mahjong Pairs", uno: "UNO" };
const sudokuPlayerInput = document.getElementById("sudokuPlayerName");
const saveSudokuPlayerButton = document.getElementById("saveSudokuPlayer");
const savedSudokuPlayers = document.getElementById("sudokuSavedPlayers");
const sudokuPlayerStatus = document.getElementById("sudokuPlayerStatus");
const sudokuLeaderboard = document.getElementById("sudokuLeaderboard");
const sudokuLeaderboardEmpty = document.getElementById("sudokuLeaderboardEmpty");
const saveSudokuWinButton = document.getElementById("saveSudokuWin");
const sudokuWinRecordStatus = document.getElementById("sudokuWinRecordStatus");
const sudokuWinHeadline = document.getElementById("sudokuWinBanner").querySelector("h3");
const difficultyButtons = document.querySelectorAll("[data-sudoku-difficulty]");
const numberPad = document.getElementById("numberPad");
const numberTracker = document.getElementById("numberTracker");
const ticBoard = document.getElementById("ticBoard");
const ticStatus = document.getElementById("ticStatus");
document.getElementById("currentYear").textContent = new Date().getFullYear();

function showPicker() {
  pauseSudokuTimer();
  gamePlayerHost.append(gamePlayerPanel);
  gamePlayerPanel.hidden = true;
  picker.hidden = false;
  Object.values(gameViews).forEach(view => { view.hidden = true; });
  document.querySelector(".games-heading").scrollIntoView({ behavior: "smooth", block: "start" });
}

document.querySelectorAll("[data-open-game]").forEach(button => {
  button.addEventListener("click", () => {
    const game = button.dataset.openGame;
    const view = gameViews[game];
    if (!view) return;
    gamePlayerPanel.hidden = false;
    view.querySelector(".game-toolbar").after(gamePlayerPanel);
    picker.hidden = true;
    Object.entries(gameViews).forEach(([name, gameView]) => {
      gameView.hidden = name !== game;
    });
    if (game === "sudoku") {
      drawSudoku();
      resumeSudokuTimer();
    } else {
      pauseSudokuTimer();
      if (game === "tic") drawTicBoard();
      else if (game === "count") newCountingRound();
      else if (game === "add") newFruitRound();
      else if (game === "order") newNumberHopRound();
      else if (game === "shapes") newShapeRound();
    }
    view.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});
document.querySelectorAll("[data-back]").forEach(button => button.addEventListener("click", showPicker));

const themeToggle = document.getElementById("themeToggle");
if (localStorage.getItem("choice-gallery-theme") === "dark") {
  document.body.classList.add("dark");
  themeToggle.textContent = "☀️";
}
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  localStorage.setItem("choice-gallery-theme", dark ? "dark" : "light");
  themeToggle.textContent = dark ? "☀️" : "🌙";
});
const menuButton = document.getElementById("menuButton");
const mobileMenu = document.getElementById("mobileMenu");
menuButton.addEventListener("click", () => {
  const open = mobileMenu.classList.toggle("open");
  menuButton.textContent = open ? "✕" : "☰";
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});

const sudokuPuzzles = {
  "easy": {
    "puzzle": [
      "560008329",
      "040052000",
      "032900054",
      "806035092",
      "053000008",
      "400187630",
      "687523900",
      "004070580",
      "300814000"
    ],
    "solution": [
      "561748329",
      "948352716",
      "732961854",
      "876435192",
      "153296478",
      "429187635",
      "687523941",
      "214679583",
      "395814267"
    ]
  },
  "medium": {
    "puzzle": [
      "009204600",
      "000315007",
      "700600320",
      "070026108",
      "190037400",
      "060400900",
      "500800049",
      "930002501",
      "000000206"
    ],
    "solution": [
      "389274615",
      "624315897",
      "751698324",
      "473926158",
      "198537462",
      "265481973",
      "512863749",
      "936742581",
      "847159236"
    ]
  },
  "hard": {
    "puzzle": [
      "720300600",
      "800410007",
      "530002100",
      "000050280",
      "070000005",
      "005800700",
      "602090800",
      "040008910",
      "100060000"
    ],
    "solution": [
      "721389654",
      "896415327",
      "534672198",
      "463957281",
      "978231465",
      "215846739",
      "652194873",
      "347528916",
      "189763542"
    ]
  }
};
let sudokuStart = [];
let sudokuSolution = [];
let sudokuValues = [];
let selectedCell = -1;
let activeDigit = 0;
let currentDifficulty = "easy";
let sudokuElapsedMs = 0;
let sudokuTimerStartedAt = null;
let sudokuTimerInterval = null;
let sudokuWon = false;
let sudokuWinWavePending = false;
let sudokuFinalTimeMs = 0;
let sudokuWinRecorded = false;
let activeSudokuPlayerName = "";
const SUDOKU_SAVED_PLAYERS_KEY = "choice-gallery-sudoku-saved-players";
const SUDOKU_ACTIVE_PLAYER_KEY = "choice-gallery-sudoku-active-player";
const SUDOKU_LEADERBOARD_KEY = "choice-gallery-sudoku-leaderboard";

function normalizeSudokuName(value) {
  return String(value || "").replace(/[^a-z]/gi, "").slice(0, 5).toUpperCase();
}
function readSudokuStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}
function getSavedSudokuNames() {
  const names = readSudokuStorage(SUDOKU_SAVED_PLAYERS_KEY, []);
  return Array.isArray(names) ? [...new Set(names.map(normalizeSudokuName).filter(Boolean))] : [];
}
function getSudokuWins() {
  const wins = readSudokuStorage(SUDOKU_LEADERBOARD_KEY, []);
  return Array.isArray(wins) ? wins.filter(entry => entry && normalizeSudokuName(entry.name))
    .map(entry => ({ name: normalizeSudokuName(entry.name), game: GAME_LABELS[entry.game] ? entry.game : "sudoku", wins: Math.max(0, Number(entry.wins) || 0), bestTimeMs: Math.max(0, Number(entry.bestTimeMs) || 0) })) : [];
}
function renderSudokuPlayers() {
  const names = getSavedSudokuNames();
  savedSudokuPlayers.replaceChildren(new Option("Choose a saved name", ""));
  names.forEach(name => savedSudokuPlayers.add(new Option(name, name)));
  savedSudokuPlayers.value = names.includes(activeSudokuPlayerName) ? activeSudokuPlayerName : "";
  sudokuPlayerInput.value = activeSudokuPlayerName;
  renderSudokuLeaderboard();
  updateSudokuWinButton();
}
function renderSudokuLeaderboard() {
  const wins = getSudokuWins().sort((a, b) => a.game.localeCompare(b.game) || b.wins - a.wins || a.bestTimeMs - b.bestTimeMs || a.name.localeCompare(b.name));
  sudokuLeaderboard.replaceChildren();
  wins.slice(0, 30).forEach(entry => {
    const item = document.createElement("li");
    const best = entry.bestTimeMs ? " · best " + formatDuration(entry.bestTimeMs) : "";
    item.textContent = entry.name + " — " + (GAME_LABELS[entry.game] || GAME_LABELS.sudoku) + ": " + entry.wins + (entry.wins === 1 ? " win" : " wins") + best;
    sudokuLeaderboard.appendChild(item);
  });
  sudokuLeaderboardEmpty.hidden = wins.length > 0;
}
function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
function updateSudokuWinButton() {
  if (!saveSudokuWinButton) return;
  const name = normalizeSudokuName(sudokuPlayerInput.value);
  const isSaved = name && getSavedSudokuNames().includes(name) && name === activeSudokuPlayerName;
  saveSudokuWinButton.disabled = !pendingGameKey || !isSaved || gameWinRecorded;
}
function saveSudokuPlayerName() {
  const name = normalizeSudokuName(sudokuPlayerInput.value);
  if (!name) {
    sudokuPlayerStatus.textContent = "Enter 1–5 letters for your nickname.";
    sudokuPlayerInput.focus();
    return;
  }
  const names = getSavedSudokuNames();
  if (!names.includes(name)) names.push(name);
  localStorage.setItem(SUDOKU_SAVED_PLAYERS_KEY, JSON.stringify(names));
  localStorage.setItem(SUDOKU_ACTIVE_PLAYER_KEY, name);
  activeSudokuPlayerName = name;
  renderSudokuPlayers();
  sudokuPlayerStatus.textContent = `Saved ${name}. Choose it again whenever you play.`;
  if (sudokuWon) sudokuWinHeadline.textContent = `You did it, ${name}!`;
  if (pendingGameKey) sudokuWinRecordStatus.textContent = "Add this " + GAME_LABELS[pendingGameKey] + " win to " + name + "'s saved scores.";
}
function selectSudokuPlayer() {
  activeSudokuPlayerName = savedSudokuPlayers.value;
  if (activeSudokuPlayerName) {
    localStorage.setItem(SUDOKU_ACTIVE_PLAYER_KEY, activeSudokuPlayerName);
    sudokuPlayerInput.value = activeSudokuPlayerName;
    sudokuPlayerStatus.textContent = `Welcome back, ${activeSudokuPlayerName}!`;
  } else {
    localStorage.removeItem(SUDOKU_ACTIVE_PLAYER_KEY);
    sudokuPlayerInput.value = "";
  }
  if (sudokuWon && activeSudokuPlayerName) sudokuWinHeadline.textContent = `You did it, ${activeSudokuPlayerName}!`;
  if (pendingGameKey) sudokuWinRecordStatus.textContent = "Add this " + GAME_LABELS[pendingGameKey] + " win to " + activeSudokuPlayerName + "'s saved scores.";
  updateSudokuWinButton();
}
function clearPendingGameWin() {
  pendingGameKey = "";
  gameWinRecorded = false;
  gameWinEntry.hidden = true;
  updateSudokuWinButton();
}
function prepareGameWin(gameKey) {
  pendingGameKey = gameKey;
  gameWinRecorded = false;
  gameWinEntry.hidden = false;
  sudokuWinRecordStatus.textContent = activeSudokuPlayerName
    ? "Add this " + GAME_LABELS[gameKey] + " win to " + activeSudokuPlayerName + "'s saved scores."
    : "Save or choose a nickname above, then add this win.";
  updateSudokuWinButton();
}
function saveSudokuWin() {
  updateSudokuWinButton();
  if (saveSudokuWinButton.disabled) return;
  const wins = getSudokuWins();
  const entry = wins.find(item => item.name === activeSudokuPlayerName && item.game === pendingGameKey);
  if (entry) {
    entry.wins += 1;
    if (pendingGameKey === "sudoku" && (!entry.bestTimeMs || sudokuFinalTimeMs < entry.bestTimeMs)) entry.bestTimeMs = sudokuFinalTimeMs;
  } else {
    wins.push({ name: activeSudokuPlayerName, game: pendingGameKey, wins: 1, bestTimeMs: pendingGameKey === "sudoku" ? sudokuFinalTimeMs : 0 });
  }
  localStorage.setItem(SUDOKU_LEADERBOARD_KEY, JSON.stringify(wins));
  gameWinRecorded = true;
  if (pendingGameKey === "sudoku") sudokuWinRecorded = true;
  renderSudokuLeaderboard();
  updateSudokuWinButton();
  sudokuWinRecordStatus.textContent = "Win saved for " + activeSudokuPlayerName + " in " + GAME_LABELS[pendingGameKey] + ". Great job!";
}
function getSudokuElapsedMs() {
  return sudokuElapsedMs + (sudokuTimerStartedAt === null
    ? 0
    : performance.now() - sudokuTimerStartedAt);
}

function formatSudokuTime() {
  const totalSeconds = Math.floor(getSudokuElapsedMs() / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? [hours, minutes, seconds].map(part => String(part).padStart(2, "0")).join(":")
    : [minutes, seconds].map(part => String(part).padStart(2, "0")).join(":");
}

function updateSudokuClock() {
  sudokuTime.textContent = formatSudokuTime();
}

function pauseSudokuTimer() {
  if (sudokuTimerStartedAt !== null) {
    sudokuElapsedMs += performance.now() - sudokuTimerStartedAt;
    sudokuTimerStartedAt = null;
  }
  if (sudokuTimerInterval !== null) {
    window.clearInterval(sudokuTimerInterval);
    sudokuTimerInterval = null;
  }
  updateSudokuClock();
}

function resumeSudokuTimer() {
  if (sudokuView.hidden || sudokuWon || sudokuTimerStartedAt !== null) return;
  sudokuTimerStartedAt = performance.now();
  updateSudokuClock();
  sudokuTimerInterval = window.setInterval(updateSudokuClock, 1000);
}

function resetSudokuTimer() {
  if (sudokuTimerInterval !== null) window.clearInterval(sudokuTimerInterval);
  sudokuElapsedMs = 0;
  sudokuTimerStartedAt = null;
  sudokuTimerInterval = null;
  sudokuWon = false;
  sudokuWinWavePending = false;
  sudokuFinalTimeMs = 0;
  sudokuWinRecorded = false;
  sudokuWinBanner.hidden = true;
  sudokuWinTime.textContent = "00:00";
  document.getElementById("eraseNumber").disabled = false;
  document.getElementById("checkSudoku").disabled = false;
  updateSudokuClock();
  updateSudokuWinButton();
}

function sudokuIsSolved() {
  return sudokuValues.length === 81 && sudokuValues.every((value, index) =>
    value === Number(sudokuSolution[Math.floor(index / 9)][index % 9])
  );
}

function finishSudoku() {
  if (sudokuWon) return;
  clearPendingGameWin();
  sudokuWon = true;
  pauseSudokuTimer();
  const finishTime = formatSudokuTime();
  sudokuFinalTimeMs = sudokuElapsedMs;
  sudokuWinRecorded = false;
  sudokuWinTime.textContent = finishTime;
  sudokuWinHeadline.textContent = activeSudokuPlayerName ? `You did it, ${activeSudokuPlayerName}!` : "Sudoku superstar!";
  sudokuWinRecordStatus.textContent = activeSudokuPlayerName ? "Add this win to your name when you’re ready." : "Save or choose a nickname above to record your win.";
  sudokuWinBanner.hidden = false;
  prepareGameWin("sudoku");
  sudokuStatus.textContent = `Puzzle complete in ${finishTime}. You're a Sudoku superstar!`;
  sudokuWinWavePending = true;
  document.getElementById("eraseNumber").disabled = true;
  document.getElementById("checkSudoku").disabled = true;
  updateSudokuWinButton();
  drawSudoku();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseSudokuTimer();
  else if (!sudokuView.hidden) resumeSudokuTimer();
});

function updateActiveDigitButtons() {
  numberTracker.querySelectorAll("button").forEach(button => {
    button.setAttribute("aria-pressed", String(Number(button.textContent) === activeDigit));
  });
}

saveSudokuPlayerButton.addEventListener("click", saveSudokuPlayerName);
savedSudokuPlayers.addEventListener("change", selectSudokuPlayer);
sudokuPlayerInput.addEventListener("input", () => {
  const name = normalizeSudokuName(sudokuPlayerInput.value);
  if (sudokuPlayerInput.value !== name) sudokuPlayerInput.value = name;
  updateSudokuWinButton();
});
saveSudokuWinButton.addEventListener("click", saveSudokuWin);
activeSudokuPlayerName = normalizeSudokuName(localStorage.getItem(SUDOKU_ACTIVE_PLAYER_KEY));
if (!getSavedSudokuNames().includes(activeSudokuPlayerName)) activeSudokuPlayerName = "";
renderSudokuPlayers();

function resetSudoku() {
  clearPendingGameWin();
  resetSudokuTimer();
  sudokuWinHeadline.textContent = "Sudoku superstar!";
  sudokuWinRecordStatus.textContent = "Save or choose a nickname above to record your win.";
  const puzzle = sudokuPuzzles[currentDifficulty];
  sudokuStart = puzzle.puzzle;
  sudokuSolution = puzzle.solution;
  sudokuValues = sudokuStart.join("").split("").map(Number);
  selectedCell = sudokuValues.findIndex(value => value === 0);
  activeDigit = 0;
  updateActiveDigitButtons();
  sudokuStatus.textContent = `New ${currentDifficulty} puzzle. Select a square or tap a number to highlight its track.`;
  drawSudoku();
  if (!sudokuView.hidden) resumeSudokuTimer();
}
function drawSudoku() {
  const startingDigits = sudokuStart.join("");
  const playWinWave = sudokuWinWavePending;
  sudokuBoard.replaceChildren();
  sudokuValues.forEach((value, index) => {
    const cell = document.createElement("button");
    const row = Math.floor(index / 9);
    const column = index % 9;
    cell.type = "button";
    cell.className = "sudoku-cell";
    cell.disabled = sudokuWon;
    if (playWinWave) {
      const diagonal = Math.floor(index / 9) + (index % 9);
      cell.classList.add("win-wave");
      cell.style.setProperty("--win-delay", `${diagonal * 45}ms`);
    }
    cell.textContent = value || "";
    cell.setAttribute("aria-label", `Row ${row + 1}, column ${column + 1}, ${value ? (startingDigits[index] !== "0" ? "given " : "entered ") + value : "empty"}`);
    if (startingDigits[index] !== "0") {
      cell.classList.add("given");
    }
    if (selectedCell === index) cell.classList.add("selected");
    if (selectedCell >= 0) {
      const selectedRow = Math.floor(selectedCell / 9);
      const selectedColumn = selectedCell % 9;
      if (row === selectedRow || column === selectedColumn ||
          (Math.floor(row / 3) === Math.floor(selectedRow / 3) &&
           Math.floor(column / 3) === Math.floor(selectedColumn / 3))) {
        cell.classList.add("related");
      }
      if (value && value === sudokuValues[selectedCell]) cell.classList.add("same-number");
    }
    if (activeDigit && value === activeDigit) cell.classList.add("digit-match");
    if (!sudokuWon) cell.addEventListener("click", () => {
      selectedCell = index;
      if (value) {
        activeDigit = value;
        updateActiveDigitButtons();
        sudokuStatus.textContent = `Showing every ${value} and this square's row, column and box.`;
      }
      drawSudoku();
    });
    sudokuBoard.appendChild(cell);
  });
  if (playWinWave) sudokuWinWavePending = false;
  numberPad.querySelectorAll("button").forEach(button => {
    const digit = Number(button.textContent);
    const complete = sudokuValues.filter(value => value === digit).length === 9;
    button.classList.toggle("number-complete", complete);
    button.disabled = sudokuWon;
    button.setAttribute("aria-label", complete
      ? `Number ${digit} complete`
      : `Enter ${digit} in the selected square`);
    button.title = complete ? `All nine ${digit}s are filled` : `Enter ${digit}`;
  });
}
function findDigitConflict(index, value) {
  const row = Math.floor(index / 9);
  const column = index % 9;
  for (let position = 0; position < 9; position += 1) {
    if (position !== column && sudokuValues[row * 9 + position] === value) return "row";
    if (position !== row && sudokuValues[position * 9 + column] === value) return "column";
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxColumn = Math.floor(column / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r += 1) {
    for (let c = boxColumn; c < boxColumn + 3; c += 1) {
      const otherIndex = r * 9 + c;
      if (otherIndex !== index && sudokuValues[otherIndex] === value) return "3 × 3 box";
    }
  }
  return "";
}
function enterSudokuNumber(value) {
  if (sudokuWon) return;
  const startingDigits = sudokuStart.join("");
  activeDigit = value;
  updateActiveDigitButtons();

  if (selectedCell < 0 || startingDigits[selectedCell] !== "0") {
    sudokuStatus.textContent = `Showing every ${value}. Select an empty square to enter it.`;
    drawSudoku();
    return;
  }
  const conflict = findDigitConflict(selectedCell, value);
  if (conflict) {
    activeDigit = value;
    sudokuStatus.textContent = `There is already a ${value} in this ${conflict}. Choose a different number or square.`;
    drawSudoku();
    updateActiveDigitButtons();
    return;
  }
  sudokuValues[selectedCell] = value;
  activeDigit = value;
  sudokuStatus.textContent = `Entered ${value}. Matching ${value}s are highlighted across the puzzle.`;
  drawSudoku();
  updateActiveDigitButtons();
  if (sudokuIsSolved()) finishSudoku();
}
for (let value = 1; value <= 9; value += 1) {
  const trackerButton = document.createElement("button");
  trackerButton.type = "button";
  trackerButton.textContent = value;
  trackerButton.setAttribute("aria-label", `Highlight every ${value}`);
  trackerButton.setAttribute("aria-pressed", "false");
  trackerButton.addEventListener("click", () => {
    activeDigit = activeDigit === value ? 0 : value;
    updateActiveDigitButtons();
    sudokuStatus.textContent = activeDigit
      ? `Showing every ${activeDigit} and the selected square's row, column and box.`
      : "Number highlighting cleared.";
    drawSudoku();
  });
  numberTracker.appendChild(trackerButton);

  const entryButton = document.createElement("button");
  entryButton.type = "button";
  entryButton.textContent = value;
  entryButton.setAttribute("aria-label", `Enter ${value} in the selected square`);
  entryButton.addEventListener("click", () => enterSudokuNumber(value));
  document.getElementById("numberPad").appendChild(entryButton);
}
difficultyButtons.forEach(button => {
  button.addEventListener("click", () => {
    currentDifficulty = button.dataset.sudokuDifficulty;
    difficultyButtons.forEach(option => {
      option.setAttribute("aria-pressed", String(option === button));
    });
    resetSudoku();
  });
});
document.getElementById("eraseNumber").addEventListener("click", () => {
  if (!sudokuWon && selectedCell >= 0 && sudokuStart.join("")[selectedCell] === "0") {
    sudokuValues[selectedCell] = 0;
    drawSudoku();
    sudokuStatus.textContent = "Square cleared.";
  }
});
document.getElementById("restartSudoku").addEventListener("click", resetSudoku);
document.getElementById("checkSudoku").addEventListener("click", () => {
  if (sudokuWon) return;
  if (sudokuIsSolved()) {
    finishSudoku();
    return;
  }
  const mistakes = sudokuValues.some((value, index) =>
    value !== 0 && value !== Number(sudokuSolution[Math.floor(index / 9)][index % 9])
  );
  if (mistakes) {
    sudokuStatus.textContent = "Some numbers need another look. Try again.";
  } else {
    sudokuStatus.textContent = "So far, so good. There are still empty squares.";
  }
});
document.addEventListener("keydown", event => {
  if (sudokuView.hidden || sudokuWon || selectedCell < 0) return;
  if (/^[1-9]$/.test(event.key)) enterSudokuNumber(Number(event.key));
  if (["Backspace", "Delete"].includes(event.key) &&
      sudokuStart.join("")[selectedCell] === "0") {
    sudokuValues[selectedCell] = 0;
    drawSudoku();
  }
});
resetSudoku();

// Tic-Tac-Toe: the visitor is X and the computer is O.
// Minimax chooses an optimal move, so the computer cannot be beaten.
let ticValues = Array(9).fill("");
let ticTurn = "human";
let ticFinished = false;
const ticScores = { human: 0, draw: 0, computer: 0 };
const winLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];
function winner(board) {
  for (const [a, b, c] of winLines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return "";
}
function drawTicBoard() {
  ticBoard.replaceChildren();
  ticValues.forEach((mark, index) => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "tic-cell";
    cell.textContent = mark;
    cell.setAttribute("aria-label", `Square ${index + 1}${mark ? ", " + mark : ", empty"}`);
    cell.disabled = Boolean(mark) || ticFinished || ticTurn !== "human";
    cell.addEventListener("click", () => playHuman(index));
    ticBoard.appendChild(cell);
  });
  document.getElementById("humanScore").textContent = ticScores.human;
  document.getElementById("drawScore").textContent = ticScores.draw;
  document.getElementById("computerScore").textContent = ticScores.computer;
}
function finishTicRound(mark) {
  ticFinished = true;
  if (mark === "X") {
    ticScores.human += 1;
    ticStatus.textContent = "You win this round!";
    prepareGameWin("tic");
  } else if (mark === "O") {
    ticScores.computer += 1;
    ticStatus.textContent = "The computer wins this round.";
  } else {
    ticScores.draw += 1;
    ticStatus.textContent = "It's a draw.";
  }
  drawTicBoard();
}
function playHuman(index) {
  if (ticFinished || ticTurn !== "human" || ticValues[index]) return;
  ticValues[index] = "X";
  const result = winner(ticValues);
  if (result) return finishTicRound(result);
  if (ticValues.every(Boolean)) return finishTicRound("");
  ticTurn = "computer";
  ticStatus.textContent = "Computer is thinking…";
  drawTicBoard();
  window.setTimeout(playComputer, 280);
}
function minimax(board, isComputer, depth = 0) {
  const result = winner(board);
  if (result === "O") return 10 - depth;
  if (result === "X") return depth - 10;
  if (board.every(Boolean)) return 0;
  const scores = [];
  for (let index = 0; index < board.length; index += 1) {
    if (board[index]) continue;
    board[index] = isComputer ? "O" : "X";
    scores.push(minimax(board, !isComputer, depth + 1));
    board[index] = "";
  }
  return isComputer ? Math.max(...scores) : Math.min(...scores);
}
function playComputer() {
  if (ticFinished) return;
  const available = ticValues.map((mark, index) => mark ? -1 : index).filter(index => index >= 0);
  const scored = available.map(index => {
    ticValues[index] = "O";
    const score = minimax(ticValues, false, 1);
    ticValues[index] = "";
    return { index, score };
  });
  const bestScore = Math.max(...scored.map(move => move.score));
  const strongest = scored.filter(move => move.score === bestScore).map(move => move.index);
  // Medium play: often chooses a strong move, but sometimes makes a mistake a player can use.
  const choices = Math.random() < 0.6 ? strongest : available;
  if (choices.length) ticValues[choices[Math.floor(Math.random() * choices.length)]] = "O";
  const result = winner(ticValues);
  if (result) return finishTicRound(result);
  if (ticValues.every(Boolean)) return finishTicRound("");
  ticTurn = "human";
  ticStatus.textContent = "Your turn. Choose a square to place X.";
  drawTicBoard();
}
function newTicRound() {
  clearPendingGameWin();
  ticValues = Array(9).fill("");
  ticTurn = "human";
  ticFinished = false;
  ticStatus.textContent = "Your turn. Choose a square to place X.";
  drawTicBoard();
}
document.getElementById("newTicRound").addEventListener("click", newTicRound);
document.getElementById("resetTicScore").addEventListener("click", () => {
  ticScores.human = 0;
  ticScores.draw = 0;
  ticScores.computer = 0;
  drawTicBoard();
});
newTicRound();

// Preschool games use visual prompts and numbers from 1 to 5.
function addNumberChoices(container, onChoose) {
  container.replaceChildren();
  for (let number = 1; number <= 5; number += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preschool-choice";
    button.textContent = number;
    button.setAttribute("aria-label", `Choose number ${number}`);
    button.addEventListener("click", () => onChoose(number, button));
    container.appendChild(button);
  }
}

function showNumberAnswer(container, selectedNumber, selectedButton, answer, status, message, nextButton, gameKey) {
  container.querySelectorAll("button").forEach(button => {
    const number = Number(button.textContent);
    button.disabled = true;
    if (number === answer) button.classList.add("preschool-correct");
  });
  if (selectedNumber !== answer) selectedButton.classList.add("preschool-try-again");
  status.textContent = selectedNumber === answer
    ? `That's right! ${message} ⭐`
    : `Good try! ${message} ⭐`;
  if (selectedNumber === answer && gameKey) prepareGameWin(gameKey);
  nextButton.disabled = false;
}

const countObjects = document.getElementById("countObjects");
const countChoices = document.getElementById("countChoices");
const countStatus = document.getElementById("countStatus");
const countNext = document.getElementById("countNext");
const countingAnimals = [
  { emoji: "🐻", name: "bears" },
  { emoji: "🐸", name: "frogs" },
  { emoji: "🐰", name: "bunnies" },
  { emoji: "🐥", name: "chicks" },
  { emoji: "🐙", name: "octopuses" }
];
let countingAnswer = 1;

function newCountingRound() {
  clearPendingGameWin();
  const animal = countingAnimals[Math.floor(Math.random() * countingAnimals.length)];
  countingAnswer = Math.floor(Math.random() * 5) + 1;
  document.getElementById("countPrompt").textContent = `How many ${animal.name} can you see?`;
  countObjects.replaceChildren();
  countObjects.setAttribute("aria-label", `${countingAnswer} ${animal.name}`);
  for (let index = 0; index < countingAnswer; index += 1) {
    const object = document.createElement("span");
    object.textContent = animal.emoji;
    object.setAttribute("aria-hidden", "true");
    countObjects.appendChild(object);
  }
  countStatus.textContent = "Count the animals, then tap a number.";
  countNext.disabled = true;
  addNumberChoices(countChoices, (number, button) => {
    showNumberAnswer(
      countChoices,
      number,
      button,
      countingAnswer,
      countStatus,
      `There are ${countingAnswer} ${animal.name}!`,
      countNext,
      "count"
    );
  });
}
countNext.addEventListener("click", newCountingRound);

const addObjects = document.getElementById("addObjects");
const addChoices = document.getElementById("addChoices");
const addStatus = document.getElementById("addStatus");
const addNext = document.getElementById("addNext");
const fruits = [
  { emoji: "🍎", name: "apples" },
  { emoji: "🍐", name: "pears" },
  { emoji: "🍊", name: "oranges" },
  { emoji: "🍓", name: "strawberries" }
];
let fruitAnswer = 2;

function fruitGroup(amount, fruit) {
  const group = document.createElement("span");
  group.className = "fruit-group";
  group.setAttribute("aria-hidden", "true");
  for (let index = 0; index < amount; index += 1) {
    const piece = document.createElement("span");
    piece.textContent = fruit.emoji;
    group.appendChild(piece);
  }
  return group;
}

function newFruitRound() {
  clearPendingGameWin();
  const fruit = fruits[Math.floor(Math.random() * fruits.length)];
  const first = Math.floor(Math.random() * 4) + 1;
  const second = Math.floor(Math.random() * (5 - first)) + 1;
  fruitAnswer = first + second;
  addObjects.replaceChildren();
  addObjects.setAttribute("aria-label", `${first} ${fruit.name} plus ${second} ${fruit.name}`);
  addObjects.append(fruitGroup(first, fruit));
  const plus = document.createElement("span");
  plus.className = "addition-sign";
  plus.textContent = "+";
  plus.setAttribute("aria-hidden", "true");
  addObjects.append(plus, fruitGroup(second, fruit));
  addStatus.textContent = "Count both groups. How many altogether?";
  addNext.disabled = true;
  addNumberChoices(addChoices, (number, button) => {
    showNumberAnswer(
      addChoices,
      number,
      button,
      fruitAnswer,
      addStatus,
      `${first} plus ${second} makes ${fruitAnswer}!`,
      addNext,
      "add"
    );
  });
}
addNext.addEventListener("click", newFruitRound);

const orderChoices = document.getElementById("orderChoices");
const orderStatus = document.getElementById("orderStatus");
const orderNext = document.getElementById("orderNext");
let numberHop = [];
let nextHop = 1;

function newNumberHopRound() {
  clearPendingGameWin();
  numberHop = [1, 2, 3, 4, 5];
  for (let index = numberHop.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [numberHop[index], numberHop[swapIndex]] = [numberHop[swapIndex], numberHop[index]];
  }
  nextHop = 1;
  orderStatus.textContent = "Help the butterfly: tap 1 first.";
  orderNext.disabled = true;
  orderChoices.replaceChildren();
  numberHop.forEach(number => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preschool-choice";
    button.textContent = number;
    button.setAttribute("aria-label", `Number ${number}`);
    button.addEventListener("click", () => {
      if (number !== nextHop) {
        orderStatus.textContent = `Almost! Find ${nextHop} next. You can do it!`;
        return;
      }
      button.disabled = true;
      button.classList.add("preschool-correct");
      nextHop += 1;
      if (nextHop > 5) {
        orderStatus.textContent = "Wonderful! You hopped through 1, 2, 3, 4 and 5! ⭐";
        prepareGameWin("order");
        orderNext.disabled = false;
      } else {
        orderStatus.textContent = `Great hop! Now find ${nextHop}.`;
      }
    });
    orderChoices.appendChild(button);
  });
}
orderNext.addEventListener("click", newNumberHopRound);

const shapeChoices = document.getElementById("shapeChoices");
const shapeStatus = document.getElementById("shapeStatus");
const shapePrompt = document.getElementById("shapePrompt");
const shapeTarget = document.getElementById("shapeTarget");
const shapeNext = document.getElementById("shapeNext");
const safariShapes = [
  { name: "circle", emoji: "🟠" },
  { name: "square", emoji: "🟦" },
  { name: "triangle", emoji: "🔺" },
  { name: "star", emoji: "⭐" }
];
let safariTarget;

function newShapeRound() {
  clearPendingGameWin();
  safariTarget = safariShapes[Math.floor(Math.random() * safariShapes.length)];
  shapePrompt.textContent = `Can you find the ${safariTarget.name}?`;
  shapeTarget.textContent = safariTarget.emoji;
  shapeStatus.textContent = "Tap the matching shape.";
  shapeNext.disabled = true;
  shapeChoices.replaceChildren();
  const choices = [...safariShapes];
  for (let index = choices.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [choices[index], choices[swapIndex]] = [choices[swapIndex], choices[index]];
  }
  choices.forEach(shape => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preschool-choice shape-choice";
    const icon = document.createElement("span");
    icon.className = "shape-choice-icon";
    icon.textContent = shape.emoji;
    icon.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = shape.name;
    button.append(icon, label);
    button.setAttribute("aria-label", shape.name);
    button.addEventListener("click", () => {
      shapeChoices.querySelectorAll("button").forEach(option => {
        option.disabled = true;
        if (option.getAttribute("aria-label") === safariTarget.name) {
          option.classList.add("preschool-correct");
        }
      });
      if (shape.name === safariTarget.name) {
        shapeStatus.textContent = `You found the ${safariTarget.name}! Great spotting! ⭐`;
        prepareGameWin("shapes");
      } else {
        button.classList.add("preschool-try-again");
        shapeStatus.textContent = `Good try! The ${safariTarget.name} is the ${safariTarget.name === "circle" ? "orange round one" : safariTarget.name === "square" ? "blue one" : safariTarget.name === "triangle" ? "red pointy one" : "sparkly one"}.`;
      }
      shapeNext.disabled = false;
    });
    shapeChoices.appendChild(button);
  });
}
shapeNext.addEventListener("click", newShapeRound);

