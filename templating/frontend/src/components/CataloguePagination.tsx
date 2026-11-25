import { Pagination } from 'react-bootstrap';

interface Props { page: number; totalPages: number; onChange: (page: number) => void }

export function CataloguePagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;
  const firstVisible = Math.max(1, Math.min(page - 1, totalPages - 2));
  const visible = Array.from({ length: Math.min(totalPages, 3) }, (_, i) => firstVisible + i);

  return <nav aria-label="Страницы каталога">
    <Pagination size="sm" className="catalogue-pagination">
      <Pagination.First disabled={page === 1} onClick={() => onChange(1)} />
      <Pagination.Prev disabled={page === 1} onClick={() => onChange(page - 1)} />
      {visible.map((number) => <Pagination.Item key={number} active={number === page}
        onClick={() => onChange(number)}>{number}</Pagination.Item>)}
      <Pagination.Next disabled={page >= totalPages} onClick={() => onChange(page + 1)} />
      <Pagination.Last disabled={page >= totalPages} onClick={() => onChange(totalPages)} />
    </Pagination>
  </nav>;
}
