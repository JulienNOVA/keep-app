export class IndexedDBAdapter {
  constructor(dbName, version) {
    this.dbName = dbName;
    this.version = version;
    this.db = null;
  }

  init() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (event.oldVersion < 1) {
          const memories = db.createObjectStore('memories', { keyPath: 'id' });
          memories.createIndex('createdAt', 'createdAt', { unique: false });
          memories.createIndex('updatedAt', 'updatedAt', { unique: false });
          memories.createIndex('type', 'type', { unique: false });
          memories.createIndex('deletedAt', 'deletedAt', { unique: false });

          const attachments = db.createObjectStore('attachments', { keyPath: 'id' });
          attachments.createIndex('memoryId', 'memoryId', { unique: false });
          attachments.createIndex('createdAt', 'createdAt', { unique: false });
        }
        if (event.oldVersion < 2) {
          const tx = event.target.transaction;
          const memories = tx.objectStore('memories');
          if (!memories.indexNames.contains('syncStatus')) {
            memories.createIndex('syncStatus', 'metadata.syncStatus', { unique: false });
          }
        }
      };
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async put(storeName, record) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async get(storeName, id) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async getAll(storeName) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async getByIndex(storeName, indexName, key) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const idx = tx.objectStore(storeName).index(indexName);
      const req = idx.getAll(key);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async delete(storeName, id) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async clearAll() {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['memories', 'attachments'], 'readwrite');
      tx.objectStore('memories').clear();
      tx.objectStore('attachments').clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }
}
