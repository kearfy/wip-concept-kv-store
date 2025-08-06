/**
 * Prettify a type.
 * 
 * @param T - The type to prettify.
 * @returns The prettified type.
 */
export type Prettify<T> = {
    [K in keyof T]: T[K];
} & {};