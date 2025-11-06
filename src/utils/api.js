const API_BASE_URL = 'http://localhost:3001/api';

export const api = {
  // Search Reddit and get price data
  async search(query, subreddit = 'stocks') {
    try {
      const response = await fetch(
        `${API_BASE_URL}/search?query=${encodeURIComponent(query)}&subreddit=${subreddit}`
      );
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Search API error:', error);
      throw error;
    }
  },

  // Get stock recommendation
  async getRecommendation(symbol) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/recommendations/${symbol.toUpperCase()}`
      );
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Recommendation API error:', error);
      throw error;
    }
  },

  // Check if backend is running
  async healthCheck() {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Backend not reachable:', error);
      return { status: 'error', message: 'Backend not running' };
    }
  }
};