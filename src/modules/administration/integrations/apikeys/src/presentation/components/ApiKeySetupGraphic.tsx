import { useId } from "react";
import { Cloud, CodeXml, Database, ShieldCheck, type LucideIcon } from "lucide-react";

function Port({ x, y, icon: Icon }: { x: number; y: number; icon: LucideIcon }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="fill-nx-ink/10" d="M-26 11 0-3l26 14L0 25Z" />
      <path
        className="fill-nx-raised stroke-nx-line"
        d="M-26 0v6q0 3 5 6l15 8q6 3 12 0l15-8q5-3 5-6V0Z"
      />
      <path
        className="fill-nx-surface stroke-nx-line"
        d="M-21-5l15-8q6-3 12 0l15 8q10 5 0 10L6 13q-6 3-12 0l-15-8q-10-5 0-10Z"
      />
      <Icon x={-11} y={-11} width={22} height={22} strokeWidth={2.4} transform="scale(1 .86)" />
    </g>
  );
}

const plate = "M-60-10-16-33Q0-41 16-33L60-10Q79 0 60 10L16 33Q0 41-16 33L-60 10Q-79 0-60-10Z";
const traces =
  "M52 26l38 21q6 3 12 0l27-15M52 94l38-21q6-3 12 0l27 15M316 26l-38 21q-6 3-12 0l-27-15M316 94l-38-21q-6-3-12 0l-27 15";

/** Decorative network of services around a single issued key. */
export function ApiKeySetupGraphic() {
  const id = useId();
  return (
    <svg
      viewBox="0 0 368 128"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none -my-2 hidden w-52 shrink-0 sm:block lg:w-60 xl:-my-3 xl:w-72 2xl:w-80"
    >
      <defs>
        <radialGradient id={id + "-light"}>
          <stop stopColor="var(--nx-accent-fill)" stopOpacity=".42" />
          <stop offset="1" stopColor="var(--nx-accent-fill)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + "-edge"}>
          <stop stopColor="var(--nx-accent-fill-border)" />
          <stop offset=".45" stopColor="var(--nx-accent-fill)" />
          <stop offset=".55" stopColor="var(--nx-accent-fill-border)" />
          <stop offset="1" stopColor="var(--nx-accent-fill)" />
        </linearGradient>
        <linearGradient id={id + "-face"} x2=".55" y2="1">
          <stop stopColor="var(--nx-accent-fill)" />
          <stop offset=".64" stopColor="var(--nx-accent-fill-border)" />
          <stop offset="1" stopColor="var(--nx-on-fill)" />
        </linearGradient>
      </defs>
      <ellipse cx="184" cy="64" rx="184" ry="64" fill={`url(#${id}-light)`} />
      <g fill="none" strokeLinecap="round">
        <path d={traces} strokeWidth="5" className="stroke-nx-surface" />
        <path d={traces} strokeWidth="2.5" className="stroke-nx-accent-fill-border" />
        <path
          d={traces}
          strokeWidth="1"
          transform="translate(0 -1)"
          className="stroke-nx-accent-fill"
        />
      </g>
      <g className="text-nx-secondary">
        <Port x={52} y={26} icon={CodeXml} />
        <Port x={316} y={94} icon={Database} />
      </g>
      <g className="text-nx-accent">
        <Port x={52} y={94} icon={ShieldCheck} />
        <Port x={316} y={26} icon={Cloud} />
      </g>
      <g transform="translate(184 47)">
        <path d={plate} transform="translate(0 33)" className="fill-nx-on-fill/10" />
        <path
          d={plate}
          transform="translate(0 29)"
          className="fill-nx-accent-fill/35 stroke-nx-accent-fill-border"
        />
        <path
          d={plate}
          transform="translate(0 22)"
          className="fill-nx-surface/60 stroke-nx-accent-fill"
        />
        <path d="M-69 0v13q0 5 9 10L-16 46q16 8 32 0l44-23q9-5 9-10V0Z" fill={`url(#${id}-edge)`} />
        <path
          d={plate}
          fill={`url(#${id}-face)`}
          strokeWidth="2"
          className="stroke-nx-accent-fill"
        />
        <path
          d={plate}
          transform="scale(.95 .92)"
          className="fill-nx-on-fill/80 stroke-nx-accent-fill/60"
        />
        <path
          transform="rotate(-28) scale(1 .88)"
          fillRule="evenodd"
          className="fill-nx-accent-fill"
          d="M-28-5h28a15 15 0 1 1 0 10h-6v6h-7V5h-5v5h-7V5h-6v-7ZM17-6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z"
        />
      </g>
    </svg>
  );
}
