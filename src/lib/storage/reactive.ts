import { useEffect, useRef } from "react";
import { useAtomic } from "../utils/atomic";
import type { KVStore } from "./kv-store";

// Module-level cache for promises to prevent infinite loops
const useKVStoreCache = new WeakMap<KVStore, Record<string, string | null>>();

/**
 * React hook to get a KVStore and watch for changes.
 * 
 * @param store - The KVStore to get.
 * @returns The data from the KVStore.
 */
export function useKVStore<T extends Record<string, string | null>>(store: KVStore): T {
    // We use an atomic counter to force a re-render when the data changes
    const [_, bump] = useAtomic();
    
    // Besides the data, we also store a reference to the KVStore to which the data belongs
    // In case the KVStore changes, we can now detect that based on the state and trigger a suspense
    const data = useRef<[KVStore, T] | null>(null);
    if (!data.current) {
        const cached = useKVStoreCache.get(store);
        if (cached) {
            data.current = [store, cached as T];
        }
    }

    // Clear cache on unmount
    useEffect(() => {
        return () => {
            useKVStoreCache.delete(store);
        }
    }, [store]);
    
    // If we don't have data yet, throw the promise
    if (!data.current || data.current[0] !== store) {
        // Clear the state if applicable
        data.current = null;
        
        // Fetch the data from the storage backend
        throw store.keys()
            .then(keys => store.batchGet(keys) as Promise<T>)
            .then(result => {
                // Cache the data
                useKVStoreCache.set(store, result);

                // Update state
                // Since a suspend boundary will re-render the component, there's no need to bump the atomic counter
                data.current = [store, result];
            });
    }

    // Set up watcher for reactive updates
    useEffect(() => {
        const unsubscribe = store.watch((key, value) => {
            // If we have data, update it
            if (data.current) {
                // If the value is null, delete the key
                if (value === null) {
                    delete data.current[1][key as keyof T];
                } else {
                    // Otherwise, set the value
                    data.current[1][key as keyof T] = value as T[keyof T];
                }
                
                // Bump the atomic counter to trigger a re-render
                bump();
            }
        });

        // Unsubscribe from the watcher on unmount
        return () => unsubscribe();
    }, [store, bump]);
    
    // Return the resolved value
    return data.current[1];
} 