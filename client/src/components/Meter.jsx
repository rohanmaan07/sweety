import { useEffect, useState } from 'react';
import { DropIcon } from './Icon.jsx';

const DURATION_MS = 700;

function useCountUp(target) {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (target === null || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(Math.max(now - start, 0) / DURATION_MS, 1);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

export default function Meter({ value, tone = 'ok' }) {
  const shown = useCountUp(value);
  return (
    <div className="relative mx-auto w-72 pb-2" aria-hidden="true">
      <div className="absolute left-1/2 top-10 size-72 -translate-x-1/2 rounded-full bg-plum-950/60" />
      <DropIcon className="bob absolute right-3 top-14 size-12 text-drop" />
      <div className="relative mx-auto w-48 -rotate-8">
        <div className="mx-auto h-14 w-9 overflow-hidden rounded-t-lg bg-white">
          <div className="h-5 bg-drop" />
        </div>
        <div className="rounded-[2.5rem] bg-blush-300 p-4 pb-8 shadow-[8px_8px_0_var(--color-blush-400)]">
          <div className={`lcd tone-${tone} py-4 text-center`}>
            <p className="num text-5xl">{shown ?? '– –'}</p>
            <p className="mt-1 text-sm font-bold">mg/dL</p>
          </div>
          <div className="mx-auto mt-7 grid size-14 place-items-center rounded-full bg-sun-400 text-plum-950 shadow-[0_4px_0_var(--color-sun-500)]">
            <DropIcon className="size-7" />
          </div>
        </div>
      </div>
    </div>
  );
}
