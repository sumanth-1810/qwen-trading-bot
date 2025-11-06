const yahooFinance = require('./yahooFinance');
const newsService = require('./newsService');
const marketConditionAnalyzer = require('./marketConditionAnalyzer');

class OptionsStrategyEngine {
  constructor() {
    // Define all available strategies with their characteristics
    this.strategies = {
      // Bullish Strategies
      'LONG_CALL': {
        name: 'Long Call',
        type: 'BULLISH',
        riskLevel: 'HIGH',
        capitalRequired: 'LOW',
        bestConditions: ['STRONG_BULLISH', 'HIGH_VOL_BULLISH', 'NEWS_DRIVEN_BULLISH'],
        description: 'Buy a call option for unlimited upside potential',
        setup: 'Buy 1 ATM or slightly OTM call',
        maxProfit: 'Unlimited',
        maxLoss: 'Premium paid',
        idealVolatility: 'HIGH',
        timeDecay: 'NEGATIVE'
      },
      'BULL_CALL_SPREAD': {
        name: 'Bull Call Spread',
        type: 'BULLISH',
        riskLevel: 'MEDIUM',
        capitalRequired: 'LOW',
        bestConditions: ['BULLISH', 'NORMAL_BULL', 'LOW_VOL_TRENDING_UP'],
        description: 'Limited risk bullish play with defined profit target',
        setup: 'Buy 1 ATM call, Sell 1 OTM call',
        maxProfit: 'Width of spread - net debit',
        maxLoss: 'Net debit paid',
        idealVolatility: 'LOW_TO_NORMAL',
        timeDecay: 'NEGATIVE'
      },
      'CASH_SECURED_PUT': {
        name: 'Cash-Secured Put',
        type: 'BULLISH',
        riskLevel: 'MEDIUM',
        capitalRequired: 'HIGH',
        bestConditions: ['BULLISH', 'LOW_VOL_TRENDING_UP', 'NORMAL_BULL'],
        description: 'Sell puts to collect premium, willing to buy stock',
        setup: 'Sell 1 OTM put with cash reserved',
        maxProfit: 'Premium collected',
        maxLoss: 'Strike price - premium',
        idealVolatility: 'LOW',
        timeDecay: 'POSITIVE'
      },

      // Bearish Strategies
      'LONG_PUT': {
        name: 'Long Put',
        type: 'BEARISH',
        riskLevel: 'HIGH',
        capitalRequired: 'LOW',
        bestConditions: ['STRONG_BEARISH', 'HIGH_VOL_BEARISH', 'NEWS_DRIVEN_BEARISH'],
        description: 'Buy a put option for downside profit',
        setup: 'Buy 1 ATM or slightly OTM put',
        maxProfit: 'Strike - premium (down to zero)',
        maxLoss: 'Premium paid',
        idealVolatility: 'HIGH',
        timeDecay: 'NEGATIVE'
      },
      'BEAR_PUT_SPREAD': {
        name: 'Bear Put Spread',
        type: 'BEARISH',
        riskLevel: 'MEDIUM',
        capitalRequired: 'LOW',
        bestConditions: ['BEARISH', 'NORMAL_BEAR', 'LOW_VOL_TRENDING_DOWN'],
        description: 'Limited risk bearish play with defined profit',
        setup: 'Buy 1 ATM put, Sell 1 OTM put',
        maxProfit: 'Width of spread - net debit',
        maxLoss: 'Net debit paid',
        idealVolatility: 'LOW_TO_NORMAL',
        timeDecay: 'NEGATIVE'
      },
      'COVERED_CALL': {
        name: 'Covered Call',
        type: 'NEUTRAL_BEARISH',
        riskLevel: 'LOW',
        capitalRequired: 'VERY_HIGH',
        bestConditions: ['NEUTRAL', 'LOW_VOL_RANGE_BOUND', 'NORMAL_RANGE_BOUND'],
        description: 'Own stock and sell calls for income',
        setup: 'Own 100 shares, Sell 1 OTM call',
        maxProfit: 'Premium + (Strike - purchase price)',
        maxLoss: 'Stock price decline',
        idealVolatility: 'LOW',
        timeDecay: 'POSITIVE'
      },

      // Neutral Strategies
      'IRON_CONDOR': {
        name: 'Iron Condor',
        type: 'NEUTRAL',
        riskLevel: 'MEDIUM',
        capitalRequired: 'MEDIUM',
        bestConditions: ['LOW_VOL_RANGE_BOUND', 'NORMAL_RANGE_BOUND'],
        description: 'Profit from sideways market with defined risk',
        setup: 'Sell OTM call spread + Sell OTM put spread',
        maxProfit: 'Net premium collected',
        maxLoss: 'Width of widest spread - net credit',
        idealVolatility: 'LOW',
        timeDecay: 'POSITIVE'
      },
      'IRON_BUTTERFLY': {
        name: 'Iron Butterfly',
        type: 'NEUTRAL',
        riskLevel: 'MEDIUM',
        capitalRequired: 'MEDIUM',
        bestConditions: ['LOW_VOL_RANGE_BOUND', 'NORMAL_RANGE_BOUND'],
        description: 'Profit from stock staying at specific price',
        setup: 'Sell ATM call + put, Buy OTM call + put',
        maxProfit: 'Net premium collected',
        maxLoss: 'Wing width - net credit',
        idealVolatility: 'LOW',
        timeDecay: 'POSITIVE'
      },
      'CALENDAR_SPREAD': {
        name: 'Calendar Spread',
        type: 'NEUTRAL',
        riskLevel: 'LOW',
        capitalRequired: 'LOW',
        bestConditions: ['NEUTRAL', 'LOW_VOL_RANGE_BOUND', 'HIGH_VOL_UNCERTAIN'],
        description: 'Profit from time decay with same strike, different expirations',
        setup: 'Sell near-term option, Buy longer-term same strike',
        maxProfit: 'Variable (depends on volatility)',
        maxLoss: 'Net debit paid',
        idealVolatility: 'ANY',
        timeDecay: 'POSITIVE'
      },

      // Volatility Strategies
      'LONG_STRADDLE': {
        name: 'Long Straddle',
        type: 'VOLATILE',
        riskLevel: 'HIGH',
        capitalRequired: 'MEDIUM',
        bestConditions: ['HIGH_VOL_UNCERTAIN', 'NEWS_DRIVEN_VOLATILE', 'HIGH_VOL_NEWS_UNCERTAIN'],
        description: 'Profit from big move in either direction',
        setup: 'Buy ATM call + ATM put (same strike, expiration)',
        maxProfit: 'Unlimited',
        maxLoss: 'Total premium paid',
        idealVolatility: 'EXPECTING_INCREASE',
        timeDecay: 'VERY_NEGATIVE'
      },
      'LONG_STRANGLE': {
        name: 'Long Strangle',
        type: 'VOLATILE',
        riskLevel: 'MEDIUM',
        capitalRequired: 'LOW',
        bestConditions: ['HIGH_VOL_UNCERTAIN', 'NEWS_DRIVEN_VOLATILE'],
        description: 'Cheaper straddle, needs bigger move to profit',
        setup: 'Buy OTM call + OTM put (different strikes)',
        maxProfit: 'Unlimited',
        maxLoss: 'Total premium paid',
        idealVolatility: 'EXPECTING_INCREASE',
        timeDecay: 'VERY_NEGATIVE'
      },
      'SHORT_STRADDLE': {
        name: 'Short Straddle',
        type: 'NEUTRAL',
        riskLevel: 'VERY_HIGH',
        capitalRequired: 'HIGH',
        bestConditions: ['LOW_VOL_RANGE_BOUND'],
        description: 'Profit from stock not moving (high risk)',
        setup: 'Sell ATM call + ATM put',
        maxProfit: 'Premium collected',
        maxLoss: 'Unlimited',
        idealVolatility: 'LOW',
        timeDecay: 'POSITIVE'
      },

      // Protective Strategies
      'PROTECTIVE_PUT': {
        name: 'Protective Put',
        type: 'PROTECTIVE',
        riskLevel: 'LOW',
        capitalRequired: 'VERY_HIGH',
        bestConditions: ['BEARISH', 'HIGH_VOL_BEARISH', 'NEWS_DRIVEN_BEARISH'],
        description: 'Insurance for long stock position',
        setup: 'Own 100 shares, Buy 1 OTM put',
        maxProfit: 'Unlimited (stock upside)',
        maxLoss: 'Stock price - strike + premium',
        idealVolatility: 'HIGH',
        timeDecay: 'NEGATIVE'
      },
      'COLLAR': {
        name: 'Collar',
        type: 'PROTECTIVE',
        riskLevel: 'LOW',
        capitalRequired: 'VERY_HIGH',
        bestConditions: ['BEARISH', 'LOW_VOL_TRENDING_DOWN'],
        description: 'Protective put financed by selling call',
        setup: 'Own stock, Buy OTM put, Sell OTM call',
        maxProfit: 'Call strike - purchase price',
        maxLoss: 'Purchase price - put strike + net cost',
        idealVolatility: 'LOW',
        timeDecay: 'NEUTRAL'
      }
    };
  }

  // Score a strategy for given market conditions and stock
  scoreStrategy(strategyKey, marketConditions, stockData, stockNews) {
    const strategy = this.strategies[strategyKey];
    if (!strategy) return 0;

    let score = 50; // Start at neutral

    // Check if strategy fits market condition (most important factor)
    if (strategy.bestConditions.includes(marketConditions.overallCondition)) {
      score += 25; // Major boost for matching condition
    }

    // Check if strategy type matches market trend
    const trendMatch = this.checkTrendMatch(strategy.type, marketConditions.marketTrend);
    score += trendMatch;

    // Volatility matching
    const volMatch = this.checkVolatilityMatch(strategy.idealVolatility, marketConditions.volatilityRegime);
    score += volMatch;

    // Stock-specific factors
    const stockScore = this.scoreStockForStrategy(strategy, stockData, stockNews);
    score += stockScore;

    // News alignment
    const newsScore = this.scoreNewsForStrategy(strategy, marketConditions.news, stockNews);
    score += newsScore;

    // Risk adjustment based on market uncertainty
    if (marketConditions.volatilityRegime === 'VERY_HIGH' && strategy.riskLevel === 'VERY_HIGH') {
      score -= 15; // Penalize very high risk in uncertain markets
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  checkTrendMatch(strategyType, marketTrend) {
    const trendMap = {
      'BULLISH': ['STRONG_BULLISH', 'BULLISH'],
      'BEARISH': ['STRONG_BEARISH', 'BEARISH'],
      'NEUTRAL': ['NEUTRAL'],
      'VOLATILE': ['NEUTRAL', 'STRONG_BULLISH', 'STRONG_BEARISH'],
      'NEUTRAL_BEARISH': ['NEUTRAL', 'BEARISH'],
      'PROTECTIVE': ['BEARISH', 'STRONG_BEARISH']
    };

    const matchingTrends = trendMap[strategyType] || [];
    return matchingTrends.includes(marketTrend) ? 10 : 0;
  }

  checkVolatilityMatch(idealVol, currentVol) {
    const volMap = {
      'LOW': ['VERY_LOW', 'LOW'],
      'LOW_TO_NORMAL': ['LOW', 'NORMAL'],
      'NORMAL': ['NORMAL'],
      'HIGH': ['HIGH', 'VERY_HIGH'],
      'EXPECTING_INCREASE': ['NORMAL', 'HIGH', 'VERY_HIGH'],
      'ANY': ['VERY_LOW', 'LOW', 'NORMAL', 'HIGH', 'VERY_HIGH']
    };

    const matchingVols = volMap[idealVol] || [];
    return matchingVols.includes(currentVol) ? 10 : -5;
  }

  scoreStockForStrategy(strategy, stockData, stockNews) {
    let score = 0;

    // High momentum stocks good for directional plays
    if (Math.abs(stockData.changePercent) > 2) {
      if (strategy.type === 'BULLISH' && stockData.changePercent > 0) score += 10;
      if (strategy.type === 'BEARISH' && stockData.changePercent < 0) score += 10;
    }

    // Low movement stocks good for neutral strategies
    if (Math.abs(stockData.changePercent) < 0.5) {
      if (strategy.type === 'NEUTRAL') score += 10;
    }

    // High volume indicates good options liquidity
    if (stockData.volume > stockData.avgVolume * 1.2) {
      score += 5;
    }

    return score;
  }

  scoreNewsForStrategy(strategy, marketNews, stockNews) {
    let score = 0;

    // Bullish news supports bullish strategies
    if (stockNews && stockNews.sentimentScore > 60 && strategy.type === 'BULLISH') {
      score += 10;
    }

    // Bearish news supports bearish strategies
    if (stockNews && stockNews.sentimentScore < 40 && strategy.type === 'BEARISH') {
      score += 10;
    }

    // Neutral news good for neutral strategies
    if (stockNews && stockNews.sentimentScore >= 45 && stockNews.sentimentScore <= 55 && strategy.type === 'NEUTRAL') {
      score += 10;
    }

    // High news activity suggests volatility
    if (stockNews && stockNews.totalResults > 20 && strategy.type === 'VOLATILE') {
      score += 10;
    }

    return score;
  }

  // Generate detailed rationale for why a strategy was chosen
  generateRationale(strategyKey, marketConditions, stockData, stockNews, score) {
    const strategy = this.strategies[strategyKey];
    const reasons = [];

    // Market condition reasoning
    if (strategy.bestConditions.includes(marketConditions.overallCondition)) {
      reasons.push(`✅ Perfect match for ${marketConditions.overallCondition.replace(/_/g, ' ').toLowerCase()} market conditions`);
    }

    // Volatility reasoning
    if (marketConditions.vix.level < 15 && strategy.idealVolatility === 'LOW') {
      reasons.push(`✅ Low VIX (${marketConditions.vix.level}) favors income strategies like ${strategy.name}`);
    } else if (marketConditions.vix.level > 25 && strategy.idealVolatility === 'HIGH') {
      reasons.push(`✅ Elevated VIX (${marketConditions.vix.level}) supports directional plays`);
    }

    // Stock momentum reasoning
    if (Math.abs(stockData.changePercent) > 2) {
      reasons.push(`✅ Strong ${stockData.changePercent > 0 ? 'upward' : 'downward'} momentum (${Math.abs(stockData.changePercent).toFixed(2)}%)`);
    } else if (Math.abs(stockData.changePercent) < 0.5) {
      reasons.push(`✅ Low volatility movement ideal for range-bound strategies`);
    }

    // News reasoning
    if (stockNews && stockNews.totalResults > 0) {
      if (stockNews.sentimentScore > 60) {
        reasons.push(`✅ Positive news sentiment (${stockNews.sentimentScore}/100) supports bullish bias`);
      } else if (stockNews.sentimentScore < 40) {
        reasons.push(`✅ Negative news sentiment (${stockNews.sentimentScore}/100) supports bearish positioning`);
      }
    }

    // Volume reasoning
    if (stockData.volume > stockData.avgVolume * 1.5) {
      reasons.push(`✅ High trading volume (${((stockData.volume / stockData.avgVolume - 1) * 100).toFixed(0)}% above average) ensures good liquidity`);
    }

    // Risk/reward reasoning
    reasons.push(`✅ Risk level: ${strategy.riskLevel}, Capital required: ${strategy.capitalRequired}`);
    reasons.push(`✅ Max profit: ${strategy.maxProfit}, Max loss: ${strategy.maxLoss}`);

    return reasons;
  }

  // Get strategy details for display
  getStrategyDetails(strategyKey) {
    return this.strategies[strategyKey];
  }

  // Get all strategies that match a condition
  getStrategiesForCondition(condition) {
    return Object.keys(this.strategies).filter(key => 
      this.strategies[key].bestConditions.includes(condition)
    );
  }
}

module.exports = new OptionsStrategyEngine();