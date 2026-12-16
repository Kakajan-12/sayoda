/**
 * Сведения о языках сайта — в одном месте.
 *
 * Список самих языков задаёт routing.ts. Здесь то, что к каждому из них
 * нужно сверх кода: подпись в переключателе, самоназвание, код для
 * Open Graph и для Intl. Раньше это было разбросано: шапка и мобильное
 * меню сами переводили tk в «TM», а локаль для og:locale нигде не
 * задавалась. С семью языками такие развилки размножились бы по коду.
 */

export type AppLocale = "en" | "ru" | "tk" | "de" | "it" | "zh" | "ja";

interface LocaleInfo {
  /** Подпись в переключателе. Туркменский — TM, как принято в стране. */
  label: string;
  /** Название языка на нём самом — его узнаёт носитель. */
  native: string;
  /** og:locale. */
  og: string;
  /** Язык для Intl (даты, числа) и для атрибута lang. */
  intl: string;
}

export const LOCALE_INFO: Record<AppLocale, LocaleInfo> = {
  en: { label: "EN", native: "English", og: "en_US", intl: "en" },
  ru: { label: "RU", native: "Русский", og: "ru_RU", intl: "ru" },
  tk: { label: "TM", native: "Türkmençe", og: "tk_TM", intl: "tk" },
  de: { label: "DE", native: "Deutsch", og: "de_DE", intl: "de" },
  it: { label: "IT", native: "Italiano", og: "it_IT", intl: "it" },
  /*
   * Китайский — упрощённое письмо (материковый Китай). В адресе он /zh,
   * а для lang и Intl уточняется как zh-Hans: без этого браузер на
   * тайваньской системе может взять шрифт с традиционными знаками.
   */
  zh: { label: "中文", native: "简体中文", og: "zh_CN", intl: "zh-Hans" },
  ja: { label: "日本語", native: "日本語", og: "ja_JP", intl: "ja" },
};

export function localeInfo(locale: string): LocaleInfo {
  return LOCALE_INFO[locale as AppLocale] ?? LOCALE_INFO.en;
}
