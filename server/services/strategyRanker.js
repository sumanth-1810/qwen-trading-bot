const yahooFinance = require('./yahooFinance');
const newsService = require('./newsService');
const marketConditionAnalyzer = require('./marketConditionAnalyzer');
const llmService = require('./llmService');
const stockUniverse = require('../data/stockUniverse');
const cache = require('../utils/cache');

class StrategyRanker {
  constructor() {
    this.isAnalyzing = false;
  }

  // Main function: Analyze all stocks and return top strategy
  async findBestStrategy() {
    // Check cache first (cache for 6 hours = 21600 seconds)
    const cached = cache.get('daily_best_strategy');
    if (cached) {
      console.log('📦 Using cached daily strategy');
      return cached;
    }

    // Prevent multiple simultaneous analyses
    if (this.isAnalyzing) {
      console.log('⏳ Analysis already in progress...');
      return null;
    }

    this.isAnalyzing = true;

    try {
      console.log('🔍 Starting comprehensive market analysis with Qwen LLM...');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

      // Step 1: Analyze overall market conditions
      const marketConditions = await marketConditionAnalyzer.analyze();
      console.log(`✅ Market condition: ${marketConditions.overallCondition}`);

      // Step 2: Get list of stocks to analyze (top liquid stocks)
      const stocksToAnalyze = this.selectStocksToAnalyze();
      console.log(`📊 Analyzing ${stocksToAnalyze.length} stocks with Qwen LLM...`);
      console.log(`⏱️  This will take approximately ${Math.ceil(stocksToAnalyze.length * 0.75)} minutes on CPU (with 4min timeout per stock)\n`);

      // Step 3: Analyze each stock using LLM
      const results = await this.analyzeStocks(stocksToAnalyze, marketConditions);
      console.log(`✅ Analysis complete. Found ${results.length} viable opportunities`);

      // Step 4: Rank and get top strategy
      const topStrategy = this.rankStrategies(results, marketConditions);

      if (!topStrategy) {
        console.log('⚠️  No suitable strategy found');
        return this.getDefaultStrategy(marketConditions);
      }

      console.log(`🏆 Best strategy: ${topStrategy.strategy.name} on ${topStrategy.symbol}`);

      // Cache for 6 hours
      cache.set('daily_best_strategy', topStrategy, 21600);

      this.isAnalyzing = false;
      return topStrategy;

    } catch (error) {
      console.error('❌ Strategy ranking error:', error.message);
      this.isAnalyzing = false;
      return this.getDefaultStrategy(await marketConditionAnalyzer.analyze());
    }
  }

  // Select which stocks to analyze (prioritize liquid stocks)
  selectStocksToAnalyze() {
    // Get high volume stocks for better options liquidity
    const highVolumeStocks = stockUniverse.getHighVolumeStocks(5000000);
//////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    // Testing with 5 stocks
    const numStocks = 25; // Change to 30 for full production analysis
//////////////////////////////////////////////////////////////////////////////////////////////////////////////////    
    if (highVolumeStocks.length >= numStocks) {
      return highVolumeStocks.slice(0, numStocks);
    }
    
    // Otherwise use all stocks
    return stockUniverse.stocks.slice(0, numStocks);
  }

  // Analyze all stocks and score strategies using LLM
  async analyzeStocks(stocks, marketConditions) {
    const results = [];
    const batchSize = 5; // Process 5 stocks at a time

    console.log(`\n📈 Analyzing stocks in batches of ${batchSize}...`);

    for (let i = 0; i < stocks.length; i += batchSize) {
      const batch = stocks.slice(i, i + batchSize);
      console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(stocks.length / batchSize)}...`);

      const batchResults = await Promise.all(
        batch.map(stock => this.analyzeStock(stock, marketConditions))
      );

      // Filter out failed analyses
      const validResults = batchResults.filter(r => r !== null);
      results.push(...validResults);

      // Small delay between batches to avoid rate limits
      if (i + batchSize < stocks.length) {
        await this.delay(2000); // 2 second delay
      }
    }

    return results;
  }

  // Analyze a single stock using LLM with proper error handling
  async analyzeStock(stock, marketConditions) {
    try {
      // Get stock data and news
      const [stockData, stockNews] = await Promise.allSettled([
        yahooFinance.getQuote(stock.symbol),
        newsService.getStockNews(stock.symbol, stock.name)
      ]);

      // Check if we got valid data
      if (stockData.status === 'rejected' || !stockData.value || !stockData.value.price) {
        console.log(`⚠️  Skipping ${stock.symbol} - no stock data`);
        return null;
      }

      const stockInfo = stockData.value;
      const newsInfo = stockNews.status === 'fulfilled' ? stockNews.value : this.getDefaultNews();

      // USE LLM TO DECIDE STRATEGY (with timeout handling)
      console.log(`🤖 Asking Qwen about ${stock.symbol}...`);
      
      try {
        const llmRecommendation = await llmService.analyzeAndRecommend(
          marketConditions,
          { ...stockInfo, symbol: stock.symbol, name: stock.name },
          newsInfo
        );

        console.log(`   ✅ ${stock.symbol}: ${llmRecommendation.strategy} (${llmRecommendation.confidence}/100)`);

        return {
          symbol: stock.symbol,
          name: stock.name,
          sector: stock.sector,
          stockData: stockInfo,
          stockNews: newsInfo,
          llmRecommendation,
          score: llmRecommendation.confidence
        };

      } catch (llmError) {
        console.log(`   ⚠️  ${stock.symbol}: LLM failed - ${llmError.message.substring(0, 100)}`);
        
        // Return with fallback recommendation instead of null
        const fallback = llmService.getFallbackRecommendation(stockInfo, marketConditions);
        
        return {
          symbol: stock.symbol,
          name: stock.name,
          sector: stock.sector,
          stockData: stockInfo,
          stockNews: newsInfo,
          llmRecommendation: fallback,
          score: fallback.confidence
        };
      }

    } catch (error) {
      console.log(`❌ Error analyzing ${stock.symbol}:`, error.message);
      return null;
    }
  }

  // Rank all strategies across all stocks and pick the best
  rankStrategies(results, marketConditions) {
    if (results.length === 0) return null;

    // Flatten all strategies from all stocks
    const allOpportunities = [];

    results.forEach(result => {
      const opportunity = {
        symbol: result.symbol,
        name: result.name,
        sector: result.sector,
        stockData: result.stockData,
        stockNews: result.stockNews,
        llmRecommendation: result.llmRecommendation,
        score: result.score
      };

      allOpportunities.push(opportunity);
    });

    // Sort by score
    allOpportunities.sort((a, b) => b.score - a.score);

    // Get the top opportunity
    const topOpportunity = allOpportunities[0];

    // Use LLM recommendation data
    const llmRec = topOpportunity.llmRecommendation;

    return {
      timestamp: new Date().toISOString(),
      marketConditions,
      symbol: topOpportunity.symbol,
      companyName: topOpportunity.name,
      sector: topOpportunity.sector,
      stockData: topOpportunity.stockData,
      stockNews: topOpportunity.stockNews,
      
      // LLM-generated data
      strategy: {
        name: llmRec.strategy,
        type: llmRec.type,
        description: `${llmRec.strategy} recommended by Qwen AI analysis`,
        riskLevel: 'MEDIUM',
        maxProfit: 'See setup details',
        maxLoss: 'See setup details',
        timeDecay: 'Varies',
        idealVolatility: 'Based on current conditions',
        bestConditions: [marketConditions.overallCondition]
      },
      strategyKey: llmRec.strategy.toUpperCase().replace(/\s+/g, '_'),
      score: llmRec.confidence,
      rationale: llmRec.rationale,
      setupDetails: {
        currentStockPrice: topOpportunity.stockData.price,
        suggestedExpiration: '30-45 days',
        strikes: llmRec.setupText,
        exitCriteria: llmRec.exitCriteria,
        riskManagement: llmRec.riskManagement,
        entryTiming: 'Market open or during low volatility periods'
      },
      
      alternativeStrategies: allOpportunities.slice(1, 4).map(opp => ({
        strategy: { 
          name: opp.llmRecommendation.strategy,
          type: opp.llmRecommendation.type
        },
        score: opp.score,
        strategyKey: opp.llmRecommendation.strategy.toUpperCase().replace(/\s+/g, '_')
      })),
      
      topTenOpportunities: allOpportunities.slice(0, 10).map(opp => ({
        symbol: opp.symbol,
        name: opp.name,
        sector: opp.sector,
        strategy: {
          name: opp.llmRecommendation.strategy,
          type: opp.llmRecommendation.type
        },
        score: opp.score
      })),
      
      analysisMetadata: {
        totalStocksAnalyzed: results.length,
        totalStrategiesEvaluated: results.length,
        analysisDate: new Date().toLocaleDateString(),
        nextUpdateTime: this.getNextUpdateTime(),
        llmModel: 'Qwen 3 4B',
        llmProvider: 'Ollama Local',
        llmPowered: true
      }
    };
  }

  // Get next update time (6 hours from now)
  getNextUpdateTime() {
    const next = new Date();
    next.setHours(next.getHours() + 6);
    return next.toLocaleString();
  }

  // Default news object
  getDefaultNews() {
    return {
      articles: [],
      totalResults: 0,
      sentiment: 'neutral',
      sentimentScore: 50,
      summary: 'No recent news available'
    };
  }

  // Default strategy when analysis fails completely
  getDefaultStrategy(marketConditions) {
    return {
      timestamp: new Date().toISOString(),
      marketConditions,
      symbol: 'SPY',
      companyName: 'S&P 500 ETF',
      sector: 'Index',
      stockData: null,
      stockNews: null,
      strategyKey: 'IRON_CONDOR',
      strategy: {
        name: 'Iron Condor',
        type: 'NEUTRAL',
        description: 'Default conservative strategy',
        riskLevel: 'MEDIUM',
        maxProfit: 'Premium collected',
        maxLoss: 'Width of spread - credit',
        timeDecay: 'POSITIVE',
        idealVolatility: 'LOW',
        bestConditions: ['LOW_VOL_RANGE_BOUND']
      },
      score: 50,
      rationale: [
        'Default recommendation due to analysis unavailability',
        'Iron Condor is a conservative neutral strategy',
        'Suitable for most market conditions on SPY'
      ],
      setupDetails: {
        currentStockPrice: 'N/A',
        suggestedExpiration: '30-45 days',
        strikes: 'Consult current market prices',
        exitCriteria: ['Close at 50% profit', 'Exit if price approaches strikes'],
        riskManagement: ['Risk max 2-3% per trade', 'Use stop losses'],
        entryTiming: 'Market open'
      },
      alternativeStrategies: [],
      topTenOpportunities: [],
      analysisMetadata: {
        totalStocksAnalyzed: 0,
        totalStrategiesEvaluated: 0,
        analysisDate: new Date().toLocaleDateString(),
        nextUpdateTime: this.getNextUpdateTime(),
        llmModel: 'None',
        llmProvider: 'Fallback',
        llmPowered: false
      }
    };
  }

  // Helper: delay function
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Clear cache manually (for testing or force refresh)
  clearCache() {
    cache.del('daily_best_strategy');
    console.log('✅ Strategy cache cleared');
  }
}

module.exports = new StrategyRanker();