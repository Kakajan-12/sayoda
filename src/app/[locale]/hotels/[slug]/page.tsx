import React from "react";
import { localeInfo } from "@/i18n/locales";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  MdCheck,
  MdChildCare,
  MdFreeBreakfast,
  MdLocalParking,
  MdLocationOn,
  MdStar,
  MdVerifiedUser,
  MdStarBorder,
  MdWifi,
} from "react-icons/md";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { PoppinFont } from "@/components/ui/Fonts";
import { IMAGE_QUALITY } from "@/components/ui/ImageWithSkeleton";
import PhotoGallery from "@/components/ui/PhotoGallery";
import JsonLd from "@/components/seo/JsonLd";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import TripadvisorRating from "@/components/hotels/TripadvisorRating";
import {
  getHotelBySlug,
  getHotels,
  getLocalizedHotelField,
  hotelDescription,
  tripadvisorRating,
} from "@/lib/api/hotels";
import { mediaUrl } from "@/lib/api/catalog";
import { destField, getDestinationBySlug } from "@/lib/api/destinations";
import { SITE_NAME, absoluteUrl, alternatesFor } from "@/lib/site";
import { excerpt } from "@/lib/utils";

/**
 * Страница отеля.
 *
 * Отели жили только карточками в списке: название, адрес, удобства. У
 * stantrips у каждого отеля своя страница — с фотографиями, описанием и
 * оценкой TripAdvisor, — и турист, выбирающий тур, по ней понимает, где
 * будет ночевать.
 *
 * Описание строго на языке страницы. Пока его нет, страница открывается
 * (на неё ведут карточки), но закрыта от поисковиков и не попадает в карту
 * сайта: страница из одного названия и адреса поиску только вредит — это
 * тонкий контент, а таких страниц у нас было бы двенадцать разом.
 */

export const revalidate = 300;

export async function generateStaticParams() {
  const hotels = await getHotels();
  return routing.locales.flatMap((locale) =>
    hotels
      .filter((hotel) => Boolean(hotel.slug))
      .map((hotel) => ({ locale, slug: String(hotel.slug) })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const hotel = await getHotelBySlug(slug);
  if (!hotel) return {};

  const t = await getTranslations({ locale, namespace: "Hotels" });
  const name = getLocalizedHotelField(hotel, locale, "name");
  const city = getLocalizedHotelField(hotel, locale, "city");
  const text = hotelDescription(hotel, locale);

  const title = city ? `${name} — ${city}` : name;
  const description = text
    ? excerpt(text, 155)
    : t("metaFallback", { name, city });
  const alternates = alternatesFor(locale, `hotels/${hotel.slug}`);
  const image = hotel.image ? mediaUrl(hotel.image) : undefined;

  return {
    title,
    description,
    alternates,
    // Нет описания на этом языке — страница для людей, не для поиска.
    // follow оставляем: ссылки с неё на туры и другие отели полезны.
    robots: text ? undefined : { index: false, follow: true },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: localeInfo(locale).og,
      url: alternates.canonical,
      title,
      description,
      images: image ? [{ url: image, alt: name }] : undefined,
    },
  };
}

export default async function HotelPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const hotel = await getHotelBySlug(slug);
  if (!hotel) notFound();

  const [t, th, destination] = await Promise.all([
    getTranslations({ locale, namespace: "Hotels" }),
    getTranslations({ locale, namespace: "Header" }),
    getDestinationBySlug(hotel.country),
  ]);

  const name = getLocalizedHotelField(hotel, locale, "name");
  const city = getLocalizedHotelField(hotel, locale, "city");
  const address = getLocalizedHotelField(hotel, locale, "address");
  const text = hotelDescription(hotel, locale);
  // Абзацы — через пустую строку, как подсказано редактору в админке.
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const rating = tripadvisorRating(hotel);
  const countryName = destination ? destField(destination, "name", locale) : "";

  const amenities = [
    { show: hotel.breakfast, icon: MdFreeBreakfast, label: t("freeBreakfast") },
    { show: hotel.kids_play_area, icon: MdChildCare, label: t("kidsPlayArea") },
    { show: hotel.parking, icon: MdLocalParking, label: t("freeParking") },
    { show: hotel.wifi, icon: MdWifi, label: t("freeWifi") },
  ].filter((item) => item.show);

  const included = [
    { show: hotel.included_breakfast, label: t("freeBreakfast") },
    { show: hotel.included_travel_tax, label: t("travelTax") },
  ].filter((item) => item.show);

  const photos = hotel.gallery.map((photo, index) => ({
    id: photo.id,
    src: mediaUrl(photo.image),
    alt: `${name} — ${index + 1}`,
  }));

  const hotelsPath = destination ? `/destinations/${hotel.country}/hotels` : "/hotels";

  return (
    <div className="container mx-auto px-4 pb-20 pt-6 md:pt-10">
      <BreadcrumbJsonLd
        locale={locale}
        items={[
          { name: th("main"), path: "" },
          { name: t("title"), path: "hotels" },
          { name, path: `hotels/${hotel.slug}` },
        ]}
      />
      {/*
        Разметка для поисковиков. Оценку TripAdvisor сюда не кладём:
        правила Google запрещают выдавать в aggregateRating отзывы с
        чужих сайтов, за это страницу могут лишить расширенного сниппета.
      */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Hotel",
          name,
          url: absoluteUrl(`/${locale}/hotels/${hotel.slug}`),
          ...(hotel.image ? { image: [mediaUrl(hotel.image), ...photos.map((p) => p.src)] } : {}),
          ...(text ? { description: excerpt(text, 300) } : {}),
          address: {
            "@type": "PostalAddress",
            ...(address ? { streetAddress: address } : {}),
            ...(city ? { addressLocality: city } : {}),
            ...(countryName ? { addressCountry: countryName } : {}),
          },
          ...(hotel.stars ? { starRating: { "@type": "Rating", ratingValue: hotel.stars } } : {}),
        }}
      />

      <nav aria-label="breadcrumb" className="text-sm text-inkMuted">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link href="/" className="hover:text-tileLight hover:underline">
              {th("main")}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={hotelsPath} className="hover:text-tileLight hover:underline">
              {countryName ? t("allIn", { country: countryName }) : t("title")}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li className="text-ink" aria-current="page">
            {name}
          </li>
        </ol>
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1
          className={`${PoppinFont.className} text-balance text-2xl font-bold leading-tight text-tile sm:text-3xl lg:text-4xl`}
        >
          {name}
        </h1>
        {hotel.stars ? (
          <span
            className="flex text-xl text-brick"
            role="img"
            aria-label={`${hotel.stars}★`}
          >
            {Array.from({ length: 5 }, (_, i) =>
              i < hotel.stars! ? <MdStar key={i} /> : <MdStarBorder key={i} className="opacity-40" />,
            )}
          </span>
        ) : null}
      </div>

      {(address || city) && (
        <p className="mt-2 flex items-center gap-2 text-inkMuted">
          <MdLocationOn className="h-5 w-5 shrink-0 text-brick" aria-hidden />
          {[address, city].filter(Boolean).join(", ")}
        </p>
      )}

      {Boolean(hotel.safe_stays) && (
        <p className="mt-3 inline-flex items-center gap-1 rounded-sm bg-green-600 px-3 py-1 text-xs font-semibold text-white">
          <MdVerifiedUser aria-hidden /> {t("safeStays")}
        </p>
      )}

      {rating !== null && (
        <div className="mt-3">
          <TripadvisorRating
            rating={rating}
            reviews={hotel.tripadvisor_reviews}
            url={hotel.tripadvisor_url}
            locale={locale}
            size="lg"
            ratingLabel={(value) => t("tripadvisorRating", { rating: value })}
            reviewsLabel={(count) => t("tripadvisorReviews", { count })}
            linkLabel={t("readReviews")}
          />
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0">
          {hotel.image && (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-sand">
              <Image
                src={mediaUrl(hotel.image)}
                alt={name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 66vw"
                quality={IMAGE_QUALITY}
                className="object-cover"
              />
            </div>
          )}

          {paragraphs.length > 0 && (
            <div className="mt-8 max-w-[42rem] space-y-4 text-base/relaxed text-ink lg:text-lg/relaxed">
              {paragraphs.map((paragraph, i) => (
                // Переносы строк внутри абзаца сохраняем: редактор мог
                // набрать адрес или список столбиком.
                <p key={i} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          )}

          {photos.length > 0 && (
            <section className="mt-10">
              <h2 className={`${PoppinFont.className} text-2xl font-bold text-tile`}>
                {t("photos")}
              </h2>
              <PhotoGallery photos={photos} className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3" />
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-28">
          <div className="space-y-6 rounded-2xl bg-white p-5 ring-1 ring-sand shadow-xs">
            {amenities.length > 0 && (
              <div>
                <h2 className={`${PoppinFont.className} mb-3 font-semibold text-tile`}>
                  {t("amenitiesTitle")}
                </h2>
                <ul className="space-y-2">
                  {amenities.map((item) => (
                    <li key={item.label} className="flex items-center gap-2 text-ink">
                      <item.icon className="text-tileMid" aria-hidden /> {item.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {included.length > 0 && (
              <div>
                <h2 className={`${PoppinFont.className} mb-3 font-semibold text-tile`}>
                  {t("includedTitle")}
                </h2>
                <ul className="space-y-2">
                  {included.map((item) => (
                    <li key={item.label} className="flex items-center gap-2 text-ink">
                      <MdCheck className="text-green-600" aria-hidden /> {item.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Своя ссылка на бронирование — у отеля в админке. Нет её —
                вопрос о номерах уходит нам: отель бронирует туроператор. */}
            {hotel.book_url ? (
              <a
                href={hotel.book_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl bg-brick px-4 py-3 text-center font-semibold text-white transition hover:bg-brickDark"
              >
                {t("bookNow")}
              </a>
            ) : (
              <Link
                href="/contacts"
                className="block rounded-xl bg-brick px-4 py-3 text-center font-semibold text-white transition hover:bg-brickDark"
              >
                {t("askAbout")}
              </Link>
            )}
          </div>
        </aside>
      </div>

      <p className="mt-12">
        <Link
          href={hotelsPath}
          className="font-semibold text-tileMid underline-offset-2 hover:underline"
        >
          <span aria-hidden>←</span>{" "}
          {countryName ? t("allIn", { country: countryName }) : t("title")}
        </Link>
      </p>
    </div>
  );
}
