import { useEffect, useState } from 'react';
import type { Page } from '../types';

function readPage(): Page {
  const route = window.location.hash.slice(2);
  return route === 'grid' || route === 'add' || route === 'login' ? route : 'feed';
}

export function usePage() {
  const [page, setPage] = useState<Page>(readPage);
  useEffect(() => {
    const syncPage = () => setPage(readPage());
    window.addEventListener('hashchange', syncPage);
    return () => window.removeEventListener('hashchange', syncPage);
  }, []);
  return page;
}
