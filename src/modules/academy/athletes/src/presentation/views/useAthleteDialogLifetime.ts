import { useLayoutEffect, useRef } from "react";

// A completion from a dismissed dialog must not close or replace a later draft.
export function useAthleteDialogLifetime() {
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}
