import React from "react";
import { getTranslations } from "next-intl/server";
import BlogCard from "@/components/blog/BlogCard";
import GeneralInfoSidebar from "@/components/destinations/GeneralInfoSidebar";
import { getBlogs, type Blog } from "@/lib/api/catalog";
import { getRegions, regionName } from "@/lib/api/regions";
import { isPlaceArticle } from "@/lib/blogCategories";

/**
 * Статьи о стране на вкладке «Достопримечательности» — по регионам.
 *
 * Отбор идёт по полю destination_id, которое редакция выбирает в админке.
 * До миграции 023 такого поля не было, и страница брала весь блог и искала
 * в заголовках и тексте название страны. Так это работать не могло: статья
 * про Мерв, где Туркменистан не назван ни разу, на вкладку не попадала;
 * статья про перелёт «из Ашхабада в Ташкент» попадала сразу на две;
 * упоминание страны в одном абзаце из двадцати ничем не отличалось от
 * статьи, посвящённой ей целиком.
 *
 * Список берётся на сервере. Раньше компонент был клиентским и тянул
 * статьи из браузера, начиная с пустого массива, — а пустой список тут же
 * означал «нет данных». Человек открывал вкладку, читал, что смотреть
 * нечего, и только потом появлялись карточки. Заодно статей не было в
 * серверной разметке: поисковик видел на вкладке ровно фразу «нет данных».
 *
 * ─── Регионы ───
 *
 * Так устроена эта вкладка у stantrips: слева список велаятов, справа
 * места каждого. Человек, который едет в Мары, сразу видит марыйские
 * места, а не выискивает их глазами среди всех статей страны.
 *
 * Меню и раскладка — те же, что на вкладке обзора (GeneralInfoSidebar):
 * липкое меню слева подсвечивает раздел, который сейчас на экране, и по
 * нажатию прокручивает к нему. Регион без статей в меню не попадает —
 * пункт вёл бы к пустому разделу.
 *
 * Статьи без региона — ковроделие, кухня — идут последней группой.
 *
 * Если ни одна статья страны к региону не привязана (у страны регионов ещё
 * нет), вкладка остаётся прежней сеткой: меню из одного пункта «Другое»
 * ничего бы не дало.
 */
export default async function DestinationSights({
  destinationId,
  locale,
  emptyLabel,
}: {
  /** Страна, чьи статьи показываем. */
  destinationId: number;
  locale: string;
  /** Что показать, когда своих статей у страны нет. */
  emptyLabel: string;
}) {
  const [allBlogs, regions] = await Promise.all([
    getBlogs(destinationId),
    getRegions(destinationId),
  ]);
  // Статьи о кухне и традициях — не места: в «Других местах» рядом с
  // крепостями и каньонами им не место. См. lib/blogCategories.
  const blogs = allBlogs.filter(isPlaceArticle);

  if (!blogs.length) {
    return <p className="text-center py-10 text-gray-500">{emptyLabel}</p>;
  }

  // Рядом с меню колонка уже, и третья карточка в ряд помещается только с
  // xl; без меню сетка во всю ширину — три колонки с lg, как было.
  const grid = (items: Blog[], beside = false) => (
    <div
      className={`grid grid-cols-1 gap-5 sm:grid-cols-2 md:gap-6 ${
        beside ? "xl:grid-cols-3" : "lg:grid-cols-3"
      }`}
    >
      {items.map((item) => (
        <BlogCard key={item.id} blog={item} href={`/blog/${item.slug}`} className="w-full" />
      ))}
    </div>
  );

  const groups = regions
    .map((region) => ({
      id: `region-${region.id}`,
      label: regionName(region, locale),
      items: blogs.filter((blog) => blog.region_id === region.id),
    }))
    .filter((group) => group.items.length > 0);

  if (!groups.length) return grid(blogs);

  const known = new Set(regions.map((region) => region.id));
  const rest = blogs.filter((blog) => !blog.region_id || !known.has(blog.region_id));
  if (rest.length) {
    const t = await getTranslations({ locale, namespace: "Destinations" });
    groups.push({ id: "region-other", label: t("otherSights"), items: rest });
  }

  return (
    <div className="flex flex-col items-start gap-8 lg:flex-row">
      <div className="w-full shrink-0 lg:sticky lg:top-28 lg:w-72">
        <GeneralInfoSidebar
          links={groups.map((group) => ({
            id: group.id,
            icon: group.id === "region-other" ? "other" : "region",
            label: `${group.label} · ${group.items.length}`,
          }))}
        />
      </div>

      <div className="w-full min-w-0 flex-1">
        {groups.map((group) => (
          <section key={group.id} id={group.id} className="mb-12 scroll-mt-2">
            <h2 className="mb-5 break-words border-b-2 border-mainBlue pb-2 text-xl font-bold text-mainBlue sm:text-2xl">
              {group.label}
            </h2>
            {grid(group.items, true)}
          </section>
        ))}
      </div>
    </div>
  );
}
