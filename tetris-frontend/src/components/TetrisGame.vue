<template>
  <div class="tetris-container">
    <div class="game-header">
      <h1 class="game-title">2.5D 立体俄罗斯方块</h1>
      <div class="game-status" v-if="gameState === 'paused'">游戏暂停</div>
      <div class="game-status game-over" v-if="gameState === 'gameover'">游戏结束</div>
    </div>

    <div class="game-wrapper">
      <div class="game-left">
        <div class="info-panel">
          <div class="info-item">
            <span class="info-label">分数</span>
            <span class="info-value">{{ score }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">等级</span>
            <span class="info-value">{{ level }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">消除行数</span>
            <span class="info-value">{{ linesCleared }}</span>
          </div>
        </div>

        <div class="next-piece-panel">
          <div class="panel-title">下一个</div>
          <canvas ref="nextCanvas" :width="nextCanvasWidth" :height="nextCanvasHeight"></canvas>
        </div>

        <div class="controls-panel">
          <div class="panel-title">操作说明</div>
          <div class="controls-list">
            <div class="control-item"><span class="key">← →</span> 左右移动</div>
            <div class="control-item"><span class="key">↑</span> 旋转</div>
            <div class="control-item"><span class="key">↓</span> 加速下落</div>
            <div class="control-item"><span class="key">空格</span> 快速落地</div>
            <div class="control-item"><span class="key">P</span> 暂停/继续</div>
          </div>
        </div>
      </div>

      <div class="game-main">
        <canvas 
          ref="gameCanvas" 
          :width="canvasWidth" 
          :height="canvasHeight"
          @click="handleCanvasClick"
          class="game-canvas"
        ></canvas>

        <div class="game-over-overlay" v-if="gameState === 'gameover'">
          <div class="game-over-content">
            <h2>游戏结束</h2>
            <p class="final-score">最终分数: {{ score }}</p>
            <div class="nickname-input">
              <input 
                type="text" 
                v-model="playerNickname" 
                placeholder="请输入昵称"
                maxlength="20"
                @keyup.enter="submitScore"
              />
            </div>
            <div class="game-over-buttons">
              <button class="btn btn-primary" @click="submitScore">提交分数</button>
              <button class="btn btn-secondary" @click="startNewGame">重新开始</button>
            </div>
          </div>
        </div>

        <div class="start-overlay" v-if="gameState === 'ready'">
          <div class="start-content">
            <h2>2.5D 立体俄罗斯方块</h2>
            <p class="subtitle">经典方块，全新体验</p>
            <button class="btn btn-primary btn-large" @click="startNewGame">开始游戏</button>
            <button class="btn btn-secondary" @click="showLeaderboard = true">查看排行榜</button>
          </div>
        </div>
      </div>

      <div class="game-right">
        <div class="leaderboard-panel">
          <div class="panel-title">排行榜</div>
          <div class="leaderboard-list" v-if="leaderboard.length > 0">
            <div 
              v-for="(item, index) in leaderboard" 
              :key="item.id" 
              class="leaderboard-item"
              :class="'rank-' + (index + 1)"
            >
              <span class="rank">{{ index + 1 }}</span>
              <span class="player-name">{{ item.nickname }}</span>
              <span class="player-score">{{ item.score }}</span>
            </div>
          </div>
          <div class="leaderboard-empty" v-else>
            暂无记录
          </div>
        </div>

        <div class="button-group">
          <button class="btn btn-primary" @click="startNewGame" :disabled="gameState === 'playing'">
            开始游戏
          </button>
          <button class="btn btn-secondary" @click="togglePause" :disabled="gameState !== 'playing'">
            {{ gameState === 'paused' ? '继续' : '暂停' }}
          </button>
        </div>
      </div>
    </div>

    <div class="leaderboard-modal" v-if="showLeaderboard">
      <div class="modal-content">
        <div class="modal-header">
          <h3>排行榜</h3>
          <button class="close-btn" @click="showLeaderboard = false">×</button>
        </div>
        <div class="modal-body">
          <div class="leaderboard-list" v-if="leaderboard.length > 0">
            <div 
              v-for="(item, index) in leaderboard" 
              :key="item.id" 
              class="leaderboard-item large"
              :class="'rank-' + (index + 1)"
            >
              <span class="rank">{{ index + 1 }}</span>
              <span class="player-name">{{ item.nickname }}</span>
              <span class="player-score">{{ item.score }}</span>
            </div>
          </div>
          <div class="leaderboard-empty" v-else>
            暂无记录
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useTetrisGame } from '../game/tetris'
import { apiService } from '../api/apiService'

const { 
  gameState,
  score,
  level,
  linesCleared,
  playerNickname,
  startNewGame,
  togglePause,
  getBoard,
  getCurrentPiece,
  getNextPiece,
  setNickname,
  initGame,
  cleanupGame,
  board,
  currentPiece,
  nextPiece
} = useTetrisGame()

const leaderboard = ref([])
const showLeaderboard = ref(false)

const gameCanvas = ref(null)
const nextCanvas = ref(null)

const canvasWidth = 500
const canvasHeight = 600
const nextCanvasWidth = 160
const nextCanvasHeight = 120

const CELL_SIZE = 40
const GRID_WIDTH = 10
const GRID_HEIGHT = 20

const OFFSET_X = 80
const OFFSET_Y = 60

const PIECE_COLORS = {
  I: '#00f5ff',
  O: '#ffff00',
  T: '#a855f7',
  S: '#22c55e',
  Z: '#ef4444',
  J: '#3b82f6',
  L: '#f97316'
}

let animationId = null

function draw25DCell(ctx, x, y, height, color, isActive = false) {
  const baseX = OFFSET_X + x * CELL_SIZE
  const baseY = OFFSET_Y + (GRID_HEIGHT - 1 - y) * CELL_SIZE
  const heightOffset = height * 5
  
  const topLeftX = baseX
  const topLeftY = baseY - heightOffset
  
  const topRightX = baseX + CELL_SIZE
  const topRightY = baseY - heightOffset
  
  const bottomLeftX = baseX
  const bottomLeftY = baseY
  
  const bottomRightX = baseX + CELL_SIZE
  const bottomRightY = baseY
  
  ctx.save()
  
  const topColor = color
  const rightColor = adjustBrightness(color, -30)
  const frontColor = adjustBrightness(color, 10)
  
  if (isActive) {
    ctx.shadowColor = color
    ctx.shadowBlur = 10
  }
  
  ctx.fillStyle = topColor
  ctx.beginPath()
  ctx.moveTo(topLeftX, topLeftY)
  ctx.lineTo(topRightX, topRightY)
  ctx.lineTo(bottomRightX, bottomRightY)
  ctx.lineTo(bottomLeftX, bottomLeftY)
  ctx.closePath()
  ctx.fill()
  
  ctx.strokeStyle = adjustBrightness(color, 50)
  ctx.lineWidth = 1
  ctx.stroke()
  
  if (height > 0) {
    const depthX = baseX + CELL_SIZE / 2
    const depthY = baseY + CELL_SIZE / 2
    
    ctx.fillStyle = frontColor
    ctx.beginPath()
    ctx.moveTo(bottomLeftX, bottomLeftY)
    ctx.lineTo(bottomRightX, bottomRightY)
    ctx.lineTo(topRightX, topRightY)
    ctx.lineTo(topLeftX, topLeftY)
    ctx.closePath()
    ctx.fill()
    
    ctx.fillStyle = rightColor
    ctx.beginPath()
    ctx.moveTo(topRightX, topRightY)
    ctx.lineTo(bottomRightX, bottomRightY)
    ctx.lineTo(depthX, depthY + heightOffset / 2)
    ctx.lineTo(topRightX, topRightY)
    ctx.closePath()
    ctx.fill()
  }
  
  ctx.restore()
}

function adjustBrightness(color, amount) {
  const hex = color.replace('#', '')
  const r = Math.max(0, Math.min(255, parseInt(hex.substring(0, 2), 16) + amount))
  const g = Math.max(0, Math.min(255, parseInt(hex.substring(2, 4), 16) + amount))
  const b = Math.max(0, Math.min(255, parseInt(hex.substring(4, 6), 16) + amount))
  return `rgb(${r}, ${g}, ${b})`
}

function drawGame() {
  if (!gameCanvas.value) return
  
  const ctx = gameCanvas.value.getContext('2d')
  const boardData = getBoard()
  const pieceData = getCurrentPiece()
  
  ctx.clearRect(0, 0, canvasWidth, canvasHeight)
  
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)
  
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
  ctx.lineWidth = 1
  for (let x = 0; x <= GRID_WIDTH; x++) {
    ctx.beginPath()
    ctx.moveTo(OFFSET_X + x * CELL_SIZE, OFFSET_Y)
    ctx.lineTo(OFFSET_X + x * CELL_SIZE, OFFSET_Y + GRID_HEIGHT * CELL_SIZE)
    ctx.stroke()
  }
  for (let y = 0; y <= GRID_HEIGHT; y++) {
    ctx.beginPath()
    ctx.moveTo(OFFSET_X, OFFSET_Y + y * CELL_SIZE)
    ctx.lineTo(OFFSET_X + GRID_WIDTH * CELL_SIZE, OFFSET_Y + y * CELL_SIZE)
    ctx.stroke()
  }
  
  if (boardData && boardData.length > 0) {
    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        if (boardData[y] && boardData[y][x] !== undefined) {
          const height = boardData[y][x]
          if (height > 0) {
            const color = getHeightColor(height)
            draw25DCell(ctx, x, y, height, color, false)
          }
        }
      }
    }
  }
  
  if (pieceData && gameState.value === 'playing') {
    const shape = pieceData.shape
    const color = PIECE_COLORS[pieceData.type]
    
    if (shape && shape.length > 0) {
      for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
          if (shape[row][col]) {
            const x = pieceData.x + col
            const y = pieceData.y - row
            
            if (y >= 0 && y < GRID_HEIGHT && x >= 0 && x < GRID_WIDTH) {
              const currentHeight = boardData && boardData[y] ? boardData[y][x] || 0 : 0
              draw25DCell(ctx, x, y, currentHeight + 1, color, true)
            }
          }
        }
      }
    }
  }
  
  animationId = requestAnimationFrame(drawGame)
}

function drawNextPiece() {
  if (!nextCanvas.value) return
  
  const ctx = nextCanvas.value.getContext('2d')
  const nextPiece = getNextPiece()
  
  ctx.clearRect(0, 0, nextCanvasWidth, nextCanvasHeight)
  
  ctx.fillStyle = '#16213e'
  ctx.fillRect(0, 0, nextCanvasWidth, nextCanvasHeight)
  
  if (nextPiece) {
    const shape = nextPiece.shape
    const color = PIECE_COLORS[nextPiece.type]
    const cellSize = 35
    const offsetX = (nextCanvasWidth - shape[0].length * cellSize) / 2
    const offsetY = (nextCanvasHeight - shape.length * cellSize) / 2
    
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col]) {
          const x = offsetX + col * cellSize
          const y = offsetY + row * cellSize
          
          ctx.fillStyle = color
          ctx.fillRect(x, y, cellSize, cellSize)
          
          ctx.strokeStyle = adjustBrightness(color, 50)
          ctx.lineWidth = 2
          ctx.strokeRect(x, y, cellSize, cellSize)
        }
      }
    }
  }
}

function getHeightColor(height) {
  const colors = [
    '#4ade80',
    '#22c55e',
    '#16a34a',
    '#15803d',
    '#166534'
  ]
  return colors[Math.min(height - 1, colors.length - 1)]
}

function handleCanvasClick() {
  if (gameState.value === 'ready') {
    startNewGame()
  }
}

async function submitScore() {
  if (playerNickname.value.trim()) {
    setNickname(playerNickname.value.trim())
  }
  
  try {
    await apiService.submitScore(playerNickname.value || '匿名玩家', score.value)
    await loadLeaderboard()
    showLeaderboard.value = true
  } catch (error) {
    console.error('提交分数失败:', error)
  }
}

async function loadLeaderboard() {
  try {
    const data = await apiService.getTopScores()
    leaderboard.value = data || []
  } catch (error) {
    console.error('加载排行榜失败:', error)
    leaderboard.value = []
  }
}

watch([gameState, score, level, linesCleared], () => {
  drawNextPiece()
})

onMounted(async () => {
  initGame()
  await loadLeaderboard()
  drawGame()
  drawNextPiece()
})

onUnmounted(() => {
  cleanupGame()
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
})
</script>

<style scoped>
.tetris-container {
  width: 100%;
  max-width: 1200px;
}

.game-header {
  text-align: center;
  margin-bottom: 20px;
}

.game-title {
  font-size: 2.5rem;
  background: linear-gradient(135deg, #00f5ff, #a855f7, #f97316);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 10px;
}

.game-status {
  font-size: 1.2rem;
  color: #fbbf24;
  animation: pulse 1.5s infinite;
}

.game-status.game-over {
  color: #ef4444;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.game-wrapper {
  display: flex;
  gap: 20px;
  justify-content: center;
  flex-wrap: wrap;
}

.game-left,
.game-right {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 200px;
}

.game-main {
  position: relative;
}

.game-canvas {
  border: 3px solid #4ade80;
  border-radius: 10px;
  box-shadow: 0 0 30px rgba(74, 222, 128, 0.3);
}

.info-panel,
.next-piece-panel,
.controls-panel,
.leaderboard-panel {
  background: rgba(15, 52, 96, 0.8);
  border-radius: 10px;
  padding: 15px;
  border: 2px solid rgba(74, 222, 128, 0.3);
}

.panel-title {
  font-size: 1rem;
  font-weight: bold;
  color: #4ade80;
  margin-bottom: 10px;
  text-align: center;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding: 8px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 5px;
}

.info-label {
  color: #94a3b8;
  font-size: 0.9rem;
}

.info-value {
  color: #4ade80;
  font-size: 1.2rem;
  font-weight: bold;
}

.controls-list {
  font-size: 0.85rem;
  color: #cbd5e1;
}

.control-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.key {
  background: #334155;
  color: #fff;
  padding: 2px 8px;
  border-radius: 4px;
  margin-right: 8px;
  font-weight: bold;
  font-family: monospace;
}

.leaderboard-list {
  font-size: 0.85rem;
}

.leaderboard-item {
  display: flex;
  align-items: center;
  padding: 6px;
  margin-bottom: 4px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
}

.leaderboard-item.large {
  padding: 12px;
  margin-bottom: 8px;
  font-size: 1rem;
}

.leaderboard-item .rank {
  width: 25px;
  font-weight: bold;
  color: #94a3b8;
}

.leaderboard-item.rank-1 .rank { color: #fbbf24; }
.leaderboard-item.rank-2 .rank { color: #94a3b8; }
.leaderboard-item.rank-3 .rank { color: #d97706; }

.leaderboard-item .player-name {
  flex: 1;
  color: #cbd5e1;
  margin: 0 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.leaderboard-item .player-score {
  color: #4ade80;
  font-weight: bold;
  min-width: 50px;
  text-align: right;
}

.leaderboard-empty {
  text-align: center;
  color: #64748b;
  padding: 20px;
}

.button-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn {
  padding: 12px 20px;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, #4ade80, #22c55e);
  color: #000;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 5px 20px rgba(74, 222, 128, 0.4);
}

.btn-secondary {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: #fff;
}

.btn-secondary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 5px 20px rgba(99, 102, 241, 0.4);
}

.btn-large {
  padding: 15px 40px;
  font-size: 1.2rem;
}

.game-over-overlay,
.start-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 10px;
}

.game-over-content,
.start-content {
  text-align: center;
  color: #fff;
  padding: 30px;
}

.game-over-content h2,
.start-content h2 {
  font-size: 2rem;
  margin-bottom: 20px;
  color: #ef4444;
}

.start-content h2 {
  color: #4ade80;
}

.subtitle {
  color: #94a3b8;
  margin-bottom: 30px;
}

.final-score {
  font-size: 1.5rem;
  color: #fbbf24;
  margin-bottom: 20px;
}

.nickname-input {
  margin-bottom: 20px;
}

.nickname-input input {
  padding: 12px 15px;
  border: 2px solid #4ade80;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  font-size: 1rem;
  width: 200px;
  text-align: center;
}

.nickname-input input::placeholder {
  color: #64748b;
}

.game-over-buttons {
  display: flex;
  gap: 15px;
  justify-content: center;
}

.leaderboard-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: linear-gradient(135deg, #1a1a2e, #0f3460);
  border-radius: 15px;
  padding: 30px;
  min-width: 400px;
  max-width: 90%;
  border: 2px solid #4ade80;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.modal-header h3 {
  color: #4ade80;
  font-size: 1.5rem;
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  color: #fff;
  font-size: 2rem;
  cursor: pointer;
  padding: 0;
  line-height: 1;
}

.close-btn:hover {
  color: #ef4444;
}

.modal-body {
  max-height: 400px;
  overflow-y: auto;
}
</style>
