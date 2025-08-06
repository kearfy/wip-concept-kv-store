import type { Prettify } from "../types";
import type { AbstractStorageBackend } from "./backend/abstract";
import { GLOBAL_STORAGE_BACKEND } from "./backend/global";
import { IsolatedStorageBackend } from "./backend/isolated";

/**
 * KVStore class.
 * 
 * This is the KVStore class that is used to interface with a storage backend.
 * 
 * @class
 * @public
 */
export class KVStore {
    private backend: AbstractStorageBackend;

    /**
     * Constructor for the KVStore class.
     * 
     * @param backend - The storage backend to use.
     */
    constructor(backend: AbstractStorageBackend) {
        this.backend = backend;
    }

    /**
     * Get a value from the storage backend.
     * 
     * @param key - The key of the value to get.
     * @returns A promise that resolves with the value.
     */
    async get(key: string): Promise<string | null> {
        return this.backend.get(key);
    }

    /**
     * Get multiple values from the storage backend.
     * 
     * @param keys - The keys of the values to get.
     * @returns A promise that resolves with the values.
     */
    async batchGet<Keys extends string>(keys: Keys[]): Promise<Prettify<Record<Keys, string | null>>> {
        const results = await Promise.all(keys.map(key => this.get(key)));
        return keys.reduce((acc, key, index) => {
            acc[key as Keys] = results[index];
            return acc;
        }, {} as Record<Keys, string | null>);
    }

    /**
     * Set a value in the storage backend.
     * 
     * @param key - The key of the value to set.
     * @param value - The value to set.
     */
    async set(key: string, value: string): Promise<void> {
        return this.backend.set(key, value);
    }

    /**
     * Set multiple values in the storage backend.
     * 
     * @param entries - The entries to set.
     */
    async batchSet(entries: Record<string, string>): Promise<void> {
        // Use Promise.all for parallel execution instead of sequential
        await Promise.all(
            Object.entries(entries).map(([key, value]) => this.set(key, value))
        );
    }

    /**
     * Delete a value from the storage backend.
     * 
     * @param key - The key of the value to delete.
     */
    async del(key: string): Promise<void> {
        return this.backend.del(key);
    }

    /**
     * Delete multiple values from the storage backend.
     * 
     * @param keys - The keys of the values to delete.
     */
    async batchDel(keys: string[]): Promise<void> {
        // Use Promise.all for parallel execution instead of sequential
        await Promise.all(keys.map(key => this.del(key)));
    }

    /**
     * Get all keys from the storage backend.
     * 
     * @returns A promise that resolves with the keys.
     */
    async keys(): Promise<string[]> {
        return (await this.backend.keys())
            // Isolated storage backend joins keys with a null byte
            // We want keys only belonging to this store
            .filter(key => !key.includes('\0'));
    }

    /**
     * Watch for changes in the storage backend.
     * 
     * @param callback - The callback to call when a change is detected.
     * @returns A function to unsubscribe from the watcher.
     */
    watch(callback: (key: string, value: string | null) => void): () => void {
        return this.backend.watch((k, v) => {
            if (!k.includes('\0')) {
                callback(k, v);
            }
        });
    }

    /**
     * Isolate a storage backend.
     * 
     * @param prefix - The prefix to isolate the storage backend with.
     * @returns A new KVStore with the isolated storage backend.
     */
    isolate(prefix: string): KVStore {
        return new KVStore(new IsolatedStorageBackend(this.backend, prefix));
    }
    
    /**
     * Get the global storage backend.
     * 
     * @returns A new KVStore with the global storage backend.
     */
    static global(): KVStore {
        return new KVStore(GLOBAL_STORAGE_BACKEND);
    }   

    /**
     * Get the debug information for the storage backend.
     * 
     * @returns The debug information.
     */
    backendDebug() {
        return this.backend.debug();
    }
}

