/**
 * Abstract storage backend interface.
 * 
 * This interface defines the methods that a storage backend must implement.
 * 
 * @abstract
 * @class
 * @public
 * @interface
 */
export abstract class AbstractStorageBackend {
  abstract get(key: string): Promise<string | null>;
  abstract set(key: string, value: string): Promise<void>;
  abstract del(key: string): Promise<void>;
  abstract keys(): Promise<string[]>;
  abstract watch(callback: (key: string, value: string | null) => void): () => void;
  abstract debug(): { backend: string, [key: string]: unknown };
}