class Cache {
  constructor() {
    this.cache = {};
  }

  get(key) {
    const item = this.cache[key];
    if (!item) return null;

    // Check if expired
    if (Date.now() > item.expiry) {
      delete this.cache[key];
      return null;
    }

    return item.data;
  }

  set(key, data, ttlSeconds = 3600) {
    this.cache[key] = {
      data,
      expiry: Date.now() + (ttlSeconds * 1000)
    };
  }

  del(key) {
    if (this.cache[key]) {
      delete this.cache[key];
      console.log(`🗑️  Deleted cache key: ${key}`);
      return true;
    }
    return false;
  }

  clear() {
    this.cache = {};
    console.log('🗑️  Cache cleared');
  }

  // Get all keys (for debugging)
  keys() {
    return Object.keys(this.cache);
  }
}

module.exports = new Cache();