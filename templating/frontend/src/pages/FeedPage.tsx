import { Button } from 'react-bootstrap';
import { DeviceVideo } from '../components/DeviceMedia';
import type { FeedCursor } from '../api';
import type { SmartDevice } from '../types';

interface Props {
  device: SmartDevice;
  onNext: () => void;
  cursor?: FeedCursor | null;
  pending?: boolean;
}

export function FeedPage({ device, onNext, cursor, pending }: Props) {
  return <section className="feed-page" aria-label="Лента устройств">
    <div className="video-container">
      <DeviceVideo key={device.id} device={device} />
      <div className="overlay">
        <div className="overlay-bottom">
          <div className="type-label">{device.type_label}</div>
          <h1 className="device-title">{device.title}</h1>
          <div className="stats-row">
            <div><span className="stat-label">E(X)</span><span className="stat-value accent">{device.traffic_mean} ГБ</span></div>
            <div><span className="stat-label">D(X)</span><span className="stat-value">{device.traffic_variance} ГБ²</span></div>
          </div>
          <p className="device-desc">{device.description}</p>
        </div>
        <div className="overlay-right">
          <div className="like-block">
            <Button type="button" variant="" className="like-icon" disabled aria-label="Лайк недоступен для гостя">♥</Button>
            <span className="like-count">{device.likes_count}</span>
          </div>
          {cursor?.position != null && <span className="feed-position" aria-live="polite">
            Порция {cursor.batch_number} · {cursor.position}/{cursor.batch_size}
          </span>}
          <Button type="button" variant="" className="btn-next" title="Следующий" aria-label="Следующий" onClick={onNext} disabled={pending}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l5 5-5 5" /><path d="M20 10H10a5 5 0 0 0-5 5v2" /></svg>
          </Button>
        </div>
      </div>
    </div>
  </section>;
}
