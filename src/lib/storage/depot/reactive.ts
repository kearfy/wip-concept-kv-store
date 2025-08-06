import { useCallback, useSyncExternalStore } from "react";
import type { Depot } from "./depot";

export function useDepot<T extends Record<string, string>, U = T>(
    depot: Depot, 
    selector?: (data: T) => U
): U {
    const getSnapshot = useCallback(() => {
        const data = depot.data as T;
        return JSON.stringify(selector ? selector(data) : (data as unknown as U));
    }, [depot, selector]);
    
    const getServerSnapshot = useCallback(() => {
        const data = depot.data as T;
        return JSON.stringify(selector ? selector(data) : (data as unknown as U));
    }, [depot, selector]);

    return JSON.parse(useSyncExternalStore(
        depot.watch.bind(depot),
        getSnapshot,
        getServerSnapshot
    ));
}

export function useDepotKey(depot: Depot, key: string): string | null {
    const getSnapshot = useCallback(() => {
        return depot.data[key] ?? null;
    }, [depot, key]);

    const getServerSnapshot = useCallback(() => {
        return depot.data[key] ?? null;
    }, [depot, key]);

    return useSyncExternalStore(
        depot.watch.bind(depot),
        getSnapshot,
        getServerSnapshot
    );
}

