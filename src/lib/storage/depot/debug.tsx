import { Fragment, useState } from "react";
import type { Depot } from "./depot";
import { useDepot } from "./reactive";

export function DepotInspector({ depot }: { depot: Depot }) {
    return (
        <div>
            <h3>Depot Inspector</h3>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '30px' }}>
                <ShowTable data={depot.debug()} />
                <DepotEditor depot={depot} />
            </div>
        </div>
    )
}

export function DepotEditor({ depot }: { depot: Depot }) {
    const data = useDepot(depot);
    const [newKey, setNewKey] = useState('');
    const [newValue, setNewValue] = useState('');

    return (
        <div style={{ width: '100%' }}>
            <table style={{ border: '1px solid black', width: '100%' }}>
                <thead>
                    <tr>
                        <th style={{ textAlign: 'left' }}>Key</th>
                        <th style={{ textAlign: 'left' }}>Value</th>
                        <th style={{ textAlign: 'left' }}>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {Object.entries(data).map(([key, value], index) => (
                        <tr key={key} style={{ backgroundColor: index % 2 ? 'white' : 'lightgray' }}>
                            <td>{key}</td>
                            <td>
                                <input type="text" value={value} onChange={(e) => depot.set(key, e.target.value)} />
                            </td>
                            <td>
                                <button type="button" onClick={() => depot.del(key)}>Delete</button>
                            </td>
                        </tr>
                    ))}
                    <tr>
                        <td>
                            <input type="text" value={newKey} onChange={(e) => setNewKey(e.target.value)} />
                        </td>
                        <td>
                            <input type="text" value={newValue} onChange={(e) => setNewValue(e.target.value)} />
                        </td>
                        <td>
                            <button type="button" onClick={() => depot.set(newKey, newValue)}>Add</button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    )
}

export function NullByteString({ value }: { value: string }) {
    const parts = value.split("\0");
    return (
      <>
        {parts[0]}
        {parts.slice(1).map((part) => (
          <Fragment key={part}>
            <span style={{ backgroundColor: "lightyellow", border: "3px solid darkyellow", padding: "1px 2px", borderRadius: "5px", userSelect: "none" }}>{"0"}</span>
            {part}
          </Fragment>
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