import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import { useModels } from './hooks/useModels';
import { ModelCard } from './components/ModelCard';

export function RegistryPage() {
  const { t } = useTranslation();
  const { models, isLoading, error, progress, download, deleteModel, activate, checkUpdates } =
    useModels();

  const isActing =
    download.isPending || deleteModel.isPending || activate.isPending;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">{t('models.title')}</h2>
        <button
          onClick={() => checkUpdates.mutate()}
          disabled={checkUpdates.isPending}
          className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
        >
          <RefreshCw size={14} className={checkUpdates.isPending ? 'animate-spin' : ''} />
          {t('models.check_updates')}
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="text-gray-400 text-sm">{t('common.loading')}</div>
      ) : error ? (
        <div className="text-red-500 text-sm">{t('common.error')}: {String(error)}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {models.map((model) => (
            <ModelCard
              key={model.manifest.id}
              model={model}
              progress={progress[model.manifest.id]}
              onDownload={(id) => download.mutate(id)}
              onDelete={(id) => deleteModel.mutate(id)}
              onActivate={(id) => activate.mutate(id)}
              isActing={isActing}
            />
          ))}
        </div>
      )}
    </div>
  );
}
