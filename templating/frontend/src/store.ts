import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { useSyncExternalStore } from 'react';
import { getCatalogue, getFeed } from './api';
import type { FeedCursor, FeedQuery } from './api';
import type { SmartDevice } from './types';

export const PAGE_SIZE = 10;
type Status = 'idle' | 'loading' | 'ready' | 'error';

interface CatalogueQuery { meanMax: number; page: number }
interface CatalogueState extends CatalogueQuery {
  devices: SmartDevice[];
  total: number;
  status: Status;
  error: string | null;
  requestId: string | null;
}

const initialCatalogue: CatalogueState = {
  meanMax: 35, page: 1, devices: [], total: 0, status: 'idle', error: null, requestId: null,
};

export const loadCatalogue = createAsyncThunk(
  'catalogue/load', ({ meanMax, page }: CatalogueQuery, { signal }) => getCatalogue(meanMax, page, PAGE_SIZE, signal),
);

const catalogue = createSlice({
  name: 'catalogue',
  initialState: initialCatalogue,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(loadCatalogue.pending, (state, action) => {
      const { meanMax, page } = action.meta.arg;
      if (meanMax !== state.meanMax) state.total = 0;
      state.meanMax = meanMax;
      state.page = page;
      state.devices = [];
      state.status = 'loading';
      state.error = null;
      state.requestId = action.meta.requestId;
    }).addCase(loadCatalogue.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.devices = action.payload.data;
      state.total = action.payload.total;
      state.status = 'ready';
      state.requestId = null;
    }).addCase(loadCatalogue.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.status = 'error';
      state.error = 'Не удалось загрузить каталог';
      state.requestId = null;
    });
  },
});

interface FeedState {
  device: SmartDevice | null;
  cursor: FeedCursor | null;
  status: Status;
  requestId: string | null;
}

const initialFeed: FeedState = { device: null, cursor: null, status: 'idle', requestId: null };

export const loadFeed = createAsyncThunk<Awaited<ReturnType<typeof getFeed>>, FeedQuery | undefined, {
  state: { feed: FeedState };
}>('feed/load', getFeed, {
  condition: (query, { getState }) => Boolean(query?.id && !query.next) || getState().feed.status !== 'loading',
});

const feed = createSlice({
  name: 'feed',
  initialState: initialFeed,
  reducers: { resetFeed: () => initialFeed },
  extraReducers: (builder) => {
    builder.addCase(loadFeed.pending, (state, action) => {
      state.status = 'loading';
      state.requestId = action.meta.requestId;
    }).addCase(loadFeed.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.device = action.payload?.device ?? null;
      state.cursor = action.payload?.cursor ?? null;
      state.status = 'ready';
      state.requestId = null;
    }).addCase(loadFeed.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.status = 'error';
      state.requestId = null;
    });
  },
});

export const { resetFeed } = feed.actions;
export const store = configureStore({ reducer: { catalogue: catalogue.reducer, feed: feed.reducer } });

export const useCatalogue = () => useSyncExternalStore(store.subscribe, () => store.getState().catalogue);
export const useFeed = () => useSyncExternalStore(store.subscribe, () => store.getState().feed);
