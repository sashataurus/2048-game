const GRID_SIZE = 4;
const EMPTY_CELL = 0;

let grid = [];
let score = 0;
let bestScore = 0;
let gameOver = false;
let gameWon = false;
let previousState = null;

const gridContainer = document.getElementById('grid-container');
const scoreElement = document.getElementById('score');
const bestScoreElement = document.getElementById('best-score');
const gameOverContainer = document.getElementById('game-over-container');
const playerNameInput = document.getElementById('player-name');
const saveScoreBtn = document.getElementById('save-score-btn');
const restartBtn = document.getElementById('restart-btn');
const newGameBtn = document.getElementById('new-game-btn');
const undoBtn = document.getElementById('undo-btn');
const leaderboardBtn = document.getElementById('leaderboard-btn');
const leaderboardContainer = document.getElementById('leaderboard-container');
const leaderboardBody = document.getElementById('leaderboard-body');
const mobileControls = document.querySelector('.mobile-controls');

const tileColors = {
    2: '#ffeef8',
    4: '#ffd6ef',
    8: '#ffb3dd',
    16: '#ff8fcf',
    32: '#ff6bbf',
    64: '#ff48b0',
    128: '#ff2fa6',
    256: '#ff1f99',
    512: '#ff138c',
    1024: '#ff077f',
    2048: '#ff006f'
};

const textColors = {
    2: '#6b3b47',
    4: '#6b3b47',
    8: '#ffffff',
    16: '#ffffff',
    32: '#ffffff',
    64: '#ffffff',
    128: '#ffffff',
    256: '#ffffff',
    512: '#ffffff',
    1024: '#ffffff',
    2048: '#ffffff'
};

function initGame() {
    createGrid();
    loadGameState();
    setupEventListeners();
    updateDisplay();
    
    mobileControls.style.display = 'none';
    leaderboardContainer.style.display = 'none';
}

function createGrid() {
    while (gridContainer.firstChild) {
        gridContainer.removeChild(gridContainer.firstChild);
    }
    
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        gridContainer.appendChild(cell);
    }
    
    grid = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(EMPTY_CELL));
}

function setupEventListeners() {
    document.addEventListener('keydown', handleKeyPress);
    
    newGameBtn.addEventListener('click', startNewGame);
    undoBtn.addEventListener('click', undoMove);
    leaderboardBtn.addEventListener('click', toggleLeaderboard);
    saveScoreBtn.addEventListener('click', saveScore);
    restartBtn.addEventListener('click', startNewGame);
    
    document.querySelector('.up-btn').addEventListener('click', () => move('up'));
    document.querySelector('.down-btn').addEventListener('click', () => move('down'));
    document.querySelector('.left-btn').addEventListener('click', () => move('left'));
    document.querySelector('.right-btn').addEventListener('click', () => move('right'));
    
    let touchStartX, touchStartY;
    
    gridContainer.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        e.preventDefault();
    }, {passive: false});
    
    gridContainer.addEventListener('touchmove', (e) => {
        e.preventDefault();
    }, {passive: false});
    
    gridContainer.addEventListener('touchend', (e) => {
        if (!touchStartX || !touchStartY) return;
        
        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        
        const dx = touchEndX - touchStartX;
        const dy = touchEndY - touchStartY;
        
        if (Math.abs(dx) > Math.abs(dy)) {
            if (Math.abs(dx) > 30) {
                move(dx > 0 ? 'right' : 'left');
            }
        } else {
            if (Math.abs(dy) > 30) {
                move(dy > 0 ? 'down' : 'up');
            }
        }
        
        touchStartX = null;
        touchStartY = null;
    }, {passive: false});
}

function handleKeyPress(event) {
    if (gameOver) return;
    
    switch(event.key) {
        case 'ArrowUp':
            move('up');
            break;
        case 'ArrowDown':
            move('down');
            break;
        case 'ArrowLeft':
            move('left');
            break;
        case 'ArrowRight':
            move('right');
            break;
    }
}

function move(direction) {
    if (gameOver) return;
    
    saveState();
    
    let moved = false;
    
    switch(direction) {
        case 'up':
            moved = moveUp();
            break;
        case 'down':
            moved = moveDown();
            break;
        case 'left':
            moved = moveLeft();
            break;
        case 'right':
            moved = moveRight();
            break;
    }
    
    if (moved) {
        addRandomTile();
        updateDisplay();
        checkGameStatus();
        saveGameState();
    }
}

function addMergeAnimation(row, col, value) {
    const gridRect = gridContainer.getBoundingClientRect();
    const containerPadding = 10;
    const availableWidth = gridRect.width - (containerPadding * 2);
    const gap = 10;
    const cellSize = (availableWidth - (gap * (GRID_SIZE - 1))) / GRID_SIZE;
    
    const mergeEffect = document.createElement('div');
    mergeEffect.className = 'tile merge-effect';
    mergeEffect.textContent = value;
    mergeEffect.style.backgroundColor = tileColors[value] || '#3c3a32';
    mergeEffect.style.color = textColors[value] || '#f9f6f2';
    mergeEffect.style.width = `${cellSize}px`;
    mergeEffect.style.height = `${cellSize}px`;
    mergeEffect.style.left = `${containerPadding + col * (cellSize + gap)}px`;
    mergeEffect.style.top = `${containerPadding + row * (cellSize + gap)}px`;
    mergeEffect.style.zIndex = '3'; 
    
    gridContainer.appendChild(mergeEffect);
    
    setTimeout(() => {
        mergeEffect.remove();
    }, 300);
}

function moveUp() {
    let moved = false;
    
    for (let col = 0; col < GRID_SIZE; col++) {
        for (let row = 1; row < GRID_SIZE; row++) {
            if (grid[row][col] !== EMPTY_CELL) {
                let currentRow = row;
                
                while (currentRow > 0 && grid[currentRow - 1][col] === EMPTY_CELL) {
                    grid[currentRow - 1][col] = grid[currentRow][col];
                    grid[currentRow][col] = EMPTY_CELL;
                    currentRow--;
                    moved = true;
                }
                
                if (currentRow > 0 && grid[currentRow - 1][col] === grid[currentRow][col]) {
                    const mergedValue = grid[currentRow][col] * 2;
                    grid[currentRow - 1][col] = mergedValue;
                    grid[currentRow][col] = EMPTY_CELL;
                    score += mergedValue;
                    moved = true;
                    
                    setTimeout(() => {
                        addMergeAnimation(currentRow - 1, col, mergedValue);
                    }, 150);
                }
            }
        }
    }
    
    return moved;
}

function moveDown() {
    let moved = false;
    
    for (let col = 0; col < GRID_SIZE; col++) {
        for (let row = GRID_SIZE - 2; row >= 0; row--) {
            if (grid[row][col] !== EMPTY_CELL) {
                let currentRow = row;
                
                while (currentRow < GRID_SIZE - 1 && grid[currentRow + 1][col] === EMPTY_CELL) {
                    grid[currentRow + 1][col] = grid[currentRow][col];
                    grid[currentRow][col] = EMPTY_CELL;
                    currentRow++;
                    moved = true;
                }
                
                if (currentRow < GRID_SIZE - 1 && grid[currentRow + 1][col] === grid[currentRow][col]) {
                    const mergedValue = grid[currentRow][col] * 2;
                    grid[currentRow + 1][col] = mergedValue;
                    grid[currentRow][col] = EMPTY_CELL;
                    score += mergedValue;
                    moved = true;
                    
                    setTimeout(() => {
                        addMergeAnimation(currentRow + 1, col, mergedValue);
                    }, 150);
                }
            }
        }
    }
    
    return moved;
}

function moveLeft() {
    let moved = false;
    
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 1; col < GRID_SIZE; col++) {
            if (grid[row][col] !== EMPTY_CELL) {
                let currentCol = col;
                
                while (currentCol > 0 && grid[row][currentCol - 1] === EMPTY_CELL) {
                    grid[row][currentCol - 1] = grid[row][currentCol];
                    grid[row][currentCol] = EMPTY_CELL;
                    currentCol--;
                    moved = true;
                }
                
                if (currentCol > 0 && grid[row][currentCol - 1] === grid[row][currentCol]) {
                    const mergedValue = grid[row][currentCol] * 2;
                    grid[row][currentCol - 1] = mergedValue;
                    grid[row][currentCol] = EMPTY_CELL;
                    score += mergedValue;
                    moved = true;
                    
                    setTimeout(() => {
                        addMergeAnimation(row, currentCol - 1, mergedValue);
                    }, 150);
                }
            }
        }
    }
    
    return moved;
}

function moveRight() {
    let moved = false;
    
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = GRID_SIZE - 2; col >= 0; col--) {
            if (grid[row][col] !== EMPTY_CELL) {
                let currentCol = col;
                
                while (currentCol < GRID_SIZE - 1 && grid[row][currentCol + 1] === EMPTY_CELL) {
                    grid[row][currentCol + 1] = grid[row][currentCol];
                    grid[row][currentCol] = EMPTY_CELL;
                    currentCol++;
                    moved = true;
                }
                
                if (currentCol < GRID_SIZE - 1 && grid[row][currentCol + 1] === grid[row][currentCol]) {
                    const mergedValue = grid[row][currentCol] * 2;
                    grid[row][currentCol + 1] = mergedValue;
                    grid[row][currentCol] = EMPTY_CELL;
                    score += mergedValue;
                    moved = true;
                    
                    setTimeout(() => {
                        addMergeAnimation(row, currentCol + 1, mergedValue);
                    }, 150);
                }
            }
        }
    }
    
    return moved;
}

function addRandomTile() {
    const emptyCells = [];
    
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            if (grid[row][col] === EMPTY_CELL) {
                emptyCells.push({ row, col });
            }
        }
    }
    
    if (emptyCells.length > 0) {
        const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        grid[randomCell.row][randomCell.col] = Math.random() < 0.9 ? 2 : 4;

        updateDisplay();
    }
}

function updateDisplay() {
    updateTiles();
    updateScores();
    updateMobileControls();
}

function updateTiles() {
    const previousGrid = previousState && previousState.grid ? previousState.grid : null;
    
    const existingTiles = document.querySelectorAll('.tile');
    existingTiles.forEach(tile => tile.remove());
    
    const gridRect = gridContainer.getBoundingClientRect();
    const containerPadding = 10;
    const availableWidth = gridRect.width - (containerPadding * 2);
    const gap = 10;
    const cellSize = (availableWidth - (gap * (GRID_SIZE - 1))) / GRID_SIZE;
    
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            const value = grid[row][col];
            if (value !== EMPTY_CELL) {
                const tile = document.createElement('div');
                tile.className = 'tile';
                tile.textContent = value;
                tile.style.backgroundColor = tileColors[value] || '#3c3a32';
                tile.style.color = textColors[value] || '#f9f6f2';
                
                const finalLeft = `${containerPadding + col * (cellSize + gap)}px`;
                const finalTop = `${containerPadding + row * (cellSize + gap)}px`;
                
                tile.style.width = `${cellSize}px`;
                tile.style.height = `${cellSize}px`;
                tile.style.left = finalLeft;
                tile.style.top = finalTop;
                
                const wasEmptyBefore = previousGrid ? previousGrid[row][col] === EMPTY_CELL : true;
                if (previousGrid && wasEmptyBefore) {
                    tile.style.transform = 'scale(0)';
                    setTimeout(() => {
                        tile.style.transform = 'scale(1)';
                    }, 10);
                }
                
                if (value > 1000) {
                    tile.style.fontSize = '25px';
                } else if (value > 100) {
                    tile.style.fontSize = '30px';
                }
                
                gridContainer.appendChild(tile);
            }
        }
    }
}

function updateScores() {
    scoreElement.textContent = score;
    
    if (score > bestScore) {
        bestScore = score;
        bestScoreElement.textContent = bestScore;
        saveBestScore(); 
    }
}

function updateMobileControls() {
    if (gameOver || leaderboardContainer.style.display === 'block') {
        mobileControls.style.display = 'none';
    } else {
        mobileControls.style.display = window.innerWidth <= 520 ? 'grid' : 'none';
    }
}

function checkGameStatus() {
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            if (grid[row][col] === 2048) {
                gameWon = true;
                showGameOver(true);
                return;
            }
        }
    }
    
    if (!canMove()) {
        gameOver = true;
        showGameOver(false);
    }
}

function canMove() {
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            if (grid[row][col] === EMPTY_CELL) {
                return true;
            }
        }
    }
    
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            const current = grid[row][col];
            
            if (col < GRID_SIZE - 1 && grid[row][col + 1] === current) {
                return true;
            }
            
            if (row < GRID_SIZE - 1 && grid[row + 1][col] === current) {
                return true;
            }
        }
    }
    
    return false;
}

function showGameOver(isWin) {
    const message = document.querySelector('.game-over-message');
    message.textContent = isWin ? 'You Win!' : 'Game Over!';
    gameOverContainer.style.display = 'flex';
    playerNameInput.style.display = 'block';
    saveScoreBtn.style.display = 'block';
    gameOverContainer.style.zIndex = '5';
}

function startNewGame() {
    grid = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(EMPTY_CELL));
    score = 0;
    gameOver = false;
    gameWon = false;
    previousState = null;
    
    addRandomTile();
    addRandomTile();
    
    gameOverContainer.style.display = 'none';
    leaderboardContainer.style.display = 'none';
    updateDisplay();
    saveGameState();
}

function saveState() {
    previousState = {
        grid: grid.map(row => [...row]),
        score: score
    };
}

function undoMove() {
    if (previousState && !gameOver) {
        grid = previousState.grid.map(row => [...row]);
        score = previousState.score;
        previousState = null;
        updateDisplay();
        saveGameState();
    }
}

function saveScore() {
    const playerName = playerNameInput.value.trim() || 'Anonymous';
    
    if (playerName) {
        const leaderboard = getLeaderboard();
        const newEntry = {
            name: playerName,
            score: score,
            date: new Date().toLocaleDateString()
        };
        
        leaderboard.push(newEntry);
        leaderboard.sort((a, b) => b.score - a.score);
        leaderboard.splice(10); 
        
        localStorage.setItem('2048-leaderboard', JSON.stringify(leaderboard));
        
        playerNameInput.style.display = 'none';
        saveScoreBtn.style.display = 'none';
        document.querySelector('.game-over-message').textContent = 'Score Saved!';
        
        updateLeaderboard();
    }
}

function getLeaderboard() {
    const stored = localStorage.getItem('2048-leaderboard');
    return stored ? JSON.parse(stored) : [];
}

function updateLeaderboard() {
    const leaderboard = getLeaderboard();
    
    while (leaderboardBody.firstChild) {
        leaderboardBody.removeChild(leaderboardBody.firstChild);
    }
    
    leaderboard.forEach((entry, index) => {
        const row = document.createElement('tr');
        
        const rankCell = document.createElement('td');
        rankCell.textContent = index + 1;
        
        const nameCell = document.createElement('td');
        nameCell.textContent = entry.name;
        
        const scoreCell = document.createElement('td');
        scoreCell.textContent = entry.score;
        
        const dateCell = document.createElement('td');
        dateCell.textContent = entry.date;
        
        row.appendChild(rankCell);
        row.appendChild(nameCell);
        row.appendChild(scoreCell);
        row.appendChild(dateCell);
        
        leaderboardBody.appendChild(row);
    });
}

function toggleLeaderboard() {
    if (leaderboardContainer.style.display === 'block') {
        leaderboardContainer.style.display = 'none';
        updateMobileControls();
    } else {
        updateLeaderboard();
        leaderboardContainer.style.display = 'block';
        mobileControls.style.display = 'none';
    }
}

function saveGameState() {
    const gameState = {
        grid: grid,
        score: score,
        bestScore: bestScore
    };
    localStorage.setItem('2048-game-state', JSON.stringify(gameState));
}

function loadGameState() {
    const storedState = localStorage.getItem('2048-game-state');
    const storedBestScore = localStorage.getItem('2048-best-score');
    
    if (storedBestScore) {
        bestScore = parseInt(storedBestScore);
        bestScoreElement.textContent = bestScore;
    }
    
    if (storedState) {
        const gameState = JSON.parse(storedState);
        grid = gameState.grid;
        score = gameState.score;
        
        if (gameState.bestScore) {
            bestScore = gameState.bestScore;
            bestScoreElement.textContent = bestScore;
        }
        
        let isEmpty = true;
        for (let row = 0; row < GRID_SIZE; row++) {
            for (let col = 0; col < GRID_SIZE; col++) {
                if (grid[row][col] !== EMPTY_CELL) {
                    isEmpty = false;
                    break;
                }
            }
            if (!isEmpty) break;
        }
        
        if (isEmpty) {
            addRandomTile();
            addRandomTile();
        }
    } else {
        addRandomTile();
        addRandomTile();
    }
    
    updateDisplay();
}

function saveBestScore() {
    localStorage.setItem('2048-best-score', bestScore.toString());
}

document.addEventListener('DOMContentLoaded', initGame);

window.addEventListener('resize', updateDisplay);

window.addEventListener('beforeunload', saveBestScore);