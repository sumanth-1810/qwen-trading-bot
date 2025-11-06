const axios = require('axios');

class LLMService {
  constructor() {
    this.ollamaUrl = 'http://localhost:11434/api/generate';
    this.model = 'qwen3:4b';
  }

  // Main function: Get LLM to analyze market and recommend strategy
  async analyzeAndRecommend(marketConditions, stockData, newsData) {
    try {
      console.log(`🤖 Asking Qwen to analyze ${stockData.symbol}...`);

      const prompt = this.buildAnalysisPrompt(marketConditions, stockData, newsData);
      const response = await this.callQwen(prompt);
      const parsed = this.parseResponse(response, stockData.symbol);

      console.log(`✅ Qwen recommended: ${parsed.strategy} (${parsed.confidence}/100)`);
      return parsed;

    } catch (error) {
      console.error(`❌ LLM error for ${stockData.symbol}:`, error.message);
      
      // Return fallback recommendation instead of throwing
      return this.getFallbackRecommendation(stockData, marketConditions);
    }
  }

  // Build the prompt for the LLM
  buildAnalysisPrompt(marketConditions, stockData, newsData) {
    return `You are an expert options trader. Analyze this data and recommend ONE options strategy.

MARKET CONDITIONS:
- Trend: ${marketConditions.marketTrend}
- SPY: $${marketConditions.spy.price} (${marketConditions.spy.change > 0 ? '+' : ''}${marketConditions.spy.change}%)
- VIX: ${marketConditions.vix.level} (${marketConditions.volatilityRegime})
- News Sentiment: ${marketConditions.news.sentiment} (${marketConditions.news.score}/100)

STOCK: ${stockData.symbol}
- Price: $${stockData.price}
- Change: ${stockData.changePercent}%
- Volume: ${stockData.volume?.toLocaleString()}
- News: ${newsData.sentiment} (${newsData.sentimentScore}/100)

AVAILABLE STRATEGIES:
Long Call, Bull Call Spread, Cash-Secured Put, Long Put, Bear Put Spread, Covered Call, Iron Condor, Iron Butterfly, Calendar Spread, Long Straddle, Long Strangle, Protective Put, Collar

RESPOND IN THIS EXACT FORMAT (BE BRIEF):
STRATEGY: [exact name from list]
CONFIDENCE: [number 0-100]
TYPE: [BULLISH/BEARISH/NEUTRAL/VOLATILE]

RATIONALE:
- [Clear reason 1]
- [Clear reason 2]
- [Clear reason 3]

SETUP:
Strikes: [brief guidance]
Expiration: [timeframe]

EXIT:
- [Exit rule 1]
- [Exit rule 2]

RISK:
- [Risk rule 1]
- [Risk rule 2]

Keep response under 400 words. Be concise and specific.`;
  }

  // Call Qwen via Ollama API with better error handling
  async callQwen(prompt) {
    try {
      // First check if Ollama is running
      const healthCheck = await axios.get('http://localhost:11434/api/tags', {
        timeout: 5000
      }).catch(() => null);
      
      if (!healthCheck) {
        throw new Error('Ollama server not responding. Make sure Ollama app is running.');
      }

      const response = await axios.post(this.ollamaUrl, {
        model: this.model,
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9,
          num_predict: 1000,  // Allow longer responses
          num_ctx: 2048       // Context window
        }
      }, {
        timeout: 240000,  // 4 minutes per stock
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.data || !response.data.response) {
        throw new Error('Invalid response structure from Ollama');
      }

      return response.data.response;
      
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        throw new Error('Ollama not running. Open Ollama app or run: ollama serve');
      }
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        throw new Error('Qwen response took too long (>4 minutes). Model may be overloaded.');
      }
      if (error.response) {
        console.error('Ollama API error:', error.response.status, error.response.data);
        throw new Error(`Ollama API error ${error.response.status}: ${JSON.stringify(error.response.data)}`);
      }
      throw error;
    }
  }

  // Parse LLM response with robust error handling
  parseResponse(llmResponse, symbol = 'UNKNOWN') {
    console.log(`\n🤖 Qwen Response for ${symbol}:\n${llmResponse.substring(0, 500)}...\n`);

    // Handle incomplete or invalid responses
    if (!llmResponse || llmResponse.length < 50) {
      console.warn(`⚠️  Response too short for ${symbol}, using defaults`);
      return this.getDefaultParsedResponse();
    }

    // Extract fields with better regex and error handling
    const strategyMatch = llmResponse.match(/STRATEGY:\s*([^\n]+)/i);
    const confidenceMatch = llmResponse.match(/CONFIDENCE:\s*(\d+)/i);
    const typeMatch = llmResponse.match(/TYPE:\s*(\w+)/i);

    // Extract rationale - look for bullet points
    const rationaleMatch = llmResponse.match(/RATIONALE:\s*([\s\S]*?)(?=SETUP:|EXIT:|RISK:|$)/i);
    const rationaleText = rationaleMatch ? rationaleMatch[1] : '';
    const rationale = rationaleText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.match(/^-\s*.+/))
      .map(line => line.replace(/^-\s*/, '').trim())
      .filter(line => line.length > 10 && line.length < 200);

    // Extract setup
    const setupMatch = llmResponse.match(/SETUP:\s*([\s\S]*?)(?=EXIT:|RISK:|$)/i);
    let setupText = setupMatch ? setupMatch[1].trim() : '';
    // Clean up setup text
    setupText = setupText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join(' ')
      .substring(0, 300);

    // Extract exit criteria
    const exitMatch = llmResponse.match(/EXIT:\s*([\s\S]*?)(?=RISK:|$)/i);
    const exitText = exitMatch ? exitMatch[1] : '';
    const exitCriteria = exitText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.startsWith('-'))
      .map(line => line.replace(/^-\s*/, '').trim())
      .filter(line => line.length > 5 && line.length < 150);

    // Extract risk management
    const riskMatch = llmResponse.match(/RISK:\s*([\s\S]*?)$/i);
    const riskText = riskMatch ? riskMatch[1] : '';
    const riskManagement = riskText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.startsWith('-'))
      .map(line => line.replace(/^-\s*/, '').trim())
      .filter(line => line.length > 5 && line.length < 150);

    // Return with defaults if parsing failed
    return {
      strategy: strategyMatch ? strategyMatch[1].trim() : 'Bull Call Spread',
      confidence: confidenceMatch ? Math.min(100, Math.max(0, parseInt(confidenceMatch[1]))) : 60,
      type: typeMatch ? typeMatch[1].trim().toUpperCase() : 'NEUTRAL',
      rationale: rationale.length > 0 ? rationale.slice(0, 5) : [
        'Market conditions analyzed by AI',
        'Stock momentum and volume considered',
        'News sentiment factored into decision'
      ],
      setupText: setupText.length > 10 ? setupText : 'Use ATM strikes, 30-45 DTE. Monitor position daily.',
      exitCriteria: exitCriteria.length > 0 ? exitCriteria.slice(0, 3) : [
        'Close at 50% of max profit',
        'Cut losses at 50% of premium paid'
      ],
      riskManagement: riskManagement.length > 0 ? riskManagement.slice(0, 3) : [
        'Risk maximum 2-3% of portfolio per trade',
        'Use stop losses at predetermined levels'
      ],
      fullResponse: llmResponse
    };
  }

  // Fallback recommendation when LLM fails
  getFallbackRecommendation(stockData, marketConditions) {
    console.log(`⚠️  Using fallback recommendation for ${stockData.symbol}`);
    
    // Simple logic based on price movement
    let strategy = 'Iron Condor';
    let type = 'NEUTRAL';
    let confidence = 55;
    
    if (stockData.changePercent > 2) {
      strategy = 'Bull Call Spread';
      type = 'BULLISH';
      confidence = 60;
    } else if (stockData.changePercent < -2) {
      strategy = 'Bear Put Spread';
      type = 'BEARISH';
      confidence = 60;
    }

    return {
      strategy,
      confidence,
      type,
      rationale: [
        'Fallback recommendation due to LLM timeout',
        `Stock showing ${Math.abs(stockData.changePercent).toFixed(2)}% movement`,
        'Using simple rule-based logic'
      ],
      setupText: 'Standard setup: ATM strikes, 30-45 days to expiration',
      exitCriteria: [
        'Close at 50% profit',
        'Exit if underlying moves against position significantly'
      ],
      riskManagement: [
        'Risk max 2-3% per trade',
        'Use stop losses'
      ],
      fullResponse: 'Fallback - LLM unavailable'
    };
  }

  // Default parsed response structure
  getDefaultParsedResponse() {
    return {
      strategy: 'Iron Condor',
      confidence: 50,
      type: 'NEUTRAL',
      rationale: ['Default strategy due to incomplete LLM response'],
      setupText: 'Standard setup recommended',
      exitCriteria: ['Close at 50% profit', 'Cut losses at 50%'],
      riskManagement: ['Risk max 2-3% per trade'],
      fullResponse: 'Incomplete response'
    };
  }

  // Test connection
  async testConnection() {
    try {
      const response = await axios.post(this.ollamaUrl, {
        model: this.model,
        prompt: "Say 'Hello!' in 3 words.",
        stream: false
      }, { timeout: 30000 });

      console.log('✅ Qwen connected:', response.data.response);
      return true;
    } catch (error) {
      console.error('❌ Qwen connection failed:', error.message);
      return false;
    }
  }
}

module.exports = new LLMService();