import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Download,
  Loader2,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { AddItemModal } from './components/AddItemModal';
import { AssetCard } from './components/AssetCard';
import { PreviewModal } from './components/PreviewModal';
import { CURATED_COLLECTIONS, INITIAL_ASSETS } from './data/catalog';
import type { FilterTab, MediaAsset, SortOption } from './types';
import { downloadAsset, runGeneratedDownload } from './utils/downloads';

const SAVED_STORAGE_KEY = 'hd_hub_saved_ids_v1';
const CUSTOM_STORAGE_KEY = 'hd_hub_custom_assets_v1';

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'photos', label: 'Photos' },
  { id: 'documents', label: 'Documents' },
  { id: 'motion', label: 'Motion' },
  { id: 'design', label: 'Design' },
  { id: 'saved', label: 'Saved' },
];

type DownloadStatus = 'idle' | 'downloading' | 'done' | 'error';

function loadSavedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function loadCustomAssets(): MediaAsset[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is MediaAsset =>
        Boolean(item && typeof item.id === 'string' && typeof item.title === 'string')
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [customAssets, setCustomAssets] = useState<MediaAsset[]>(() => loadCustomAssets());
  const [savedIds, setSavedIds] = useState<string[]>(() => loadSavedIds());
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [downloadStates, setDownloadStates] = useState<Record<string, DownloadStatus>>({});
  const [secondaryBusy, setSecondaryBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const libraryRef = useRef<HTMLElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota failures
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      // Skip ephemeral blob: URLs so reloads never leave dead references
      const persistable = customAssets.filter(
        (asset) => !asset.downloadUrl?.startsWith('blob:')
      );
      window.localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(persistable));
    } catch {
      // Ignore storage quota failures
    }
  }, [customAssets]);

  const allAssets = useMemo(() => [...customAssets, ...INITIAL_ASSETS], [customAssets]);
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const featuredAsset = INITIAL_ASSETS[0];

  const stats = useMemo(() => {
    const photos = allAssets.filter((a) => a.category === 'photos').length;
    const docsAndKits = allAssets.filter(
      (a) => a.category === 'documents' || a.category === 'design'
    ).length;
    const saved = allAssets.filter((a) => savedSet.has(a.id)).length;
    return {
      total: allAssets.length,
      photos,
      docsAndKits,
      saved,
    };
  }, [allAssets, savedSet]);

  const filteredAssets = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    const matches = allAssets.filter((asset) => {
      if (activeTab === 'saved' && !savedSet.has(asset.id)) return false;
      if (activeTab !== 'all' && activeTab !== 'saved' && asset.category !== activeTab) {
        return false;
      }
      if (!normalized) return true;
      const haystack = [
        asset.title,
        asset.subtitle,
        asset.formatLabel,
        asset.extension,
        asset.category,
        ...asset.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'newest') return b.addedAt.localeCompare(a.addedAt);
      if (sortBy === 'size') return b.sizeBytes - a.sizeBytes;
      // featured
      const scoreA = (a.isCustom ? 2 : 0) + (a.featured ? 1 : 0);
      const scoreB = (b.isCustom ? 2 : 0) + (b.featured ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.addedAt.localeCompare(a.addedAt);
    });
  }, [allAssets, activeTab, query, savedSet, sortBy]);

  const previewIndex = useMemo(() => {
    if (!previewId) return -1;
    const inFiltered = filteredAssets.findIndex((item) => item.id === previewId);
    return inFiltered;
  }, [filteredAssets, previewId]);

  const activePreviewAsset = useMemo(() => {
    if (!previewId) return null;
    return allAssets.find((item) => item.id === previewId) ?? null;
  }, [allAssets, previewId]);

  const scrollToLibrary = useCallback(() => {
    libraryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleToggleSave = useCallback(
    (assetId: string) => {
      setSavedIds((prev) => {
        const exists = prev.includes(assetId);
        showToast(exists ? 'Removed from saved items.' : 'Saved to your bookmarks.');
        return exists ? prev.filter((id) => id !== assetId) : [assetId, ...prev];
      });
    },
    [showToast]
  );

  const handleDownload = useCallback(
    async (asset: MediaAsset) => {
      setDownloadStates((prev) => ({ ...prev, [asset.id]: 'downloading' }));
      try {
        const res = await downloadAsset(asset);
        setDownloadStates((prev) => ({ ...prev, [asset.id]: 'done' }));
        showToast(res.message ?? `Downloading ${asset.fileName}`);
        window.setTimeout(() => {
          setDownloadStates((prev) => ({ ...prev, [asset.id]: 'idle' }));
        }, 2200);
      } catch (err) {
        setDownloadStates((prev) => ({ ...prev, [asset.id]: 'error' }));
        showToast(err instanceof Error ? err.message : 'Unable to download this file.');
        window.setTimeout(() => {
          setDownloadStates((prev) => ({ ...prev, [asset.id]: 'idle' }));
        }, 2400);
      }
    },
    [showToast]
  );

  const handleSecondaryDownload = useCallback(
    async (asset: MediaAsset) => {
      if (!asset.secondaryAction) return;
      setSecondaryBusy(true);
      try {
        const result = await runGeneratedDownload(
          asset.secondaryAction.kind,
          asset.secondaryAction.fileName,
          asset.previewUrl
        );
        showToast(
          result === 'downloaded'
            ? `Exported ${asset.secondaryAction.fileName}`
            : 'WebM recording unavailable here; saved the HD still frame instead.'
        );
      } catch {
        showToast('Could not export the loop clip in this browser.');
      } finally {
        setSecondaryBusy(false);
      }
    },
    [showToast]
  );

  const handleAddAsset = useCallback(
    (asset: MediaAsset) => {
      setCustomAssets((prev) => [asset, ...prev]);
      setActiveTab('all');
      setQuery('');
      showToast(`Added "${asset.title}" to your library.`);
      scrollToLibrary();
    },
    [scrollToLibrary, showToast]
  );

  const handleDeleteCustom = useCallback(
    (assetId: string) => {
      setCustomAssets((prev) => prev.filter((item) => item.id !== assetId));
      setSavedIds((prev) => prev.filter((id) => id !== assetId));
      setPreviewId(null);
      showToast('Removed item from your hub.');
    },
    [showToast]
  );

  const handleResetFilters = () => {
    setQuery('');
    setActiveTab('all');
    setSortBy('featured');
  };

  const handleJumpCollection = (filter: FilterTab) => {
    setActiveTab(filter);
    setQuery('');
    scrollToLibrary();
  };

  const handleNavSaved = (ev: React.MouseEvent<HTMLAnchorElement>) => {
    ev.preventDefault();
    setActiveTab('saved');
    scrollToLibrary();
  };

  const featuredDownloadState = downloadStates[featuredAsset.id] ?? 'idle';

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F8FAFC]">
      {/* Exact 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#1A1E27] bg-[#090A0D]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-[-0.025em] text-[#F8FAFC] whitespace-nowrap shrink-0 transition-colors hover:text-[#38BDF8]"
          >
            HD Download Hub
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-[#A1A1AA] md:flex"
          >
            <a
              href="#library"
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#F8FAFC]"
            >
              Library
            </a>
            <a
              href="#collections"
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#F8FAFC]"
            >
              Collections
            </a>
            <a
              href="#library"
              onClick={handleNavSaved}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#F8FAFC]"
            >
              Saved
            </a>
            <a
              href="#about"
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#F8FAFC]"
            >
              About
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#090A0D] whitespace-nowrap transition-colors duration-150 hover:bg-[#38BDF8] hover:text-[#041625]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Item</span>
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Split Hero */}
        <section className="grid grid-cols-1 items-stretch gap-8 pb-10 pt-10 lg:grid-cols-12 lg:gap-10 lg:pb-12 lg:pt-14">
          <div className="flex flex-col justify-between gap-8 lg:col-span-6">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-[0.04em] text-[#38BDF8]">
                Direct HD Media Archive
              </p>

              <h1 className="text-balance font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#F8FAFC]">
                Download crisp HD photos, notes, and files directly
              </h1>

              <p className="max-w-[54ch] text-base leading-relaxed text-[#A1A1AA]">
                Apne HD videos, photos aur files yahan se seedhe download karein. Search instantly,
                preview in full screen, or add your own direct links to build a personal hub.
              </p>
            </div>

            {/* Primary Search Control */}
            <div className="space-y-4">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-4 h-5 w-5 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search karein... (e.g., nature, city, PDF, CSS)"
                  aria-label="Search downloadable files"
                  className="min-h-[52px] w-full rounded-xl border border-[#252A36] bg-[#111319] pl-12 pr-12 text-base text-[#F8FAFC] placeholder-[#6B7280] transition-colors focus:border-[#38BDF8] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-[#1E2330] hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-5 text-sm">
                <button
                  type="button"
                  onClick={scrollToLibrary}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 font-medium text-[#F8FAFC] underline decoration-[#334155] underline-offset-4 transition-colors hover:text-[#38BDF8] hover:decoration-[#38BDF8]"
                >
                  <span>Browse all {stats.total} files</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <span aria-hidden="true" className="text-[#334155]">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewId(featuredAsset.id)}
                  className="min-h-[40px] cursor-pointer font-medium text-[#A1A1AA] transition-colors hover:text-[#F8FAFC]"
                >
                  Inspect featured 4K frame
                </button>
              </div>
            </div>
          </div>

          {/* Right column featured frame matching height */}
          <div className="group relative min-h-[300px] overflow-hidden rounded-xl border border-[#222631] bg-[#111319] lg:col-span-6 lg:min-h-full">
            <img
              src={featuredAsset.previewUrl}
              alt={featuredAsset.title}
              referrerPolicy="no-referrer"
              className="h-full w-full cursor-pointer object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
              onClick={() => setPreviewId(featuredAsset.id)}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050608]/90 via-[#050608]/25 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end sm:p-6">
              <div className="space-y-1">
                <p className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                  {featuredAsset.formatLabel} · {featuredAsset.dimensionsLabel} · {featuredAsset.sizeLabel}
                </p>
                <h2 className="text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
                  {featuredAsset.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => handleDownload(featuredAsset)}
                disabled={featuredDownloadState === 'downloading'}
                className={`inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                  featuredDownloadState === 'done'
                    ? 'bg-[#22C55E] text-[#052E16]'
                    : 'bg-[#F8FAFC] text-[#090A0D] hover:bg-[#38BDF8] hover:text-[#041625]'
                }`}
              >
                {featuredDownloadState === 'downloading' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Preparing</span>
                  </>
                ) : featuredDownloadState === 'done' ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Downloaded</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Download 4K</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Full-width 4-column summary row */}
        <section
          aria-label="Library overview"
          className="grid grid-cols-2 gap-6 border-y border-[#1B1F29] py-6 md:grid-cols-4"
        >
          <div className="space-y-1">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#F8FAFC]">
              {stats.total}
            </p>
            <p className="text-xs text-[#9CA3AF]">Available assets</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#F8FAFC]">
              {stats.photos}
            </p>
            <p className="text-xs text-[#9CA3AF]">HD & 4K wallpapers</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#F8FAFC]">
              {stats.docsAndKits}
            </p>
            <p className="text-xs text-[#9CA3AF]">PDF guides & design kits</p>
          </div>
          <div className="space-y-1">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#F8FAFC]">
              {stats.saved}
            </p>
            <p className="text-xs text-[#9CA3AF]">Saved bookmarks</p>
          </div>
        </section>

        {/* Library Grid */}
        <section id="library" ref={libraryRef} className="scroll-mt-20 py-14">
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            {/* Functional Filter Segmented Control */}
            <div
              role="tablist"
              aria-label="Filter library by category"
              className="flex flex-wrap items-center gap-1 rounded-xl bg-[#111319] p-1 border border-[#1E222D]"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const count =
                  tab.id === 'all'
                    ? allAssets.length
                    : tab.id === 'saved'
                      ? stats.saved
                      : allAssets.filter((a) => a.category === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                      isActive
                        ? 'bg-[#F8FAFC] text-[#090A0D]'
                        : 'text-[#A1A1AA] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isActive ? 'text-[#334155]' : 'text-[#64748B]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <span className="font-mono text-xs tabular-nums text-[#9CA3AF]">
                {filteredAssets.length} {filteredAssets.length === 1 ? 'result' : 'results'}
              </span>
              <label className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <span>Sort</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort files"
                  className="min-h-[38px] cursor-pointer rounded-lg border border-[#232836] bg-[#111319] px-3 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="title">Title A–Z</option>
                  <option value="size">Largest first</option>
                </select>
              </label>
            </div>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#262B38] bg-[#0D0F14] px-6 py-16 text-center">
              <p className="font-display text-lg font-semibold text-[#F8FAFC]">
                {activeTab === 'saved'
                  ? 'No saved items yet'
                  : 'No matching files found'}
              </p>
              <p className="mt-2 max-w-md text-sm text-[#9CA3AF]">
                {activeTab === 'saved'
                  ? 'Tap the bookmark icon on any photo, PDF guide, or design file to keep it here.'
                  : 'Try a different keyword like "nature", "city", "PDF", or clear your active filters.'}
              </p>
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[42px] cursor-pointer rounded-lg bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#090A0D] transition-colors hover:bg-[#38BDF8] hover:text-[#041625]"
                >
                  Show All Files
                </button>
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="min-h-[42px] cursor-pointer rounded-lg border border-[#2A303E] px-4 py-2 text-sm font-medium text-[#E2E8F0] transition-colors hover:border-[#475569]"
                >
                  Add Item
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredAssets.map((asset) => (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  isSaved={savedSet.has(asset.id)}
                  downloadState={downloadStates[asset.id] ?? 'idle'}
                  onPreview={(item) => setPreviewId(item.id)}
                  onDownload={handleDownload}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}
        </section>

        {/* Collections Section */}
        <section id="collections" className="scroll-mt-20 border-t border-[#1A1E27] py-14">
          <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#F8FAFC] sm:text-3xl">
                Curated Collections
              </h2>
              <p className="mt-1.5 text-sm text-[#9CA3AF]">
                Jump straight into a focused group of downloadable media.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {CURATED_COLLECTIONS.map((col, idx) => {
              const count = allAssets.filter((a) => a.category === col.filter).length;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => handleJumpCollection(col.filter)}
                  className="group flex cursor-pointer flex-col justify-between rounded-xl border border-[#202430] bg-[#101218] p-6 text-left transition-colors duration-200 hover:border-[#38BDF8]/60"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between font-mono text-xs text-[#94A3B8]">
                      <span>0{idx + 1}.</span>
                      <span className="tabular-nums">{count} items</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#F8FAFC] transition-colors group-hover:text-[#38BDF8]">
                      {col.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#9CA3AF]">{col.description}</p>
                  </div>
                  <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#CBD5E1] transition-colors group-hover:text-[#F8FAFC]">
                    <span>Open collection</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer / About */}
      <footer id="about" className="mt-6 border-t border-[#1A1E27] bg-[#08090C]">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-lg space-y-1.5">
            <p className="font-display text-sm font-semibold text-[#F8FAFC]">HD Download Hub</p>
            <p className="text-xs leading-relaxed text-[#9CA3AF]">
              All downloads run directly in your browser with no account required. Saved bookmarks
              and custom items stay stored locally on this device.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#9CA3AF]">
            <a href="#library" className="transition-colors hover:text-[#F8FAFC]">
              Library
            </a>
            <a href="#collections" className="transition-colors hover:text-[#F8FAFC]">
              Collections
            </a>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="cursor-pointer transition-colors hover:text-[#F8FAFC]"
            >
              Add Item
            </button>
            <span className="font-mono text-[#64748B]">© 2026</span>
          </div>
        </div>
      </footer>

      {/* Lightbox Preview Modal */}
      <PreviewModal
        asset={activePreviewAsset}
        isSaved={activePreviewAsset ? savedSet.has(activePreviewAsset.id) : false}
        downloadState={activePreviewAsset ? downloadStates[activePreviewAsset.id] ?? 'idle' : 'idle'}
        secondaryBusy={secondaryBusy}
        onClose={() => setPreviewId(null)}
        hasPrev={previewIndex > 0}
        hasNext={previewIndex >= 0 && previewIndex < filteredAssets.length - 1}
        onPrev={() => {
          if (previewIndex > 0) setPreviewId(filteredAssets[previewIndex - 1].id);
        }}
        onNext={() => {
          if (previewIndex >= 0 && previewIndex < filteredAssets.length - 1) {
            setPreviewId(filteredAssets[previewIndex + 1].id);
          }
        }}
        onDownload={handleDownload}
        onSecondaryDownload={handleSecondaryDownload}
        onToggleSave={handleToggleSave}
        onDeleteCustom={handleDeleteCustom}
      />

      {/* Add Custom File / Link Modal */}
      <AddItemModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={handleAddAsset}
      />

      {/* Accessible subtle toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-[#2C3344] bg-[#141821] px-4 py-3 text-sm font-medium text-[#F8FAFC] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
