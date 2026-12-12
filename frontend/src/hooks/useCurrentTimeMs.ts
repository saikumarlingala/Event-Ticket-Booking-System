import { useEffect, useState } from 'react';

export function useCurrentTimeMs(refreshIntervalMs = 30000): number {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, refreshIntervalMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [refreshIntervalMs]);

  return nowMs;
}
