import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api/client.js';

// GET helper: returns { data, loading, error, reload }
export default function useFetch(url, { skip = false } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!url || skip) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(url);
      setData(res.data.data ?? res.data);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [url, skip]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load, setData };
}
