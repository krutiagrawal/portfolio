import { useEffect, useState } from 'react';

export interface ScreenInfo {
  width: number;
  height: number;
  /** Primary input is a finger: no hover, no keyboard shortcuts. */
  touch: boolean;
  /** Too small to show the 1280x800 monitor UI legibly; use the phone layout instead. */
  compact: boolean;
}

// The in-world monitor UI is a fixed 1280x800 page (ProjectsScreen). The camera
// frames it at ~84% of the width / 80% of the height, so below ~0.6x it is
// rendered at under ~8px text. Phones in either orientation and portrait tablets
// fall under that; laptops and landscape tablets don't.
const MONITOR_W = 1280;
const MONITOR_H = 800;
const MIN_READABLE_SCALE = 0.6;

export function isCompactScreen(width: number, height: number): boolean {
  return Math.min((width * 0.84) / MONITOR_W, (height * 0.8) / MONITOR_H) < MIN_READABLE_SCALE;
}

const read = (): ScreenInfo => ({
  width: window.innerWidth,
  height: window.innerHeight,
  touch: window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches,
  compact: isCompactScreen(window.innerWidth, window.innerHeight),
});

/** Live viewport facts for UI that has to adapt to phones. Desktop-shaped until mounted, so SSR and hydration agree. */
export function useScreenInfo(): ScreenInfo {
  const [info, setInfo] = useState<ScreenInfo>({ width: 1440, height: 900, touch: false, compact: false });

  useEffect(() => {
    const update = () => setInfo(read());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return info;
}
