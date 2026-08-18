import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAppStore } from "../store/app-store";

export function OnboardingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setOnboardingDone = useAppStore((s) => s.setOnboardingDone);

  function finish() {
    setOnboardingDone();
    navigate("/tasks");
  }

  return (
    <div className="flex flex-col items-center justify-center h-screen gap-6">
      <h1 className="text-3xl font-bold text-indigo-600">{t("app.name")}</h1>
      <p className="text-gray-500">Onboarding — TODO</p>
      <button
        onClick={finish}
        className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
      >
        {t("onboarding.step_ready")}
      </button>
    </div>
  );
}
