import { useCallback, useEffect, useRef, useState } from "react";

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export interface UseAsyncResult<T> extends AsyncState<T> {
  reload: () => void;
}

/**
 * Ejecuta una promesa y expone carga / error / datos.
 * Mantiene los datos anteriores durante un refetch para evitar saltos visuales.
 */
export function useAsync<T>(factory: () => Promise<T>, deps: React.DependencyList): UseAsyncResult<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
  });
  const [nonce, setNonce] = useState(0);
  const factoryRef = useRef(factory);
  factoryRef.current = factory;

  useEffect(() => {
    let cancelled = false;
    setState((previous) => ({ data: previous.data, loading: true, error: null }));

    factoryRef
      .current()
      .then((result) => {
        if (!cancelled) setState({ data: result, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState((previous) => ({
            data: previous.data,
            loading: false,
            error:
              error instanceof Error
                ? error.message
                : "Ocurrió un error inesperado al cargar los datos.",
          }));
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  return { ...state, reload };
}
