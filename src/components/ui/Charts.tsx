import React, { useState } from 'react';
import { EnvironmentType } from '../../types/testing';

export interface TrendPoint {
  label: string;
  passed: number;
  failed: number;
  skipped: number;
}

export const ExecutionTrendChart: React.FC<{ data: TrendPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-sm text-white/50">
        No execution trend data available
      </div>
    );
  }

  const width = 640;
  const height = 240;
  const pad = { top: 18, right: 20, bottom: 32, left: 36 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxTotal = Math.max(
    10,
    ...data.map((d) => d.passed + d.failed + d.skipped)
  );
  const yTicks = [0, Math.round(maxTotal / 2), maxTotal];
  const groupW = plotW / data.length;
  const barW = Math.min(26, Math.max(12, groupW * 0.34));

  const passRatePoints = data.map((d, idx) => {
    const total = d.passed + d.failed + d.skipped || 1;
    const rate = d.passed / total;
    const x = pad.left + idx * groupW + groupW / 2;
    const y = pad.top + plotH * (1 - rate);
    return { x, y, rate: Math.round(rate * 1000) / 10 };
  });

  const linePath = passRatePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-white" />
            Passed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#E11D2E]" />
            Failed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-[#E11D2E]" />
            Pass Rate
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="font-mono text-xs text-white tabular-nums">
            {data[hoveredIdx].label}: {data[hoveredIdx].passed} passed ·{' '}
            {data[hoveredIdx].failed} failed · {passRatePoints[hoveredIdx].rate}%
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label="Test execution trend chart"
      >
        {yTicks.map((tick) => {
          const y = pad.top + plotH - (tick / maxTotal) * plotH;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.1)"
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-white/50 text-[10px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const cx = pad.left + idx * groupW + groupW / 2;
          const passedH = (d.passed / maxTotal) * plotH;
          const failedH = (d.failed / maxTotal) * plotH;
          const isHovered = hoveredIdx === idx;

          return (
            <g
              key={d.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={pad.left + idx * groupW}
                y={pad.top}
                width={groupW}
                height={plotH}
                fill={isHovered ? 'rgba(225, 29, 46, 0.08)' : 'transparent'}
                rx={4}
              />
              <rect
                x={cx - barW - 1}
                y={pad.top + plotH - passedH}
                width={barW}
                height={Math.max(2, passedH)}
                rx={3}
                fill="#FFFFFF"
                opacity={hoveredIdx === null || isHovered ? 0.92 : 0.45}
              />
              <rect
                x={cx + 1}
                y={pad.top + plotH - failedH}
                width={barW}
                height={Math.max(d.failed > 0 ? 3 : 0, failedH)}
                rx={3}
                fill="#E11D2E"
                opacity={hoveredIdx === null || isHovered ? 0.95 : 0.5}
              />
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className="fill-white/60 text-[10px]"
              >
                {d.label}
              </text>
            </g>
          );
        })}

        <path
          d={linePath}
          fill="none"
          stroke="#E11D2E"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {passRatePoints.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r={hoveredIdx === idx ? 4.5 : 3}
            fill="#E11D2E"
            stroke="#FFFFFF"
            strokeWidth={1.5}
          />
        ))}
      </svg>
    </div>
  );
};

export const EnvironmentDistributionChart: React.FC<{
  items: Array<{ environment: EnvironmentType; count: number; passRate: number }>;
}> = ({ items }) => {
  const total = items.reduce((acc, item) => acc + item.count, 0) || 1;
  const barColors: Record<EnvironmentType, string> = {
    Production: 'bg-[#E11D2E]',
    Staging: 'bg-white',
    Development: 'bg-white/45',
  };

  return (
    <div className="space-y-4">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
        {items.map((item) => (
          <div
            key={item.environment}
            style={{ width: `${(item.count / total) * 100}%` }}
            className={`${barColors[item.environment]} transition-all`}
            title={`${item.environment}: ${item.count} websites`}
          />
        ))}
      </div>

      <div className="divide-y divide-white/10">
        {items.map((item) => {
          const share = Math.round((item.count / total) * 100);
          return (
            <div
              key={item.environment}
              className="flex items-center justify-between py-2.5 text-sm"
            >
              <div className="flex items-center gap-2.5">
                <span className={`h-2.5 w-2.5 rounded-xs ${barColors[item.environment]}`} />
                <span className="font-medium text-white">{item.environment}</span>
              </div>
              <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                <span className="text-white/55">
                  {item.count} {item.count === 1 ? 'site' : 'sites'} ({share}%)
                </span>
                <span className="font-semibold text-white">
                  {item.passRate.toFixed(1)}% pass
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const RegressionDeltaBar: React.FC<{
  newFailures: number;
  fixedFailures: number;
  persistentFailures: number;
  unchanged: number;
}> = ({ newFailures, fixedFailures, persistentFailures, unchanged }) => {
  const total = newFailures + fixedFailures + persistentFailures + unchanged || 1;
  return (
    <div className="space-y-2.5">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/10">
        <div
          style={{ width: `${(newFailures / total) * 100}%` }}
          className="bg-[#E11D2E]"
          title={`New Failures: ${newFailures}`}
        />
        <div
          style={{ width: `${(persistentFailures / total) * 100}%` }}
          className="bg-[#991B1B]"
          title={`Persistent Failures: ${persistentFailures}`}
        />
        <div
          style={{ width: `${(fixedFailures / total) * 100}%` }}
          className="bg-white"
          title={`Fixed Failures: ${fixedFailures}`}
        />
        <div
          style={{ width: `${(unchanged / total) * 100}%` }}
          className="bg-white/35"
          title={`Unchanged: ${unchanged}`}
        />
      </div>
      <div className="flex flex-wrap items-center gap-5 text-xs text-white/65 tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#E11D2E]" />
          New Failures: <strong className="text-[#E11D2E]">{newFailures}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#991B1B]" />
          Persistent Failures: <strong className="text-white">{persistentFailures}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-white" />
          Fixed Failures: <strong className="text-white">{fixedFailures}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-white/35" />
          Unchanged: <strong className="text-white">{unchanged}</strong>
        </span>
      </div>
    </div>
  );
};
