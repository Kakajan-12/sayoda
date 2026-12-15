import React from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PoppinFont } from "@/components/ui/Fonts";
import { DAY_RANGES, type DayRange } from "@/lib/searchParams";

/**
 * Быстрый отбор по длительности: «1–5 дней», «6–10», «11+».
 *
 * Так сделано у stantrips: ряд кнопок над списком туров. Длительность —
 * первое, по чему турист отсеивает варианты («у меня неделя отпуска»), а
 * в панели фильтров её не было вовсе.
 *
 * Кнопки — обычные ссылки, а не состояние в браузере. Отбор живёт в адресе:
 * его можно отправить в переписке, и он работает без JavaScript. Каждая
 * кнопка ведёт на тот же список с этим диапазоном добавленным или снятым;
 * остальные фильтры при этом сохраняются, а номер страницы сбрасывается —
 * на новой выборке страницы с тем же номером может и не быть.
 *
 * Несколько диапазонов сразу складываются через ИЛИ: «1–5» и «11+» вместе
 * значат «короткие или длинные». У stantrips выбрать можно только один —
 * там это ограничение ничем не оправдано.
 */
export default async function DurationPills({
  active,
  params,
  basePath,
  locale,
}: {
  active: DayRange[];
  /** Остальные условия отбора, как они стоят в адресе: «8,9», «1». */
  params: Record<string, string>;
  basePath: string;
  locale: string;
}) {
  const t = await getTranslations({ locale, namespace: "Filter" });

  const label: Record<DayRange, string> = {
    "1-5": t("days_1_5"),
    "6-10": t("days_6_10"),
    "11-": t("days_11"),
  };

  const hrefFor = (range: DayRange) => {
    const next = active.includes(range)
      ? active.filter((item) => item !== range)
      : // Порядок кнопок, а не порядок нажатий: иначе одна и та же
        // выборка получала бы разные адреса.
        DAY_RANGES.filter((item) => item === range || active.includes(item));

    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value && key !== "page" && key !== "days") search.set(key, value);
    }
    if (next.length) search.set("days", next.join(","));

    const query = search.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  return (
    <div
      role="group"
      aria-label={t("duration")}
      className={`${PoppinFont.className} flex flex-wrap items-center gap-2`}
    >
      <span className="mr-1 text-sm text-inkMuted">{t("duration")}:</span>
      {DAY_RANGES.map((range) => {
        const on = active.includes(range);
        return (
          <Link
            key={range}
            href={hrefFor(range)}
            // Список подставляется под кнопками, перескок наверх сбивает.
            scroll={false}
            // aria-current, а не aria-pressed: это ссылка, а не кнопка, и
            // скринридер должен услышать, что вариант уже выбран.
            aria-current={on ? "true" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tileLight ${
              on
                ? "bg-tile text-white hover:bg-tileDark"
                : "bg-white text-tile ring-1 ring-sand hover:ring-tileLight"
            }`}
          >
            {label[range]}
          </Link>
        );
      })}
    </div>
  );
}
