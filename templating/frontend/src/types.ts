export interface SmartDevice {
  id: number;
  title: string;
  type_label: string;
  description: string | null;
  traffic_mean: number | null;
  traffic_variance: number | null;
  likes_count: number;
  image: string | null;
  video: string | null;
}

export interface DeviceFilters {
  meanMax: number;
}

export type Page = 'feed' | 'grid' | 'add' | 'login';
