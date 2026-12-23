import 'ol/ol.css';
import './style.css';

import { bootstrap } from './core/Bootstrap';
import { VERSION_STRING } from './core/Version';
import { getBrowserLocationProvider, getCurrentLocation } from './location/LocationService';
import { createBoatingInformationLayer } from './map/BoatingInformationLayer';
import {
  createMapView,
  focusMapOnLocation,
  getLocationFromMapCoordinate,
  performMapAction,
  type MapAction,
  type MapLocation
} from './map/MapView';
import {
  formatWindReading,
  getCurrentWind,
  getWindForecast,
  type WindForecastPoint,
  type WindReading
} from './weather/WindService';
import { registerServiceWorker } from './pwa/registerServiceWorker';
import { renderAppShell } from './ui/AppShell';

const WIND_CACHE_MAX_AGE_MS = 10 * 60 * 1000;

interface CachedWind {
  readonly forecast: readonly WindForecastPoint[];
  readonly loadedAt: number;
  readonly reading: WindReading;
}

const app = document.querySelector<HTMLElement>('#app');

if (!app) {
  throw new Error('Application root element was not found.');
}

const application = bootstrap();
app.innerHTML = renderAppShell({ version: VERSION_STRING });

const mapTarget = app.querySelector<HTMLElement>('#map');

if (!mapTarget) {
  throw new Error('Map target element was not found.');
}

const map = createMapView({ target: mapTarget });
const boatingInformationLayer = createBoatingInformationLayer();
map.addLayer(boatingInformationLayer);

const status = app.querySelector<HTMLElement>('[data-app-status]');
const windCard = app.querySelector<HTMLElement>('.wind-card');
const windLocationLabel = app.querySelector<HTMLElement>('[data-wind-location]');
const windReading = app.querySelector<HTMLElement>('[data-wind-reading]');
const windUpdated = app.querySelector<HTMLElement>('[data-wind-updated]');
const windForecast = app.querySelector<HTMLOListElement>('[data-wind-forecast]');
const windRefreshButton = app.querySelector<HTMLButtonElement>('[data-wind-action="refresh"]');
const windCache = new Map<string, CachedWind>();
let activeWindRequest: AbortController | undefined;
let currentWindLocation: MapLocation = { latitude: 51.5074, longitude: -0.1276 };
let currentWindLabel = 'London';

function renderWindForecast(target: HTMLOListElement, forecast: readonly WindForecastPoint[]): void {
  const items = forecast.map((point) => {
    const item = document.createElement('li');
    const time = document.createElement('time');
    const reading = document.createElement('span');

    time.dateTime = point.observedAt;
    time.textContent = point.observedAt.slice(-5);
    reading.textContent = formatWindReading(point);
    item.append(time, reading);
    return item;
  });

  target.replaceChildren(...items);
}

function getApproximateWindLocation({ longitude, latitude }: MapLocation): MapLocation {
  return {
    longitude: Math.round(longitude * 100) / 100,
    latitude: Math.round(latitude * 100) / 100
  };
}

function getWindCacheKey({ latitude, longitude }: MapLocation): string {
  return `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
}

function formatWindUpdatedAt(observedAt: string, isCached: boolean): string {
  const sourceTime = observedAt.replace('T', ' ');

  return isCached ? `Showing cached wind from ${sourceTime}` : `Updated ${sourceTime}`;
}

function setWindBusy(isBusy: boolean): void {
  if (windCard) windCard.setAttribute('aria-busy', String(isBusy));
  if (windRefreshButton) windRefreshButton.disabled = isBusy;
}

function renderWindData(data: CachedWind, isCached: boolean): void {
  if (windReading) windReading.textContent = formatWindReading(data.reading);
  if (windForecast) renderWindForecast(windForecast, data.forecast);
  if (windUpdated) windUpdated.textContent = formatWindUpdatedAt(data.reading.observedAt, isCached);
}

function loadWind(location: MapLocation, label: string, forceRefresh = false): void {
  activeWindRequest?.abort();
  currentWindLocation = location;
  currentWindLabel = label;

  const cacheKey = getWindCacheKey(location);
  const cachedWind = windCache.get(cacheKey);

  if (cachedWind && !forceRefresh && Date.now() - cachedWind.loadedAt < WIND_CACHE_MAX_AGE_MS) {
    if (windLocationLabel) windLocationLabel.textContent = `Wind for ${label}`;
    renderWindData(cachedWind, true);
    if (status) status.textContent = 'Showing recently cached wind conditions';
    return;
  }

  const controller = new AbortController();
  activeWindRequest = controller;
  if (windLocationLabel) windLocationLabel.textContent = `Wind for ${label}`;
  if (windReading) windReading.textContent = 'Loading wind…';
  if (windUpdated) windUpdated.textContent = 'Updating…';
  if (windForecast) windForecast.textContent = '';
  setWindBusy(true);
  if (status) status.textContent = 'Updating wind conditions';

  Promise.all([
    getCurrentWind((input, options) => fetch(input, options), location, { signal: controller.signal }),
    getWindForecast((input, options) => fetch(input, options), location, { signal: controller.signal })
  ])
    .then(([reading, forecast]) => {
      if (activeWindRequest !== controller) return;

      const wind = { reading, forecast, loadedAt: Date.now() };
      windCache.set(cacheKey, wind);
      renderWindData(wind, false);
      if (status) status.textContent = 'Wind conditions updated';
    })
    .catch(() => {
      if (activeWindRequest !== controller || controller.signal.aborted) return;

      if (cachedWind) {
        renderWindData(cachedWind, true);
        if (status) status.textContent = 'Unable to refresh; showing cached wind conditions';
        return;
      }

      if (windReading) windReading.textContent = 'Wind unavailable';
      if (windUpdated) windUpdated.textContent = 'Check your connection and try again';
      if (windForecast) windForecast.textContent = 'Forecast unavailable';
      if (status) status.textContent = 'Wind conditions are unavailable';
    })
    .finally(() => {
      if (activeWindRequest === controller) {
        activeWindRequest = undefined;
        setWindBusy(false);
      }
    });
}

loadWind(currentWindLocation, currentWindLabel);

map.on('singleclick', ({ coordinate }) => {
  loadWind(getApproximateWindLocation(getLocationFromMapCoordinate(coordinate)), 'selected map area');
});

app.querySelectorAll<HTMLButtonElement>('[data-map-action]').forEach((button) => {
  button.addEventListener('click', () => {
    const action = button.dataset.mapAction;

    if (action === 'zoom-in' || action === 'zoom-out' || action === 'reset') {
      performMapAction(map, action as MapAction);
    }
  });
});

windRefreshButton?.addEventListener('click', () => {
  loadWind(currentWindLocation, currentWindLabel, true);
});

const locationButton = app.querySelector<HTMLButtonElement>('[data-location-action="locate"]');

locationButton?.addEventListener('click', async () => {
  const provider = getBrowserLocationProvider();

  if (!provider) {
    if (status) status.textContent = 'Location is not supported';
    return;
  }

  locationButton.disabled = true;
  if (status) status.textContent = 'Finding your location…';

  try {
    const location = await getCurrentLocation(provider);
    focusMapOnLocation(map, location);
    loadWind(getApproximateWindLocation(location), 'your location');
  } catch {
    if (status) status.textContent = 'Location is unavailable';
  } finally {
    locationButton.disabled = false;
  }
});

const boatingButton = app.querySelector<HTMLButtonElement>('[data-boating-action="toggle"]');

boatingButton?.addEventListener('click', () => {
  const visible = !boatingInformationLayer.getVisible();
  boatingInformationLayer.setVisible(visible);
  boatingButton.setAttribute('aria-pressed', String(visible));
  if (status) status.textContent = visible ? 'Boating information shown' : 'Boating information hidden';
});

const serviceWorkerHost = {
  navigator: typeof navigator !== 'undefined' ? navigator : {}
};

registerServiceWorker(serviceWorkerHost).catch(() => application.logger.info('Service worker registration failed'));
application.logger.info('Base map, wind conditions, and boating-information layer initialised');
