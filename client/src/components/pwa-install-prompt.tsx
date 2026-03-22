import { useState, useEffect } from "react";
import { X, Download, Smartphone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const isInStandaloneMode = window.matchMedia('(display-mode: standalone)').matches;
    setIsStandalone(isInStandaloneMode);

    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(iOS);

    const lastDismissed = localStorage.getItem('pwa-prompt-dismissed');
    if (lastDismissed) {
      const daysSinceDismiss = (Date.now() - parseInt(lastDismissed)) / (1000 * 60 * 60 * 24);
      if (daysSinceDismiss < 7) return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setTimeout(() => setShowPrompt(true), 5000);
    };

    window.addEventListener('beforeinstallprompt', handler);

    if (iOS && !isInStandaloneMode) {
      setTimeout(() => setShowPrompt(true), 5000);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') console.log('PWA installed');
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa-prompt-dismissed', Date.now().toString());
  };

  if (isStandalone || !showPrompt) return null;

  if (isIOS) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
        <Card className="glass-card border-0 shadow-2xl">
          <CardContent className="p-6 relative">
            <button
              onClick={handleDismiss}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/10 transition-colors"
            >
              <X className="h-4 w-4" style={{ color: "rgba(254, 254, 253, 0.7)" }} />
            </button>
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-lg" style={{ background: "rgba(59, 130, 246, 0.1)" }}>
                <Smartphone className="h-6 w-6" style={{ color: "#3B82F6" }} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold mb-2" style={{ color: "#fefefd" }}>Install FlyerFi App</h3>
                <p className="text-sm mb-4" style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                  Add FlyerFi to your home screen for quick access and offline features.
                </p>
                <div className="space-y-1 text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  <p>1. Tap the Share button (square with arrow)</p>
                  <p>2. Scroll and tap "Add to Home Screen"</p>
                  <p>3. Tap "Add" in the top right</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (deferredPrompt) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
        <Card className="glass-card border-0 shadow-2xl">
          <CardContent className="p-6 relative">
            <button
              onClick={handleDismiss}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/10 transition-colors"
            >
              <X className="h-4 w-4" style={{ color: "rgba(254, 254, 253, 0.7)" }} />
            </button>
            <div className="flex items-start gap-4 mb-4">
              <div className="p-3 rounded-lg" style={{ background: "rgba(59, 130, 246, 0.1)" }}>
                <Download className="h-6 w-6" style={{ color: "#3B82F6" }} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold mb-2" style={{ color: "#fefefd" }}>Install FlyerFi</h3>
                <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                  Install our app for offline access, faster performance, and push notifications.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleDismiss}
                className="flex-1 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-sm"
                style={{ color: "rgba(254, 254, 253, 0.8)" }}
              >
                Not Now
              </button>
              <div className="flex-1 button-container">
                <div className="corner corner-tl"></div>
                <div className="corner corner-tr"></div>
                <div className="corner corner-bl"></div>
                <div className="corner corner-br"></div>
                <div className="button-inner-border">
                  <button
                    onClick={handleInstallClick}
                    className="advertise-button w-full"
                    style={{ padding: "8px 16px", fontSize: "0.9rem" }}
                    data-testid="button-install-pwa"
                  >
                    Install
                  </button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
