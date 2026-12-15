import React from "react";
import { getTranslations } from "next-intl/server";
import { PoppinFont } from "@/components/ui/Fonts";
import TourVideoEmbed from "@/components/tours/TourVideoEmbed";

/**
 * Идентификатор ролика из ссылки, как её вставил редактор: watch?v=,
 * youtu.be, shorts, embed. Те же варианты пропускает бэкенд; всё прочее —
 * пусто, и блока на странице нет.
 */
export function youtubeId(url: string | null | undefined): string | null {
  const match = String(url ?? "").match(
    /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/i,
  );
  return match ? match[1] : null;
}

/**
 * Видео о туре. Стоит после программы по дням, как у stantrips: к этому
 * месту человек уже прочитал маршрут, и ролик показывает, как он выглядит.
 */
export default async function TourVideo({
  url,
  tourTitle,
  locale,
}: {
  url: string | null | undefined;
  tourTitle: string;
  locale: string;
}) {
  const id = youtubeId(url);
  if (!id) return null;

  const t = await getTranslations({ locale, namespace: "SectionTitle" });

  return (
    <section id="video" className="mb-12 mt-12 scroll-mt-40">
      <h2
        className={`${PoppinFont.className} text-2xl font-bold text-tile md:text-3xl`}
      >
        {t("video")}
      </h2>
      <div className="mt-5 overflow-hidden rounded-2xl ring-1 ring-sand">
        <TourVideoEmbed videoId={id} title={tourTitle} />
      </div>
    </section>
  );
}
