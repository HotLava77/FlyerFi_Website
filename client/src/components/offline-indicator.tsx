import { useState, useEffect } from "react";
import { WifiOff } from "lucide-react";

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 animate-pulse"
      style={{ background: "rgba(239, 68, 68, 0.9)", border: "1px solid rgba(255, 255, 255, 0.2)" }}
      data-testid="status-offline"
    >
      <WifiOff className="h-5 w-5 text-white" />
      <span className="text-white font-medium text-sm">You're offline</span>
    </div>
  );
}
