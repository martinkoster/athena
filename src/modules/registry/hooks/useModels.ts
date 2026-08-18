import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listen } from '@tauri-apps/api/event';
import { registryApi } from '../api';
import { useAppStore } from '@/store/app-store';
import type { DownloadProgress, DownloadError } from '../types';

export function useModels() {
  const qc = useQueryClient();
  const setActiveModel = useAppStore((s) => s.setActiveModel);
  const [progress, setProgress] = useState<Record<string, DownloadProgress>>({});

  const { data: models = [], isLoading, error } = useQuery({
    queryKey: ['models'],
    queryFn: registryApi.listModels,
  });

  useEffect(() => {
    const unlisteners = [
      listen<DownloadProgress>('registry:download-progress', (e) => {
        setProgress((p) => ({ ...p, [e.payload.modelId]: e.payload }));
      }),
      listen<string>('registry:download-complete', (e) => {
        setProgress((p) => {
          const next = { ...p };
          delete next[e.payload];
          return next;
        });
        qc.invalidateQueries({ queryKey: ['models'] });
      }),
      listen<DownloadError>('registry:download-error', (e) => {
        setProgress((p) => {
          const next = { ...p };
          delete next[e.payload.modelId];
          return next;
        });
        qc.invalidateQueries({ queryKey: ['models'] });
      }),
    ];
    return () => {
      unlisteners.forEach((p) => p.then((fn) => fn()));
    };
  }, [qc]);

  const download = useMutation({
    mutationFn: registryApi.downloadModel,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['models'] }),
  });

  const deleteModel = useMutation({
    mutationFn: registryApi.deleteModel,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['models'] }),
  });

  const activate = useMutation({
    mutationFn: registryApi.setActiveModel,
    onSuccess: (_data, modelId) => {
      setActiveModel(modelId);
      qc.invalidateQueries({ queryKey: ['models'] });
    },
  });

  const checkUpdates = useMutation({
    mutationFn: registryApi.checkForUpdates,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['models'] }),
  });

  return { models, isLoading, error, progress, download, deleteModel, activate, checkUpdates };
}
