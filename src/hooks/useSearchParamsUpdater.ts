import { useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

export type SearchParamsMutator = (next: URLSearchParams) => void;

/**
 * Wraps `useSearchParams` so consecutive updates always build on the latest *intended* URL.
 *
 * React Router applies search-param navigations as transitions and hands updaters the
 * params captured at render time, so two quick updates (e.g. two "next month" clicks, or a
 * filter toggle followed by typing) could both start from the same stale value and one
 * would be lost. Here every write is applied on top of the last write, and the reference is
 * re-synced whenever the URL changes for any other reason (back/forward, links, other code).
 *
 * Writes use `replace` so filter changes don't flood browser history.
 */
export function useSearchParamsUpdater(
  options: {
    /** Called when the URL changes for a reason other than this hook's own writes (back/forward, links). */
    onExternalChange?: (params: URLSearchParams) => void;
  } = {},
): [URLSearchParams, (mutate: SearchParamsMutator) => void] {
  const [params, setParams] = useSearchParams();
  const latestRef = useRef(params);
  const pendingRef = useRef<string[]>([]);
  const lastSeenRef = useRef(params.toString());
  const onExternalChangeRef = useRef(options.onExternalChange);

  useEffect(() => {
    onExternalChangeRef.current = options.onExternalChange;
  });

  useEffect(() => {
    const current = params.toString();
    const changed = current !== lastSeenRef.current;
    lastSeenRef.current = current;
    const index = pendingRef.current.indexOf(current);
    if (index === -1) {
      // Changed from elsewhere: the router is the source of truth again.
      pendingRef.current = [];
      latestRef.current = params;
      if (changed) onExternalChangeRef.current?.(params);
    } else {
      // One of our own writes has landed; keep newer pending writes as the reference.
      pendingRef.current = pendingRef.current.slice(index + 1);
      if (pendingRef.current.length === 0) latestRef.current = params;
    }
  }, [params]);

  const update = useCallback(
    (mutate: SearchParamsMutator) => {
      const next = new URLSearchParams(latestRef.current);
      mutate(next);
      if (next.toString() === latestRef.current.toString()) return;
      latestRef.current = next;
      pendingRef.current.push(next.toString());
      setParams(next, { replace: true });
    },
    [setParams],
  );

  return [params, update];
}
