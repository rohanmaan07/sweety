import { TARGET } from '../lib/readings.js';

const ARC = 'M20 100A80 80 0 0 1 180 100';
export const SCALE_MIN = 40;

export default function Gauge({ average, lowest, highest, max, showRange }) {
  const position = (value) => (value - SCALE_MIN) / (max - SCALE_MIN);
  const segment = (from, to) =>
    `0 ${position(from) * 100} ${(position(to) - position(from)) * 100} 100`;
  const angle = Math.PI * position(average);

  return (
    <svg
      viewBox="0 0 200 122"
      className="mx-auto mt-2 w-full max-w-64"
      role="img"
      aria-label={`Average ${average} mg/dL, readings from ${lowest} to ${highest}. Target zone is ${TARGET.min} to ${TARGET.max}.`}
    >
      <path d={ARC} fill="none" strokeWidth="16" strokeLinecap="round" className="stroke-plum-950/15" />
      <path
        d={ARC}
        fill="none"
        strokeWidth="16"
        pathLength="100"
        strokeDasharray={segment(TARGET.min, TARGET.max)}
        className="stroke-white"
      />
      {showRange && highest > lowest && (
        <path
          d={ARC}
          fill="none"
          strokeWidth="5"
          pathLength="100"
          strokeDasharray={segment(lowest, highest)}
          className="stroke-plum-950"
        />
      )}
      <circle
        cx={100 - 80 * Math.cos(angle)}
        cy={100 - 80 * Math.sin(angle)}
        r="10"
        strokeWidth="5"
        className="fill-white stroke-plum-950"
      />
      <g textAnchor="middle" className="fill-plum-950">
        <text x="100" y="92" className="num text-[40px]">{average.toFixed(1)}</text>
        <text x="100" y="109" className="text-[11px] font-bold">average mg/dL</text>
        <text x="20" y="121" className="text-[10px] font-semibold">{SCALE_MIN}</text>
        <text x="180" y="121" className="text-[10px] font-semibold">{max}</text>
      </g>
    </svg>
  );
}
