import { describe, it, expect } from 'vitest';
import vi from '../messages/vi.json';
import en from '../messages/en.json';

describe('i18n Translation Keys Parity', () => {
  it('should have matching top-level keys in VI and EN dictionaries', () => {
    const viKeys = Object.keys(vi).sort();
    const enKeys = Object.keys(en).sort();
    expect(viKeys).toEqual(enKeys);
  });

  it('should have required modules: Navigation, Common, Pricing, Dashboard, Guides, Calculators', () => {
    expect(vi).toHaveProperty('Navigation');
    expect(vi).toHaveProperty('Common');
    expect(vi).toHaveProperty('Pricing');
    expect(vi).toHaveProperty('Dashboard');
    expect(vi).toHaveProperty('Guides');
    expect(vi).toHaveProperty('Calculators');

    expect(en).toHaveProperty('Navigation');
    expect(en).toHaveProperty('Common');
    expect(en).toHaveProperty('Pricing');
    expect(en).toHaveProperty('Dashboard');
    expect(en).toHaveProperty('Guides');
    expect(en).toHaveProperty('Calculators');
  });

  it('should have matching sub-keys for Navigation including guides and calculators', () => {
    expect(vi.Navigation).toHaveProperty('guides');
    expect(en.Navigation).toHaveProperty('guides');
    expect(vi.Navigation).toHaveProperty('calculators');
    expect(en.Navigation).toHaveProperty('calculators');
    expect(vi.Navigation).toHaveProperty('calculatorsNewBadge');
    expect(en.Navigation).toHaveProperty('calculatorsNewBadge');
    expect(Object.keys(vi.Navigation).sort()).toEqual(Object.keys(en.Navigation).sort());
  });

  it('should have matching sub-keys for Guides and Calculators namespaces', () => {
    expect(Object.keys((vi as Record<string, Record<string, unknown>>).Guides || {}).length).toBeGreaterThan(0);
    expect(
      Object.keys((vi as Record<string, Record<string, unknown>>).Guides || {}).sort()
    ).toEqual(
      Object.keys((en as Record<string, Record<string, unknown>>).Guides || {}).sort()
    );

    expect(Object.keys((vi as Record<string, Record<string, unknown>>).Calculators || {}).length).toBeGreaterThan(0);
    expect(
      Object.keys((vi as Record<string, Record<string, unknown>>).Calculators || {}).sort()
    ).toEqual(
      Object.keys((en as Record<string, Record<string, unknown>>).Calculators || {}).sort()
    );
  });

  it('should have matching sub-keys for Home.activeCodes including viewArchive', () => {
    expect(vi.Home.activeCodes).toHaveProperty('viewArchive');
    expect(en.Home.activeCodes).toHaveProperty('viewArchive');
    expect(Object.keys(vi.Home.activeCodes).sort()).toEqual(Object.keys(en.Home.activeCodes).sort());
  });

  it('should have matching sub-keys for Common', () => {
    expect(Object.keys(vi.Common).sort()).toEqual(Object.keys(en.Common).sort());
  });

  it('should have matching Home.keepAlive sub-keys in VI and EN dictionaries', () => {
    const viKeepAlive = (vi.Home as Record<string, unknown>).keepAlive as Record<string, unknown> | undefined;
    const enKeepAlive = (en.Home as Record<string, unknown>).keepAlive as Record<string, unknown> | undefined;
    expect(viKeepAlive).toBeDefined();
    expect(enKeepAlive).toBeDefined();
    expect(Object.keys(viKeepAlive ?? {}).sort()).toEqual(Object.keys(enKeepAlive ?? {}).sort());
  });

  it('should have matching Home.antiClone sub-keys in VI and EN dictionaries', () => {
    const viAntiClone = (vi.Home as Record<string, unknown>).antiClone as Record<string, unknown> | undefined;
    const enAntiClone = (en.Home as Record<string, unknown>).antiClone as Record<string, unknown> | undefined;
    expect(viAntiClone).toBeDefined();
    expect(enAntiClone).toBeDefined();
    expect(Object.keys(viAntiClone ?? {}).sort()).toEqual(Object.keys(enAntiClone ?? {}).sort());
  });

  it('should have matching CheckinHistory sub-keys in VI and EN dictionaries', () => {
    const viCheckin = (vi as Record<string, unknown>).CheckinHistory as Record<string, unknown> | undefined;
    const enCheckin = (en as Record<string, unknown>).CheckinHistory as Record<string, unknown> | undefined;
    expect(viCheckin).toBeDefined();
    expect(enCheckin).toBeDefined();
    expect(Object.keys(viCheckin ?? {}).sort()).toEqual(Object.keys(enCheckin ?? {}).sort());
  });
});
