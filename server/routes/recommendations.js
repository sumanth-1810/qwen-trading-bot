const express = require('express');
const router = express.Router();
const recommendationEngine = require('../services/recommendationEngine');

router.get('/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    console.log(`📊 Getting recommendations for ${symbol}...`);
    
    const recommendation = await recommendationEngine.getRecommendation(symbol);
    
    // Check if stock was found
    if (!recommendation.stockData || !recommendation.stockData.price) {
      return res.status(404).json({ 
        error: `Stock symbol "${symbol}" not found. Please check the symbol and try again.`,
        suggestion: 'Try symbols like TSLA, AAPL, NVDA, MSFT, SPY'
      });
    }
    
    res.json(recommendation);
  } catch (error) {
    console.error('Recommendation error:', error.message);
    res.status(500).json({ 
      error: 'Failed to get recommendations',
      details: error.message 
    });
  }
});

module.exports = router;