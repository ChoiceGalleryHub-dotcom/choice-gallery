"use strict";

const picker = document.getElementById("gamePicker");
const sudokuView = document.getElementById("sudokuView");
const ticView = document.getElementById("ticView");
const sudokuBoard = document.getElementById("sudokuBoard");
const sudokuStatus = document.getElementById("sudokuStatus");
const ticBoard = document.getElementById("ticBoard");
const ticStatus = document.getElementById("ticStatus");
document.getElementById("currentYear").textContent = new Date().getFullYear();

function showPicker() {
  picker.hidden = false;
  sudokuView.hidden = true;
  ticView.hidden = true;
  document.querySelector(".games-heading").scrollIntoView({ behavior: "smooth", block: "start" });
}

document.querySelectorAll("[data-open-game]").forEach(button => {
  button.addEventListener("click", () => {
    picker.hidden = true;
    sudokuView.hidden = button.dataset.openGame !== "sudoku";
    ticView.hidden = button.dataset.openGame !== "tic";
    if (button.dataset.openGame === "sudoku") drawSudoku();
    else drawTicBoard();
    (button.dataset.openGame === "sudoku" ? sudokuView : ticView)
      .scrollIntoView({ behavior: "smooth", block: "start" });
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

// This single, beginner-friendly puzzle uses a known complete solution.
const sudokuStart = [
  "530070000", "600195000", "098000060",
  "800060003", "400803001", "700020006",
  "060000280", "000419005", "000080079"
];
const sudokuSolution = [
  "534678912", "672195348", "198342567",
  "859761423", "426853791", "713924856",
  "961537284", "287419635", "345286179"
];
let sudokuValues = [];
let selectedCell = -1;

function resetSudoku() {
  sudokuValues = sudokuStart.join("").split("").map(Number);
  selectedCell = sudokuValues.findIndex(value => value === 0);
  sudokuStatus.textContent = "Select an empty square, then choose a number.";
  drawSudoku();
}
function drawSudoku() {
  sudokuBoard.replaceChildren();
  sudokuValues.forEach((value, index) => {
    const cell = document.createElement("button");
    const row = Math.floor(index / 9);
    const column = index % 9;
    cell.type = "button";
    cell.className = "sudoku-cell";
    cell.textContent = value || "";
    cell.setAttribute("aria-label", `Row ${row + 1}, column ${column + 1}, ${value ? "given " + value : "empty"}`);
    if (sudokuStart.join("")[index] !== "0") {
      cell.classList.add("given");
      cell.disabled = true;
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
    cell.addEventListener("click", () => {
      selectedCell = index;
      drawSudoku();
    });
    sudokuBoard.appendChild(cell);
  });
}
function enterSudokuNumber(value) {
  if (selectedCell < 0 || sudokuStart.join("")[selectedCell] !== "0") {
    sudokuStatus.textContent = "Select an empty square first.";
    return;
  }
  sudokuValues[selectedCell] = value;
  sudokuStatus.textContent = "Number entered. Keep going or check your puzzle.";
  drawSudoku();
}
const numberPad = document.getElementById("numberPad");
for (let value = 1; value <= 9; value += 1) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = value;
  button.setAttribute("aria-label", `Enter ${value}`);
  button.addEventListener("click", () => enterSudokuNumber(value));
  numberPad.appendChild(button);
}
document.getElementById("eraseNumber").addEventListener("click", () => {
  if (selectedCell >= 0 && sudokuStart.join("")[selectedCell] === "0") {
    sudokuValues[selectedCell] = 0;
    drawSudoku();
    sudokuStatus.textContent = "Square cleared.";
  }
});
document.getElementById("restartSudoku").addEventListener("click", resetSudoku);
document.getElementById("checkSudoku").addEventListener("click", () => {
  const mistakes = sudokuValues.some((value, index) =>
    value !== 0 && value !== Number(sudokuSolution[Math.floor(index / 9)][index % 9])
  );
  if (mistakes) {
    sudokuStatus.textContent = "Some numbers need another look. Try again.";
  } else if (sudokuValues.every(Boolean)) {
    sudokuStatus.textContent = "Puzzle complete. Nicely done!";
  } else {
    sudokuStatus.textContent = "So far, so good. There are still empty squares.";
  }
});
document.addEventListener("keydown", event => {
  if (sudokuView.hidden || selectedCell < 0) return;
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
  let bestScore = -Infinity;
  let choices = [];
  for (let index = 0; index < ticValues.length; index += 1) {
    if (ticValues[index]) continue;
    ticValues[index] = "O";
    const score = minimax(ticValues, false, 1);
    ticValues[index] = "";
    if (score > bestScore) {
      bestScore = score;
      choices = [index];
    } else if (score === bestScore) {
      choices.push(index);
    }
  }
  if (choices.length) ticValues[choices[Math.floor(Math.random() * choices.length)]] = "O";
  const result = winner(ticValues);
  if (result) return finishTicRound(result);
  if (ticValues.every(Boolean)) return finishTicRound("");
  ticTurn = "human";
  ticStatus.textContent = "Your turn. Choose a square to place X.";
  drawTicBoard();
}
function newTicRound() {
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
