const BEER_MUG_SRC = '/assets/icons/beer-mug.svg';

export function McpOAuthBeerTrackerMark({ label }: { label: string }) {
  return (
    <span
      aria-label={label}
      className="flex h-14 w-14 items-center justify-center rounded-xl bg-amber-50 ring-1 ring-amber-200/80 dark:bg-amber-950/40 dark:ring-amber-700/40"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG; img isolates gradient IDs */}
      <img
        alt=""
        aria-hidden
        className="h-9 w-9 select-none object-contain"
        draggable={false}
        height={36}
        src={BEER_MUG_SRC}
        width={36}
      />
    </span>
  );
}
