const express = require('express');
const router = express.Router();
const yahooFinance = require('../services/yahooFinance');

// Search endpoint (Yahoo Finance stock data only)
router.get('/', async (req, res) => {
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({ 
      success: false, 
      error: 'Query parameter is required' 
    });
  }

  try {
    // Get stock price data from Yahoo Finance
    const priceData = await yahooFinance.getQuote(query.toUpperCase());

    if (!priceData || !priceData.price) {
      return res.status(404).json({
        success: false,
        error: `Stock symbol "${query}" not found`,
        suggestion: 'Try symbols like TSLA, AAPL, NVDA, MSFT, SPY'
      });
    }

    const response = {
      success: true,
      query: query.toUpperCase(),
      stockData: priceData,
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    console.error('Search error:', error.message);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;