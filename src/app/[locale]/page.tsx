import type { Metadata } from "next";
import { localeInfo } from "@/i18n/locales";
import { getTranslations, setRequestLocale } from "next-intl/server";
import BlogsCards from "@/components/home/BlogsCards";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import Explore from "@/components/home/Explore";
import Faq from "@/components/home/Faq";
import HomeLeadForm from "@/components/home/HomeLeadForm";
import MainSwiper from "@/components/home/MainSwiper";
import PopularCards from "@/components/home/PopularCards";
import PriceGuide from "@/components/home/PriceGuide";
import TrustStrip from "@/components/home/TrustStrip";
import VisaTeaser from "@/components/home/VisaTeaser";
import HowToWork from "@/components/about/HowToWork";
import HomeTeam from "@/components/home/HomeTeam";
import Testimonials from "@/components/about/Testimonials";
import WhyChoose from "@/components/about/WhyChoose";
import { Link } from "@/i18n/navigation";
import { PoppinFont, QuicksandFont } from "@/components/ui/Fonts";
import { SITE_NAME, alternatesFor } from "@/lib/site";
import { ogImage } from "@/lib/metadata";
import { getBlogs, getTours } from "@/lib/api/catalog";
import { bannerField, bannerImage, getBanner } from "@/lib/api/banner";
import { destField, destImage, getDestinations } from "@/lib/api/destinations";
import { plainText } from "@/lib/utils";
import { routing } from "@/i18n/routing";

// Литерал обязателен: конфиг сегмента разбирается статически.
export const revalidate = 300;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Seo" });
  const alternates = alternatesFor(locale);

  return {
    title: t("home.title"),
    description: t("home.description"),
    alternates,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: localeInfo(locale).og,
      url: alternates.canonical,
      title: t("home.title"),
      description: t("home.description"),
      images: [ogImage("home", t("home.title"))],
    },
    twitter: {
      card: "summary_large_image",
      title: t("home.title"),
      description: t("home.description"),
      images: [ogImage("home", t("home.title")).url],
    },
  };
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Home" });
  const nav = await getTranslations({ locale, namespace: "Header" });

  // Популярные туры и статьи читаем на сервере: раньше оба блока грузились
  // в useEffect, и главная отдавалась без единой ссылки на тур или статью.
  const [tours, blogs, banner, destinations] = await Promise.all([
    getTours(),
    getBlogs(),
    getBanner(),
    getDestinations(),
  ]);
  const popularTours = tours.filter((tour) => tour.popular === 1);

  /*
   * Карточки стран на первом экране собираются из направлений.
   *
   * Раньше это была отдельная сущность «Карточки на главной»: те же пять
   * стран, заведённые второй раз, со своим названием и своей картинкой.
   * Название теперь одно на страну, а порядок задаёт sort_order направления —
   * бэкенд уже отдаёт список отсортированным.
   *
   * Плитка вертикальная, шапка страны горизонтальная, поэтому картинка
   * у карточки своя. Если её не загрузили — подставляем шапку: неудачный
   * кадр лучше дыры на месте карточки.
   */
  const heroCards = destinations
    .map((destination) => ({
      slug: destination.slug,
      title: plainText(destField(destination, "name", locale)),
      image: destImage(destination.card_image || destination.hero_image),
    }))
    .filter((card) => card.slug && card.image);

  // Тексты баннера приходят из админки. Значения из локализации остаются
  // запасным вариантом: пустое поле или недоступный API не должны оставлять
  // первый экран без заголовка.
  const bannerTitle = bannerField(banner, "title", locale) || t("h1");
  const bannerSubtitle = bannerField(banner, "subtitle", locale) || t("subtitle");
  const bannerButton = bannerField(banner, "button_text", locale) || t("cta");
  const bannerLink = banner.button_link?.trim() || "/tours";

  /**
   * Единственный h1 страницы. Рендерится на сервере и передаётся в клиентский
   * MainSwiper пропсом — раньше на первом экране не было ни одного заголовка,
   * и ни человек, ни краулер не понимали, что здесь продают.
   */
  const heading = (
    /*
     * Заголовок занимает полосу между шапкой и карточками стран и центрируется
     * в ней. Раньше блок начинался на четверти высоты и рос вниз: на узком
     * экране заголовок переносился на четыре строки, подзаголовок на пять, и
     * кнопка «смотреть туры» уезжала прямо на карточки. Верхний отступ — под
     * полупрозрачную шапку, нижний — под карточки, которые наполовину
     * свисают из секции.
     */
    <div className="absolute inset-x-0 top-20 bottom-28 z-30 flex items-center px-4 sm:top-24 sm:bottom-40 sm:px-8 lg:bottom-44 lg:px-16">
      <div className="mx-auto max-w-4xl text-center">
        {/* Межстрочное задаётся через text-<размер>/<интерлиньяж>, а не
            отдельным leading-*. Утилиты размера в Tailwind несут собственный
            line-height (у text-5xl это 1), и адаптивный xl:text-5xl перебивал
            безпрефиксный leading-*: строки шли с интерлиньяжем 1.0 и слипались.
            text-balance выравнивает длину строк при переносе. */}
        <h1
          className={`${PoppinFont.className} text-white text-xl/snug dort:text-2xl/snug sm:text-4xl/snug xl:text-5xl/snug font-bold text-balance drop-shadow-lg`}
        >
          {bannerTitle}
        </h1>
        <p
          className={`${QuicksandFont.className} mt-3 text-white/90 text-sm sm:mt-4 sm:text-base xl:text-lg drop-shadow-md`}
        >
          {bannerSubtitle}
        </p>
        {/*
          Две кнопки вместо одной.
          Раньше с первого экрана можно было уйти только в каталог. Человек,
          который уже понял, что хочет ехать, но хочет обсудить даты и состав
          группы, кликать ему было некуда: форма заявки лежит в самом низу
          страницы, и до неё нужно было догадаться долистать.

          Вторая кнопка ведёт прямо в заявку. Она обведённая, а не залитая:
          главное действие остаётся одно, иначе обе перестают быть главными.

          У залитой рамка тоже есть, только прозрачная. Без неё кнопки выходили
          разной высоты: отступы одинаковые, но рамка обведённой добавляла свою
          толщину сверху и снизу — 48 пикселей против 51.

          На узком экране кнопки встают в столбик, и там ширина по содержимому
          давала рваный край: 253 пикселя против 230. Поэтому до sm обе тянутся
          на всю ширину с ограничением, а в строке снова считаются по тексту.
        */}
        <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:mt-6 sm:flex-row">
          <Link
            href={bannerLink}
            className={`${PoppinFont.className} inline-block w-full max-w-xs rounded-full border-2 border-transparent bg-mainBlue px-6 py-2.5 sm:w-auto sm:max-w-none sm:px-8 sm:py-3 text-white text-sm sm:text-base hover:bg-mainBlue/85 transition-colors`}
          >
            {bannerButton}
          </Link>
          <Link
            href="/booking"
            className={`${PoppinFont.className} inline-block w-full max-w-xs rounded-full border-2 border-white/80 px-6 py-2.5 sm:w-auto sm:max-w-none sm:px-8 sm:py-3 text-white text-sm sm:text-base backdrop-blur-xs transition-colors hover:bg-white/15`}
          >
            {t("ctaPlan")}
          </Link>
        </div>
      </div>
    </div>
  );

  /**
   * Порядок блоков — это порядок разговора с туристом: чем вы занимаетесь,
   * что можно купить, почему вам можно верить, как это устроено, что с визой,
   * что говорят другие, ответы на страхи — и только потом форма.
   *
   * Раньше страница обрывалась на блоге: человек долистывал до конца и
   * оставить заявку мог, только догадавшись уйти в «Контакты».
   */
  return (
    <div>
      {/* Крошки из одного звена выглядят избыточно, но именно их отсутствия
          не хватало Search Console: по главной он писал «URL has no
          enhancements», хотя на страницах туров разметка была. */}
      <BreadcrumbJsonLd
        locale={locale}
        items={[{ name: nav("main"), path: "" }]}
      />
      <MainSwiper
        cards={heroCards}
        heading={heading}
        backgroundImage={bannerImage(banner)}
      />
      <TrustStrip locale={locale} />
      <Explore />
      <PopularCards tours={popularTours} />
      {/* Сразу после каталога: человек увидел несколько цен и хочет понять
          общий порядок сумм, прежде чем открывать туры по одному. */}
      <PriceGuide tours={tours} locale={locale} />
      <WhyChoose />
      <HowToWork />
      {/* Лица команды сразу после «как мы работаем»: кто именно всё это
          делает. Без опубликованных карточек блока нет. */}
      <HomeTeam locale={locale} />
      <VisaTeaser locale={locale} />
      <Testimonials />
      <BlogsCards blogs={blogs} />
      {/* Четыре вопроса без разметки. Полный список с FAQPage — на визовой
          странице: там он по теме, и поиск видит его в одном месте. */}
      <Faq locale={locale} limit={4} />
      <HomeLeadForm />
    </div>
  );
}
