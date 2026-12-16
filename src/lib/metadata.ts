import type { Metadata } from "next";
import { localeInfo } from "@/i18n/locales";
import { getTranslations } from "next-intl/server";
import { SITE_NAME, absoluteUrl, alternatesFor } from "@/lib/site";

/**
 * Картинки для превью ссылок в мессенджерах и соцсетях — public/og.
 *
 * Без них ссылка на главную, каталог или блог уходила в WhatsApp и Telegram
 * голым текстом: у туров, статей и стран картинка была (их фото), а у
 * разделов — нет.
 *
 * JPEG 1200×630, а не WebP, как остальные фото сайта: этот размер ждут
 * Facebook, Telegram и X, а WhatsApp показывает WebP в превью ненадёжно —
 * карточка выходит без картинки.
 *
 * Снимки взяты из шапок самих страниц, кроме главной: её фон — светлая
 * карта, и в маленькой карточке мессенджера на ней ничего не разобрать.
 * Там Дарваза с юртами — тот же сюжет, что в заголовке главной.
 */
const OG_IMAGES: Record<string, string> = {
  home: "/og/home.jpg",
  tours: "/og/tours.jpg",
  blog: "/og/tours.jpg",
  about: "/og/home.jpg",
  contacts: "/og/contacts.jpg",
};
const OG_DEFAULT = "/og/home.jpg";

/** Картинка превью страницы в виде, который ждёт metadata Next. */
export function ogImage(key: string, alt: string) {
  return {
    url: absoluteUrl(OG_IMAGES[key] ?? OG_DEFAULT),
    width: 1200,
    height: 630,
    alt,
  };
}

/**
 * Собирает metadata для статической страницы по ключу из namespace `Seo`.
 * Тексты живут в messages/*.json, поэтому их видно и правится всё в одном месте.
 *
 * @param key  ключ внутри Seo, например "tours" → Seo.tours.title/.description
 * @param path путь без локали: "tours", "blog", "" для главной
 */
export async function pageMetadata(
  locale: string,
  key: string,
  path: string,
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Seo" });
  const title = t(`${key}.title`);
  const description = t(`${key}.description`);
  const alternates = alternatesFor(locale, path);
  const image = ogImage(key, title);

  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: localeInfo(locale).og,
      url: alternates.canonical,
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
