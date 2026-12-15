import React from "react";
import { getTranslations } from "next-intl/server";
import SectionNavBar from "@/components/tours/SectionNavBar";

/**
 * Ссылки на разделы страницы тура.
 *
 * Такая полоса есть у stantrips («itinerary / what is included / trip map»)
 * и решает простую задачу: страница тура длинная, а вопрос у человека
 * обычно один — что по дням или что входит в цену. Пролистывать всё ради
 * этого не нужно.
 *
 * Раньше полоса была нелипкой: шапка сайта меняет высоту при прокрутке, и
 * отступ второй липкой полосы под ней нельзя было задать числом. Теперь
 * отступ не задаётся, а читается у шапки на лету — как и всё остальное о
 * прилипании, см. SectionNavBar. Здесь собирается только список ссылок:
 * разделы, которых у тура нет, в него не попадают.
 */
export default async function TourSectionNav({
  locale,
  hasItinerary,
  hasVideo,
  hasIncluded,
  hasDepartures,
  hasGallery,
  hasMap,
}: {
  locale: string;
  hasItinerary: boolean;
  hasVideo: boolean;
  hasIncluded: boolean;
  hasDepartures: boolean;
  hasGallery: boolean;
  hasMap: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "SectionTitle" });
  const tp = await getTranslations({ locale, namespace: "TourPerPage" });

  // Порядок — тот, в котором разделы идут на странице.
  const links = [
    hasItinerary && { href: "#itinerary", label: t("itinerary") },
    hasVideo && { href: "#video", label: t("video") },
    hasIncluded && { href: "#included", label: tp("include") },
    hasDepartures && { href: "#departures", label: tp("dates") },
    hasGallery && { href: "#gallery", label: t("gallery") },
    hasMap && { href: "#map", label: t("map") },
  ].filter(Boolean) as { href: string; label: string }[];

  // Одна ссылка — не навигация: панель из одного пункта ничего не
  // сокращает и только занимает место над текстом.
  if (links.length < 2) return null;

  return <SectionNavBar links={links} label={tp("overview")} />;
}
