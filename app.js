const pieces = {
  white: { king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙' },
  black: { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' }
};

const start = [
  ['black:rook','black:knight','black:bishop','black:queen','black:king','black:bishop','black:knight','black:rook'],
  Array(8).fill('black:pawn'),
  ...Array.from({ length: 4 }, () => Array(8).fill(null)),
  Array(8).fill('white:pawn'),
  ['white:rook','white:knight','white:bishop','white:queen','white:king','white:bishop','white:knight','white:rook']
];

const boardEl = document.querySelector('#board');
const turnLabel = document.querySelector('#turnLabel');
const message = document.querySelector('#message');
const blackStatus = document.querySelector('#blackStatus');
let board = structuredClone(start);
let turn = 'white';
let selected = null;
let legalMoves = [];
let flipped = false;
let history = [];

function pieceAt([r, c]) { return board[r]?.[c] ?? null; }
function parse(piece) { const [color, type] = piece.split(':'); return { color, type }; }
function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
function sameSquare(a, b) { return a && b && a[0] === b[0] && a[1] === b[1]; }
function hasMove(r, c) { return legalMoves.some(move => sameSquare(move, [r, c])); }

function rayMoves(from, directions) {
  const [r, c] = from;
  const own = parse(pieceAt(from)).color;
  const moves = [];
  for (const [dr, dc] of directions) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const target = pieceAt([nr, nc]);
      if (!target) moves.push([nr, nc]);
      else {
        if (parse(target).color !== own) moves.push([nr, nc]);
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  return moves;
}

function movesFor(from) {
  const piece = pieceAt(from);
  if (!piece) return [];
  const { color, type } = parse(piece);
  const [r, c] = from;
  const forward = color === 'white' ? -1 : 1;
  const moves = [];
  const addIfOpen = (nr, nc) => inBounds(nr, nc) && !pieceAt([nr, nc]) && moves.push([nr, nc]);
  const addIfEnemy = (nr, nc) => inBounds(nr, nc) && pieceAt([nr, nc]) && parse(pieceAt([nr, nc])).color !== color && moves.push([nr, nc]);

  if (type === 'pawn') {
    addIfOpen(r + forward, c);
    const home = color === 'white' ? 6 : 1;
    if (r === home && !pieceAt([r + forward, c])) addIfOpen(r + forward * 2, c);
    addIfEnemy(r + forward, c - 1);
    addIfEnemy(r + forward, c + 1);
  }
  if (type === 'rook') return rayMoves(from, [[1,0],[-1,0],[0,1],[0,-1]]);
  if (type === 'bishop') return rayMoves(from, [[1,1],[1,-1],[-1,1],[-1,-1]]);
  if (type === 'queen') return rayMoves(from, [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]);
  if (type === 'knight') {
    [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].forEach(([dr, dc]) => {
      const target = pieceAt([r + dr, c + dc]);
      if (inBounds(r + dr, c + dc) && (!target || parse(target).color !== color)) moves.push([r + dr, c + dc]);
    });
  }
  if (type === 'king') {
    [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dr, dc]) => {
      const target = pieceAt([r + dr, c + dc]);
      if (inBounds(r + dr, c + dc) && (!target || parse(target).color !== color)) moves.push([r + dr, c + dc]);
    });
  }
  return moves;
}

function render() {
  boardEl.innerHTML = '';
  const ranks = [...Array(8).keys()];
  const files = [...Array(8).keys()];
  if (flipped) { ranks.reverse(); files.reverse(); }

  for (const r of ranks) {
    for (const c of files) {
      const square = document.createElement('button');
      square.className = `square ${(r + c) % 2 ? 'dark' : 'light'}`;
      square.type = 'button';
      square.setAttribute('role', 'gridcell');
      square.setAttribute('aria-label', `${String.fromCharCode(97 + c)}${8 - r}`);
      const piece = pieceAt([r, c]);
      if (piece) {
        const { color, type } = parse(piece);
        square.textContent = pieces[color][type];
      }
      if (sameSquare(selected, [r, c])) square.classList.add('selected');
      if (hasMove(r, c)) square.classList.add(piece ? 'capture' : 'legal');
      square.addEventListener('click', () => choose(r, c));
      boardEl.append(square);
    }
  }
  turnLabel.textContent = `${capitalize(turn)} to move`;
  blackStatus.textContent = `${capitalize(turn)} to move`;
}

function choose(r, c) {
  const piece = pieceAt([r, c]);
  if (selected && hasMove(r, c)) return move(selected, [r, c]);
  if (piece && parse(piece).color === turn) {
    selected = [r, c];
    legalMoves = movesFor(selected);
    message.textContent = `${capitalize(parse(piece).type)} selected.`;
  } else {
    selected = null;
    legalMoves = [];
    message.textContent = piece ? `That is ${parse(piece).color}'s piece.` : 'Choose one of your pieces first.';
  }
  render();
}

function move(from, to) {
  history.push({ board: structuredClone(board), turn });
  const moving = pieceAt(from);
  const captured = pieceAt(to);
  board[to[0]][to[1]] = moving.endsWith(':pawn') && (to[0] === 0 || to[0] === 7) ? `${turn}:queen` : moving;
  board[from[0]][from[1]] = null;
  turn = turn === 'white' ? 'black' : 'white';
  selected = null;
  legalMoves = [];
  message.textContent = captured ? 'Captured! Pass the turn across the table.' : 'Move made. Pass the turn across the table.';
  render();
}

function capitalize(word) { return word[0].toUpperCase() + word.slice(1); }
function flip() { flipped = !flipped; render(); }

document.querySelector('#flipBoard').addEventListener('click', flip);
document.querySelector('#flipBoardTop').addEventListener('click', flip);
document.querySelector('#reset').addEventListener('click', () => {
  board = structuredClone(start); turn = 'white'; selected = null; legalMoves = []; history = [];
  message.textContent = 'New game ready. White starts.'; render();
});
document.querySelector('#undo').addEventListener('click', () => {
  const last = history.pop();
  if (!last) return;
  board = last.board; turn = last.turn; selected = null; legalMoves = [];
  message.textContent = 'Last move undone.'; render();
});

render();
