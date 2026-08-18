import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import de from "./shared/i18n/de.json";
import en from "./shared/i18n/en.json";

i18n.use(initReactI18next).init({
  resources: { de: { translation: de }, en: { translation: en } },
  lng: "de",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
