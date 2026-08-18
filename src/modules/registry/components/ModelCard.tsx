import { useTranslation } from 'react-i18next';
import { Download, Trash2, Zap, Lock, Cpu } from 'lucide-react';
import type { ModelWithState, DownloadProgress } from '../types';

interface Props {
  model: ModelWithState;
  progress?: DownloadProgress;
  onDownload: (id: string) => void;
  onDelete: (id: string) => void;
  onActivate: (id: string) => void;
  isActing: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(0)} MB`;
  return `${(bytes / 1e3).toFixed(0)} KB`;
}

export function ModelCard({ model, progress, onDownload, onDelete, onActivate, isActing }: Props) {
  const { t } = useTranslation();
  const { manifest, state } = model;
  const downloadState = state?.downloadState ?? 'not_installed';
  const isActive = state?.isActive ?? false;
  const isDownloading = downloadState === 'downloading' || !!progress;

  const statusColor: Record<string, string> = {
    not_installed: 'bg-gray-100 text-gray-600',
    downloading: 'bg-amber-100 text-amber-700',
    installed: 'bg-blue-100 text-blue-700',
    update_available: 'bg-orange-100 text-orange-700',
    active: 'bg-green-100 text-green-700',
  };

  const displayStatus = isActive ? 'active' : downloadState;
  const pct = progress
    ? Math.round((progress.downloadedBytes / progress.totalBytes) * 100)
    : 0;

  return (
    <div className={`rounded-xl border p-4 flex flex-col gap-3 bg-white shadow-sm transition-colors ${isActive ? 'border-indigo-400' : 'border-gray-200'}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm text-gray-900 truncate">{manifest.displayName}</h3>
          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{manifest.description}</p>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${statusColor[displayStatus] ?? statusColor.not_installed}`}>
          {t(`models.status.${displayStatus}`)}
        </span>
      </div>

      {/* Meta */}
      <div className="flex flex-wrap gap-1.5 text-xs text-gray-500">
        <span className="bg-gray-100 px-2 py-0.5 rounded">{formatBytes(manifest.sizeBytes)}</span>
        <span className="bg-gray-100 px-2 py-0.5 rounded">{manifest.quantization}</span>
        {manifest.recommendedForCpuOnly && (
          <span className="flex items-center gap-1 bg-teal-50 text-teal-700 px-2 py-0.5 rounded">
            <Cpu size={10} /> CPU
          </span>
        )}
        {manifest.source.requiresAuth && (
          <span className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded">
            <Lock size={10} /> HF Token
          </span>
        )}
        {manifest.languages.map((l) => (
          <span key={l} className="bg-gray-100 px-2 py-0.5 rounded uppercase">{l}</span>
        ))}
      </div>

      {/* Download progress */}
      {isDownloading && (
        <div className="space-y-1">
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div
              className="bg-indigo-500 h-1.5 rounded-full transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <span>{progress ? formatBytes(progress.downloadedBytes) : '—'}</span>
            <span>{pct}%</span>
            <span>{formatBytes(manifest.sizeBytes)}</span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-auto">
        {downloadState === 'not_installed' && !isDownloading && (
          <button
            onClick={() => onDownload(manifest.id)}
            disabled={isActing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            <Download size={13} />
            {t('models.download')}
          </button>
        )}

        {downloadState === 'installed' && !isActive && (
          <>
            <button
              onClick={() => onActivate(manifest.id)}
              disabled={isActing}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              <Zap size={13} />
              {t('models.activate')}
            </button>
            <button
              onClick={() => onDelete(manifest.id)}
              disabled={isActing}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              <Trash2 size={13} />
              {t('models.delete')}
            </button>
          </>
        )}

        {isActive && (
          <button
            onClick={() => onDelete(manifest.id)}
            disabled={isActing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors ml-auto"
          >
            <Trash2 size={13} />
            {t('models.delete')}
          </button>
        )}
      </div>
    </div>
  );
}
