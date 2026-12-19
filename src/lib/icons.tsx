import type { IconName } from './types';

/** Stroke icons on a 24 px grid. Each entry is one or more path "d" strings. */
const HABIT_PATHS: Record<IconName, string[]> = {
  drop: ['M12 3.5c3 3.600 5.500 6.600 5.500 9.800a5.500 5.500 0 0 1-11 0c0-3.200 2.500-6.200 5.500-9.800z'],
  book: ['M5 4.500h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z', 'M5 17a3 3 0 0 1 3-3h10'],
  pulse: ['M3 12h4l3-7 4 14 3-7h4'],
  moon: ['M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z'],
  sun: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400'],
  leaf: ['M5 19c0-8 5-13 14-14 0 9-5 14-14 14z', 'M5 19l7-7'],
  dumbbell: ['M6.500 7v10M3.500 9.500v5M17.500 7v10M20.500 9.500v5M6.500 12h11'],
  pen: ['M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z', 'M14 6.500l3.500 3.500'],
  heart: ['M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z'],
  cup: ['M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z', 'M16 10h1.500a2.500 2.500 0 0 1 0 5H16', 'M8 3v2M12 3v2'],
  walk: ['M13 5.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z', 'M9 21l2.500-6-2.500-2.500L10.500 8l3 1.500 2 3 3 1', 'M14 21l-1-4.500', 'M10.500 8L7 10v3'],
  music: ['M9 18V5.500l10-2V16', 'M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z', 'M19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z'],
  star: ['M12 3.500l2.600 5.300 5.900.900-4.300 4.100 1 5.800L12 16.900l-5.200 2.700 1-5.800L3.500 9.700l5.900-.900z'],
  code: ['M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5'],
  brush: ['M14 4l6 6-8.500 8.500H5.500v-6z', 'M5 21h14'],
  ban: ['M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17z', 'M6 6l12 12'],
};

const UI_PATHS = {
  check: ['M5 12.500l4.500 4.500L19 7.500'],
  plus: ['M12 5v14M5 12h14'],
  home: ['M4 11l8-6.500 8 6.500V20H4z'],
  chart: ['M5 20V11M12 20V4M19 20v-6'],
  note: ['M6 4h9l4 4v12H6z', 'M9 12h7M9 16h5'],
  gear: ['M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100'],
  bell: ['M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15z', 'M10 20.500a2 2 0 0 0 4 0'],
  close: ['M6 6l12 12M18 6L6 18'],
  left: ['M14.500 5.500L8 12l6.500 6.500'],
  right: ['M9.500 5.500L16 12l-6.500 6.500'],
  up: ['M5.500 14.500L12 8l6.500 6.500'],
  down: ['M5.500 9.500L12 16l6.500-6.500'],
  edit: ['M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z'],
  trash: ['M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13'],
  archive: ['M4 5h16v4H4z', 'M5.500 9v10.500h13V9', 'M10 13h4'],
  search: ['M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13z', 'M16 16l4 4'],
} satisfies Record<string, string[]>;

export type UiIconName = keyof typeof UI_PATHS;

interface IconProps {
  size?: number;
  stroke?: number;
  className?: string;
}

function Svg({ paths, size = 22, stroke = 2, className }: IconProps & { paths: string[] }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export function HabitIcon({ name, ...rest }: IconProps & { name: IconName }) {
  return <Svg paths={HABIT_PATHS[name] ?? HABIT_PATHS.star} {...rest} />;
}

export function Icon({ name, ...rest }: IconProps & { name: UiIconName }) {
  return <Svg paths={UI_PATHS[name]} {...rest} />;
}

export function Flame({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.500c1 3.500 5.500 5.700 5.500 10.500a5.500 5.500 0 0 1-11 0c0-2.100 1-3.800 2.200-4.900 0 2.100 1.100 3.300 2.300 3.300 0-3.200-.600-5.300 1-8.900z" />
    </svg>
  );
}
