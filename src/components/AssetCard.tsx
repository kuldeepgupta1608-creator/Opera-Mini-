import { Bookmark, Check, Download, Eye, Loader2 } from 'lucide-react';
import type { MediaAsset } from '../types';
import { AssetArtwork } from './AssetArtwork';

interface AssetCardProps {
  asset: MediaAsset;
  isSaved: boolean;
  downloadState: 'idle' | 'downloading' | 'done' | 'error';
  onPreview: (asset: MediaAsset) => void;
  onDownload: (asset: MediaAsset) => void;
  onToggleSave: (assetId: string) => void;
}

export function AssetCard({
  asset,
  isSaved,
  downloadState,
  onPreview,
  onDownload,
  onToggleSave,
}: AssetCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#222631] bg-[#111319] transition-colors duration-200 hover:border-[#374052]">
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#1D212B]">
        <button
          type="button"
          onClick={() => onPreview(asset)}
          className="block h-full w-full cursor-pointer text-left focus-visible:outline-offset-[-2px]"
          aria-label={`Preview ${asset.title}`}
        >
          <AssetArtwork asset={asset} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(asset.id);
          }}
          aria-label={isSaved ? `Remove ${asset.title} from saved` : `Save ${asset.title}`}
          aria-pressed={isSaved}
          className={`absolute right-3 top-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border transition-all duration-150 ${
            isSaved
              ? 'border-[#38BDF8]/50 bg-[#0A0E16]/90 text-[#38BDF8]'
              : 'border-white/15 bg-[#090A0D]/75 text-[#E2E8F0] opacity-100 hover:bg-[#090A0D]/95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#9CA3AF]">
            <span>{asset.formatLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{asset.extension}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{asset.sizeLabel}</span>
          </div>

          <h3 className="text-[17px] font-semibold leading-snug tracking-[-0.015em] text-[#F8FAFC]">
            <button
              type="button"
              onClick={() => onPreview(asset)}
              className="cursor-pointer text-left transition-colors hover:text-[#38BDF8]"
            >
              {asset.title}
            </button>
          </h3>

          <p className="line-clamp-2 text-sm leading-relaxed text-[#9CA3AF]">{asset.subtitle}</p>
        </div>

        <div className="mt-5 flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onDownload(asset)}
            disabled={downloadState === 'downloading'}
            className={`inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-wait disabled:opacity-80 ${
              downloadState === 'done'
                ? 'bg-[#22C55E] text-[#052E16] hover:bg-[#16A34A]'
                : downloadState === 'error'
                  ? 'bg-[#F87171] text-[#2A0505]'
                  : 'bg-[#F8FAFC] text-[#090A0D] hover:bg-[#38BDF8] hover:text-[#041625]'
            }`}
          >
            {downloadState === 'downloading' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Preparing</span>
              </>
            ) : downloadState === 'done' ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Downloaded</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{asset.category === 'documents' || asset.category === 'design' ? 'Download File' : 'Download HD'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onPreview(asset)}
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2A303E] bg-transparent px-3.5 py-2.5 text-sm font-medium text-[#E2E8F0] whitespace-nowrap transition-colors duration-150 hover:border-[#475569] hover:text-white"
            aria-label={`Inspect ${asset.title}`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Preview</span>
          </button>
        </div>
      </div>
    </article>
  );
}
