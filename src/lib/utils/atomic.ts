import { useState } from "react";

/**
 * React hook to create an atomic counter.
 * 
 * @returns A tuple containing the current value of the counter and a function to bump the counter.
 */
export function useAtomic() {
    const [num, setNum] = useState(0);
    const bump = () => setNum(num + 1);
    return [num, bump] as const;
}