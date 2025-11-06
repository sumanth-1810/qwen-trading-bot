const axios = require('axios');

class NewsService {
  constructor() {
    this.apiKey = process.env.NEWS_API_KEY;
    this.baseUrl = 'https://newsapi.org/v2';
  }

  async getStockNews(symbol, companyName = null) {
    try {
      // Search for news about the stock
      const searchQuery = companyName || symbol;
      
      const response = await axios.get(`${this.baseUrl}/everything`, {
        params: {
          q: `${searchQuery} stock OR ${symbol}`,
          language: 'en',
          sortBy: 'publishedAt',
          pageSize: 10,
          apiKey: this.apiKey
        },
        timeout: 10000
      });

      if (!response.data.articles || response.data.articles.length === 0) {
        console.log(`⚠️  No news found for ${symbol}`);
        return {
          articles: [],
          totalResults: 0,
          sentiment: 'neutral',
          sentimentScore: 50
        };
      }

      const articles = response.data.articles.map(article => ({
        title: article.title,
        description: article.description,
        url: article.url,
        source: article.source.name,
        publishedAt: article.publishedAt,
        author: article.author,
        urlToImage: article.urlToImage
      }));

      // Analyze sentiment from headlines and descriptions
      const sentiment = this.analyzeSentiment(articles);

      console.log(`📰 Found ${articles.length} news articles for ${symbol}`);

      return {
        articles: articles.slice(0, 5), // Return top 5
        totalResults: response.data.totalResults,
        sentiment: sentiment.label,
        sentimentScore: sentiment.score,
        summary: this.generateNewsSummary(articles, sentiment)
      };
    } catch (error) {
      if (error.response?.status === 426) {
        console.error('❌ NewsAPI: Upgrade required (free tier limit reached)');
      } else if (error.response?.status === 429) {
        console.error('❌ NewsAPI: Rate limit exceeded');
      } else {
        console.error('❌ NewsAPI error:', error.message);
      }
      
      // Return neutral sentiment if API fails
      return {
        articles: [],
        totalResults: 0,
        sentiment: 'neutral',
        sentimentScore: 50,
        summary: 'Unable to fetch news at this time.'
      };
    }
  }

  analyzeSentiment(articles) {
    if (!articles || articles.length === 0) {
      return { label: 'neutral', score: 50 };
    }

    let score = 50; // Start neutral
    let positiveCount = 0;
    let negativeCount = 0;

    // Keywords for sentiment analysis
    const positiveWords = [
      'surge', 'soar', 'gain', 'profit', 'growth', 'success', 'beat', 
      'strong', 'bullish', 'rally', 'up', 'rise', 'jump', 'boost',
      'upgrade', 'buy', 'outperform', 'positive', 'record', 'high',
      'innovation', 'breakthrough', 'leading', 'wins', 'expansion'
    ];

    const negativeWords = [
      'fall', 'drop', 'loss', 'decline', 'weak', 'bearish', 'down',
      'plunge', 'crash', 'sell', 'downgrade', 'concern', 'risk',
      'warning', 'trouble', 'struggle', 'miss', 'disappointing',
      'underperform', 'negative', 'lawsuit', 'investigation', 'layoff'
    ];

    articles.forEach(article => {
      const text = `${article.title} ${article.description || ''}`.toLowerCase();
      
      positiveWords.forEach(word => {
        if (text.includes(word)) {
          positiveCount++;
          score += 2;
        }
      });

      negativeWords.forEach(word => {
        if (text.includes(word)) {
          negativeCount++;
          score -= 2;
        }
      });
    });

    // Normalize score to 0-100
    score = Math.max(0, Math.min(100, score));

    // Determine sentiment label
    let label = 'neutral';
    if (score >= 65) label = 'bullish';
    else if (score >= 55) label = 'slightly bullish';
    else if (score <= 35) label = 'bearish';
    else if (score <= 45) label = 'slightly bearish';

    console.log(`📊 News sentiment: ${label} (${positiveCount} positive, ${negativeCount} negative keywords)`);

    return { label, score };
  }

  generateNewsSummary(articles, sentiment) {
    if (!articles || articles.length === 0) {
      return 'No recent news available for analysis.';
    }

    const newsCount = articles.length;
    const recentHours = this.getRecencyDescription(articles[0].publishedAt);

    return `Found ${newsCount} recent news articles (most recent ${recentHours}). ` +
           `Overall news sentiment appears ${sentiment.label} based on headline analysis. ` +
           `Key topics include market performance, company developments, and analyst coverage.`;
  }

  getRecencyDescription(publishedAt) {
    const now = new Date();
    const published = new Date(publishedAt);
    const diffMs = now - published;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return 'within the last hour';
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays === 1) return 'yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return 'over a week ago';
  }

  // Get company name from symbol (basic mapping)
  getCompanyName(symbol) {
    const companies = {
      'TSLA': 'Tesla',
      'AAPL': 'Apple',
      'MSFT': 'Microsoft',
      'GOOGL': 'Google',
      'AMZN': 'Amazon',
      'META': 'Meta',
      'NVDA': 'Nvidia',
      'AMD': 'AMD',
      'INTC': 'Intel',
      'SPY': 'S&P 500',
      'QQQ': 'Nasdaq',
      'DIA': 'Dow Jones'
    };
    return companies[symbol] || symbol;
  }
}

module.exports = new NewsService();