import React from "react";
import { localeInfo } from "@/i18n/locales";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ArticleHero from "@/components/blog/ArticleHero";
import ArticleBody from "@/components/blog/ArticleBody";
import RelatedArticles from "@/components/blog/RelatedArticles";
import ArticleGallery from "@/components/blog/ArticleGallery";
import ArticleJsonLd from "@/components/seo/ArticleJsonLd";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import {
  getBlog,
  getBlogCategories,
  getBlogGallery,
  getBlogs,
  localizedField,
  mediaUrl,
  seoTitle,
} from "@/lib/api/catalog";
import { destField, getDestinations } from "@/lib/api/destinations";
import { SITE_NAME, alternatesFor } from "@/lib/site";
import { excerpt, plainText } from "@/lib/utils";
import { routing } from "@/i18n/routing";
import { blogSlugsFor, createPlaceLinker } from "@/lib/autolink";

// Литерал обязателен: конфиг сегмента разбирается статически.
export const revalidate = 300;


/**
 * Числовой адрес — это старый /tours/16. Отдаём 404, а не страницу: иначе
 * один и тот же тур жил бы по двум адресам, и поисковик считал бы это
 * дублем. Редиректа нет намеренно — ссылки на числовые адреса никуда
 * не отправлялись.
 */
const isNumericId = (value: string) => /^\d+$/.test(value);

export async function generateStaticParams() {
  const blogs = await getBlogs();
  // Запись без слага пропускаем: она не должна ронять сборку целиком.
  const withSlug = blogs.filter((blog) => Boolean(blog.slug));
  return routing.locales.flatMap((locale) =>
    withSlug.map((blog) => ({ locale, slug: blog.slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  if (isNumericId(slug)) return {};
  const blog = await getBlog(slug);
  if (!blog) return {};

  /*
   * Заполненное в админке поле «Заголовок для поиска» побеждает: заголовок
   * статьи пишут для читателя, а в выдаче нужна фраза под запрос. Пусто —
   * остаётся заголовок статьи, как было.
   *
   * Подстановка только для заголовка страницы: в соцсетях и в
   * структурированных данных ниже остаётся название статьи.
   */
  const name = plainText(localizedField(blog, "title", locale));
  const title = seoTitle(blog, locale) || name;
  const description = excerpt(localizedField(blog, "text", locale));
  const image = mediaUrl(blog.image);
  const alternates = alternatesFor(locale, `blog/${blog.slug}`);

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
      publishedTime: blog.date
        ? new Date(blog.date).toISOString()
        : undefined,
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
  const blog = await getBlog(slug);
  if (!blog) notFound();

  const nav = await getTranslations({ locale, namespace: "Header" });
  const tc = await getTranslations({ locale, namespace: "Common" });
  const blogTitle = plainText(localizedField(blog, "title", locale));

  /*
   * Снимки, страны и категории берём на сервере одной пачкой: запросы
   * независимы, и выстраивать их в очередь незачем. Из браузера галерея
   * в HTML статьи вообще не попадала.
   *
   * Страна и категория нужны строке под заголовком. Названия приходится
   * искать по справочникам: выдача одной статьи их не джойнит — отдаёт
   * только destination_id и blog_cat_id.
   */
  const [photos, destinations, categories, allBlogs] = await Promise.all([
    getBlogGallery(blog.id),
    getDestinations(),
    getBlogCategories(),
    getBlogs(),
  ]);

  const country = blog.destination_id
    ? destField(
        destinations.find((item) => item.id === blog.destination_id),
        "name",
        locale,
      )
    : "";

  const category = blog.blog_cat_id
    ? plainText(
        String(
          categories.find((item) => Number(item.id) === blog.blog_cat_id)?.[
            `cat_${locale}`
          ] ?? "",
        ),
      )
    : "";

  // Упоминания других мест ведут на их статьи — не больше восьми ссылок,
  // чтобы текст не превратился в оглавление блога. См. lib/autolink.
  const linkPlaces = createPlaceLinker(locale, blogSlugsFor(allBlogs, locale), {
    exclude: blog.slug,
    max: 8,
    country: blog.destination_id,
  });
  const text =
    linkPlaces(localizedField(blog, "text", locale)) || tc("noText");

  return (
    <div>
      <ArticleJsonLd blog={blog} locale={locale} />
      <BreadcrumbJsonLd
        locale={locale}
        items={[
          { name: nav("main"), path: "" },
          { name: nav("blog"), path: "blog" },
          { name: blogTitle, path: `blog/${blog.slug}` },
        ]}
      />
      <ArticleHero
        title={blogTitle}
        image={blog.image}
        date={blog.date}
        country={country}
        category={category}
        locale={locale}
      />
      <ArticleBody html={text} />
      <ArticleGallery images={photos} title={blogTitle} />
      <RelatedArticles blog={blog} locale={locale} />
    </div>
  );
}
