// Top 50 stocks with high options liquidity
module.exports = {
  stocks: [
    // Tech Giants
    { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology', avgVolume: 50000000 },
    { symbol: 'MSFT', name: 'Microsoft', sector: 'Technology', avgVolume: 20000000 },
    { symbol: 'GOOGL', name: 'Alphabet', sector: 'Technology', avgVolume: 15000000 },
    { symbol: 'AMZN', name: 'Amazon', sector: 'Technology', avgVolume: 25000000 },
    { symbol: 'NVDA', name: 'Nvidia', sector: 'Technology', avgVolume: 40000000 },
    { symbol: 'META', name: 'Meta Platforms', sector: 'Technology', avgVolume: 12000000 },
    { symbol: 'TSLA', name: 'Tesla', sector: 'Automotive', avgVolume: 80000000 },
    { symbol: 'AMD', name: 'AMD', sector: 'Technology', avgVolume: 30000000 },
    { symbol: 'NFLX', name: 'Netflix', sector: 'Entertainment', avgVolume: 8000000 },
    { symbol: 'INTC', name: 'Intel', sector: 'Technology', avgVolume: 25000000 },
    
    // ETFs (Very liquid)
    { symbol: 'SPY', name: 'S&P 500 ETF', sector: 'Index', avgVolume: 70000000 },
    { symbol: 'QQQ', name: 'Nasdaq 100 ETF', sector: 'Index', avgVolume: 40000000 },
    { symbol: 'IWM', name: 'Russell 2000 ETF', sector: 'Index', avgVolume: 25000000 },
    { symbol: 'DIA', name: 'Dow Jones ETF', sector: 'Index', avgVolume: 5000000 },
    
    // Finance
    { symbol: 'JPM', name: 'JPMorgan Chase', sector: 'Finance', avgVolume: 10000000 },
    { symbol: 'BAC', name: 'Bank of America', sector: 'Finance', avgVolume: 30000000 },
    { symbol: 'WFC', name: 'Wells Fargo', sector: 'Finance', avgVolume: 15000000 },
    { symbol: 'GS', name: 'Goldman Sachs', sector: 'Finance', avgVolume: 2000000 },
    { symbol: 'MS', name: 'Morgan Stanley', sector: 'Finance', avgVolume: 5000000 },
    { symbol: 'C', name: 'Citigroup', sector: 'Finance', avgVolume: 12000000 },
    
    // Healthcare
    { symbol: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare', avgVolume: 8000000 },
    { symbol: 'UNH', name: 'UnitedHealth', sector: 'Healthcare', avgVolume: 3000000 },
    { symbol: 'PFE', name: 'Pfizer', sector: 'Healthcare', avgVolume: 20000000 },
    { symbol: 'ABBV', name: 'AbbVie', sector: 'Healthcare', avgVolume: 5000000 },
    
    // Retail & Consumer
    { symbol: 'WMT', name: 'Walmart', sector: 'Retail', avgVolume: 7000000 },
    { symbol: 'HD', name: 'Home Depot', sector: 'Retail', avgVolume: 3000000 },
    { symbol: 'MCD', name: 'McDonald\'s', sector: 'Consumer', avgVolume: 2500000 },
    { symbol: 'NKE', name: 'Nike', sector: 'Consumer', avgVolume: 5000000 },
    { symbol: 'SBUX', name: 'Starbucks', sector: 'Consumer', avgVolume: 6000000 },
    { symbol: 'DIS', name: 'Disney', sector: 'Entertainment', avgVolume: 8000000 },
    
    // Energy
    { symbol: 'XOM', name: 'ExxonMobil', sector: 'Energy', avgVolume: 15000000 },
    { symbol: 'CVX', name: 'Chevron', sector: 'Energy', avgVolume: 7000000 },
    { symbol: 'COP', name: 'ConocoPhillips', sector: 'Energy', avgVolume: 5000000 },
    
    // Industrial
    { symbol: 'BA', name: 'Boeing', sector: 'Industrial', avgVolume: 6000000 },
    { symbol: 'CAT', name: 'Caterpillar', sector: 'Industrial', avgVolume: 3000000 },
    { symbol: 'GE', name: 'General Electric', sector: 'Industrial', avgVolume: 40000000 },
    
    // Communication
    { symbol: 'T', name: 'AT&T', sector: 'Telecom', avgVolume: 25000000 },
    { symbol: 'VZ', name: 'Verizon', sector: 'Telecom', avgVolume: 12000000 },
    { symbol: 'CMCSA', name: 'Comcast', sector: 'Media', avgVolume: 15000000 },
    
    // Semiconductors
    { symbol: 'TSM', name: 'Taiwan Semi', sector: 'Technology', avgVolume: 8000000 },
    { symbol: 'AVGO', name: 'Broadcom', sector: 'Technology', avgVolume: 2000000 },
    { symbol: 'QCOM', name: 'Qualcomm', sector: 'Technology', avgVolume: 7000000 },
    
    // Other Tech
    { symbol: 'CRM', name: 'Salesforce', sector: 'Technology', avgVolume: 5000000 },
    { symbol: 'ORCL', name: 'Oracle', sector: 'Technology', avgVolume: 6000000 },
    { symbol: 'CSCO', name: 'Cisco', sector: 'Technology', avgVolume: 15000000 },
    { symbol: 'ADBE', name: 'Adobe', sector: 'Technology', avgVolume: 2500000 },
    
    // Payments
    { symbol: 'V', name: 'Visa', sector: 'Finance', avgVolume: 6000000 },
    { symbol: 'MA', name: 'Mastercard', sector: 'Finance', avgVolume: 3000000 },
    { symbol: 'PYPL', name: 'PayPal', sector: 'Finance', avgVolume: 10000000 },
    { symbol: 'SQ', name: 'Block (Square)', sector: 'Finance', avgVolume: 8000000 }
  ],
  
  // Market indicators for analysis
  indicators: [
    { symbol: 'SPY', name: 'S&P 500', type: 'market' },
    { symbol: 'QQQ', name: 'Nasdaq 100', type: 'market' },
    { symbol: 'IWM', name: 'Russell 2000', type: 'market' },
    { symbol: '^VIX', name: 'VIX', type: 'volatility' }
  ],
  
  // Helper function to get stock by symbol
  getStock(symbol) {
    return this.stocks.find(s => s.symbol === symbol);
  },
  
  // Get stocks by sector
  getStocksBySector(sector) {
    return this.stocks.filter(s => s.sector === sector);
  },
  
  // Get high volume stocks (for better options liquidity)
  getHighVolumeStocks(minVolume = 10000000) {
    return this.stocks.filter(s => s.avgVolume >= minVolume);
  }
};