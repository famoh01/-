import type { SVGProps } from "react";

export type IconName =
  | "bolt"
  | "chart"
  | "shield"
  | "clock"
  | "bell"
  | "layers"
  | "check"
  | "star"
  | "arrow"
  | "menu"
  | "close"
  | "play"
  | "trend"
  | "lock"
  | "spark"
  | "gold"
  | "up"
  | "down"
  | "plus"
  | "mail"
  | "sliders";

const paths: Record<IconName, string[]> = {
  bolt: ["M13 2 3 14h9l-1 8 10-12h-9l1-8z"],
  chart: ["M3 3v18h18", "M7 14l4-4 3 3 6-6"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "M9 12l2 2 4-4"],
  clock: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M12 6v6l4 2"],
  bell: ["M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9", "M13.7 21a2 2 0 0 1-3.4 0"],
  layers: ["M12 2 2 7l10 5 10-5-10-5z", "M2 17l10 5 10-5", "M2 12l10 5 10-5"],
  check: ["M20 6 9 17l-5-5"],
  star: ["M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"],
  arrow: ["M5 12h14", "M13 6l6 6-6 6"],
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  close: ["M6 6l12 12", "M18 6 6 18"],
  play: ["M6 4l14 8-14 8z"],
  trend: ["M22 7 13.5 15.5 8.5 10.5 2 17", "M16 7h6v6"],
  lock: ["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4"],
  spark: ["M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"],
  gold: ["M6 3h12l4 6-10 12L2 9z", "M2 9h20"],
  up: ["M12 19V5", "M5 12l7-7 7 7"],
  down: ["M12 5v14", "M19 12l-7 7-7-7"],
  plus: ["M12 5v14", "M5 12h14"],
  mail: ["M3 5h18v14H3z", "M3 6l9 7 9-7"],
  sliders: ["M4 21v-7", "M4 10V3", "M12 21v-9", "M12 8V3", "M20 21v-5", "M20 12V3", "M1 14h6", "M9 8h6", "M17 16h6"],
};

type IconProps = { name: IconName } & SVGProps<SVGSVGElement>;

export default function Icon({ name, className = "h-5 w-5", ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {paths[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
