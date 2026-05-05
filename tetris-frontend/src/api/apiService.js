const API_BASE_URL = '/api'

export const apiService = {
  async submitScore(nickname, score) {
    try {
      const response = await fetch(`${API_BASE_URL}/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nickname: nickname || '匿名玩家',
          score: score
        })
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      console.error('提交分数失败:', error)
      throw error
    }
  },

  async getTopScores() {
    try {
      const response = await fetch(`${API_BASE_URL}/scores/top`)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data.data || []
    } catch (error) {
      console.error('获取排行榜失败:', error)
      return []
    }
  }
}
