import React, { useEffect, useRef } from 'react';
import { Chart, ChartConfiguration, Plugin, registerables } from 'chart.js';

Chart.register(...registerables);

export const barValueLabelPlugin: Plugin<'bar'> = {
  id: 'barValueLabels',
  afterDatasetsDraw(chart) {
    const { ctx, data } = chart;
    const isHorizontal = chart.options.indexAxis === 'y';
    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0F172A';

    data.datasets.forEach((dataset, datasetIndex) => {
      const meta = chart.getDatasetMeta(datasetIndex);
      if (meta.hidden) return;
      meta.data.forEach((element, idx) => {
        const rawVal = dataset.data[idx];
        if (typeof rawVal !== 'number') return;
        const label = `${rawVal.toFixed(2)}%`;
        const pos = element.tooltipPosition(true);
        if (pos.x === null || pos.y === null) return;
        if (isHorizontal) {
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, pos.x + 6, pos.y);
        } else {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(label, pos.x, pos.y - 5);
        }
      });
    });

    ctx.restore();
  },
};

interface ChartCanvasProps {
  config: ChartConfiguration;
  heightClass?: string;
  ariaLabel: string;
}

export const ChartCanvas: React.FC<ChartCanvasProps> = ({
  config,
  heightClass = 'h-72',
  ariaLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    chartRef.current = new Chart(ctx, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config]);

  return (
    <div className={`relative w-full ${heightClass}`}>
      <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    </div>
  );
};
