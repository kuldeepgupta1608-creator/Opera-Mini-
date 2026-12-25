export type AssetCategory = 'photos' | 'documents' | 'motion' | 'design';

export type FilterTab = 'all' | AssetCategory | 'saved';

export type SortOption = 'featured' | 'newest' | 'title' | 'size';

export type CustomVisualType = 'css-kit' | 'vector-grid';

export type GeneratedFileKind = 'ebook-pdf' | 'css-kit' | 'vector-svg' | 'motion-webm';

export interface MediaAsset {
  id: string;
  title: string;
  subtitle: string;
  category: AssetCategory;
  formatLabel: string;
  extension: string;
  dimensionsLabel: string;
  sizeLabel: string;
  sizeBytes: number;
  addedAt: string;
  featured?: boolean;
  /** Image preview path (local generated asset or validated URL) */
  previewUrl?: string;
  /** For slots beyond the image generation cap, render crisp inline SVG/CSS artwork */
  customVisual?: CustomVisualType;
  /** Direct downloadable URL (image, external link, or data URL for small user uploads) */
  downloadUrl?: string;
  /** Client-side generator for real bundled files (PDF, CSS, SVG, WebM loop) */
  generatedKind?: GeneratedFileKind;
  /** Friendly filename saved on download */
  fileName: string;
  /** Optional Google Docs document ID for direct PDF/DOCX export and preview */
  googleDocId?: string;
  /** Optional external link to view the original file */
  externalViewUrl?: string;
  /** Search keywords */
  keywords: string[];
  /** Source label (e.g., "Curated Archive", "Added by You") */
  sourceLabel: string;
  /** True if user added this item */
  isCustom?: boolean;
  /** Optional quick summary lines shown in the preview modal for documents/kits */
  previewNotes?: string[];
  /** Optional alternate format label/download */
  secondaryAction?: {
    label: string;
    kind: GeneratedFileKind;
    fileName: string;
  };
}
