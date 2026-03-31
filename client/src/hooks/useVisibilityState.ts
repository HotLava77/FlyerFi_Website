import { useEffect, useState } from "react";

export function useVisibilityState(): boolean {
  const [isVisible, setIsVisible] = useState(!document.hidden);

  useEffect(() => {
    function onChange() {
      setIsVisible(!document.hidden);
    }
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return isVisible;
}
