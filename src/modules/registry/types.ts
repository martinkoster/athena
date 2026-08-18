import type { ManifestModel, ModelState } from '@/shared/types';

export interface ModelWithState {
  manifest: ManifestModel;
  state: ModelState | null;
}

export interface DownloadProgress {
  modelId: string;
  downloadedBytes: number;
  totalBytes: number;
}

export interface DownloadError {
  modelId: string;
  error: string;
}
