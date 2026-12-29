import { useId } from "react";
import { Cloud, CodeXml, KeyRound, Layers3, ShieldCheck, type LucideIcon } from "lucide-react";

function Endpoint({ x, y, icon: Icon }: { x: number; y: number; icon: LucideIcon }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M-27 0v6q0 3 5 6l16 9q6 3 12 0l16-9q5-3 5-6V0"
        className="fill-nx-raised stroke-nx-line"
      />
      <path
        d="M-22-5l16-9q6-3 12 0l16 9q10 5 0 10L6 14q-6 3-12 0l-16-9q-10-5 0-10Z"
        className="fill-nx-surface stroke-nx-line"
      />
      <Icon x={-11} y={-12} width={22} height={22} strokeWidth={2.2} />
    </g>
  );
}

/** Isometric illustration for the key setup header. Decorative only. */
export function ApiKeySetupGraphic() {
  const face = useId();
  return (
    <svg
      viewBox="0 0 342 116"
      aria-hidden="true"
      focusable="false"
      className="hidden w-52 shrink-0 lg:block xl:w-64 2xl:w-72 xl:-my-3"
    >
      <defs>
        <linearGradient id={face} x1="0" x2="0.85" y1="0" y2="1" className="text-nx-accent-fill">
          <stop stopColor="currentColor" />
          <stop offset="0.55" stopColor="currentColor" stopOpacity=".55" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      <g className="fill-none stroke-nx-accent" strokeWidth={2.2} strokeLinejoin="round">
        <path d="M40 30l40 23q6 4 12 0l23-13M40 88l40-23q6-4 12 0l23 13M302 30l-40 23q-6 4-12 0l-23-13M302 88l-40-23q-6-4-12 0l-23 13" />
        <path
          d="M68 58l25-14h15l21-12M275 58l-25 14h-15l-21 12"
          opacity=".45"
          strokeDasharray="3 4"
        />
      </g>
      <g className="text-nx-secondary">
        <Endpoint x={40} y={26} icon={CodeXml} />
        <Endpoint x={302} y={82} icon={Layers3} />
      </g>
      <g className="text-nx-accent">
        <Endpoint x={40} y={82} icon={ShieldCheck} />
        <Endpoint x={302} y={26} icon={Cloud} />
      </g>
      <g transform="translate(171 51)">
        <path
          d="M-56-7l44-25q12-7 24 0L56-7q14 8 0 16L12 34q-12 7-24 0L-56 9q-14-8 0-16Z"
          transform="translate(0 18)"
          className="fill-nx-accent-fill/40 stroke-nx-accent-fill-border"
        />
        <path
          d="M-56-7l44-25q12-7 24 0L56-7q14 8 0 16L12 34q-12 7-24 0L-56 9q-14-8 0-16Z"
          transform="translate(0 11)"
          className="fill-nx-accent-fill-border stroke-nx-accent-fill-border"
        />
        <path
          d="M-57-8l45-25q12-7 24 0L57-8q14 8 0 16L12 33q-12 7-24 0L-57 8q-14-8 0-16Z"
          className="fill-nx-accent-fill stroke-nx-surface"
          strokeWidth={2}
        />
        <path
          d="M-54-7l43-24q11-6 22 0L54-7q13 7 0 14L11 31q-11 6-22 0L-54 7q-13-7 0-14Z"
          className="fill-nx-surface"
        />
        <path
          d="M-54-7l43-24q11-6 22 0L54-7q13 7 0 14L11 31q-11 6-22 0L-54 7q-13-7 0-14Z"
          fill={"url(#" + face + ")"}
        />
        <KeyRound
          x={-18}
          y={-18}
          width={36}
          height={36}
          className="text-nx-on-fill"
          strokeWidth={2.3}
        />
      </g>
    </svg>
  );
}
