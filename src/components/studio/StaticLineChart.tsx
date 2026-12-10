import { useId } from 'react';

export type StaticPoint = {
  label: string;
  indexLevel: number;
  benchLevel: number;
};

/**
 * Deterministic, non-animated SVG line chart used only inside exported
 * graphics. Hand-drawn polylines (not Recharts) so `html-to-image` captures
 * every line, label and gradient exactly — animated chart DOM is the classic
 * cause of missing SVG elements in PNG exports.
 */
export function StaticLineChart({
  points,
  width,
  height,
  showBenchmark = true,
  showLabels = true,
  indexColor = '#00E676',
  benchColor = '#64748B',
  indexStroke = 5,
  benchStroke = 3,
  fontMono = "'JetBrains Mono Variable', 'JetBrains Mono', monospace",
  gridColor = '#1B2130',
  labelColor = '#8A94A6',
}: {
  points: StaticPoint[];
  width: number;
  height: number;
  showBenchmark?: boolean;
  showLabels?: boolean;
  indexColor?: string;
  benchColor?: string;
  indexStroke?: number;
  benchStroke?: number;
  fontMono?: string;
  gridColor?: string;
  labelColor?: string;
}) {
  const gradientId = useId().replace(/:/g, 'a2');
  const padL = showLabels ? 62 : 12;
  const padR = 18;
  const padT = 14;
  const padB = showLabels ? 34 : 12;
  const innerW = Math.max(10, width - padL - padR);
  const innerH = Math.max(10, height - padT - padB);

  const values = points.flatMap((p) =>
    showBenchmark ? [p.indexLevel, p.benchLevel] : [p.indexLevel],
  );
  const min = values.length ? Math.min(...values) : 990;
  const max = values.length ? Math.max(...values) : 1010;
  const pad = Math.max((max - min) * 0.28, 6);
  const yMin = min - pad;
  const yMax = max + pad;

  const xAt = (i: number) =>
    points.length <= 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
  const yAt = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin || 1)) * innerH;

  const linePath = (key: 'indexLevel' | 'benchLevel') =>
    points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(2)},${yAt(p[key]).toFixed(2)}`).join(' ');

  const baseline = padT + innerH;
  const areaPath =
    points.length > 0
      ? `${linePath('indexLevel')} L${xAt(points.length - 1).toFixed(2)},${baseline.toFixed(
          2,
        )} L${xAt(0).toFixed(2)},${baseline.toFixed(2)} Z`
      : '';

  const gridCount = 4;
  const gridLines = Array.from({ length: gridCount + 1 }, (_, i) => {
    const v = yMin + ((yMax - yMin) * i) / gridCount;
    return { v, y: yAt(v) };
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="geometricPrecision"
    >
      <defs>
        <linearGradient id={`${gradientId}fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={indexColor} stopOpacity="0.30" />
          <stop offset="75%" stopColor={indexColor} stopOpacity="0.05" />
          <stop offset="100%" stopColor={indexColor} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* grid */}
      {gridLines.map((g, i) => (
        <g key={`grid-${i}`}>
          <line
            x1={padL}
            y1={g.y}
            x2={width - padR}
            y2={g.y}
            stroke={gridColor}
            strokeWidth="1"
            strokeDasharray={i === 0 ? undefined : '2 5'}
          />
          {showLabels ? (
            <text
              x={padL - 12}
              y={g.y + 4}
              textAnchor="end"
              fill={labelColor}
              fontFamily={fontMono}
              fontSize="13"
            >
              {g.v.toFixed(0)}
            </text>
          ) : null}
        </g>
      ))}

      {/* benchmark */}
      {showBenchmark && points.length > 1 ? (
        <path
          d={linePath('benchLevel')}
          stroke={benchColor}
          strokeWidth={benchStroke}
          strokeDasharray="10 8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}

      {/* index: gradient fill + line */}
      {points.length > 1 ? (
        <>
          <path d={areaPath} fill={`url(#${gradientId}fill)`} />
          <path
            d={linePath('indexLevel')}
            stroke={indexColor}
            strokeWidth={indexStroke}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : null}

      {/* end markers */}
      {points.length > 0 ? (
        <>
          {showBenchmark ? (
            <circle
              cx={xAt(points.length - 1)}
              cy={yAt(points[points.length - 1].benchLevel)}
              r={benchStroke + 1.5}
              fill={benchColor}
            />
          ) : null}
          <circle
            cx={xAt(points.length - 1)}
            cy={yAt(points[points.length - 1].indexLevel)}
            r={indexStroke + 1.5}
            fill={indexColor}
          />
        </>
      ) : null}

      {/* x labels */}
      {showLabels
        ? points.map((p, i) => (
            <text
              key={`x-${i}`}
              x={xAt(i)}
              y={height - 10}
              textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
              fill={labelColor}
              fontFamily={fontMono}
              fontSize="13"
            >
              {p.label}
            </text>
          ))
        : null}
    </svg>
  );
}