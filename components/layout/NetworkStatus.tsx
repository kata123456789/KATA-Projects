"use client";

import { useEffect, useState } from "react";

/** Browser connectivity is a hint; individual mutations still report server errors. */
export function NetworkStatus() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  return offline ? <p className="network-status" role="status">You appear to be offline. Keep this page open; retry your action when the connection returns.</p> : null;
}
