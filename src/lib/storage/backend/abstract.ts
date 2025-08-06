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
  abstract getRange(range: IDBKeyRange): Promise<Record<string, string>>;
  abstract setRange(range: IDBKeyRange, value: string | null): Promise<void>;
  abstract delRange(range: IDBKeyRange): Promise<void>;
  abstract keysRange(range: IDBKeyRange): Promise<string[]>;
  abstract debug(): { backend: string, [key: string]: unknown };
  abstract uniqueId: string;
}