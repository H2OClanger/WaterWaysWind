import { describe, expect, it } from 'vitest';
import { renderAppShell } from './AppShell';

describe('renderAppShell', () => {
  it('provides accessible map, weather, location, and boating controls', () => {
    const markup = renderAppShell({ version: '0.1.0' });

    expect(markup).toContain('href="#map"');
    expect(markup).toContain('id="map"');
    expect(markup).toContain('tabindex="0"');
    expect(markup).toContain('aria-describedby="map-keyboard-help"');
    expect(markup).toContain('Tap or click the map to update wind conditions');
    expect(markup).toContain('aria-label="Map controls"');
    expect(markup).toContain('data-map-action="zoom-in"');
    expect(markup).toContain('data-map-action="zoom-out"');
    expect(markup).toContain('data-map-action="reset"');
    expect(markup).toContain('data-location-action="locate"');
    expect(markup).toContain('data-boating-action="toggle"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('data-wind-location');
    expect(markup).toContain('data-wind-reading');
    expect(markup).toContain('data-wind-forecast');
    expect(markup).toContain('data-wind-updated');
    expect(markup).toContain('data-wind-action="refresh"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('Next twelve hours of wind');
    expect(markup).toContain('https://open-meteo.com/');
    expect(markup).toContain('Map selections are rounded to about 1 km');
    expect(markup).toContain('Find me” stays on your device');
    expect(markup).toContain('0.1.0');
  });
});
