import { Fragment, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { GLOBAL_STORAGE_BACKEND } from "./lib/storage/backend/global";
import { Depot } from "./lib/storage/depot/depot";
import { useDepot } from "./lib/storage/depot/reactive";
import { DepotInspector } from "./lib/storage/depot/debug";

const testDepot = await Depot.create(GLOBAL_STORAGE_BACKEND, 'test');
const otherDepot = await Depot.create(GLOBAL_STORAGE_BACKEND, 'foo');

(window as any).backend = GLOBAL_STORAGE_BACKEND;
(window as any).Depot = Depot;

function App() {
  const [depot, setDepot] = useState(testDepot);

  return (
    <div>
      <h1>Depot Demo</h1>
      <Suspense fallback={<div>Loading...</div>}>
        <UserProfile depot={depot} />
        <DepotInspector depot={depot} />
      </Suspense>
    </div>
  )
}

export default App

function UserProfile({ depot }: { depot: Depot }) {
  const { name, email, preferences } = useDepot(depot, ({ name, email, preferences }) => ({ 
    name, 
    email, 
    preferences 
  }));
  
  const updateName = useCallback(() => {
    depot.set('name', 'John Doe');
  }, [depot]);

  const updateEmail = useCallback(() => {
    depot.set('email', 'john@example.com');
  }, [depot]);

  const updatePreferences = useCallback(() => {
    depot.set('preferences', JSON.stringify({ theme: 'dark', notifications: true }));
  }, [depot]);

  return (
    <div style={{ border: '1px solid #ccc', padding: '20px', margin: '20px' }}>
      <h2>User Profile</h2>
      <p><strong>Name:</strong> {name || 'Not set'}</p>
      <p><strong>Email:</strong> {email || 'Not set'}</p>
      <p><strong>Preferences:</strong> {preferences || 'Not set'}</p>
      
      <div style={{ marginTop: '10px' }}>
        <button type="button" onClick={updateName} style={{ marginRight: '10px' }}>Update Name</button>
        <button type="button" onClick={updateEmail} style={{ marginRight: '10px' }}>Update Email</button>
        <button type="button" onClick={updatePreferences}>Update Preferences</button>
      </div>
    </div>
  );
}