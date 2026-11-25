import { DeviceCard } from '../components/DeviceCard';
import { DeviceFilter } from '../components/DeviceFilter';
import { CataloguePagination } from '../components/CataloguePagination';
import type { DeviceFilters, SmartDevice } from '../types';

interface Props {
  devices: readonly SmartDevice[];
  filters: DeviceFilters;
  onFiltersChange: (value: DeviceFilters) => void;
  onApply: () => void;
  onSelect: (id: number) => void;
  pagination?: { page: number; totalPages: number; onChange: (page: number) => void };
  loading?: boolean;
  error?: string | null;
}

export function GridPage({ devices, filters, onFiltersChange, onApply, onSelect, pagination, loading, error }: Props) {
  return <section className="page grid-page" aria-label="Плитка устройств">
    <DeviceFilter value={filters} onChange={onFiltersChange} onApply={onApply} />
    <div className="cards-grid">
      {error ? <p className="empty" role="alert">{error}</p> :
        loading ? <p className="empty" role="status">Загрузка…</p> :
        devices.length ? devices.map((device) => <DeviceCard key={device.id} device={device} onSelect={onSelect} />) :
          <p className="empty" role="status">Нет устройств</p>}
    </div>
    {pagination && <CataloguePagination {...pagination} />}
  </section>;
}
