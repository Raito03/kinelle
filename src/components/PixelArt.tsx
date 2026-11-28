/** Hand-drawn pixel art as inline SVG: each character is a pixel, '.' is empty. */
interface PixelArtProps {
  rows: readonly string[];
  palette: Record<string, string>;
  size?: number | string;
  title?: string;
}

export default function PixelArt({ rows, palette, size = 48, title }: PixelArtProps) {
  const width = Math.max(...rows.map((r) => r.length));
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${width} ${rows.length}`}
      shapeRendering="crispEdges"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          palette[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={palette[c]} /> : null,
        ),
      )}
    </svg>
  );
}
