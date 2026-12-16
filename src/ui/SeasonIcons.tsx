import type { SeasonId } from '@/config/seasons';

const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function SeasonIcon({ id, size = 18 }: { id: SeasonId; size?: number }) {
  const p = { ...base, width: size, height: size };
  switch (id) {
    case 'autumn':
      return (
        <svg {...p}>
          <path d="M5 20c-1-9 4-15 15-16 .5 10-5 16-14 15.5" />
          <path d="M5 20l8-8M9 15l4 .5M12 12l.5-4.5" />
        </svg>
      );
    case 'winter':
      return (
        <svg {...p}>
          <path d="M12 2.5v19M4 7.2l16 9.6M4 16.8L20 7.2" />
          <path d="M9.5 4.2L12 6.5l2.5-2.3M9.5 19.8L12 17.5l2.5 2.3" />
        </svg>
      );
    case 'spring':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="2.2" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="12" cy="6.2" rx="2.6" ry="3.4" transform={`rotate(${a} 12 12)`} />
          ))}
        </svg>
      );
    case 'summer':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7" />
        </svg>
      );
    case 'rain':
      return (
        <svg {...p}>
          <path d="M7 15.5a4.5 4.5 0 01-.6-8.9 5.5 5.5 0 0110.7 1A3.9 3.9 0 0117 15.5" />
          <path d="M8.5 18.5l-1 2.2M12.5 18.5l-1 2.2M16.5 18.5l-1 2.2" />
        </svg>
      );
  }
}
