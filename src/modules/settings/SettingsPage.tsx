import { useTranslation } from "react-i18next";

export function SettingsPage() {
  const { t } = useTranslation();
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-4">{t("settings.title")}</h2>
      <p className="text-gray-400">Settings — TODO</p>
    </div>
  );
}
