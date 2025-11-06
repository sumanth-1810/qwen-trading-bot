const express = require('express');
const router = express.Router();
const strategyRanker = require('../services/strategyRanker');

// Get today's best strategy
router.get('/', async (req, res) => {
  try {
    console.log('📊 Request for daily best strategy...');
    
    const bestStrategy = await strategyRanker.findBestStrategy();
    
    if (!bestStrategy) {
      return res.status(503).json({
        error: 'Analysis in progress or unavailable',
        message: 'Please try again in a few moments'
      });
    }

    res.json({
      success: true,
      data: bestStrategy
    });

  } catch (error) {
    console.error('❌ Daily strategy error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to get daily strategy',
      details: error.message
    });
  }
});

// Force refresh (clears cache and re-analyzes)
router.post('/refresh', async (req, res) => {
  try {
    console.log('🔄 Force refresh requested...');
    
    strategyRanker.clearCache();
    const bestStrategy = await strategyRanker.findBestStrategy();

    res.json({
      success: true,
      message: 'Analysis refreshed',
      data: bestStrategy
    });

  } catch (error) {
    console.error('❌ Refresh error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to refresh strategy',
      details: error.message
    });
  }
});

// Get top 10 opportunities
router.get('/top-opportunities', async (req, res) => {
  try {
    const bestStrategy = await strategyRanker.findBestStrategy();
    
    if (!bestStrategy || !bestStrategy.topTenOpportunities) {
      return res.status(404).json({
        success: false,
        error: 'No opportunities available'
      });
    }

    res.json({
      success: true,
      data: bestStrategy.topTenOpportunities
    });

  } catch (error) {
    console.error('❌ Top opportunities error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to get opportunities',
      details: error.message
    });
  }
});

module.exports = router;