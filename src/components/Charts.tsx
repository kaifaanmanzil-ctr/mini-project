import React, { useState } from 'react';

export interface ChartDatum {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + d.value, 0);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5 flex flex-col justify-between h-full">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#F8FAFC]">{title}</h3>
        {subtitle && <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 160 160" className="w-40 h-40 -rotate-90">
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="transparent"
              stroke="#0F172A"
              strokeWidth="20"
            />
            {total > 0 &&
              data.map((d, idx) => {
                if (d.value === 0) return null;
                const fraction = d.value / total;
                const strokeLength = fraction * circumference;
                const dashOffset = -cumulative * circumference;
                cumulative += fraction;

                return (
                  <circle
                    key={d.label}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke={d.color}
                    strokeWidth={hoveredIdx === idx ? 24 : 20}
                    strokeDasharray={`${strokeLength} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-150 cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold tabular-nums text-[#F8FAFC]">
              {hoveredIdx !== null ? data[hoveredIdx].value : total}
            </span>
            <span className="text-[11px] text-[#94A3B8]">
              {hoveredIdx !== null ? data[hoveredIdx].label : 'Total'}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2.5">
          {data.map((d, idx) => {
            const pct = total === 0 ? 0 : Math.round((d.value / total) * 100);
            return (
              <div
                key={d.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex items-center justify-between text-xs py-1 px-2 rounded transition-colors cursor-default ${
                  hoveredIdx === idx ? 'bg-[#1E2E4A]' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  <span className="text-[#F8FAFC] truncate">{d.label}</span>
                </div>
                <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                  <span className="text-[#F8FAFC] font-medium">{d.value}</span>
                  <span className="text-[#94A3B8] w-9 text-right">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function HorizontalBarChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle?: string;
  data: ChartDatum[];
}) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5 flex flex-col justify-between h-full">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#F8FAFC]">{title}</h3>
        {subtitle && <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>}
      </div>

      <div className="space-y-3.5 flex-1 flex flex-col justify-center">
        {data.length === 0 ? (
          <p className="text-xs text-[#94A3B8]">No records available.</p>
        ) : (
          data.map((d) => {
            const widthPct = Math.round((d.value / max) * 100);
            return (
              <div key={d.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#F8FAFC] font-medium">{d.label}</span>
                  <span className="font-mono tabular-nums text-[#94A3B8]">{d.value}</span>
                </div>
                <div className="h-2.5 w-full bg-[#0F172A] rounded overflow-hidden">
                  <div
                    className="h-full rounded transition-all duration-300"
                    style={{ width: `${widthPct}%`, backgroundColor: d.color }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function TrendLineChart({
  title,
  subtitle,
  points,
}: {
  title: string;
  subtitle?: string;
  points: { label: string; value: number }[];
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const width = 460;
  const height = 160;
  const padX = 24;
  const padY = 18;

  const coords = points.map((p, idx) => {
    const x =
      points.length <= 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - (p.value / maxVal) * (height - padY * 2);
    return { x, y, ...p };
  });

  const linePath = coords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`
      : '';

  return (
    <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-[#F8FAFC]">{title}</h3>
          {subtitle && <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>}
        </div>
        {hoverIdx !== null && coords[hoverIdx] && (
          <div className="text-xs font-mono tabular-nums text-[#3B82F6]">
            {coords[hoverIdx].label}: {coords[hoverIdx].value}
          </div>
        )}
      </div>

      {points.length === 0 ? (
        <p className="text-xs text-[#94A3B8]">No submission history yet.</p>
      ) : (
        <div className="w-full">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
            {[0, 0.5, 1].map((t) => {
              const y = height - padY - t * (height - padY * 2);
              return (
                <line
                  key={t}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="#26354D"
                  strokeDasharray="3 3"
                />
              );
            })}
            {areaPath && <path d={areaPath} fill="rgba(59, 130, 246, 0.14)" />}
            {linePath && <path d={linePath} fill="none" stroke="#3B82F6" strokeWidth="2.5" strokeLinejoin="round" />}
            {coords.map((pt, idx) => (
              <g key={pt.label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={hoverIdx === idx ? 5.5 : 3.5}
                  fill="#0B1120"
                  stroke="#3B82F6"
                  strokeWidth="2.2"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
                <text
                  x={pt.x}
                  y={height - 2}
                  textAnchor="middle"
                  className="fill-[#94A3B8] text-[9px] font-mono"
                >
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}
