import type { Prettify } from "../../types";
import type { AbstractStorageBackend } from "../backend/abstract";
import { validateKey } from "../key";

const DEPOT_REGISTRY = new Map<string, Depot>();

/**
 * KVStore class.
 * 
 * This is the KVStore class that is used to interface with a storage backend.
 * 
 * @class
 * @public
 */
export class Depot {
    readonly prefix: string;
    readonly backend: AbstractStorageBackend;
    readonly ready: Promise<this>;
    private $data: Record<string, string> = {};
    private subscription: (() => void) | null = null;
    private watchers: Set<(key: string, value: string | null) => void> = new Set();

    /**
     * Constructor for the KVStore class.
     * 
     * @param backend - The storage backend to use.
     */
    private constructor(backend: AbstractStorageBackend, prefix: string) {
        this.backend = backend;
        this.prefix = `${prefix}\0`;

        this.ready = (async () => {
            const keys = (await backend.keys()).filter(key => key.startsWith(this.prefix));
            const values = await Promise.all(keys.map(key => backend.get(key)));
            const entries = keys.map((key, index) => [key.slice(this.prefix.length), values[index]]);
            this.$data = Object.fromEntries(entries);

            this.subscription = backend.watch((k, v) => {
                console.log('watch', k, v);
                if (k.startsWith(this.prefix)) {
                    const key = k.slice(this.prefix.length);
                    if (v === null) {
                        delete this.$data[key];
                    } else {
                        this.$data[key] = v;
                    }

                    this.watchers.forEach(watcher => watcher(key, v));
                }
            });

            return this;
        })();

        // Register the depot in the registry
        DEPOT_REGISTRY.set(prefix, this);
    }

    static create(backend: AbstractStorageBackend, prefix: string): Promise<Depot> {
        const depot = DEPOT_REGISTRY.get(prefix) ?? new Depot(backend, prefix);
        return depot.ready;
    }

    get data() {
        return this.$data;
    }

    /**
     * Get a value from the storage backend.
     * 
     * @param key - The key of the value to get.
     * @returns A promise that resolves with the value.
     */
    async get(key: string): Promise<string | null> {
        await this.ready;
        validateKey(key);
        return this.backend.get(`${this.prefix}${key}`);
    }

    /**
     * Get multiple values from the storage backend.
     * 
     * @param keys - The keys of the values to get.
     * @returns A promise that resolves with the values.
     */
    async getBatch<Keys extends string>(keys: Keys[]): Promise<Prettify<Record<Keys, string | null>>> {
        await this.ready;
        const results = await Promise.all(keys.map(key => this.get(key)));
        return keys.reduce((acc, key, index) => {
            acc[key as Keys] = results[index];
            return acc;
        }, {} as Record<Keys, string | null>);
    }

    /**
     * Get a range of values from the storage backend.
     * 
     * @param range - The range of keys to get.
     * @returns A promise that resolves with the values.
     */
    async getRange(range: IDBKeyRange): Promise<Record<string, string | null>> {
        await this.ready;
        const keys = await this.keysRange(range);
        const values = await this.getBatch(keys);
        return keys.reduce((acc, key) => {
            acc[key] = values[key] ?? null;
            return acc;
        }, {} as Record<string, string | null>);
    }

    /**
     * Set a value in the storage backend.
     * 
     * @param key - The key of the value to set.
     * @param value - The value to set.
     */
    async set(key: string, value: string): Promise<void> {
        await this.ready;
        validateKey(key);
        return this.backend.set(`${this.prefix}${key}`, value);
    }

    /**
     * Set multiple values in the storage backend.
     * 
     * @param entries - The entries to set.
     */
    async setBatch(entries: Record<string, string>): Promise<void> {
        await this.ready;
        // Use Promise.all for parallel execution instead of sequential
        await Promise.all(
            Object.entries(entries).map(([key, value]) => this.set(key, value))
        );
    }

    /**
     * Set a range of values in the storage backend.
     * 
     * @param range - The range of keys to set.
     * @param value - The value to set.
     */
    async setRange(range: IDBKeyRange, value: string): Promise<void> {
        await this.ready;
        const keys = await this.keysRange(range);
        await this.setBatch(keys.reduce((acc, key) => {
            acc[key] = value;
            return acc;
        }, {} as Record<string, string>));
    }

    /**
     * Delete a value from the storage backend.
     * 
     * @param key - The key of the value to delete.
     */
    async del(key: string): Promise<void> {
        await this.ready;
        validateKey(key);
        return this.backend.del(`${this.prefix}${key}`);
    }

    /**
     * Delete multiple values from the storage backend.
     * 
     * @param keys - The keys of the values to delete.
     */
    async delBatch(keys: string[]): Promise<void> {
        await this.ready;
        // Use Promise.all for parallel execution instead of sequential
        await Promise.all(keys.map(key => this.del(key)));
    }

    /**
     * Delete a range of values from the storage backend.
     * 
     * @param range - The range of keys to delete.
     */
    async delRange(range: IDBKeyRange): Promise<void> {
        await this.ready;
        const keys = await this.keysRange(range);
        await this.delBatch(keys);
    }

    /**
     * Get all keys from the storage backend.
     * 
     * @returns A promise that resolves with the keys.
     */
    async keys(): Promise<string[]> {
        await this.ready;
        return (await this.backend.keys()).filter(key => key.startsWith(this.prefix));
    }

    /**
     * Get all keys from the storage backend.
     * 
     * @returns A promise that resolves with the keys.
     */
    async keysRange(range: IDBKeyRange): Promise<string[]> {
        await this.ready;
        return (await this.backend.keysRange(range)).filter(key => key.startsWith(this.prefix));
    }

    /**
     * Watch for changes in the storage backend.
     * 
     * @param callback - The callback to call when a change is detected.
     * @returns A function to unsubscribe from the watcher.
     */
    watch(callback: (key: string, value: string | null) => void): () => void {
        this.watchers.add(callback);
        return () => this.watchers.delete(callback);
    }

    /**
     * Get the debug information for the storage backend.
     * 
     * @returns The debug information.
     */
    debug() {
        return {
            prefix: this.prefix,
            backend: this.backend.debug(),
        };
    }

    kill() {
        DEPOT_REGISTRY.delete(this.prefix);
        this.subscription?.();
        this.subscription = null;
        this.$data = {};
    }
}

