import { useEffect, useState } from 'react';

/**
 * How the info cards, the section menu and the back button are arranged for a viewport.
 *   sheet  - phones and portrait tablets: the card is a bottom sheet, the menu a column of icons.
 *   side   - everything else: the card sits on the right; the menu is a row (with labels only
 *            when there is room for it beside the back button, otherwise icons).
 */
export interface PanelLayout {
  sheet: boolean;
  menu: 'full' | 'icons' | 'column';
  /** Side card width (px). */
  panelW: number;
  /** Space kept clear above / below / beside the side card (px). */
  top: number;
  bottom: number;
  side: number;
  /** Short viewport (landscape phone, small window): tighter header, less margin, no title overlay. */
  dense: boolean;
}

export function panelLayout(w: number, h: number): PanelLayout {
  const sheet = w < 700 || (h > w * 1.15 && w < 1100);
  return {
    sheet,
    menu: sheet ? 'column' : w >= 1480 ? 'full' : 'icons',
    panelW: Math.round(Math.min(440, Math.max(320, w * 0.36))),
    top: 76,
    // the season dock is hidden under the info cards on small screens, so they can run to the bottom
    bottom: isCompactScreen(w, h) ? 12 : 100,
    side: w < 1000 ? 14 : 28,
    dense: h < 560,
  };
}

export interface ScreenInfo {
  width: number;
  height: number;
  /** Primary input is a finger: no hover, no keyboard shortcuts. */
  touch: boolean;
  /** Too small to show the 1280x800 monitor UI legibly; use the phone layout instead. */
  compact: boolean;
  layout: PanelLayout;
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
  layout: panelLayout(window.innerWidth, window.innerHeight),
});

/** Live viewport facts for UI that has to adapt to phones. Desktop-shaped until mounted, so SSR and hydration agree. */
export function useScreenInfo(): ScreenInfo {
  const [info, setInfo] = useState<ScreenInfo>({ width: 1440, height: 900, touch: false, compact: false, layout: panelLayout(1440, 900) });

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
