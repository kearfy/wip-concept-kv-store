import { AbstractStorageBackend } from "./abstract";

/**
 * Isolated storage backend.
 * 
 * This is the isolated storage backend that is used to store the data.
 * 
 * @class
 * @public
 */
export class IsolatedStorageBackend extends AbstractStorageBackend {
    private backend: AbstractStorageBackend;
    private prefix: string;

    constructor(backend: AbstractStorageBackend, prefix: string) {
        super();
        this.backend = backend;
        this.prefix = `${prefix}\0`;
    }

    /**
     * Get a value from the isolated storage backend.
     * 
     * @param key - The key of the value to get.
     * @returns A promise that resolves with the value.
     */
    async get(key: string): Promise<string | null> {
        return this.backend.get(`${this.prefix}${key}`);
    }

    /**
     * Set a value in the isolated storage backend.
     * 
     * @param key - The key of the value to set.
     * @param value - The value to set.
     */
    async set(key: string, value: string): Promise<void> {
        return this.backend.set(`${this.prefix}${key}`, value);
    }

    /**
     * Delete a value from the isolated storage backend.
     * 
     * @param key - The key of the value to delete.
     */
    async del(key: string): Promise<void> {
        return this.backend.del(`${this.prefix}${key}`);
    }

    /**
     * Get all keys from the isolated storage backend.
     * 
     * @returns A promise that resolves with the keys.
     */
    async keys(): Promise<string[]> {
        const keys = await this.backend.keys();
        return keys
            // Filter out keys that don't start with the prefix
            .filter(key => key.startsWith(this.prefix))
            // Remove the prefix from the keys
            .map(key => key.slice(this.prefix.length));
    }

    /**
     * Watch for changes in the isolated storage backend.
     * 
     * @param callback - The callback to call when a change is detected.
     * @returns A function to unsubscribe from the watcher.
     */
    watch(callback: (key: string, value: string | null) => void): () => void {
        return this.backend.watch((key, value) => {
            // Only notify if the key starts with the prefix
            if (key.startsWith(this.prefix)) {
                // Remove the prefix from the key and notify the callback
                callback(key.slice(this.prefix.length), value);
            }
        });
    }

    /**
     * Get the debug information for the isolated storage backend.
     * 
     * @returns The debug information.
     */
    debug() {
        return {
            backend: `isolated:${this.backend.debug().backend}`,
            prefix: this.prefix,
            parent: this.backend.debug(),
        };
    }
}