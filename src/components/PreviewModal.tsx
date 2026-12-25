import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  Loader2,
  Play,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type { MediaAsset } from '../types';
import { getGoogleDocLinks } from '../utils/downloads';
import { AssetArtwork } from './AssetArtwork';

interface PreviewModalProps {
  asset: MediaAsset | null;
  isSaved: boolean;
  downloadState: 'idle' | 'downloading' | 'done' | 'error';
  secondaryBusy: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  onDownload: (asset: MediaAsset) => void;
  onSecondaryDownload: (asset: MediaAsset) => void;
  onToggleSave: (assetId: string) => void;
  onDeleteCustom: (assetId: string) => void;
}

export function PreviewModal({
  asset,
  isSaved,
  downloadState,
  secondaryBusy,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  onDownload,
  onSecondaryDownload,
  onToggleSave,
  onDeleteCustom,
}: PreviewModalProps) {
  const [copied, setCopied] = useState(false);
  const [motionPlaying, setMotionPlaying] = useState(false);
  const [docViewMode, setDocViewMode] = useState<'cover' | 'doc'>('cover');

  useEffect(() => {
    setCopied(false);
    setMotionPlaying(false);
    setDocViewMode(asset?.googleDocId ? 'doc' : 'cover');
  }, [asset?.id, asset?.googleDocId]);

  useEffect(() => {
    if (!asset) return;
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
      if (ev.key === 'ArrowLeft' && hasPrev) onPrev();
      if (ev.key === 'ArrowRight' && hasNext) onNext();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [asset, hasPrev, hasNext, onClose, onPrev, onNext]);

  if (!asset) return null;

  const docLinks = asset.googleDocId ? getGoogleDocLinks(asset.googleDocId) : null;

  const handleCopyLink = async () => {
    const raw = asset.externalViewUrl || asset.downloadUrl || asset.previewUrl;
    const value = raw
      ? raw.startsWith('/')
        ? `${window.location.origin}${raw}`
        : raw
      : `${window.location.origin}/#${asset.id}`;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040507]/90 p-4 backdrop-blur-sm md:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#252A36] bg-[#101218] lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-[#090A0D]/80 text-[#F8FAFC] transition-colors hover:border-white/30 hover:bg-[#171B24]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Media stage */}
        <div className="relative flex min-h-[300px] flex-1 items-center justify-center overflow-hidden bg-[#07080B] lg:min-h-[540px]">
          {docLinks && docViewMode === 'doc' ? (
            <iframe
              src={docLinks.previewUrl}
              title={asset.title}
              referrerPolicy="no-referrer"
              className="h-[60vh] w-full border-0 bg-white lg:h-[78vh]"
            />
          ) : (
            <div className="aspect-[4/3] w-full max-h-[60vh] lg:max-h-[80vh]">
              <AssetArtwork asset={asset} animateMotion={motionPlaying} />
            </div>
          )}

          {docLinks && (
            <div className="absolute bottom-4 left-4 flex items-center gap-1 rounded-lg border border-white/15 bg-[#090A0D]/90 p-1">
              <button
                type="button"
                onClick={() => setDocViewMode('doc')}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  docViewMode === 'doc' ? 'bg-[#F8FAFC] text-[#090A0D]' : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                Document
              </button>
              <button
                type="button"
                onClick={() => setDocViewMode('cover')}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  docViewMode === 'cover' ? 'bg-[#F8FAFC] text-[#090A0D]' : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                Cover
              </button>
            </div>
          )}

          {asset.category === 'motion' && (
            <button
              type="button"
              onClick={() => setMotionPlaying((prev) => !prev)}
              className="absolute bottom-4 left-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-[#090A0D]/85 px-3.5 py-2 text-xs font-medium text-[#F8FAFC] transition-colors hover:bg-[#151A24]"
            >
              {motionPlaying ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Stop Preview</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Preview Loop</span>
                </>
              )}
            </button>
          )}

          {hasPrev && (
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous item"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-[#090A0D]/80 text-[#F8FAFC] transition-colors hover:bg-[#171B24]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          {hasNext && (
            <button
              type="button"
              onClick={onNext}
              aria-label="Next item"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-[#090A0D]/80 text-[#F8FAFC] transition-colors hover:bg-[#171B24]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Details panel */}
        <aside className="flex w-full shrink-0 flex-col justify-between overflow-y-auto border-t border-[#222631] p-6 lg:w-[340px] lg:border-l lg:border-t-0">
          <div className="space-y-6 pr-6 lg:pr-0">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <span>{asset.formatLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{asset.sourceLabel}</span>
              </div>
              <h2
                id="preview-modal-title"
                className="text-balance text-2xl font-bold leading-tight tracking-[-0.02em] text-[#F8FAFC]"
              >
                {asset.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">{asset.subtitle}</p>
            </div>

            <dl className="divide-y divide-[#1E222D] border-y border-[#1E222D] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9CA3AF]">Format</dt>
                <dd className="font-mono text-[#F8FAFC]">{asset.extension}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9CA3AF]">Dimensions</dt>
                <dd className="font-mono tabular-nums text-[#F8FAFC]">{asset.dimensionsLabel}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9CA3AF]">File size</dt>
                <dd className="font-mono tabular-nums text-[#F8FAFC]">{asset.sizeLabel}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#9CA3AF]">Added</dt>
                <dd className="font-mono tabular-nums text-[#F8FAFC]">{asset.addedAt}</dd>
              </div>
            </dl>

            {asset.previewNotes && asset.previewNotes.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#CBD5E1]">Included inside</h3>
                <ul className="space-y-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                  {asset.previewNotes.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span aria-hidden="true" className="text-[#38BDF8]">
                        —
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => onDownload(asset)}
              disabled={downloadState === 'downloading'}
              className={`inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                downloadState === 'done'
                  ? 'bg-[#22C55E] text-[#052E16]'
                  : 'bg-[#F8FAFC] text-[#090A0D] hover:bg-[#38BDF8] hover:text-[#041625]'
              }`}
            >
              {downloadState === 'downloading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Preparing file...</span>
                </>
              ) : downloadState === 'done' ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Download started</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download {asset.extension}</span>
                </>
              )}
            </button>

            {docLinks && (
              <div className="flex items-center gap-2">
                <a
                  href={docLinks.docxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#2C3344] bg-[#161922] px-3 py-2 text-xs font-medium text-[#E2E8F0] transition-colors hover:border-[#38BDF8]/60 hover:text-white"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export DOCX</span>
                </a>
                <a
                  href={docLinks.viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#2C3344] bg-[#161922] px-3 py-2 text-xs font-medium text-[#E2E8F0] transition-colors hover:border-[#38BDF8]/60 hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Doc</span>
                </a>
              </div>
            )}

            {asset.secondaryAction && (
              <button
                type="button"
                onClick={() => onSecondaryDownload(asset)}
                disabled={secondaryBusy}
                className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#2C3344] bg-[#161922] px-4 py-2.5 text-sm font-medium text-[#E2E8F0] transition-colors hover:border-[#38BDF8]/60 hover:text-white disabled:cursor-wait disabled:opacity-75"
              >
                {secondaryBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Rendering loop clip...</span>
                  </>
                ) : (
                  <>
                    <Film className="h-4 w-4" aria-hidden="true" />
                    <span>{asset.secondaryAction.label}</span>
                  </>
                )}
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleSave(asset.id)}
                className={`inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  isSaved
                    ? 'border-[#38BDF8]/50 bg-[#38BDF8]/10 text-[#38BDF8]'
                    : 'border-[#262B38] text-[#CBD5E1] hover:border-[#475569] hover:text-white'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#262B38] px-3 py-2 text-sm font-medium text-[#CBD5E1] transition-colors hover:border-[#475569] hover:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>

            {asset.isCustom && (
              <button
                type="button"
                onClick={() => onDeleteCustom(asset.id)}
                className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#3F2326] bg-[#1B1012] px-3 py-2 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-[#2B1518]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove from hub</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
