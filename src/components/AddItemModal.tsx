import { useEffect, useState } from 'react';
import { Link2, Upload, X } from 'lucide-react';
import type { AssetCategory, MediaAsset } from '../types';
import { extractGoogleDocId, formatBytes, getGoogleDocLinks, isSafeMediaUrl } from '../utils/downloads';

interface AddItemModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (asset: MediaAsset) => void;
}

const MAX_DATA_URL_BYTES = 2 * 1024 * 1024; // 2 MB limit for persistent localStorage data URLs

export function AddItemModal({ open, onClose, onAdd }: AddItemModalProps) {
  const [mode, setMode] = useState<'url' | 'file'>('url');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<AssetCategory>('photos');
  const [fileUrl, setFileUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [formatLabel, setFormatLabel] = useState('HD Image');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const resetForm = () => {
    setTitle('');
    setSubtitle('');
    setCategory('photos');
    setFileUrl('');
    setPreviewUrl('');
    setFormatLabel('HD Image');
    setSelectedFile(null);
    setError('');
  };

  const handleCategoryChange = (next: AssetCategory) => {
    setCategory(next);
    if (next === 'photos') setFormatLabel('HD Image');
    if (next === 'documents') setFormatLabel('PDF / File');
    if (next === 'motion') setFormatLabel('HD Video');
    if (next === 'design') setFormatLabel('Design File');
  };

  const handleFileChange = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setError('');
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
    if (file.type.startsWith('image/')) {
      handleCategoryChange('photos');
    } else if (file.type.startsWith('video/')) {
      handleCategoryChange('motion');
    } else if (file.type === 'application/pdf' || file.type.startsWith('text/')) {
      handleCategoryChange('documents');
    }
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please enter a title for your file.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const id = `custom-${Date.now()}`;

    if (mode === 'url') {
      const trimmedUrl = fileUrl.trim();
      if (!isSafeMediaUrl(trimmedUrl)) {
        setError('Please enter a valid http:// or https:// download link.');
        return;
      }
      const trimmedPreview = previewUrl.trim();
      if (trimmedPreview && !isSafeMediaUrl(trimmedPreview)) {
        setError('Preview image URL must start with http://, https://, or /.');
        return;
      }

      const googleDocId = extractGoogleDocId(trimmedUrl);
      if (googleDocId) {
        const docLinks = getGoogleDocLinks(googleDocId);
        const safeFileName = `${cleanTitle.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '')}.pdf`;
        onAdd({
          id,
          title: cleanTitle,
          subtitle: subtitle.trim() || 'Connected Google Doc ready to preview and export as PDF or DOCX.',
          category: 'documents',
          formatLabel: 'Google Doc · PDF',
          extension: 'PDF',
          dimensionsLabel: 'Live Document',
          sizeLabel: 'Export',
          sizeBytes: 0,
          addedAt: today,
          googleDocId,
          downloadUrl: docLinks.pdfUrl,
          externalViewUrl: docLinks.viewUrl,
          previewUrl: trimmedPreview || '/src/assets/images/ebook_notes_cover_1798186051084.jpg',
          fileName: safeFileName,
          keywords: [cleanTitle.toLowerCase(), 'google', 'doc', 'docs', 'pdf', 'docx', 'document', ...subtitle.toLowerCase().split(/\s+/)],
          sourceLabel: 'Google Docs',
          isCustom: true,
        });
        resetForm();
        onClose();
        return;
      }

      const urlExtMatch = trimmedUrl.split('?')[0].match(/\.([a-z0-9]{2,5})$/i);
      const ext = urlExtMatch ? urlExtMatch[1].toUpperCase() : category === 'documents' ? 'PDF' : category === 'motion' ? 'MP4' : 'JPG';
      const safeFileName = `${cleanTitle.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '')}.${ext.toLowerCase()}`;

      onAdd({
        id,
        title: cleanTitle,
        subtitle: subtitle.trim() || 'Added directly to your local HD Download Hub.',
        category,
        formatLabel: formatLabel.trim() || `${ext} File`,
        extension: ext,
        dimensionsLabel: 'External Link',
        sizeLabel: 'Direct',
        sizeBytes: 0,
        addedAt: today,
        downloadUrl: trimmedUrl,
        previewUrl: trimmedPreview || (category === 'photos' ? trimmedUrl : undefined),
        fileName: safeFileName,
        keywords: [cleanTitle.toLowerCase(), category, ext.toLowerCase(), ...subtitle.toLowerCase().split(/\s+/)],
        sourceLabel: 'Added by You',
        isCustom: true,
      });

      resetForm();
      onClose();
      return;
    }

    // Local file mode
    if (!selectedFile) {
      setError('Please pick a file from your device.');
      return;
    }

    setSubmitting(true);
    try {
      const ext = selectedFile.name.includes('.')
        ? selectedFile.name.split('.').pop()!.toUpperCase()
        : 'FILE';

      let resolvedUrl: string;
      if (selectedFile.size <= MAX_DATA_URL_BYTES) {
        resolvedUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Could not read file'));
          reader.readAsDataURL(selectedFile);
        });
      } else {
        // Larger files remain downloadable in the current session via Object URL
        resolvedUrl = URL.createObjectURL(selectedFile);
      }

      onAdd({
        id,
        title: cleanTitle,
        subtitle:
          subtitle.trim() ||
          (selectedFile.size > MAX_DATA_URL_BYTES
            ? 'Local session file ready for immediate download.'
            : 'Saved locally in your browser hub.'),
        category,
        formatLabel: formatLabel.trim() || `${ext} File`,
        extension: ext,
        dimensionsLabel: selectedFile.size > MAX_DATA_URL_BYTES ? 'Session File' : 'Local File',
        sizeLabel: formatBytes(selectedFile.size),
        sizeBytes: selectedFile.size,
        addedAt: today,
        downloadUrl: resolvedUrl,
        previewUrl: selectedFile.type.startsWith('image/') ? resolvedUrl : undefined,
        fileName: selectedFile.name,
        keywords: [cleanTitle.toLowerCase(), category, ext.toLowerCase(), selectedFile.name.toLowerCase()],
        sourceLabel: 'Added by You',
        isCustom: true,
      });

      resetForm();
      onClose();
    } catch {
      setError('Unable to read the selected file. Please try another file.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040507]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-item-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[#262B38] bg-[#101218]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1E222D] px-6 py-4">
          <div>
            <h2 id="add-item-title" className="text-lg font-bold tracking-[-0.015em] text-[#F8FAFC]">
              Add Item to Hub
            </h2>
            <p className="text-xs text-[#9CA3AF]">Apna link ya local file seedhe library mein jodein</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-[#1B1F2A] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Segmented source switch */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#171A22] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('url');
                setError('');
              }}
              className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'url'
                  ? 'bg-[#F8FAFC] text-[#090A0D]'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Direct Link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('file');
                setError('');
              }}
              className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                mode === 'file'
                  ? 'bg-[#F8FAFC] text-[#090A0D]'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Local File</span>
            </button>
          </div>

          {mode === 'file' ? (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#333A4B] bg-[#0B0D12] px-4 py-7 text-center transition-colors hover:border-[#38BDF8]/60">
              <Upload className="h-6 w-6 text-[#94A3B8]" aria-hidden="true" />
              <span className="text-sm font-medium text-[#E2E8F0]">
                {selectedFile ? selectedFile.name : 'Choose a photo, video, PDF, or file'}
              </span>
              <span className="text-xs text-[#9CA3AF]">
                {selectedFile ? formatBytes(selectedFile.size) : 'Files up to 2 MB persist across browser reloads'}
              </span>
              <input type="file" onChange={handleFileChange} className="sr-only" />
            </label>
          ) : (
            <div className="space-y-3">
              <div>
                <label htmlFor="item-url" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  Download URL
                </label>
                <input
                  id="item-url"
                  type="url"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="https://example.com/file.pdf"
                  className="min-h-[42px] w-full rounded-lg border border-[#272D3B] bg-[#0B0D12] px-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="item-preview" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  Thumbnail Image URL (optional)
                </label>
                <input
                  id="item-preview"
                  type="url"
                  value={previewUrl}
                  onChange={(e) => setPreviewUrl(e.target.value)}
                  placeholder="Leave blank for photos to reuse Download URL"
                  className="min-h-[42px] w-full rounded-lg border border-[#272D3B] bg-[#0B0D12] px-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="item-title" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
              Title
            </label>
            <input
              id="item-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Sunset Beach Wallpaper 4K"
              className="min-h-[42px] w-full rounded-lg border border-[#272D3B] bg-[#0B0D12] px-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="item-category" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                Category
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as AssetCategory)}
                className="min-h-[42px] w-full rounded-lg border border-[#272D3B] bg-[#0B0D12] px-3 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
              >
                <option value="photos">Photos</option>
                <option value="documents">Documents</option>
                <option value="motion">Motion / Video</option>
                <option value="design">Design Kits</option>
              </select>
            </div>
            <div>
              <label htmlFor="item-format" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                Quality / Format Label
              </label>
              <input
                id="item-format"
                type="text"
                value={formatLabel}
                onChange={(e) => setFormatLabel(e.target.value)}
                placeholder="4K HD Image"
                className="min-h-[42px] w-full rounded-lg border border-[#272D3B] bg-[#0B0D12] px-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="item-subtitle" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
              Short Description (optional)
            </label>
            <input
              id="item-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="One-line note about this file"
              className="min-h-[42px] w-full rounded-lg border border-[#272D3B] bg-[#0B0D12] px-3.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-[#4A2024] bg-[#1F0F12] px-3 py-2 text-xs text-[#FCA5A5]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] cursor-pointer rounded-lg border border-[#2A303E] px-4 py-2 text-sm font-medium text-[#CBD5E1] transition-colors hover:border-[#475569] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] cursor-pointer rounded-lg bg-[#F8FAFC] px-5 py-2 text-sm font-semibold text-[#090A0D] transition-colors hover:bg-[#38BDF8] hover:text-[#041625] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Add to Library'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
