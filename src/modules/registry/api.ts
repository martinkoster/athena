import { invoke } from '@tauri-apps/api/core';
import type { ModelWithState } from './types';

export const registryApi = {
  listModels: () => invoke<ModelWithState[]>('list_models'),
  getActiveModel: () => invoke<string | null>('get_active_model'),
  downloadModel: (modelId: string) => invoke<void>('download_model', { modelId }),
  abortDownload: () => invoke<void>('abort_download'),
  deleteModel: (modelId: string) => invoke<void>('delete_model', { modelId }),
  setActiveModel: (modelId: string) => invoke<void>('set_active_model', { modelId }),
  checkForUpdates: () => invoke<boolean>('check_for_updates'),
};
