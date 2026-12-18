import React from "react";
import { localeInfo } from "@/i18n/locales";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import TourHero from "@/components/tours/TourHero";
import TourHighlights from "@/components/tours/TourHighlights";
import TourDepartures from "@/components/tours/TourDepartures";
import TourSectionNav from "@/components/tours/TourSectionNav";
import TourItinerary from "@/components/tours/TourItinerary";
import TourVideo, { youtubeId } from "@/components/tours/TourVideo";
import IncludesExcludes from "@/components/tours/IncludesExcludes";
import Gallery from "@/components/tours/Gallery";
import Map from "@/components/tours/Map";
import RelatedTours from "@/components/tours/RelatedTours";
import TourInquiryDialog from "@/components/tours/TourInquiryDialog";
import { PoppinFont } from "@/components/ui/Fonts";
import { getContacts, whatsappHref } from "@/lib/api/contacts";
import { getSettings } from "@/lib/api/settings";
import TourJsonLd from "@/components/seo/TourJsonLd";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import {
  durationDays,
  getBlogs,
  getDepartures,
  getExcludes,
  getHighlights,
  getIncludes,
  getItinerary,
  getTour,
  getTourGallery,
  getTours,
  localizedField,
  mediaUrl,
  seoTitle,
} from "@/lib/api/catalog";
import { SITE_NAME, alternatesFor } from "@/lib/site";
import { plainText, sentenceExcerpt } from "@/lib/utils";
import { routing } from "@/i18n/routing";
import { blogSlugsFor, createPlaceLinker } from "@/lib/autolink";

// Литерал обязателен: конфиг сегмента разбирается статически.
export const revalidate = 300;

/** Предрендерим все туры во всех локалях — их десятки, не тысячи. */

/**
 * Числовой адрес — это старый /tours/16. Отдаём 404, а не страницу: иначе
 * один и тот же тур жил бы по двум адресам, и поисковик считал бы это
 * дублем. Редиректа нет намеренно — ссылки на числовые адреса никуда
 * не отправлялись.
 */
const isNumericId = (value: string) => /^\d+$/.test(value);

export async function generateStaticParams() {
  const tours = await getTours();
  // Запись без слага пропускаем: она не должна ронять сборку целиком.
  const withSlug = tours.filter((tour) => Boolean(tour.slug));
  return routing.locales.flatMap((locale) =>
    withSlug.map((tour) => ({ locale, slug: tour.slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  if (isNumericId(slug)) return {};
  const tour = await getTour(slug);
  if (!tour) return {};

  const t = await getTranslations({ locale, namespace: "Seo" });
  const name = plainText(localizedField(tour, "title", locale));
  const days = durationDays(localizedField(tour, "duration", locale));

  /*
   * Заголовок в выдаче.
   *
   * Если в админке заполнено поле «Заголовок для поиска» — берём его как
   * есть. Оно на то и заведено: название тура пишут для человека, уже
   * открывшего страницу, а в выдаче нужна фраза, которой человека ещё
   * только предстоит привести.
   *
   * Пусто — собираем как раньше, из названия, длительности и страны:
   * "Ancient Treasures of Turkmenistan — 3 Days in Turkmenistan".
   *
   * Подстановка касается только заголовка страницы. В соцсетях (og:title)
   * и в структурированных данных остаётся название тура: там читатель уже
   * пришёл по ссылке, и ему нужно имя, а не поисковая фраза.
   */
  const country = plainText(localizedField(tour, "location", locale));
  const title =
    seoTitle(tour, locale) ||
    [name, days ? t("days", { count: days }) : null, country]
      .filter(Boolean)
      .join(" — ");

  /*
   * Описание режется по границе предложения, а не по слову.
   *
   * Раньше выходило «…ancient fortresses and the ruins of antique… From
   * $1470 per person»: многоточие посреди фразы, и сразу за ним отдельное
   * предложение про цену. В выдаче это читается как повреждённый текст.
   *
   * Лимит считаем вместе с хвостом про цену, чтобы вся строка укладывалась
   * в рекомендованные 160 символов. Порог целой фразы опущен до 40: у
   * половины туров первое предложение короче 60 символов, и со штатным
   * порогом они все скатывались обратно к многоточию.
   *
   * Если целая фраза не влезла вовсе (у «The Wonders of Uzbekistan» первое
   * предложение на 159 символов), остаётся обрезка по слову — но тогда
   * цену следом не приклеиваем: многоточие должно оставаться в конце
   * строки, а не посередине.
   */
  const priceSuffix = Number(tour.price) > 0 ? ` From $${tour.price} per person.` : "";
  const body = sentenceExcerpt(
    localizedField(tour, "text", locale),
    160 - priceSuffix.length,
    40,
  );
  const description = body
    ? body.endsWith("…")
      ? body
      : `${body}${priceSuffix}`
    : t("tourFallbackDescription");

  const image = mediaUrl(tour.image);
  const alternates = alternatesFor(locale, `tours/${tour.slug}`);

  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: localeInfo(locale).og,
      url: alternates.canonical,
      title: name,
      description,
      images: image ? [{ url: image, alt: name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  setRequestLocale(locale);

  if (isNumericId(slug)) notFound();
  const tour = await getTour(slug);
  if (!tour) notFound();

  const t = await getTranslations({ locale, namespace: "Header" });
  const tp = await getTranslations({ locale, namespace: "TourPerPage" });
  const tc = await getTranslations({ locale, namespace: "Contact" });
  const tourTitle = plainText(localizedField(tour, "title", locale));

  /*
   * Программа, состав цены и галерея теперь забираются здесь, а не тремя
   * запросами из браузера каждого посетителя. Всё уходит одной пачкой:
   * запросы независимы, и выстраивать их в очередь незачем.
   */
  const [
    contacts,
    settings,
    itinerary,
    includes,
    excludes,
    photos,
    highlights,
    departures,
    blogs,
  ] = await Promise.all([
    getContacts(locale),
    getSettings(),
    getItinerary(tour.id),
    getIncludes(tour.id),
    getExcludes(tour.id),
    getTourGallery(tour.id),
    getHighlights(tour.id),
    getDepartures(tour.id),
    getBlogs(),
  ]);

  // «Дарваза» в описании и программе ведёт на статью о Дарвазе. У описания
  // и у программы свой расстановщик: программу читают отдельно, и если место
  // уже стало ссылкой в описании, в своём дне оно оставалось простым текстом —
  // казалось, что статьи о нём нет. Внутри каждого блока место — одна ссылка.
  const placeSlugs = blogSlugsFor(blogs, locale);
  const linkOptions = { country: tour.destination_id };
  const linkSummary = createPlaceLinker(locale, placeSlugs, linkOptions);
  const linkPlaces = createPlaceLinker(locale, placeSlugs, linkOptions);

  const whatsapp = whatsappHref(
    contacts,
    tc("whatsappTour", { tour: tourTitle }),
    settings.whatsapp,
  );

  const summary = linkSummary(localizedField(tour, "text", locale));
  const days = durationDays(localizedField(tour, "duration", locale));

  return (
    <div className="pb-20">
      <TourJsonLd tour={tour} locale={locale} />
      <BreadcrumbJsonLd
        locale={locale}
        items={[
          { name: t("main"), path: "" },
          { name: t("tours"), path: "tours" },
          { name: tourTitle, path: `tours/${tour.slug}` },
        ]}
      />

      {/*
        Всё, что читают под фотографией, лежит внутри героя — он и держит
        двухколоночную раскладку. Так карточка брони получает высокую
        колонку и остаётся липкой, пока человек листает описание и
        программу. Ширину чтения ограничивает сама колонка, отдельный
        потолок больше не нужен.
      */}
      <TourHero tour={tour} locale={locale} whatsappHref={whatsapp}>
        <TourHighlights items={highlights} locale={locale} />

        <TourSectionNav
          locale={locale}
          hasItinerary={itinerary.length > 0}
          hasVideo={Boolean(youtubeId(tour.video_url))}
          hasIncluded={includes.length > 0 || excludes.length > 0}
          hasDepartures={departures.length > 0}
          hasGallery={photos.length > 0}
          hasMap={Boolean(tour.map_embed)}
        />

        {summary && (
          <section className="mb-12 mt-8">
            <h2
              className={`${PoppinFont.className} text-2xl font-bold text-tile md:text-3xl`}
            >
              {tp("overview")}
            </h2>
            {/*
              Описание выводится один раз. Прежде в разметке лежали два
              блока с одним и тем же текстом — один для телефона, другой
              для десктопа: скринридер читал его дважды, поисковик
              засчитывал как повтор.
            */}
            <div
              className="cms-text mt-5 text-base/relaxed text-ink lg:text-lg/relaxed"
              dangerouslySetInnerHTML={{ __html: summary }}
            />
          </section>
        )}

        <TourItinerary days={itinerary} locale={locale} linkPlaces={linkPlaces} />

        <TourVideo url={tour.video_url} tourTitle={tourTitle} locale={locale} />
      </TourHero>

      <div className="mt-14">
        <IncludesExcludes
          includes={includes}
          excludes={excludes}
          locale={locale}
        />
      </div>

      {/* Расписание идёт следом за составом цены: к этому месту человек уже
          знает, что входит в поездку, и вопрос у него один — когда ехать. */}
      <TourDepartures
        departures={departures}
        tourId={tour.id}
        tourTitle={tourTitle}
        tourPrice={tour.price}
        days={days}
        locale={locale}
      />

      <Gallery images={photos} tourTitle={tourTitle} locale={locale} />

      <Map data={tour} alt={`${tourTitle} — ${tp("routeOnMap")}`} locale={locale} />

      {/*
        Пары кнопок внизу страницы больше нет: те же «Бронировать» и
        «Спросить в WhatsApp» стоят в карточке рядом с программой, а она
        едет вместе с прокруткой и видна всё время. Внизу они только
        повторялись — и после блока похожих туров, где человек уже
        смотрит на другие предложения.
      */}
      <RelatedTours tour={tour} locale={locale} />

      {/* Окно заявки — одно на страницу; открывают его кнопки
          «Бронировать» в карточке и в расписании. */}
      <TourInquiryDialog tourId={tour.id} tourTitle={tourTitle} />
    </div>
  );
}
