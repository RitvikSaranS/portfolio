/** FNV-1a: a small, stable hash so each project always gets the same picture. */
function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A seeded sequence of numbers in [0, 1). */
function random(seed: number) {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const WIDTH = 600;
const HEIGHT = 160;

/**
 * A generated banner for a project without a cover image: a small graph of
 * connected nodes (a nod to systems work) in colours picked from the slug.
 */
export function ProjectArt({ slug }: { slug: string }) {
  const seed = hash(slug);
  const next = random(seed);
  const hue = seed % 360;
  const hue2 = (hue + 40 + (seed % 60)) % 360;
  const id = `art-${seed.toString(36)}`;

  const nodes = Array.from({ length: 7 }, (_, index) => ({
    x: 40 + (index / 6) * (WIDTH - 80) + (next() - 0.5) * 50,
    y: 30 + next() * (HEIGHT - 60),
    r: 3 + next() * 4,
  }));
  const edges = nodes.slice(1).map((node, index) => {
    const from = nodes[Math.max(0, index - Math.floor(next() * 2))]!;
    return { from, to: node };
  });
  return (
    <div className="overflow-hidden rounded-lg border border-border" aria-hidden="true">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block h-24 w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={`hsl(${hue} 70% 55%)`} stopOpacity="0.22" />
            <stop offset="1" stopColor={`hsl(${hue2} 70% 55%)`} stopOpacity="0.08" />
          </linearGradient>
          <pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="currentColor" opacity="0.12" />
          </pattern>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill={`url(#${id}-bg)`} />
        <rect width={WIDTH} height={HEIGHT} fill={`url(#${id}-grid)`} className="text-foreground" />
        {edges.map((edge, index) => (
          <line
            key={index}
            x1={edge.from.x}
            y1={edge.from.y}
            x2={edge.to.x}
            y2={edge.to.y}
            stroke={`hsl(${hue} 70% 55%)`}
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
        ))}
        {nodes.map((node, index) => (
          <circle
            key={index}
            cx={node.x}
            cy={node.y}
            r={node.r}
            fill={`hsl(${index % 2 ? hue2 : hue} 70% 55%)`}
          />
        ))}
      </svg>
    </div>
  );
}
