import React from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PoppinFont } from "@/components/ui/Fonts";
import { Avatar } from "@/components/about/TeamGrid";
import { getTeam } from "@/lib/api/team";

/** Сколько сотрудников показать на главной; остальные — на «О нас». */
const SHOWN = 4;

/**
 * Команда на главной — короткий блок «кто вас повезёт».
 *
 * У stantrips на главной стоит фото команды рядом с рассказом о компании:
 * турист, выбирающий местного оператора, хочет видеть людей, а не только
 * туры. Здесь — несколько лиц с именами и ссылка на всю команду, где у
 * каждого есть профиль.
 *
 * Пока опубликованных карточек нет, блока нет: «наша команда» без лиц
 * обещает то, чего страница не показывает.
 */
export default async function HomeTeam({ locale }: { locale: string }) {
  const members = await getTeam(locale);
  if (!members.length) return null;

  const t = await getTranslations({ locale, namespace: "Team" });

  return (
    <section className="w-full bg-sandLight py-14 lg:py-20">
      <div className="container mx-auto flex flex-col gap-10 px-4 lg:flex-row lg:items-center">
        <div className="lg:w-2/5">
          <h2 className={`${PoppinFont.className} text-2xl font-bold text-tile md:text-3xl 2xl:text-4xl`}>
            {t("homeTitle")}
          </h2>
          <p className="mt-4 leading-relaxed text-ink">{t("homeText")}</p>
          <Link
            href="/about#team"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-tile px-5 py-3 font-semibold text-white transition hover:bg-tileDark"
          >
            {t("homeLink")} <span aria-hidden>→</span>
          </Link>
        </div>

        <ul className="grid flex-1 grid-cols-2 gap-6 sm:grid-cols-4">
          {members.slice(0, SHOWN).map((member) => (
            <li key={member.id} className="flex flex-col items-center text-center">
              <Avatar member={member} size="md" />
              <span className={`${PoppinFont.className} mt-3 font-semibold text-tile`}>{member.name}</span>
              {member.role && <span className="mt-0.5 text-sm text-inkMuted">{member.role}</span>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
