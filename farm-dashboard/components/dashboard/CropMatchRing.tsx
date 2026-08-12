"use client";

interface CropMatchRingProps {
  percent: number;
  size?: number;
}

/**
 * The ring reads as a cored soil sample: concentric bands (core layers) sit
 * behind a single progress arc (the match score), instead of a generic flat
 * donut chart.
 */
export default function CropMatchRing({ percent, size = 132 }: CropMatchRingProps) {
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        style={
          {
            "--ring-empty": circumference,
            "--ring-offset": offset,
          } as React.CSSProperties
        }
      >
        {/* core-sample layer bands, decorative */}
        {[0.82, 0.64, 0.46].map((f, i) => (
          <circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={radius * f}
            fill="none"
            stroke="#DCE0D2"
            strokeWidth={1}
            strokeDasharray="1 5"
          />
        ))}
        {/* track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E4E7DB"
          strokeWidth={stroke}
        />
        {/* progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#2F6D4F"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
          className="animate-ring-fill"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-semibold text-ink">{Math.round(percent)}%</span>
        <span className="text-[10px] uppercase tracking-wider text-ink-faint">match</span>
      </div>
    </div>
  );
}
