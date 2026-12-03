import React, { useEffect, useRef } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler,
  Legend,
  type ChartConfiguration,
} from 'chart.js';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler,
  Legend
);

interface AnalyticsChartProps {
  type: 'line' | 'bar';
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    color: string;
    fill?: boolean;
  }[];
  height?: number;
}

export const AnalyticsChart: React.FC<AnalyticsChartProps> = ({
  type,
  labels,
  datasets,
  height = 220,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const isDark = document.documentElement.classList.contains('dark');
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(23, 32, 51, 0.06)';
    const textColor = isDark ? '#94A3B8' : '#64748B';

    const config: ChartConfiguration = {
      type,
      data: {
        labels,
        datasets: datasets.map((ds) => ({
          label: ds.label,
          data: ds.data,
          borderColor: ds.color,
          backgroundColor: ds.fill ? `${ds.color}1F` : ds.color,
          borderWidth: 2,
          tension: 0.32,
          fill: Boolean(ds.fill),
          borderRadius: type === 'bar' ? 6 : 0,
          pointRadius: type === 'line' ? 3 : 0,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: datasets.length > 1,
            labels: {
              color: textColor,
              boxWidth: 10,
              font: {
                family: '"JetBrains Mono", ui-monospace, monospace',
                size: 12,
              },
            },
          },
          tooltip: {
            titleFont: {
              family: '"JetBrains Mono", ui-monospace, monospace',
            },
            bodyFont: {
              family: '"JetBrains Mono", ui-monospace, monospace',
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: textColor,
              font: {
                family: '"JetBrains Mono", ui-monospace, monospace',
                size: 11,
              },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: {
                family: '"JetBrains Mono", ui-monospace, monospace',
                size: 11,
              },
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [type, labels, datasets]);

  return (
    <div style={{ height }} className="w-full relative">
      <canvas ref={canvasRef} />
    </div>
  );
};
