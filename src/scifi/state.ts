// Shared, mutable inputs updated outside React for 60fps without re-renders.
export const sceneState = { scroll: 0, mx: 0, my: 0, vel: 0, camZ: 0 };

/** Total flight distance (world units) covered by the full page scroll. */
export const TOTAL = 108;

/** Z-position of each navigable station along the flight path. */
export const NAV_Z = { work: -22, experience: -58, capabilities: -88, contact: -108 } as const;
