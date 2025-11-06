class TradingBotStorage {
  constructor() {
    this.dbName = 'TradingBotDB';
    this.version = 1;
    this.db = null;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Store for search history
        if (!db.objectStoreNames.contains('searches')) {
          const searchStore = db.createObjectStore('searches', { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          searchStore.createIndex('timestamp', 'timestamp', { unique: false });
          searchStore.createIndex('query', 'query', { unique: false });
        }
        
        // Store for favorite searches
        if (!db.objectStoreNames.contains('favorites')) {
          db.createObjectStore('favorites', { 
            keyPath: 'id', 
            autoIncrement: true 
          });
        }
        
        // Store for chat messages
        if (!db.objectStoreNames.contains('messages')) {
          const msgStore = db.createObjectStore('messages', { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          msgStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  async saveSearch(query, results, summary) {
    const transaction = this.db.transaction(['searches'], 'readwrite');
    const store = transaction.objectStore('searches');
    
    return new Promise((resolve, reject) => {
      const request = store.add({
        query,
        results,
        summary,
        timestamp: Date.now()
      });
      
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getSearchHistory(limit = 50) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['searches'], 'readonly');
      const store = transaction.objectStore('searches');
      const index = store.index('timestamp');
      const request = index.openCursor(null, 'prev');
      
      const results = [];
      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor && results.length < limit) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async saveFavorite(query, results) {
    const transaction = this.db.transaction(['favorites'], 'readwrite');
    const store = transaction.objectStore('favorites');
    
    return new Promise((resolve, reject) => {
      const request = store.add({
        query,
        results,
        timestamp: Date.now()
      });
      
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getFavorites() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['favorites'], 'readonly');
      const store = transaction.objectStore('favorites');
      const request = store.getAll();
      
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async clearHistory() {
    const transaction = this.db.transaction(['searches'], 'readwrite');
    const store = transaction.objectStore('searches');
    return store.clear();
  }
}

const storage = new TradingBotStorage();
export default storage;