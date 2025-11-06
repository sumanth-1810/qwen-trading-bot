const yahooFinance = require('./yahooFinance');
const newsService = require('./newsService');
const cache = require('../utils/cache');

class MarketConditionAnalyzer {
  async analyze() {
    // Check cache first (cache for 30 minutes)
    const cached = cache.get('market_conditions');
    if (cached) {
      console.log('📦 Using cached market conditions');
      return cached;
    }

    try {
      console.log('🌍 Analyzing market conditions...');

      // Get market data and news in parallel
      const [spy, qqq, marketNews] = await Promise.all([
        yahooFinance.getQuote('SPY'),
        yahooFinance.getQuote('QQQ'),
        this.getMarketNews()
      ]);

      // Get VIX (simulated based on market movement)
      const vix = this.calculateVIX(spy);

      // Analyze different factors
      const marketTrend = this.analyzeTrend(spy, qqq);
      const volatilityRegime = this.analyzeVolatility(vix);
      const newsImpact = this.analyzeNewsImpact(marketNews);
      
      // Determine overall condition (combining all factors)
      const condition = this.determineCondition(marketTrend, volatilityRegime, newsImpact);

      const result = {
        timestamp: new Date().toISOString(),
        spy: {
          price: spy.price,
          change: spy.changePercent,
          trend: this.getTrendLabel(spy.changePercent)
        },
        qqq: {
          price: qqq.price,
          change: qqq.changePercent,
          trend: this.getTrendLabel(qqq.changePercent)
        },
        vix: {
          level: vix.level,
          label: volatilityRegime
        },
        news: {
          sentiment: marketNews.sentiment,
          score: marketNews.sentimentScore,
          totalArticles: marketNews.totalResults,
          impact: newsImpact,
          summary: marketNews.summary,
          keyHeadlines: marketNews.articles.slice(0, 3).map(a => a.title)
        },
        marketTrend,
        volatilityRegime,
        newsImpact,
        overallCondition: condition,
        recommendations: this.getConditionRecommendations(condition),
        rationale: this.generateRationale(condition, spy, qqq, vix, marketNews)
      };

      // Cache for 30 minutes
      cache.set('market_conditions', result, 1800);
      
      console.log(`📊 Market condition: ${condition}`);
      console.log(`📰 News sentiment: ${marketNews.sentiment} (${marketNews.sentimentScore}/100)`);
      
      return result;
    } catch (error) {
      console.error('❌ Market analysis error:', error.message);
      return this.getDefaultCondition();
    }
  }

  async getMarketNews() {
    try {
      // Get news about overall market (S&P 500, economy, Fed, etc.)
      const queries = ['stock market', 'S&P 500', 'federal reserve'];
      
      // Try each query until we get results
      for (const query of queries) {
        try {
          const news = await newsService.getStockNews(query);
          if (news.articles && news.articles.length > 0) {
            return news;
          }
        } catch (err) {
          console.log(`⚠️  Failed to fetch news for "${query}"`);
        }
      }
      
      // Return neutral if no news found
      return {
        articles: [],
        totalResults: 0,
        sentiment: 'neutral',
        sentimentScore: 50,
        summary: 'No recent market news available'
      };
    } catch (error) {
      console.error('News fetch error:', error.message);
      return {
        articles: [],
        totalResults: 0,
        sentiment: 'neutral',
        sentimentScore: 50,
        summary: 'Unable to fetch news'
      };
    }
  }

  analyzeNewsImpact(marketNews) {
    const score = marketNews.sentimentScore;
    const articleCount = marketNews.totalResults;
    
    // No news = low impact
    if (articleCount === 0) {
      return { level: 'LOW', description: 'No major news driving market' };
    }
    
    // Extreme sentiment with lots of articles = high impact
    if ((score > 70 || score < 30) && articleCount > 50) {
      return { 
        level: 'VERY_HIGH', 
        description: `Strong ${marketNews.sentiment} news sentiment with high coverage`
      };
    }
    
    // Moderate sentiment divergence
    if (score > 60 || score < 40) {
      return { 
        level: 'MODERATE', 
        description: `${marketNews.sentiment} news sentiment detected`
      };
    }
    
    // Neutral news
    return { 
      level: 'LOW', 
      description: 'Neutral news sentiment, no major catalysts'
    };
  }

  calculateVIX(spy) {
    // Simulate VIX based on market movement
    // Real VIX ranges: 10-20 (calm), 20-30 (elevated), 30+ (panic)
    const baseVIX = 15;
    const volatilityImpact = Math.abs(spy.changePercent) * 2;
    const simulatedVIX = baseVIX + volatilityImpact;
    
    return {
      level: parseFloat(simulatedVIX.toFixed(2)),
      isSimulated: true
    };
  }

  analyzeTrend(spy, qqq) {
  // Make sure changePercent is a number
  const spyChange = parseFloat(spy.changePercent) || 0;
  const qqqChange = parseFloat(qqq.changePercent) || 0;
  const avgChange = (spyChange + qqqChange) / 2;
  
  if (avgChange > 1.5) return 'STRONG_BULLISH';
  if (avgChange > 0.5) return 'BULLISH';
  if (avgChange > -0.5) return 'NEUTRAL';
  if (avgChange > -1.5) return 'BEARISH';
  return 'STRONG_BEARISH';
}

  determineCondition(trend, volatility, newsImpact) {
    // High impact news dominates the condition
    if (newsImpact.level === 'VERY_HIGH') {
      if (newsImpact.description.includes('bullish')) {
        return 'NEWS_DRIVEN_BULLISH';
      } else if (newsImpact.description.includes('bearish')) {
        return 'NEWS_DRIVEN_BEARISH';
      }
      return 'NEWS_DRIVEN_VOLATILE';
    }

    // Low volatility conditions (good for income strategies)
    if (volatility === 'VERY_LOW' || volatility === 'LOW') {
      if (trend === 'NEUTRAL') return 'LOW_VOL_RANGE_BOUND';
      if (trend.includes('BULLISH')) return 'LOW_VOL_TRENDING_UP';
      if (trend.includes('BEARISH')) return 'LOW_VOL_TRENDING_DOWN';
    }
    
    // High volatility conditions (good for directional plays)
    if (volatility === 'HIGH' || volatility === 'VERY_HIGH') {
      if (newsImpact.level === 'MODERATE') {
        return 'HIGH_VOL_NEWS_UNCERTAIN';
      }
      if (trend.includes('BULLISH')) return 'HIGH_VOL_BULLISH';
      if (trend.includes('BEARISH')) return 'HIGH_VOL_BEARISH';
      return 'HIGH_VOL_UNCERTAIN';
    }
    
    // Normal volatility - rely on trend
    if (trend === 'STRONG_BULLISH') return 'NORMAL_STRONG_BULL';
    if (trend === 'BULLISH') return 'NORMAL_BULL';
    if (trend === 'NEUTRAL') return 'NORMAL_RANGE_BOUND';
    if (trend === 'BEARISH') return 'NORMAL_BEAR';
    if (trend === 'STRONG_BEARISH') return 'NORMAL_STRONG_BEAR';
    
    return 'NORMAL_RANGE_BOUND';
  }

  getTrendLabel(changePercent) {
    if (changePercent > 1.5) return 'Strong Up';
    if (changePercent > 0.5) return 'Up';
    if (changePercent > -0.5) return 'Flat';
    if (changePercent > -1.5) return 'Down';
    return 'Strong Down';
  }

  getConditionRecommendations(condition) {
    const recommendations = {
      // News-driven conditions
      'NEWS_DRIVEN_BULLISH': ['Bull Call Spread', 'Long Call', 'Cash-Secured Put'],
      'NEWS_DRIVEN_BEARISH': ['Bear Put Spread', 'Long Put', 'Protective Put'],
      'NEWS_DRIVEN_VOLATILE': ['Long Straddle', 'Long Strangle', 'Iron Butterfly'],
      
      // Low volatility
      'LOW_VOL_RANGE_BOUND': ['Iron Condor', 'Butterfly Spread', 'Short Straddle'],
      'LOW_VOL_TRENDING_UP': ['Bull Call Spread', 'Cash-Secured Put', 'Covered Call'],
      'LOW_VOL_TRENDING_DOWN': ['Bear Put Spread', 'Covered Call', 'Collar'],
      
      // High volatility
      'HIGH_VOL_BULLISH': ['Long Call', 'Bull Put Spread', 'Diagonal Spread'],
      'HIGH_VOL_BEARISH': ['Long Put', 'Bear Call Spread', 'Protective Put'],
      'HIGH_VOL_UNCERTAIN': ['Long Straddle', 'Long Strangle', 'Calendar Spread'],
      'HIGH_VOL_NEWS_UNCERTAIN': ['Long Straddle', 'Iron Condor (wider)', 'Calendar Spread'],
      
      // Normal volatility
      'NORMAL_STRONG_BULL': ['Bull Call Spread', 'Long Call', 'Call Debit Spread'],
      'NORMAL_BULL': ['Bull Call Spread', 'Cash-Secured Put', 'Synthetic Long'],
      'NORMAL_RANGE_BOUND': ['Iron Condor', 'Iron Butterfly', 'Calendar Spread'],
      'NORMAL_BEAR': ['Bear Put Spread', 'Covered Call', 'Protective Put'],
      'NORMAL_STRONG_BEAR': ['Bear Put Spread', 'Long Put', 'Put Debit Spread']
    };
    
    return recommendations[condition] || ['Iron Condor', 'Vertical Spread'];
  }

  generateRationale(condition, spy, qqq, vix, marketNews) {
    const reasons = [];
    
    // Market trend reasoning
    if (spy.changePercent > 1) {
      reasons.push(`SPY up ${spy.changePercent.toFixed(2)}% showing strong bullish momentum`);
    } else if (spy.changePercent < -1) {
      reasons.push(`SPY down ${Math.abs(spy.changePercent).toFixed(2)}% indicating bearish pressure`);
    } else {
      reasons.push(`SPY relatively flat (${spy.changePercent.toFixed(2)}%) suggesting consolidation`);
    }
    
    // Volatility reasoning
    if (vix.level < 15) {
      reasons.push(`VIX at ${vix.level} indicates low market fear - good for income strategies`);
    } else if (vix.level > 25) {
      reasons.push(`VIX elevated at ${vix.level} - high uncertainty favors directional plays`);
    } else {
      reasons.push(`VIX normal at ${vix.level} - balanced risk environment`);
    }
    
    // News reasoning
    if (marketNews.totalResults > 0) {
      if (marketNews.sentimentScore > 60) {
        reasons.push(`Positive news sentiment (${marketNews.sentimentScore}/100) supporting bullish bias`);
      } else if (marketNews.sentimentScore < 40) {
        reasons.push(`Negative news sentiment (${marketNews.sentimentScore}/100) creating headwinds`);
      } else {
        reasons.push(`Neutral news sentiment - no strong catalysts detected`);
      }
    }
    
    return reasons;
  }

  getDefaultCondition() {
    return {
      timestamp: new Date().toISOString(),
      spy: { price: 0, change: 0, trend: 'Unknown' },
      qqq: { price: 0, change: 0, trend: 'Unknown' },
      vix: { level: 15, label: 'NORMAL' },
      news: {
        sentiment: 'neutral',
        score: 50,
        totalArticles: 0,
        impact: { level: 'LOW', description: 'No data available' },
        summary: 'Unable to fetch market news',
        keyHeadlines: []
      },
      marketTrend: 'NEUTRAL',
      volatilityRegime: 'NORMAL',
      newsImpact: { level: 'LOW', description: 'No data' },
      overallCondition: 'NORMAL_RANGE_BOUND',
      recommendations: ['Iron Condor', 'Vertical Spread'],
      rationale: ['Using default conditions due to data unavailability']
    };
  }
}

module.exports = new MarketConditionAnalyzer();