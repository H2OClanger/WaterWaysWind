export interface AppShellOptions {
  readonly version: string;
}

/** Renders the application chrome independently of the map implementation. */
export function renderAppShell({ version }: AppShellOptions): string {
  return `
    <section class="app-shell" aria-labelledby="app-title">
      <a class="skip-link" href="#map">Skip to interactive map</a>
      <header class="app-header">
        <div>
          <p class="eyebrow">H2OWyW</p>
          <h1 id="app-title">WaterWaysWind</h1>
          <p class="version">${version}</p>
        </div>
        <div class="status-card" role="status" aria-live="polite">
          <span class="status-indicator" aria-hidden="true"></span>
          <span data-app-status>Map ready</span>
        </div>
      </header>
      <main class="app-content">
        <section class="map-panel" aria-label="WaterWaysWind map">
          <p id="map-keyboard-help" class="visually-hidden">Use arrow keys to pan the map, plus and minus to zoom, or use the map controls. Tap or click the map to update wind conditions for that point.</p>
          <div id="map" class="map" tabindex="0" aria-label="Interactive map centred on London" aria-describedby="map-keyboard-help"></div>
          <aside class="wind-card" aria-label="Wind conditions" aria-live="polite" aria-busy="true">
            <div class="wind-card__heading">
              <p class="wind-card__label" data-wind-location>Wind for London</p>
              <button type="button" class="wind-card__refresh" data-wind-action="refresh">Refresh</button>
            </div>
            <p class="wind-card__reading" data-wind-reading>Loading wind…</p>
            <p class="wind-card__detail">Modelled 10 m wind · <span data-wind-updated>Updating…</span></p>
            <ol class="wind-card__forecast" data-wind-forecast aria-label="Next twelve hours of wind"></ol>
            <p class="wind-card__source">Weather: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. Map selections are rounded to about 1 km. “Find me” stays on your device.</p>
          </aside>
          <div class="map-controls" role="group" aria-label="Map controls">
            <button type="button" class="map-control" data-map-action="zoom-in" aria-label="Zoom in">+</button>
            <button type="button" class="map-control" data-map-action="zoom-out" aria-label="Zoom out">−</button>
            <button type="button" class="map-control map-control--labelled" data-map-action="reset">Centre London</button>
            <button type="button" class="map-control map-control--labelled" data-location-action="locate">Find me</button>
            <button type="button" class="map-control map-control--labelled" data-boating-action="toggle" aria-pressed="true">Boating info</button>
          </div>
        </section>
      </main>
    </section>
  `;
}
