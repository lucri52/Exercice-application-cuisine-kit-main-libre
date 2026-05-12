import { useCallback, useRef } from 'react';

const DEFAULT_COOLDOWN_MS = 900;

export function useCommandDebounce(cooldownMs = DEFAULT_COOLDOWN_MS) {
  const lastSignatureRef = useRef('');
  const lastAtRef = useRef(0);

  return useCallback(
    (signature: string): boolean => {
      const now = Date.now();

      if (
        signature === lastSignatureRef.current &&
        now - lastAtRef.current < cooldownMs
      ) {
        return true;
      }

      lastSignatureRef.current = signature;
      lastAtRef.current = now;
      return false;
    },
    [cooldownMs],
  );
}
