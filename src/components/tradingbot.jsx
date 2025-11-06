import React, { useState, useRef, useEffect } from 'react';
import { Send, Search, TrendingUp, AlertTriangle, ExternalLink, Clock, Users, History, Star, Activity, Newspaper } from 'lucide-react';
import storage from '../utils/storage';

const TradingBot = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      content: {
        text: "👋 Hello! I'm your AI Trading Strategy Agent. I analyze the top 50 stocks daily and recommend the BEST options strategy for today's market conditions. Loading today's recommendation...",
        isWelcome: true
      },
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [dailyStrategy, setDailyStrategy] = useState(null);
  const [isLoadingDaily, setIsLoadingDaily] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize storage and load daily strategy
  useEffect(() => {
    const initStorage = async () => {
      try {
        await storage.init();
        console.log('Storage initialized successfully');
        
        // Load search history
        const history = await storage.getSearchHistory(10);
        setSearchHistory(history);
        console.log('Loaded search history:', history);
      } catch (error) {
        console.error('Failed to initialize storage:', error);
      }
    };
    
    const loadDailyStrategy = async () => {
      try {
        console.log('🔍 Loading today\'s best strategy...');
        const strategy = await getDailyStrategy();
        setDailyStrategy(strategy);
        
        // Add it as a message
        const botMessage = {
          id: Date.now(),
          type: 'bot',
          content: {
            isDailyStrategy: true,
            data: strategy,
            timestamp: new Date().toLocaleTimeString()
          },
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, botMessage]);
      } catch (error) {
        console.error('Failed to load daily strategy:', error);
        // Add error message
        const errorMessage = {
          id: Date.now(),
          type: 'bot',
          content: {
            error: 'Unable to load daily strategy. The analysis may be in progress. Please try refreshing in a few moments.',
            isError: true
          },
          timestamp: new Date()
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    };
    
    initStorage();
    loadDailyStrategy();
  }, []);

  // Get daily best strategy
  const getDailyStrategy = async () => {
    try {
      setIsLoadingDaily(true);
      const response = await fetch(`http://localhost:3001/api/daily-strategy`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Daily Strategy Error:', error);
      throw error;
    } finally {
      setIsLoadingDaily(false);
    }
  };

  // Get recommendations from backend
  const getRecommendations = async (symbol) => {
    try {
      const response = await fetch(`http://localhost:3001/api/recommendations/${symbol}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  };

  const handleSearch = async () => {
    if (!input.trim()) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const searchQuery = input.trim().toUpperCase();
    setInput('');
    setIsSearching(true);

    try {
      // Get trading recommendations for any query
      console.log(`🔍 Fetching recommendations for ${searchQuery}...`);
      const recommendations = await getRecommendations(searchQuery);
      
      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        content: {
          query: searchQuery,
          isRecommendation: true,
          data: recommendations,
          searchTime: new Date().toLocaleTimeString()
        },
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
      
      // Save to IndexedDB
      try {
        await storage.saveSearch(
          searchQuery, 
          [],
          `${recommendations.recommendation} - Score: ${recommendations.score}`
        );
        const updatedHistory = await storage.getSearchHistory(10);
        setSearchHistory(updatedHistory);
      } catch (storageError) {
        console.error('Failed to save search:', storageError);
      }
      
    } catch (error) {
      console.error('Search error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        content: {
          error: `Sorry, I encountered an error: ${error.message}. Please make sure the backend server is running on port 3001.`,
          isError: true
        },
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleRefreshStrategy = async () => {
    try {
      setIsLoadingDaily(true);
      const response = await fetch(`http://localhost:3001/api/daily-strategy/refresh`, {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error('Failed to refresh');
      }
      
      const result = await response.json();
      setDailyStrategy(result.data);
      
      // Add refreshed strategy as new message
      const botMessage = {
        id: Date.now(),
        type: 'bot',
        content: {
          isDailyStrategy: true,
          data: result.data,
          timestamp: new Date().toLocaleTimeString()
        },
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      setIsLoadingDaily(false);
    }
  };

  const loadHistorySearch = (historyItem) => {
    setInput(historyItem.query);
    setShowHistory(false);
  };

  const clearSearchHistory = async () => {
    try {
      await storage.clearHistory();
      setSearchHistory([]);
      console.log('Search history cleared');
    } catch (error) {
      console.error('Failed to clear history:', error);
    }
  };

  const getSentimentColor = (sentiment) => {
    const sentimentLower = sentiment?.toLowerCase() || '';
    if (sentimentLower.includes('bullish')) {
      return 'text-green-600 bg-green-50';
    } else if (sentimentLower.includes('bearish')) {
      return 'text-red-600 bg-red-50';
    }
    return 'text-gray-600 bg-gray-50';
  };

  const getRecommendationColor = (recommendation) => {
    switch(recommendation?.toLowerCase()) {
      case 'strong buy':
        return 'bg-green-600 text-white';
      case 'buy':
        return 'bg-green-500 text-white';
      case 'hold':
        return 'bg-yellow-500 text-white';
      case 'sell':
        return 'bg-red-500 text-white';
      case 'strong sell':
        return 'bg-red-600 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const formatBotMessage = (content) => {
    if (content.isWelcome) {
      return <p className="text-gray-800">{content.text}</p>;
    }

    if (content.isError) {
      return (
        <div className="flex items-center space-x-2 text-red-600">
          <AlertTriangle className="w-5 h-5" />
          <p>{content.error}</p>
        </div>
      );
    }

    // Daily Strategy View
    if (content.isDailyStrategy) {
      const data = content.data;
      
      return (
        <div className="space-y-4">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 rounded-lg shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-2xl font-bold flex items-center space-x-2">
                  <Star className="w-7 h-7 fill-yellow-300 text-yellow-300" />
                  <span>TODAY'S OPTIMAL STRATEGY</span>
                </h3>
                <p className="text-sm text-purple-100 mt-1">
                  Analyzed {data.analysisMetadata.totalStocksAnalyzed} stocks • {data.analysisMetadata.totalStrategiesEvaluated} strategies evaluated
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold">{data.score}/100</div>
                <div className="text-sm text-purple-100">Confidence Score</div>
              </div>
            </div>
            <div className="bg-white bg-opacity-20 rounded-lg p-3">
              <p className="text-sm">📅 {data.analysisMetadata.analysisDate}</p>
              <p className="text-xs text-purple-100 mt-1">Next update: {data.analysisMetadata.nextUpdateTime}</p>
            </div>
          </div>

                      

          {/* Strategy Card */}
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 border-2 border-blue-300 rounded-lg p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h4 className="text-2xl font-bold text-gray-800 mb-1">{data.strategy.name}</h4>
                <p className="text-lg text-gray-600">{data.symbol} - {data.companyName}</p>
                <span className="inline-block mt-2 px-3 py-1 bg-blue-600 text-white rounded-full text-sm font-medium">
                  {data.sector}
                </span>
              </div>
              <div className="text-right">
                <div className={`px-4 py-2 rounded-lg font-bold text-white ${
                  data.strategy.type === 'BULLISH' ? 'bg-green-600' :
                  data.strategy.type === 'BEARISH' ? 'bg-red-600' :
                  data.strategy.type === 'NEUTRAL' ? 'bg-yellow-600' :
                  'bg-purple-600'
                }`}>
                  {data.strategy.type}
                </div>
                <div className="text-sm text-gray-600 mt-2">
                  Risk: {data.strategy.riskLevel}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 mb-4">
              <p className="text-gray-700 font-medium mb-2">📋 Strategy Description:</p>
              <p className="text-gray-600">{data.strategy.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-white rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Max Profit</p>
                <p className="font-semibold text-green-600">{data.strategy.maxProfit}</p>
              </div>
              <div className="bg-white rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Max Loss</p>
                <p className="font-semibold text-red-600">{data.strategy.maxLoss}</p>
              </div>
              <div className="bg-white rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Capital Required</p>
                <p className="font-semibold text-gray-800">{data.strategy.capitalRequired}</p>
              </div>
              <div className="bg-white rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Time Decay</p>
                <p className="font-semibold text-gray-800">{data.strategy.timeDecay}</p>
              </div>
            </div>
          </div>

          {/* Market Conditions */}
          <div className="bg-white border rounded-lg p-4">
            <h5 className="font-semibold text-gray-800 mb-3 flex items-center space-x-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <span>Current Market Conditions</span>
            </h5>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-xs text-gray-500 mb-1">Market Trend</p>
                <p className="font-semibold text-gray-800">{data.marketConditions.marketTrend.replace(/_/g, ' ')}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 mb-1">VIX Level</p>
                <p className="font-semibold text-gray-800">{data.marketConditions.vix.level}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500 mb-1">News Sentiment</p>
                <span className={`px-2 py-1 rounded-full text-sm font-medium ${getSentimentColor(data.marketConditions.news.sentiment)}`}>
                  {data.marketConditions.news.sentiment}
                </span>
              </div>
            </div>
          </div>

          {/* Stock Data */}
          {data.stockData && (
            <div className="bg-white border rounded-lg p-4">
              <h5 className="font-semibold text-gray-800 mb-3 flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span>Stock Information</span>
              </h5>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Current Price</p>
                  <p className="text-lg font-bold text-gray-800">${data.stockData.price}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Change</p>
                  <p className={`text-lg font-bold ${data.stockData.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {data.stockData.change >= 0 ? '+' : ''}{data.stockData.change} ({data.stockData.changePercent}%)
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Volume</p>
                  <p className="text-lg font-bold text-gray-800">{data.stockData.volume?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Market Cap</p>
                  <p className="text-lg font-bold text-gray-800">{data.stockData.marketCap}</p>
                </div>
              </div>
            </div>
          )}

          {/* Setup Details */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h5 className="font-semibold text-yellow-900 mb-3">🎯 Setup Details</h5>
            <div className="space-y-2 text-sm text-yellow-800">
              <p><strong>Current Stock Price:</strong> ${data.setupDetails.currentStockPrice}</p>
              <p><strong>Suggested Expiration:</strong> {data.setupDetails.suggestedExpiration}</p>
              {data.setupDetails.strikes && (
                <div>
                  <strong>Strikes:</strong>
                  <pre className="bg-white p-2 rounded mt-1 text-xs overflow-x-auto">
                    {JSON.stringify(data.setupDetails.strikes, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* Rationale */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h5 className="font-semibold text-blue-900 mb-3">💡 Why This Strategy?</h5>
            <ul className="space-y-2">
              {data.rationale.map((reason, index) => (
                <li key={index} className="text-sm text-blue-800">{reason}</li>
              ))}
            </ul>
          </div>

          {/* Exit Criteria */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h5 className="font-semibold text-green-900 mb-3">🚪 Exit Criteria</h5>
            <ul className="space-y-1">
              {data.setupDetails.exitCriteria.map((criteria, index) => (
                <li key={index} className="text-sm text-green-800">• {criteria}</li>
              ))}
            </ul>
          </div>

          {/* Risk Management */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h5 className="font-semibold text-red-900 mb-3">⚠️ Risk Management</h5>
            <ul className="space-y-1">
              {data.setupDetails.riskManagement.map((rule, index) => (
                <li key={index} className="text-sm text-red-800">• {rule}</li>
              ))}
            </ul>
          </div>
          
          

          {/* Alternative Strategies */}
          {data.alternativeStrategies && data.alternativeStrategies.length > 0 && (
            <div className="bg-white border rounded-lg p-4">
              <h5 className="font-semibold text-gray-800 mb-3">🔄 Alternative Strategies for {data.symbol}</h5>
              <div className="space-y-2">
                {data.alternativeStrategies.map((alt, index) => (
                  <div key={index} className="bg-gray-50 p-3 rounded flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-800">{alt.strategy.name}</p>
                      <p className="text-xs text-gray-600">{alt.strategy.type}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-blue-600">{alt.score}/100</p>
                      <p className="text-xs text-gray-500">Score</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top 10 Opportunities */}
          {data.topTenOpportunities && data.topTenOpportunities.length > 0 && (
            <div className="bg-white border rounded-lg p-4">
              <h5 className="font-semibold text-gray-800 mb-3">🔝 Top 10 Opportunities Today</h5>
              <div className="space-y-2">
                {data.topTenOpportunities.slice(0, 10).map((opp, index) => (
                  <div key={index} className="bg-gray-50 p-3 rounded flex justify-between items-center hover:bg-gray-100 transition-colors">
                    <div className="flex items-center space-x-3">
                      <span className="text-lg font-bold text-gray-400">{index + 1}</span>
                      <div>
                        <p className="font-medium text-gray-800">{opp.symbol} - {opp.strategy.name}</p>
                        <p className="text-xs text-gray-600">{opp.name} • {opp.sector}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-blue-600">{opp.score}/100</p>
                      <span className={`text-xs px-2 py-1 rounded ${
                        opp.strategy.type === 'BULLISH' ? 'bg-green-100 text-green-700' :
                        opp.strategy.type === 'BEARISH' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {opp.strategy.type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    // Trading Recommendation View (for individual stock searches)
    if (content.isRecommendation) {
      const data = content.data;
      
      return (
        <div className="space-y-4">
          {/* Header with Symbol and Recommendation */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border-l-4 border-blue-500">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-3">
                <Activity className="w-6 h-6 text-blue-600" />
                <div>
                  <h4 className="font-bold text-xl text-gray-800">{content.query}</h4>
                  <p className="text-sm text-gray-600">Trading Analysis Report</p>
                </div>
              </div>
              <div className={`px-4 py-2 rounded-lg font-bold ${getRecommendationColor(data.recommendation)}`}>
                {data.recommendation || 'N/A'}
              </div>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <span className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>{content.searchTime}</span>
              </span>
              <span>Score: {data.score || 'N/A'}/100</span>
              {data.technicalScore && <span>Technical: {data.technicalScore}/100</span>}
            </div>
          </div>

          {/* Stock Price Info */}
          {data.stockData && (
            <div className="bg-white border rounded-lg p-4">
              <h5 className="font-semibold text-gray-800 mb-3 flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span>Stock Information</span>
              </h5>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Current Price</p>
                  <p className="text-lg font-bold text-gray-800">${data.stockData.price}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Change</p>
                  <p className={`text-lg font-bold ${data.stockData.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {data.stockData.change >= 0 ? '+' : ''}{data.stockData.change} ({data.stockData.changePercent}%)
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Volume</p>
                  <p className="text-lg font-bold text-gray-800">{data.stockData.volume?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Market Cap</p>
                  <p className="text-lg font-bold text-gray-800">{data.stockData.marketCap}</p>
                </div>
              </div>
            </div>
          )}

          {/* News Sentiment */}
          {data.news && (
            <div className="bg-white border rounded-lg p-4">
              <h5 className="font-semibold text-gray-800 mb-3 flex items-center space-x-2">
                <Newspaper className="w-5 h-5 text-blue-600" />
                <span>News Sentiment Analysis</span>
              </h5>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Sentiment</p>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSentimentColor(data.news.sentiment)}`}>
                    {data.news.sentiment || 'neutral'}
                  </span>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Score</p>
                  <p className="text-lg font-bold text-gray-800">{data.news.sentimentScore}/100</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Articles</p>
                  <p className="text-lg font-bold text-gray-800">{data.news.totalResults || 0}</p>
                </div>
              </div>

              {/* News Summary */}
              {data.news.summary && (
                <div className="bg-blue-50 p-3 rounded mb-3">
                  <p className="text-sm text-blue-800">{data.news.summary}</p>
                </div>
              )}

              {/* Recent News Articles */}
              {data.news.articles && data.news.articles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Recent Headlines:</p>
                  {data.news.articles.map((article, index) => (
                    <div key={index} className="bg-gray-50 p-3 rounded border hover:bg-gray-100 transition-colors">
                      <div className="flex items-start justify-between mb-1">
                        <span className="text-xs text-blue-600 font-medium">{article.source}</span>
                        <span className="text-xs text-gray-400">
                          {new Date(article.publishedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-800 mb-1">{article.title}</p>
                      {article.description && (
                        <p className="text-xs text-gray-600 mb-2">{article.description.substring(0, 150)}...</p>
                      )}
                      <a 
                        href={article.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                      >
                        <span>Read full article</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Analysis Summary */}
          {data.analysis && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h6 className="font-medium text-blue-800 mb-2">📊 Analysis Summary</h6>
              <p className="text-sm text-blue-700">{data.analysis}</p>
            </div>
          )}

          {/* Factors */}
          {data.factors && data.factors.length > 0 && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h6 className="font-medium text-gray-800 mb-2">Key Factors:</h6>
              <ul className="text-sm text-gray-700 space-y-1">
                {data.factors.map((factor, index) => (
                  <li key={index}>• {factor}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
    }

    return <p className="text-gray-800">Unknown message format</p>;
  };

  const quickSearches = [
    "TSLA",
    "AAPL", 
    "NVDA",
    "MSFT",
    "SPY"
  ];

  return (
    <div className="flex flex-col h-screen max-w-5xl mx-auto bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Star className="w-6 h-6 fill-yellow-300 text-yellow-300" />
            <h1 className="text-xl font-bold">AI Trading Strategy Agent</h1>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleRefreshStrategy}
              disabled={isLoadingDaily}
              className="flex items-center space-x-1 px-3 py-1 bg-white bg-opacity-20 rounded-lg hover:bg-opacity-30 transition-colors disabled:opacity-50"
            >
              <Activity className={`w-4 h-4 ${isLoadingDaily ? 'animate-spin' : ''}`} />
              <span className="text-sm">Refresh</span>
            </button>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center space-x-1 px-3 py-1 bg-white bg-opacity
              -20 rounded-lg hover:bg-opacity-30 transition-colors"
            >
              <History className="w-4 h-4" />
              <span className="text-sm">History</span>
            </button>
          </div>
        </div>
        <p className="text-purple-100 text-sm mt-1">Daily analysis of 50 stocks • 15 strategy types • Real-time market conditions</p>
      </div>

      {/* History Panel */}
      {showHistory && (
        <div className="bg-white border-b p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-gray-700">Recent Searches</h3>
            {searchHistory.length > 0 && (
              <button
                onClick={clearSearchHistory}
                className="text-xs text-red-600 hover:text-red-800"
              >
                Clear History
              </button>
            )}
          </div>
          {searchHistory.length === 0 ? (
            <p className="text-sm text-gray-500">No search history yet</p>
          ) : (
            <div className="space-y-2">
              {searchHistory.map((item, index) => (
                <div
                  key={item.id || index}
                  onClick={() => loadHistorySearch(item)}
                  className="p-2 bg-gray-50 rounded cursor-pointer hover:bg-gray-100 transition-colors"
                >
                  <p className="text-sm font-medium text-gray-800">{item.query}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(item.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Searches */}
      <div className="bg-white border-b p-3">
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-gray-600 mr-2">Quick searches:</span>
          {quickSearches.map((search) => (
            <button
              key={search}
              onClick={() => setInput(search)}
              className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
            >
              {search}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-4xl px-4 py-3 rounded-lg shadow-sm ${
                message.type === 'user'
                  ? 'bg-blue-500 text-white ml-12'
                  : 'bg-white border mr-12'
              }`}
            >
              {message.type === 'user' ? (
                <p>{message.content}</p>
              ) : (
                formatBotMessage(message.content)
              )}
              <div className={`text-xs mt-2 ${
                message.type === 'user' ? 'text-blue-100' : 'text-gray-400'
              }`}>
                {message.timestamp.toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}

        {isSearching && (
          <div className="flex justify-start">
            <div className="bg-white border rounded-lg px-4 py-3 max-w-xs">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 animate-spin text-blue-500" />
                <span className="text-sm text-gray-600">Analyzing market data and news...</span>
              </div>
              <div className="flex space-x-1 mt-2">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        )}

        {isLoadingDaily && messages.length === 1 && (
          <div className="flex justify-start">
            <div className="bg-white border rounded-lg px-4 py-3 max-w-md">
              <div className="flex items-center space-x-2">
                <Star className="w-5 h-5 animate-pulse text-purple-500" />
                <span className="text-sm text-gray-600">Analyzing 50 stocks and evaluating strategies...</span>
              </div>
              <p className="text-xs text-gray-500 mt-2">This may take 2-3 minutes on first load</p>
              <div className="flex space-x-1 mt-2">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t p-4">
        <div className="flex space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search for a specific stock (e.g., TSLA, AAPL, NVDA)..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            disabled={isSearching}
          />
          <button
            onClick={handleSearch}
            disabled={!input.trim() || isSearching}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-1"
          >
            <Search className="w-4 h-4" />
            <span>Analyze</span>
          </button>
        </div> 
        <p className="text-xs text-gray-500 mt-2">
          💡 The daily strategy is automatically loaded. You can also search specific stocks for individual analysis.
        </p>
      </div>

      {/* Disclaimer */}
      <div className="bg-yellow-50 border-t border-yellow-200 p-3">
        <div className="flex items-center space-x-2 text-yellow-800">
          <AlertTriangle className="w-4 h-4" />
          <p className="text-sm">
            <strong>Disclaimer:</strong> This is for educational purposes only. Not financial advice. Options trading involves significant risk. Always do your own research and consult professionals.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TradingBot;