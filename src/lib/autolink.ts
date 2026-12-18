import { PLACE_COUNTRY, PLACE_LINKS, type PlaceNames } from "@/lib/placeLinks";

/**
 * Ссылки на статьи о местах прямо в тексте: «Дарваза» в программе тура
 * ведёт на статью о Дарвазе.
 *
 * Ссылку получает только первое упоминание места — десять ссылок на одну
 * статью в одном тексте только мешают читать. Внутри готовых ссылок и
 * заголовков ничего не трогаем: ссылка в ссылке ломает разметку, а
 * заголовок-ссылка выглядит как кнопка.
 *
 * Работает по тексту между тегами, атрибуты не задевает. Всё на сервере:
 * в HTML страница приходит уже со ссылками, и поисковик их видит.
 */

type Entry = { href: string };

/** Буквы и цифры, рядом с которыми совпадение — часть другого слова. */
const WORD = "[\\p{L}\\p{N}]";
/** В японском слова не разделяются пробелом: «マリ» не должна цеплять «マリオ». */
const KATAKANA = "[\\u30A0-\\u30FF]";

const SKIP_TAGS = new Set(["a", "h1", "h2", "h3", "h4", "script", "style", "figcaption"]);

function namesFor(names: PlaceNames, locale: string): string[] {
  const own = names[locale as keyof PlaceNames] ?? [];
  // Немецкий и итальянский дополняют английский список, а не заменяют.
  const base = locale === "de" || locale === "it" || locale === "tk" ? names.en ?? [] : [];
  return [...own, ...base];
}

export type Linker = (html: string) => string;

/**
 * Готовит расстановщик ссылок для одной страницы. Он помнит, какие статьи
 * уже получили ссылку, поэтому описание тура и его программа вместе дают
 * по одной ссылке на место.
 *
 * @param available слаги статей, которые есть на сайте на этом языке
 * @param exclude   слаг текущей статьи — на саму себя не ссылаемся
 * @param max       предел ссылок на страницу
 * @param country   страна текста: места с общим названием (PLACE_COUNTRY)
 *                  получают ссылку только из текстов о своей стране
 */
export function createPlaceLinker(
  locale: string,
  available: Iterable<string>,
  {
    exclude,
    max = Infinity,
    country,
  }: { exclude?: string; max?: number; country?: number | null } = {},
): Linker {
  const slugs = new Set(available);
  const byPattern: { source: string; entry: Entry }[] = [];

  for (const [slug, names] of Object.entries(PLACE_LINKS)) {
    if (slug === exclude || !slugs.has(slug)) continue;
    const only = PLACE_COUNTRY[slug];
    if (only && country !== only) continue;
    const entry = { href: `/${locale}/blog/${slug}` };
    for (const source of namesFor(names, locale)) byPattern.push({ source, entry });
  }

  // Длинные варианты первыми: «Астана-Баба» должна поймать святыню, а не
  // столицу Казахстана.
  byPattern.sort((a, b) => b.source.length - a.source.length);
  if (!byPattern.length) return (html) => html;

  const cjk = locale === "zh" || locale === "ja";
  const before = cjk ? (locale === "ja" ? `(?<!${KATAKANA})` : "") : `(?<!${WORD})`;
  const after = cjk ? (locale === "ja" ? `(?!${KATAKANA})` : "") : `(?!${WORD})`;
  const regex = new RegExp(
    `${before}(?:${byPattern.map((p, i) => `(?<p${i}>${p.source})`).join("|")})${after}`,
    "gu",
  );

  const used = new Set<Entry>();

  const linkText = (text: string) =>
    text.replace(regex, (match, ...args) => {
      if (used.size >= max) return match;
      const groups = args[args.length - 1] as Record<string, string | undefined>;
      const key = Object.keys(groups).find((k) => groups[k] !== undefined);
      const entry = key ? byPattern[Number(key.slice(1))].entry : undefined;
      if (!entry || used.has(entry)) return match;
      used.add(entry);
      return `<a href="${entry.href}">${match}</a>`;
    });

  return (html) => {
    if (!html) return html;
    // Текст и теги по очереди: нечётные куски — теги.
    const parts = html.split(/(<[^>]+>)/);
    const open: string[] = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i % 2 === 1) {
        const tag = /^<\s*(\/)?\s*([a-zA-Z0-9]+)/.exec(part);
        if (tag && SKIP_TAGS.has(tag[2].toLowerCase()) && !part.endsWith("/>")) {
          if (tag[1]) {
            const at = open.lastIndexOf(tag[2].toLowerCase());
            if (at !== -1) open.splice(at, 1);
          } else {
            open.push(tag[2].toLowerCase());
          }
        }
        continue;
      }
      if (!open.length && part.trim()) parts[i] = linkText(part);
    }
    return parts.join("");
  };
}

/** Слаги статей, у которых есть текст на этом языке. */
export function blogSlugsFor(
  blogs: readonly { slug?: string | null }[],
  locale: string,
): string[] {
  return blogs
    .filter((blog) => {
      const title = (blog as Record<string, unknown>)[`title_${locale}`];
      return blog.slug && String(title ?? "").trim();
    })
    .map((blog) => String(blog.slug));
}
