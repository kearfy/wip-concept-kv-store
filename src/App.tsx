import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { KVStore } from "./lib/storage/kv-store";
import { useKVStore } from "./lib/storage/reactive";

const store = KVStore.global();
const iso1 = store.isolate('iso1');
const iso2 = store.isolate('iso2');

(window as any).store = store;

function App() {

  const [kv, setKv] = useState(store);

  // useEffect(() => {
  //   const interval = setInterval(() => {
  //     if (kv === store) {
  //       setKv(iso1);
  //     } else if (kv === iso1) {
  //       setKv(iso2);
  //     } else {
  //       setKv(store);
  //     }
  //   }, 3000);

  //   return () => clearInterval(interval);
  // }, [kv]);

  return (
    <div>
      <h1>Global Storage</h1>
      <Suspense fallback={<div>Loading...</div>}>
        <ShowStorage storage={kv} />
      </Suspense>
    </div>
  )
}

function ShowStorage({ storage }: { storage: KVStore }) {
  const data = useKVStore(storage);

  return (
    <div style={{ display: "flex", flexDirection: "row", gap: "10px" }}>
      <div>
        <h2>Backend Debug</h2>
        <ShowTable data={storage.backendDebug()} />
      </div>
      <div>
        <h2>Data</h2>
        <ShowTable data={data} />
      </div>
    </div>
  )
}

export default App

export function NullByteString({ value }: { value: string }) {
  const parts = value.split("\0");
  return (
    <>
      {parts[0]}
      {parts.slice(1).map((part) => (
        <>
          <span style={{ backgroundColor: "lightyellow", border: "3px solid darkyellow", padding: "1px 2px", borderRadius: "5px", userSelect: "none" }}>{"0"}</span>
          {part}
        </>
      ))}
    </>
  )
}

export function ShowTable({ data }: { data: Record<string, unknown> }) {
  return (
    <table style={{ border: "1px solid black" }}>
      <tbody>
        {Object.entries(data).map(([key, value], index) => (
          <tr key={key} style={{ backgroundColor: index % 2 ? "lightgray" : "white" }}>
            <td style={{ minWidth: "150px", padding: "3px 10px" }}>{key}</td>
            <td style={{ minWidth: "150px", padding: "3px 10px" }}>
              {typeof value === "string" 
                ? <pre><NullByteString value={value} /></pre> 
                : typeof value === "object" && value !== null
                  ? <ShowTable data={value as Record<string, unknown>} />
                  : <pre>{JSON.stringify(value, null, 2)}</pre>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}