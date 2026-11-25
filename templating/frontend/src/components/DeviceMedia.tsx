import { useState } from 'react';
import type { SmartDevice } from '../types';

export const DEFAULT_IMAGE = '/media/default.jpg';
export const DEFAULT_VIDEO = '/media/default.mp4';

export function DeviceImage({ device }: { device: SmartDevice }) {
  const [failed, setFailed] = useState(false);
  return <img className="device-image" src={failed ? DEFAULT_IMAGE : device.image?.trim() || DEFAULT_IMAGE}
    alt={device.title} onError={() => setFailed(true)} />;
}

export function DeviceVideo({ device }: { device: SmartDevice }) {
  const [failed, setFailed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const source = failed ? DEFAULT_VIDEO : device.video?.trim() || DEFAULT_VIDEO;
  if (unavailable) return <><DeviceImage device={device} /><p role="status">Видео недоступно</p></>;
  return <video className="feed-video" src={source} poster={device.image?.trim() || DEFAULT_IMAGE}
    autoPlay muted loop playsInline controls aria-label={`Видео: ${device.title}`}
    onError={() => { if (source === DEFAULT_VIDEO) setUnavailable(true); else setFailed(true); }} />;
}
