import { useState } from 'react';
import { FileText, Film, Image as ImageIcon } from 'lucide-react';
import type { MediaAsset } from '../types';

interface AssetArtworkProps {
  asset: MediaAsset;
  className?: string;
  animateMotion?: boolean;
}

export function AssetArtwork({ asset, className = '', animateMotion = false }: AssetArtworkProps) {
  const [imgError, setImgError] = useState(false);

  if (asset.customVisual === 'css-kit') {
    const swatches = [
      { hex: '#090A0D', label: 'Canvas' },
      { hex: '#12151C', label: 'Surface' },
      { hex: '#252932', label: 'Hairline' },
      { hex: '#38BDF8', label: 'Accent' },
      { hex: '#F8FAFC', label: 'Ink' },
    ];
    return (
      <div
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0D1017] p-6 ${className}`}
        role="img"
        aria-label={asset.title}
      >
        <div className="flex items-center justify-between text-xs font-mono text-[#94A3B8]">
          <span>palette.css</span>
          <span className="tabular-nums">24 tokens</span>
        </div>
        <div className="my-auto grid grid-cols-5 gap-2.5 pt-4">
          {swatches.map((swatch) => (
            <div key={swatch.hex} className="flex flex-col gap-2">
              <div
                className="aspect-[3/4] w-full rounded-md border border-white/10"
                style={{ backgroundColor: swatch.hex }}
              />
              <span className="truncate font-mono text-[10px] text-[#94A3B8]">{swatch.label}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between pt-4 font-mono text-[11px] text-[#64748B]">
          <span>--hub-bg: #090a0d</span>
          <span>--hub-accent: #38bdf8</span>
        </div>
      </div>
    );
  }

  if (asset.customVisual === 'vector-grid') {
    return (
      <div className={`relative h-full w-full overflow-hidden bg-[#090A0D] ${className}`}>
        <svg
          viewBox="0 0 800 600"
          className="h-full w-full object-cover"
          role="img"
          aria-label={asset.title}
        >
          <defs>
            <linearGradient id="vg-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#090A0D" />
              <stop offset="100%" stopColor="#111827" />
            </linearGradient>
            <pattern id="vg-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#1E2533" strokeWidth="1" />
            </pattern>
            <linearGradient id="vg-arc" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <rect width="800" height="600" fill="url(#vg-bg)" />
          <rect width="800" height="600" fill="url(#vg-grid)" />
          <circle cx="540" cy="300" r="190" fill="none" stroke="url(#vg-arc)" strokeWidth="1.75" />
          <circle cx="540" cy="300" r="126" fill="none" stroke="#334155" strokeWidth="1.25" />
          <circle cx="540" cy="300" r="64" fill="#0EA5E9" fillOpacity="0.14" stroke="#38BDF8" strokeWidth="1.25" />
          <line x1="72" y1="468" x2="728" y2="468" stroke="#334155" strokeWidth="1" />
          <line x1="540" y1="48" x2="540" y2="552" stroke="#334155" strokeWidth="1" strokeDasharray="4 8" />
          <rect x="72" y="132" width="160" height="2" fill="#38BDF8" />
          <text x="72" y="210" fill="#F8FAFC" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="54" fontWeight="700" letterSpacing="-1.5">
            Horizon
          </text>
          <text x="72" y="264" fill="#94A3B8" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="54" fontWeight="400" letterSpacing="-1.5">
            Grid 01
          </text>
          <text x="72" y="508" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize="13" letterSpacing="1.2">
            1920 × 1080 · SCALABLE VECTOR
          </text>
        </svg>
      </div>
    );
  }

  if (asset.previewUrl && !imgError) {
    return (
      <div className={`relative h-full w-full overflow-hidden bg-[#12151C] ${className}`}>
        <img
          src={asset.previewUrl}
          alt={asset.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            animateMotion ? 'scale-105' : 'group-hover:scale-[1.03]'
          }`}
        />
        {animateMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#38BDF8]/15 to-transparent motion-safe:animate-pulse"
          />
        )}
      </div>
    );
  }

  const FallbackIcon =
    asset.category === 'documents' ? FileText : asset.category === 'motion' ? Film : ImageIcon;

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#141821] to-[#0D1017] p-6 text-center ${className}`}
    >
      <FallbackIcon className="h-8 w-8 text-[#64748B]" aria-hidden="true" />
      <div className="space-y-1">
        <p className="text-sm font-medium text-[#E2E8F0]">{asset.title}</p>
        <p className="font-mono text-xs text-[#94A3B8]">{asset.extension} · {asset.sizeLabel}</p>
      </div>
    </div>
  );
}
