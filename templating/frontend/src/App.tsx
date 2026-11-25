import { useEffect, useState } from 'react';
import { TabBar } from './components/TabBar';
import { DEVICES_MOCK } from './data/mock';
import { usePage } from './hooks/usePage';
import { AddPage } from './pages/AddPage';
import { LoginPage, SessionPage } from './pages/LoginPage';
import { FeedPage } from './pages/FeedPage';
import { GridPage } from './pages/GridPage';
import { loadCatalogue, loadFeed, PAGE_SIZE, resetFeed, store, useCatalogue, useFeed } from './store';
import type { DeviceFilters, Page } from './types';

const PAGE_TITLES: Record<Page, string> = { feed: 'Лента', grid: 'Плитка', add: 'Добавление', login: 'Войти' };

const INITIAL_FILTERS: DeviceFilters = { meanMax: 35 };

function MockContent({ page }: { page: Page }) {
  const [selectedId, setSelectedId] = useState(DEVICES_MOCK[0].id);
  const [filters, setFilters] = useState<DeviceFilters>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<DeviceFilters>(INITIAL_FILTERS);
  const devices = DEVICES_MOCK.filter((device) =>
    device.traffic_mean !== null && device.traffic_mean <= appliedFilters.meanMax);
  // Лента использует тот же порядок, что плитка; при пустой выборке доступен полный каталог.
  const feedDevices = devices.length ? devices : DEVICES_MOCK;
  const selectedIndex = Math.max(0, feedDevices.findIndex((device) => device.id === selectedId));

  if (page === 'add') return <AddPage />;
  if (page === 'login') return <LoginPage />;
  if (page === 'grid') return <GridPage devices={devices} filters={filters} onFiltersChange={setFilters}
    onApply={() => setAppliedFilters({ ...filters })} onSelect={setSelectedId} />;
  return <FeedPage device={feedDevices[selectedIndex]}
    onNext={() => setSelectedId(feedDevices[(selectedIndex + 1) % feedDevices.length].id)} />;
}

function ApiContent({ page }: { page: Page }) {
  const [filters, setFilters] = useState<DeviceFilters>(INITIAL_FILTERS);
  const catalogue = useCatalogue();
  const feed = useFeed();

  useEffect(() => {
    void store.dispatch(loadFeed());
  }, []);

  useEffect(() => {
    if (page === 'grid' && store.getState().catalogue.status === 'idle') {
      void store.dispatch(loadCatalogue({ meanMax: INITIAL_FILTERS.meanMax, page: 1 }));
    }
  }, [page]);

  function onSessionChange() {
    store.dispatch(resetFeed());
    void store.dispatch(loadFeed());
    if (catalogue.status !== 'idle') {
      void store.dispatch(loadCatalogue({ meanMax: catalogue.meanMax, page: catalogue.page }));
    }
  }

  if (page === 'add') return <AddPage />;
  if (page === 'login') return <SessionPage onSessionChange={onSessionChange} />;
  if (page === 'grid') return <GridPage devices={catalogue.devices} filters={filters} onFiltersChange={setFilters}
    onApply={() => void store.dispatch(loadCatalogue({ meanMax: filters.meanMax, page: 1 }))}
    onSelect={(id) => void store.dispatch(loadFeed({ id }))}
    loading={catalogue.status === 'loading' || catalogue.status === 'idle'} error={catalogue.error}
    pagination={{ page: catalogue.page, totalPages: Math.ceil(catalogue.total / PAGE_SIZE),
      onChange: (page) => void store.dispatch(loadCatalogue({ meanMax: catalogue.meanMax, page })) }} />;
  if (feed.status === 'error') return <div className="page">
    <p className="empty" role="alert">Не удалось загрузить ленту</p>
    <button type="button" className="btn-apply" onClick={() => void store.dispatch(loadFeed())}>Повторить</button>
  </div>;
  if (!feed.device) return <p className="empty" role="status">
    {feed.status === 'ready' ? 'Нет опубликованных устройств' : 'Загрузка…'}
  </p>;
  return <FeedPage device={feed.device} pending={feed.status === 'loading'} cursor={feed.cursor}
    onNext={() => void store.dispatch(loadFeed(feed.cursor?.batch_id && feed.device ?
      { id: feed.device.id, batch: feed.cursor.batch_id, next: true } : undefined))} />;
}

export function App() {
  const page = usePage();
  useEffect(() => {
    document.title = `${PAGE_TITLES[page]} — SMART TRAFFIC`;
    window.scrollTo(0, 0);
  }, [page]);

  return <div className="app">
    <main>{import.meta.env.MODE === 'mock' ? <MockContent page={page} /> : <ApiContent page={page} />}</main>
    <TabBar page={page} />
  </div>;
}
