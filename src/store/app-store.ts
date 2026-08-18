import { create } from "zustand";

interface AppStore {
  activeModelId: string | null;
  uiLanguage: "de" | "en";
  onboardingDone: boolean;

  setActiveModel: (id: string) => void;
  setLanguage: (lang: "de" | "en") => void;
  setOnboardingDone: () => void;
}

export const useAppStore = create<AppStore>((set) => ({
  activeModelId: null,
  uiLanguage: "de",
  onboardingDone: false,

  setActiveModel: (id) => set({ activeModelId: id }),
  setLanguage: (lang) => set({ uiLanguage: lang }),
  setOnboardingDone: () => set({ onboardingDone: true }),
}));
