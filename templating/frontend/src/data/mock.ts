import type { SmartDevice } from '../types';

// Данные карточек и локальные пути к медиа. Пустое поле включает файл по умолчанию.
export const DEVICES_MOCK: readonly SmartDevice[] = [
  {
    "id": 1,
    "title": "Xiaomi Smart Camera C500 Pro",
    "type_label": "IP-КАМЕРА",
    "description": "Видеопоток через сеть. Трафик зависит от разрешения и режима записи.",
    "traffic_mean": 15.0,
    "traffic_variance": 4.2,
    "likes_count": 12,
    "image": "/media/devices/xiaomi-c500.jpg",
    "video": "/media/devices/xiaomi-c500.mp4"
  },
  {
    "id": 2,
    "title": "Roborock S8",
    "type_label": "РОБОТ-ПЫЛЕСОС",
    "description": "Передаёт карту помещения через облако. Трафик зависит от частоты уборок.",
    "traffic_mean": 1.2,
    "traffic_variance": 0.35,
    "likes_count": 8,
    "image": "/media/devices/roborock-s8.jpg",
    "video": "/media/devices/roborock-s8.mp4"
  },
  {
    "id": 3,
    "title": "Яндекс Станция Макс",
    "type_label": "УМНАЯ КОЛОНКА",
    "description": "Стриминг аудио и голосовые команды через облако Яндекса.",
    "traffic_mean": 4.5,
    "traffic_variance": 1.1,
    "likes_count": 14,
    "image": "/media/devices/yandex-station-max.jpg",
    "video": "/media/devices/yandex-station-max.mp4"
  },
  {
    "id": 4,
    "title": "Samsung Smart TV",
    "type_label": "УМНЫЙ ТЕЛЕВИЗОР",
    "description": "Стриминг 4K-видео, обновления приложений и Smart Hub.",
    "traffic_mean": 35.0,
    "traffic_variance": 12.5,
    "likes_count": 17,
    "image": "/media/devices/samsung-tv.jpg",
    "video": "/media/devices/samsung-tv.mp4"
  },
  {
    "id": 5,
    "title": "Aqara Motion Sensor P1",
    "type_label": "ДАТЧИК ДВИЖЕНИЯ",
    "description": "Минимальный трафик через Zigbee-хаб. Облачная синхронизация через Aqara Hub.",
    "traffic_mean": 0.55,
    "traffic_variance": 0.08,
    "likes_count": 5,
    "image": "/media/devices/aqara-p1.jpg",
    "video": "/media/devices/aqara-p1.mp4"
  },
  {
    "id": 6,
    "title": "Dahua / Hikvision Video Doorbell",
    "type_label": "ВИДЕОДОМОФОН",
    "description": "Видеопоток при обнаружении движения или нажатии кнопки вызова.",
    "traffic_mean": 8.0,
    "traffic_variance": 2.4,
    "likes_count": 9,
    "image": "/media/devices/doorbell.jpg",
    "video": "/media/devices/doorbell.mp4"
  },
  {
    "id": 7,
    "title": "Philips Hue White Ambiance",
    "type_label": "УМНАЯ ЛАМПА",
    "description": "Минимальный трафик через Zigbee-мост. Команды управления светом через облако Philips.",
    "traffic_mean": 0.1,
    "traffic_variance": 0.02,
    "likes_count": 0,
    "image": "/media/devices/philips-hue.jpg",
    "video": "/media/devices/philips-hue.mp4"
  }
];
