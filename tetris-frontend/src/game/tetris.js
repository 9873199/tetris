import { ref } from 'vue'

export const GRID_WIDTH = 10
export const GRID_HEIGHT = 20
export const MAX_HEIGHT = 5

export const GAME_STATES = {
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAMEOVER: 'gameover'
}

export const SCORE_TABLE = {
  1: 100,
  2: 300,
  3: 600,
  4: 1000
}

export const PIECE_SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  Z: [[1, 1, 0], [0, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]]
}

export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L']

export function useTetrisGame() {
  const gameState = ref(GAME_STATES.READY)
  const score = ref(0)
  const level = ref(1)
  const linesCleared = ref(0)
  const playerNickname = ref('')

  const board = ref([])
  const currentPiece = ref(null)
  const nextPiece = ref(null)

  let gameLoop = null
  let dropInterval = 1000
  let lastDropTime = 0

  function createBoard() {
    const newBoard = []
    for (let y = 0; y < GRID_HEIGHT; y++) {
      newBoard[y] = []
      for (let x = 0; x < GRID_WIDTH; x++) {
        newBoard[y][x] = 0
      }
    }
    return newBoard
  }

  function createPiece(type) {
    const shape = JSON.parse(JSON.stringify(PIECE_SHAPES[type]))
    const width = shape[0].length
    const x = Math.floor((GRID_WIDTH - width) / 2)
    
    return {
      type,
      shape,
      x,
      y: GRID_HEIGHT - 1
    }
  }

  function getRandomPieceType() {
    return PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)]
  }

  function getRandomPiece() {
    return createPiece(getRandomPieceType())
  }

  function rotateMatrix(matrix) {
    const rows = matrix.length
    const cols = matrix[0].length
    const rotated = []
    
    for (let col = 0; col < cols; col++) {
      rotated[col] = []
      for (let row = rows - 1; row >= 0; row--) {
        rotated[col].push(matrix[row][col])
      }
    }
    
    return rotated
  }

  function isValidPosition(piece, boardToCheck) {
    if (!piece || !piece.shape) return false
    
    const shape = piece.shape
    
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col]) {
          const x = piece.x + col
          const y = piece.y - row
          
          if (x < 0 || x >= GRID_WIDTH || y < 0) {
            return false
          }
          
          if (y >= GRID_HEIGHT) {
            continue
          }
          
          if (boardToCheck[y] && boardToCheck[y][x] >= MAX_HEIGHT) {
            return false
          }
        }
      }
    }
    
    return true
  }

  function placePiece(piece, boardToUpdate) {
    if (!piece || !piece.shape) return boardToUpdate
    
    const shape = piece.shape
    
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col]) {
          const x = piece.x + col
          const y = piece.y - row
          
          if (y >= 0 && y < GRID_HEIGHT && x >= 0 && x < GRID_WIDTH) {
            boardToUpdate[y][x] = Math.min(MAX_HEIGHT, boardToUpdate[y][x] + 1)
          }
        }
      }
    }
    
    return boardToUpdate
  }

  function checkLinesToClear(boardToCheck) {
    const linesToClear = []
    
    for (let y = 0; y < GRID_HEIGHT; y++) {
      let allFilled = true
      
      for (let x = 0; x < GRID_WIDTH; x++) {
        if (boardToCheck[y][x] === 0) {
          allFilled = false
          break
        }
      }
      
      if (allFilled) {
        linesToClear.push(y)
      }
    }
    
    return linesToClear
  }

  function clearLines(boardToUpdate, linesToClear) {
    if (linesToClear.length === 0) {
      return 0
    }
    
    for (const y of linesToClear) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        if (boardToUpdate[y][x] > 0) {
          boardToUpdate[y][x]--
        }
      }
    }
    
    const needToRecheck = linesToClear.some(y => {
      return boardToUpdate[y].some(height => height > 0)
    })
    
    if (needToRecheck) {
      const newLinesToClear = checkLinesToClear(boardToUpdate)
      return linesToClear.length + clearLines(boardToUpdate, newLinesToClear)
    }
    
    return linesToClear.length
  }

  function updateScore(lines) {
    if (lines > 0 && lines <= 4) {
      score.value += SCORE_TABLE[lines]
      linesCleared.value += lines
      
      const newLevel = Math.floor(linesCleared.value / 10) + 1
      if (newLevel > level.value) {
        level.value = newLevel
        updateDropSpeed()
      }
    }
  }

  function updateDropSpeed() {
    dropInterval = Math.max(100, 1000 - (level.value - 1) * 100)
  }

  function moveLeft() {
    if (gameState.value !== GAME_STATES.PLAYING || !currentPiece.value) return
    
    const newPiece = {
      ...currentPiece.value,
      x: currentPiece.value.x - 1
    }
    
    if (isValidPosition(newPiece, board.value)) {
      currentPiece.value = newPiece
    }
  }

  function moveRight() {
    if (gameState.value !== GAME_STATES.PLAYING || !currentPiece.value) return
    
    const newPiece = {
      ...currentPiece.value,
      x: currentPiece.value.x + 1
    }
    
    if (isValidPosition(newPiece, board.value)) {
      currentPiece.value = newPiece
    }
  }

  function rotate() {
    if (gameState.value !== GAME_STATES.PLAYING || !currentPiece.value) return
    
    const newShape = rotateMatrix(currentPiece.value.shape)
    const newPiece = {
      ...currentPiece.value,
      shape: newShape
    }
    
    if (isValidPosition(newPiece, board.value)) {
      currentPiece.value = newPiece
    }
  }

  function softDrop() {
    if (gameState.value !== GAME_STATES.PLAYING || !currentPiece.value) return
    
    const newPiece = {
      ...currentPiece.value,
      y: currentPiece.value.y - 1
    }
    
    if (isValidPosition(newPiece, board.value)) {
      currentPiece.value = newPiece
      score.value += 1
    }
  }

  function hardDrop() {
    if (gameState.value !== GAME_STATES.PLAYING || !currentPiece.value) return
    
    let dropDistance = 0
    let newY = currentPiece.value.y
    
    while (true) {
      const testPiece = {
        ...currentPiece.value,
        y: newY - 1
      }
      
      if (isValidPosition(testPiece, board.value)) {
        newY = newY - 1
        dropDistance++
      } else {
        break
      }
    }
    
    currentPiece.value.y = newY
    score.value += dropDistance * 2
    
    lockPiece()
  }

  function lockPiece() {
    if (!currentPiece.value) return
    
    board.value = placePiece(currentPiece.value, board.value)
    
    const linesToClear = checkLinesToClear(board.value)
    const totalLinesCleared = clearLines(board.value, linesToClear)
    updateScore(totalLinesCleared)
    
    currentPiece.value = nextPiece.value
    nextPiece.value = getRandomPiece()
    
    if (!isValidPosition(currentPiece.value, board.value)) {
      gameOver()
    }
  }

  function drop() {
    if (!currentPiece.value) return
    
    const newPiece = {
      ...currentPiece.value,
      y: currentPiece.value.y - 1
    }
    
    if (isValidPosition(newPiece, board.value)) {
      currentPiece.value = newPiece
    } else {
      lockPiece()
    }
  }

  function gameLoopFunction(timestamp) {
    if (gameState.value !== GAME_STATES.PLAYING) {
      gameLoop = requestAnimationFrame(gameLoopFunction)
      return
    }
    
    if (timestamp - lastDropTime > dropInterval) {
      drop()
      lastDropTime = timestamp
    }
    
    gameLoop = requestAnimationFrame(gameLoopFunction)
  }

  function startNewGame() {
    board.value = createBoard()
    score.value = 0
    level.value = 1
    linesCleared.value = 0
    dropInterval = 1000
    
    currentPiece.value = getRandomPiece()
    nextPiece.value = getRandomPiece()
    
    gameState.value = GAME_STATES.PLAYING
    lastDropTime = performance.now()
    
    if (gameLoop) {
      cancelAnimationFrame(gameLoop)
    }
    gameLoop = requestAnimationFrame(gameLoopFunction)
  }

  function togglePause() {
    if (gameState.value === GAME_STATES.PLAYING) {
      gameState.value = GAME_STATES.PAUSED
    } else if (gameState.value === GAME_STATES.PAUSED) {
      gameState.value = GAME_STATES.PLAYING
      lastDropTime = performance.now()
    }
  }

  function gameOver() {
    gameState.value = GAME_STATES.GAMEOVER
    
    if (gameLoop) {
      cancelAnimationFrame(gameLoop)
      gameLoop = null
    }
  }

  function setNickname(nickname) {
    playerNickname.value = nickname
  }

  function handleKeyDown(event) {
    if (gameState.value !== GAME_STATES.PLAYING && gameState.value !== GAME_STATES.PAUSED) {
      return
    }
    
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        moveLeft()
        break
      case 'ArrowRight':
        event.preventDefault()
        moveRight()
        break
      case 'ArrowUp':
        event.preventDefault()
        rotate()
        break
      case 'ArrowDown':
        event.preventDefault()
        softDrop()
        break
      case ' ':
        event.preventDefault()
        hardDrop()
        break
      case 'p':
      case 'P':
        event.preventDefault()
        togglePause()
        break
    }
  }

  function initGame() {
    board.value = createBoard()
    window.addEventListener('keydown', handleKeyDown)
  }

  function cleanupGame() {
    if (gameLoop) {
      cancelAnimationFrame(gameLoop)
      gameLoop = null
    }
    window.removeEventListener('keydown', handleKeyDown)
  }

  const getBoard = () => board.value
  const getCurrentPiece = () => currentPiece.value
  const getNextPiece = () => nextPiece.value
  const getGameState = () => gameState.value
  
  return {
    gameState,
    score,
    level,
    linesCleared,
    playerNickname,
    board,
    currentPiece,
    nextPiece,
    getBoard,
    getCurrentPiece,
    getNextPiece,
    getGameState,
    startNewGame,
    togglePause,
    moveLeft,
    moveRight,
    rotate,
    softDrop,
    hardDrop,
    setNickname,
    initGame,
    cleanupGame
  }
}
