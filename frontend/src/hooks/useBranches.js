import { useEffect, useState, useCallback } from 'react';
import api from '../utils/api';

export default function useBranches() {
  const [branches, setBranches] = useState([]);

  const fetchBranches = useCallback(async () => {
    try {
      const res = await api.get('/branches');
      setBranches(res.data.data.map(b => b.city_name));
    } catch (err) {
      console.error('Failed to load branches:', err.message);
    }
  }, []);

  useEffect(() => { fetchBranches(); }, [fetchBranches]);

  return { branches, refetchBranches: fetchBranches };
}