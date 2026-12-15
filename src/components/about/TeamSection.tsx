import React from "react";
import { getTranslations } from "next-intl/server";
import { PoppinFont } from "@/components/ui/Fonts";
import TeamGrid from "@/components/about/TeamGrid";
import { getTeam } from "@/lib/api/team";

/**
 * Команда на странице «О нас».
 *
 * Пока в админке нет ни одной опубликованной карточки, блока нет совсем:
 * заголовок «Наша команда» над пустотой выглядел бы как недоделка.
 * id="team" — на него ведёт ссылка «Вся команда» с главной.
 */
export default async function TeamSection({ locale }: { locale: string }) {
  const members = await getTeam(locale);
  if (!members.length) return null;

  const t = await getTranslations({ locale, namespace: "Team" });

  return (
    <section id="team" className="container mx-auto scroll-mt-28 px-4 py-14 lg:py-20">
      <h2 className={`${PoppinFont.className} text-2xl font-bold text-tile md:text-3xl 2xl:text-4xl`}>
        {t("title")}
      </h2>
      <p className="mt-3 max-w-2xl text-inkMuted">{t("intro")}</p>
      <div className="mt-8">
        <TeamGrid members={members} />
      </div>
    </section>
  );
}
