const yahooFinance = require('./yahooFinance');
const newsService = require('./newsService');

class RecommendationEngine {
  async getRecommendation(symbol) {
    try {
      console.log(`📊 Analyzing ${symbol}...`);
      
      // Get stock data from Yahoo Finance
      const stockData = await yahooFinance.getQuote(symbol);
      
      if (!stockData || !stockData.price) {
        throw new Error(`Stock ${symbol} not found`);
      }

      // Get company name for better news search
      const companyName = newsService.getCompanyName(symbol);

      // Get news sentiment
      console.log(`📰 Fetching news for ${symbol}...`);
      const newsData = await newsService.getStockNews(symbol, companyName);
      
      // Calculate technical score based on stock data
      const technicalScore = this.calculateTechnicalScore(stockData);
      
      // Calculate final score (60% technical, 40% news sentiment)
      const finalScore = Math.round((technicalScore * 0.6) + (newsData.sentimentScore * 0.4));
      
      // Generate recommendation
      const recommendation = this.generateRecommendation(finalScore, stockData);
      
      // Generate analysis
      const analysis = this.generateAnalysis(symbol, stockData, technicalScore, newsData, finalScore);
      
      // Generate key factors
      const factors = this.generateFactors(stockData, newsData);

      return {
        symbol,
        recommendation,
        score: finalScore,
        stockData,
        news: newsData,
        technicalScore,
        analysis,
        factors,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`❌ Error analyzing ${symbol}:`, error.message);
      throw error;
    }
  }

  calculateTechnicalScore(stockData) {
    let score = 50; // Start neutral

    // Price momentum (comparing change percentage)
    if (stockData.changePercent > 5) score += 20;
    else if (stockData.changePercent > 2) score += 10;
    else if (stockData.changePercent > 0) score += 5;
    else if (stockData.changePercent < -5) score -= 20;
    else if (stockData.changePercent < -2) score -= 10;
    else if (stockData.changePercent < 0) score -= 5;

    // Volume analysis (high volume = strong signal)
    if (stockData.volume > stockData.avgVolume * 1.5) {
      score += stockData.changePercent > 0 ? 10 : -10;
    }

    // Price vs 52-week range
    if (stockData.fiftyTwoWeekHigh && stockData.fiftyTwoWeekLow) {
      const priceRange = stockData.fiftyTwoWeekHigh - stockData.fiftyTwoWeekLow;
      const pricePosition = (stockData.price - stockData.fiftyTwoWeekLow) / priceRange;
      
      if (pricePosition > 0.9) score -= 10; // Near high - might be overbought
      else if (pricePosition < 0.1) score += 10; // Near low - might be oversold
    }

    // Market cap consideration (larger = more stable)
    const marketCapValue = this.parseMarketCap(stockData.marketCap);
    if (marketCapValue > 100) score += 5; // Large cap bonus

    return Math.max(0, Math.min(100, score));
  }

  generateRecommendation(score, stockData) {
    if (score >= 80) return 'Strong Buy';
    if (score >= 65) return 'Buy';
    if (score >= 45) return 'Hold';
    if (score >= 30) return 'Sell';
    return 'Strong Sell';
  }

  generateAnalysis(symbol, stockData, technicalScore, newsData, finalScore) {
    const trend = stockData.changePercent > 0 ? 'positive' : 'negative';
    const momentum = Math.abs(stockData.changePercent) > 2 ? 'strong' : 'moderate';
    
    let analysis = `${symbol} is currently trading at $${stockData.price} with ${momentum} ${trend} momentum. `;
    analysis += `The stock has ${stockData.changePercent > 0 ? 'gained' : 'lost'} ${Math.abs(stockData.changePercent).toFixed(2)}% today. `;
    analysis += `Technical analysis shows a score of ${technicalScore}/100. `;
    
    if (newsData.articles && newsData.articles.length > 0) {
      analysis += `Recent news sentiment is ${newsData.sentiment} (${newsData.sentimentScore}/100) based on ${newsData.totalResults} articles. `;
    } else {
      analysis += `Limited news coverage available for sentiment analysis. `;
    }
    
    analysis += `Overall recommendation score: ${finalScore}/100.`;
    
    return analysis;
  }

  generateFactors(stockData, newsData) {
    const factors = [];
    
    // Price movement
    if (Math.abs(stockData.changePercent) > 2) {
      factors.push(`${Math.abs(stockData.changePercent).toFixed(2)}% price movement indicating ${stockData.changePercent > 0 ? 'bullish' : 'bearish'} momentum`);
    }
    
    // Volume
    if (stockData.volume > stockData.avgVolume * 1.2) {
      factors.push(`Trading volume ${((stockData.volume / stockData.avgVolume - 1) * 100).toFixed(0)}% above average`);
    }
    
    // Market cap
    factors.push(`Market cap: ${stockData.marketCap} (${this.getMarketCapCategory(stockData.marketCap)})`);
    
    // News sentiment
    if (newsData.articles && newsData.articles.length > 0) {
      factors.push(`News sentiment: ${newsData.sentiment} based on ${newsData.totalResults} recent articles`);
    }
    
    // 52-week position
    if (stockData.fiftyTwoWeekHigh && stockData.fiftyTwoWeekLow) {
      const range = ((stockData.price - stockData.fiftyTwoWeekLow) / (stockData.fiftyTwoWeekHigh - stockData.fiftyTwoWeekLow) * 100).toFixed(0);
      factors.push(`Trading at ${range}% of 52-week range`);
    }

    return factors;
  }

  parseMarketCap(marketCapString) {
    if (!marketCapString) return 0;
    const num = parseFloat(marketCapString);
    if (marketCapString.includes('T')) return num * 1000;
    if (marketCapString.includes('B')) return num;
    if (marketCapString.includes('M')) return num / 1000;
    return 0;
  }

  getMarketCapCategory(marketCapString) {
    const value = this.parseMarketCap(marketCapString);
    if (value > 200) return 'Mega Cap';
    if (value > 10) return 'Large Cap';
    if (value > 2) return 'Mid Cap';
    if (value > 0.3) return 'Small Cap';
    return 'Micro Cap';
  }
}

module.exports = new RecommendationEngine();