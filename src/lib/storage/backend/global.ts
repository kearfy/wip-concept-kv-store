import { IndexedDBStorageBackend } from "./indexeddb";

/**
 * Global storage backend.
 * 
 * This is the global storage backend that is used to store the data.
 * 
 * @constant
 * @public
 */
const GLOBAL_STORAGE_BACKEND = new IndexedDBStorageBackend('surrealist', 'surrealist', 'surrealist-storage', 1);

// Initialize the backend
await GLOBAL_STORAGE_BACKEND.init();

export { GLOBAL_STORAGE_BACKEND };