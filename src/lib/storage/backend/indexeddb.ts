import { AbstractStorageBackend } from "./abstract";

/**
 * IndexedDB storage backend.
 * 
 * This is the IndexedDB storage backend that is used to store the data.
 * 
 * @class
 * @public
 */
export class IndexedDBStorageBackend extends AbstractStorageBackend {
    private dbName: string;
    private storeName: string;
    private broadcastChannelName: string;
    private version: number;
    private db: IDBDatabase | null = null;
    private broadcastChannel: BroadcastChannel | null = null;
    private watchers: Set<(key: string, value: string | null) => void> = new Set();
    readonly uniqueId: string;

    /**
     * Constructor for the IndexedDB storage backend.
     * 
     * @param dbName - The name of the database.
     * @param storeName - The name of the store.
     * @param broadcastChannelName - The name of the broadcast channel. 
     * @param version - The version of the database.
     */
    constructor(dbName: string, storeName: string, broadcastChannelName: string, version: number) {
        super();
        this.dbName = dbName;
        this.storeName = storeName;
        this.broadcastChannelName = broadcastChannelName;
        this.version = version;
        this.uniqueId = crypto.randomUUID();
    }

    /**
     * Initialize the IndexedDB storage backend.
     * 
     * @returns A promise that resolves when the backend is initialized.
     */
    async init(): Promise<void> {
        await new Promise<void>((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = () => {
                reject(new Error('Failed to open IndexedDB'));
            };

            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    db.createObjectStore(this.storeName, { keyPath: 'key' });
                }
            }
        });

        // setup broadcast channel
        this.broadcastChannel = new BroadcastChannel(this.broadcastChannelName);
        this.broadcastChannel.onmessage = (event) => {
            const { key, value } = event.data;
            this.notifyWatchers(key, value);
        };
    }

    /**
     * Notify watchers of a change.
     * 
     * @param key - The key of the change.
     * @param value - The value of the change.
     */
    private notifyWatchers(key: string, value: string | null): void {
        console.log('notifyWatchers', key, value);
        this.watchers.forEach(watcher => watcher(key, value));
    }

    /**
     * Broadcast an update to the broadcast channel.
     * 
     * @param key - The key of the change.
     * @param value - The value of the change.
     */
    private broadcastUpdate(key: string, value: string | null): void {
        this.notifyWatchers(key, value);
        this.broadcastChannel?.postMessage({ key, value });
    }

    /**
     * Get a value from the IndexedDB storage backend.
     * 
     * @param key - The key of the value to get.
     * @returns A promise that resolves with the value.
     */
    async get(key: string): Promise<string | null> {
        return new Promise((resolve, reject) => {
            const transaction = this.db?.transaction(this.storeName, 'readonly');
            const store = transaction?.objectStore(this.storeName);
            const request = store?.get(key);

            if (!request) {
                reject(new Error('Failed to get value from IndexedDB'));
                return;
            }

            request.onerror = () => {
                reject(new Error('Failed to get value from IndexedDB'));
            };

            request.onsuccess = () => {
                resolve(request.result?.value as string | null);
            };
        });
    }

    /**
     * Set a value in the IndexedDB storage backend.
     * 
     * @param key - The key of the value to set.
     * @param value - The value to set.
     */
    async set(key: string, value: string): Promise<void> {
        return new Promise((resolve, reject) => {
            const transaction = this.db?.transaction(this.storeName, 'readwrite');
            const store = transaction?.objectStore(this.storeName);
            const request = store?.put({ key, value });

            if (!request) {
                reject(new Error('Failed to set value in IndexedDB'));
                return;
            }

            request.onerror = () => {
                reject(new Error('Failed to set value in IndexedDB'));
            };

            request.onsuccess = () => {
                this.broadcastUpdate(key, value);
                resolve();
            };
        });
    }

    /**
     * Delete a value from the IndexedDB storage backend.
     * 
     * @param key - The key of the value to delete.
     */
    async del(key: string): Promise<void> {
        return new Promise((resolve, reject) => {
            const transaction = this.db?.transaction(this.storeName, 'readwrite');
            const store = transaction?.objectStore(this.storeName);
            const request = store?.delete(key);

            if (!request) {
                reject(new Error('Failed to delete value from IndexedDB'));
                return;
            }

            request.onerror = () => {
                reject(new Error('Failed to delete value from IndexedDB'));
            };

            request.onsuccess = () => {
                this.broadcastUpdate(key, null);
                resolve();
            };
        });
    }

    /**
     * Get all keys from the IndexedDB storage backend.
     * 
     * @returns A promise that resolves with the keys.
     */
    async keys(): Promise<string[]> {
        return new Promise((resolve, reject) => {
            const transaction = this.db?.transaction(this.storeName, 'readonly');
            const store = transaction?.objectStore(this.storeName);
            const request = store?.getAllKeys();

            if (!request) {
                reject(new Error('Failed to get keys from IndexedDB'));
                return;
            }

            request.onerror = () => {
                reject(new Error('Failed to get keys from IndexedDB'));
            };

            request.onsuccess = () => {
                resolve(request.result as string[]);
            };
        });
    }

    /**
     * Watch for changes in the IndexedDB storage backend.
     * 
     * @param callback - The callback to call when a change is detected.
     * @returns A function to unsubscribe from the watcher.
     */
    watch(callback: (key: string, value: string | null) => void): () => void {
        this.watchers.add(callback);
        return () => {
            this.watchers.delete(callback);
        };
    }

    getRange(range: IDBKeyRange): Promise<Record<string, string>> {
        const keys = this.keysRange(range);
        const values = new Promise<string[]>((resolve, reject) => {
            const transaction = this.db?.transaction(this.storeName, 'readonly');
            const store = transaction?.objectStore(this.storeName);
            const request = store?.getAll(range);

            if (!request) {
                reject(new Error('Failed to get range from IndexedDB'));
                return;
            }

            request.onerror = () => {
                reject(new Error('Failed to get range from IndexedDB'));
            };

            request.onsuccess = () => {
                resolve(request.result as string[]);
            };
        });

        return Promise.all([keys, values]).then(([keys, values]) => {
            return keys.reduce((acc, key, index) => {
                acc[key] = values[index];
                return acc;
            }, {} as Record<string, string>);
        });
    }

    setRange(range: IDBKeyRange, value: string | null): Promise<void> {
        return new Promise((resolve, reject) => {
            const transaction = this.db?.transaction(this.storeName, 'readwrite');
            const store = transaction?.objectStore(this.storeName);
            const request = store?.put({ key: range.lower, value });

            if (!request) {
                reject(new Error('Failed to set range in IndexedDB'));
                return;
            }

            request.onerror = () => {
                reject(new Error('Failed to set range in IndexedDB'));
            };

            request.onsuccess = () => {
                resolve();
            };
        });
    }     

    delRange(range: IDBKeyRange): Promise<void> {
        return new Promise((resolve, reject) => {
            const transaction = this.db?.transaction(this.storeName, 'readwrite');
            const store = transaction?.objectStore(this.storeName);
            const request = store?.delete(range);

            if (!request) {
                reject(new Error('Failed to delete range from IndexedDB'));
                return;
            }

            request.onerror = () => {
                reject(new Error('Failed to delete range from IndexedDB'));
            };

            request.onsuccess = () => {
                resolve();
            };
        });
    }

    keysRange(range: IDBKeyRange): Promise<string[]> {
        return new Promise((resolve, reject) => {
            const transaction = this.db?.transaction(this.storeName, 'readonly');
            const store = transaction?.objectStore(this.storeName);
            const request = store?.getAllKeys(range);

            if (!request) {
                reject(new Error('Failed to get keys range from IndexedDB'));
                return;
            }

            request.onerror = () => {
                reject(new Error('Failed to get keys range from IndexedDB'));
            };

            request.onsuccess = () => {
                resolve(request.result as string[]);
            };
        });
    }

    watchRange(range: IDBKeyRange, callback: (key: string, value: string | null) => void): () => void {
        return this.watch((key, value) => {
            if (range.includes(key)) {
                callback(key, value);
            }
        });
    }

    /**
     * Get the debug information for the IndexedDB storage backend.
     * 
     * @returns The debug information.
     */
    debug() {
        return {
            backend: 'indexeddb',
            dbName: this.dbName,
            storeName: this.storeName,
            broadcastChannelName: this.broadcastChannelName,
            version: this.version,
        };
    }
}