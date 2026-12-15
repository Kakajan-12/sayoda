import { Montserrat, Poppins, Source_Sans_3 } from "next/font/google";

/**
 * Две гарнитуры вместо четырёх.
 *
 * Раньше грузились Poppins, Comfortaa, Quicksand и Montserrat одновременно.
 * У обоих референсов, которые нравятся клиенту, по одной гарнитуре: Advantour
 * набран Open Sans, Stantrips — ABeeZee. Разнобой из четырёх шрифтов читается
 * как несобранность и тянет за собой лишний вес страницы.
 *
 * Пара подобрана так:
 *   заголовки — Poppins: геометричный, уверенный, уже был голосом сайта;
 *   текст     — Source Sans 3: гуманистический гротеск, заметно лучше
 *               читается на 14–16px, чем округлый Quicksand, и держит
 *               цифры в ценах ровными колонками.
 *
 * Comfortaa убрана намеренно: округлая и неформальная, она плохо сочетается
 * с задачей — человек переводит незнакомой компании полторы тысячи долларов.
 */

/**
 * Кириллица для заголовков — Montserrat.
 *
 * В Poppins нет кириллицы вовсе, и на русской версии меню и заголовки
 * браузер набирал системным шрифтом (на Windows — Arial): узким и
 * плотным рядом с округлой латиницей. Montserrat из доступных на Google
 * Fonts ближе всех к Poppins — та же геометрия с круглыми «о» и «а»,
 * близкая ширина и насыщенность. Jost уже и острее, Manrope и Raleway
 * рядом с Poppins выглядят бледными.
 *
 * Подключён только на кириллицу: латиницу и туркменские буквы
 * (latin-ext) по-прежнему рисует Poppins, а файлы Montserrat скачиваются,
 * только когда на странице есть русский текст — их @font-face ограничен
 * кириллическим unicode-range.
 */
export const HeadingCyrillicFont = Montserrat({
  subsets: ["cyrillic", "cyrillic-ext"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-heading-cyrillic",
});

export const HeadingFont = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-heading",
  /*
   * Буквы, которых нет в Poppins, браузер берёт из следующего шрифта в
   * списке. Подогнанный под Poppins запасной шрифт (adjustFontFallback)
   * здесь выключен: это локальный Arial, в нём кириллица есть, и он
   * перехватывал бы её раньше Montserrat.
   */
  fallback: ["Montserrat", "system-ui", "sans-serif"],
  adjustFontFallback: false,
});

export const BodyFont = Source_Sans_3({
  subsets: ["latin", "latin-ext", "cyrillic"],
  display: "swap",
  variable: "--font-body",
});

/**
 * Прежние имена сохранены: они встречаются в трёх десятках компонентов,
 * и переименовывать их разом — риск без пользы. Каждое указывает на ту
 * гарнитуру, которая уместна в его роли.
 */
export const PoppinFont = HeadingFont;
export const ComfortaFont = HeadingFont; // была в шапке и заголовках
export const QuicksandFont = BodyFont; // была в основном тексте
