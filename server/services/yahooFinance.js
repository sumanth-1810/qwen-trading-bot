const axios = require('axios');

class YahooFinanceService {
  constructor() {
    this.baseUrl = 'https://query1.finance.yahoo.com/v8/finance';
  }

  // Get current stock quote
  async getQuote(symbol) {
    try {
      const response = await axios.get(`${this.baseUrl}/chart/${symbol}`, {
        params: {
          interval: '1d',
          range: '1d'
        }
      });

      const data = response.data.chart.result[0];
      const quote = data.meta;
      const currentPrice = quote.regularMarketPrice;
      const previousClose = quote.chartPreviousClose;
      const change = currentPrice - previousClose;
      const changePercent = (change / previousClose) * 100;

      return {
        symbol: symbol,
        price: currentPrice,
        previousClose: previousClose,
        change: change.toFixed(2),
        changePercent: changePercent.toFixed(2),
        volume: quote.regularMarketVolume,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`Yahoo Finance error for ${symbol}:`, error.message);
      throw new Error(`Failed to fetch quote for ${symbol}`);
    }
  }

  // Get multiple quotes at once
  async getMultipleQuotes(symbols) {
    const promises = symbols.map(symbol => this.getQuote(symbol));
    const results = await Promise.allSettled(promises);
    
    return results
      .filter(result => result.status === 'fulfilled')
      .map(result => result.value);
  }

  // Get historical data for trend analysis
  async getHistoricalData(symbol, days = 30) {
    try {
      const response = await axios.get(`${this.baseUrl}/chart/${symbol}`, {
        params: {
          interval: '1d',
          range: `${days}d`
        }
      });

      const data = response.data.chart.result[0];
      const timestamps = data.timestamp;
      const prices = data.indicators.quote[0].close;

      return timestamps.map((timestamp, index) => ({
        date: new Date(timestamp * 1000).toISOString(),
        price: prices[index]
      }));
    } catch (error) {
      console.error(`Historical data error for ${symbol}:`, error.message);
      throw error;
    }
  }
}

module.exports = new YahooFinanceService();