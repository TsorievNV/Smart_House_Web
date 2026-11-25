import { Card } from 'react-bootstrap';
import type { SmartDevice } from '../types';
import { DeviceImage } from './DeviceMedia';

interface Props { device: SmartDevice; onSelect: (id: number) => void }

export function DeviceCard({ device, onSelect }: Props) {
  return <Card as="article">
    <a href="#/feed" className="card-link" onClick={() => onSelect(device.id)}>
      <div className="card-img-wrap"><DeviceImage device={device} /></div>
      <Card.Body>
        <div className="type-label">{device.type_label}</div>
        <h3 className="card-title">{device.title}</h3>
        <div className="card-mean accent">E(X) ≈ {device.traffic_mean} ГБ</div>
        <div className="card-var">D(X) ≈ {device.traffic_variance}</div>
        <div className="card-likes">♥ {device.likes_count}</div>
      </Card.Body>
    </a>
  </Card>;
}
