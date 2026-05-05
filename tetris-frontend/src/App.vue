<template>
  <div class="app-container">
    <TetrisGame />
  </div>
</template>

<script setup>
import TetrisGame from './components/TetrisGame.vue'
</script>

<style>
.app-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  padding: 20px;
}
</style>
