import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth } from './auth.jsx';
import { isSelectableDate, today } from './dates.js';

export function useApiData(path) {
  const { request } = useAuth();
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    request(path, { signal: controller.signal })
      .then((data) => setResult({ path, data }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ path, error: error.message });
      });
    return () => controller.abort();
  }, [path, version, request]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  const current = result.path === path ? result : {};
  return { data: current.data, error: current.error, reload };
}

const PAGE_SIZE = 28;

export function useReadingPages() {
  const { request } = useAuth();
  const [pages, setPages] = useState(1);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setState((current) => ({ ...current, loading: true, error: undefined }));

    const requests = Array.from({ length: pages }, (_, index) =>
      request(`/readings?page=${index + 1}&limit=${PAGE_SIZE}`, { signal }),
    );
    Promise.all(requests)
      .then((results) => {
        const readings = results.flatMap((result) => result.readings);
        setState({ readings, hasMore: results[0].total > pages * PAGE_SIZE, loading: false });
      })
      .catch((error) => {
        if (!signal.aborted) {
          setState((current) => ({ ...current, loading: false, error: error.message }));
        }
      });
    return () => controller.abort();
  }, [pages, version, request]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  const loadMore = useCallback(() => setPages((current) => current + 1), []);
  return { ...state, reload, loadMore };
}

export function useSelectedDate() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('date');
  const date = isSelectableDate(requested) ? requested : today();
  const setDate = (next) => setParams(next === today() ? {} : { date: next });
  return [date, setDate];
}
