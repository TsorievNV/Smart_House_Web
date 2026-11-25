import { Navbar } from 'react-bootstrap';
import type { Page } from '../types';

export function TabBar({ page }: { page: Page }) {
  return (
    <Navbar as="nav" className="tabbar" aria-label="Основная навигация">
      <a href="#/feed" className={page === 'feed' ? 'tab active' : 'tab'} aria-current={page === 'feed' ? 'page' : undefined}>
        <span className="tab-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3" /></svg>
        </span><span className="tab-label">ЛЕНТА</span>
      </a>
      <a href="#/add" className={page === 'add' ? 'tab active' : 'tab'} aria-current={page === 'add' ? 'page' : undefined}>
        <span className="tab-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
        </span><span className="tab-label">ДОБАВЛЕНИЕ</span>
      </a>
      <a href="#/grid" className={page === 'grid' ? 'tab active' : 'tab'} aria-current={page === 'grid' ? 'page' : undefined}>
        <span className="tab-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></svg>
        </span><span className="tab-label">ПЛИТКА</span>
      </a>
      <a href="#/login" className={page === 'login' ? 'tab active' : 'tab'} aria-current={page === 'login' ? 'page' : undefined}><span className="tab-label">ВОЙТИ</span></a>
    </Navbar>
  );
}
