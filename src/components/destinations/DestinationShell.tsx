import { notFound } from "next/navigation";
import { destField, destImage, getDestinationBySlug } from "@/lib/api/destinations";
import { PoppinFont } from "@/components/ui/Fonts";
import DestinationTabs from "@/components/destinations/DestinationTabs";
import HeroHeading from "@/components/destinations/HeroHeading";
import { CONTENT_ANCHOR } from "@/components/destinations/useTabScroll";
import DestinationMosaic, {
  type MosaicPhoto,
} from "@/components/destinations/DestinationMosaic";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { getBlogs, localizedField, mediaUrl } from "@/lib/api/catalog";
import { plainText } from "@/lib/utils";

/**
 * С какого числа фото страна получает коллаж вместо одного снимка.
 * Меньше — коллаж выходит из двух-трёх столбцов и смотрится недоделанным.
 */
const MOSAIC_MIN = 6;

/**
 * Категории блога, статьи которых рассказывают не о месте, а о теме:
 * 4 — «Еда», 5 — «Традиции». У стран без велаятов их снимки (блюдо в
 * тарелке, узор вышивки) в коллаж не берём — иначе свежие статьи о кухне
 * вытесняют из шапки страны все её виды.
 */
const TOPICAL_CATEGORIES = new Set([4, 5]);

/**
 * Обложка и вкладки направления.
 *
 * Вынесено из макета сегмента [country], потому что визовая страница
 * Туркменистана переехала на верхний уровень — /turkmenistan-visa, — а
 * вкладки и шапку ей терять нельзя: по самому частотному запросу человек
 * попадает именно сюда, и отсюда должен быть виден путь к турам.
 */
export default async function DestinationShell({
  locale,
  country,
  children,
}: {
  locale: string;
  country: string;
  children: React.ReactNode;
}) {
  const destination = await getDestinationBySlug(country);
  if (!destination) notFound();

  const name = destField(destination, "name", locale);

  /*
   * Фото для коллажа — из статей страны о местах. Статья без картинки или
   * без адреса в коллаж не попадает: плитка вела бы в никуда.
   *
   * Если статей, привязанных к велаяту, хватает на коллаж, берём только их:
   * статьи о кухне, ремёслах и музыке велаята не имеют, и их снимки (блюда,
   * узор вышивки, инструмент на столе) в шапке страны не показывают места.
   * У стран без велаятов берём статьи без тематической категории, а если
   * их не хватает на коллаж — все.
   */
  const withPhoto = (await getBlogs(destination.id)).filter(
    (blog) => blog.image && blog.slug,
  );
  const placed = withPhoto.filter((blog) => blog.region_id);
  const notTopical = withPhoto.filter(
    (blog) => !blog.blog_cat_id || !TOPICAL_CATEGORIES.has(blog.blog_cat_id),
  );
  const pool =
    placed.length >= MOSAIC_MIN
      ? placed
      : notTopical.length >= MOSAIC_MIN
        ? notTopical
        : withPhoto;
  const photos: MosaicPhoto[] = pool
    .slice(0, 12)
    .map((blog) => ({
      href: `/blog/${blog.slug}`,
      src: mediaUrl(blog.image),
      title: plainText(localizedField(blog, "title", locale)),
    }));
  const useMosaic = photos.length >= MOSAIC_MIN;
  const td = await getTranslations({ locale, namespace: "Destinations" });

  const heroTitle = destField(destination, "hero_title", locale);

  return (
    <div>
      {useMosaic ? (
        <DestinationMosaic
          photos={photos}
          heading={
            <>
              <HeroHeading
                slug={destination.slug}
                html={heroTitle}
                className={`${PoppinFont.className} text-3xl/snug font-bold text-balance text-white md:text-3xl/snug xl:text-4xl/snug`}
              />
              <p className="mt-3 font-medium tracking-wide text-mainLight">
                {name} · Sayoda Travel
              </p>
              <Link
                href={`/destinations/${destination.slug}/sights`}
                className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-white/40 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-mainBlue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {td("allSights")} <span aria-hidden>→</span>
              </Link>
            </>
          }
        />
      ) : (
      <section className="relative w-full h-[320px] md:h-[600px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={destImage(destination.hero_image)}
          alt={name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/40 to-black/20" />
        <div className="absolute inset-0 container mx-auto px-5 sm:px-10 flex flex-col justify-center">
          {/* Заголовком первого уровня надпись бывает только на обзоре
              страны — на вкладках его даёт их собственное содержимое,
              см. HeroHeading. */}
          <HeroHeading
            slug={destination.slug}
            html={heroTitle}
            className={`${PoppinFont.className} text-3xl/snug sm:text-5xl/snug xl:text-6xl/snug font-bold text-white drop-shadow-lg`}
          />
          <p className="mt-3 text-mainLight font-medium tracking-wide">
            {name} · Sayoda Travel
          </p>
        </div>
      </section>
      )}

      {/* TABS + CONTENT */}
      <div className="container mx-auto px-4 py-8 md:py-10">
        {/*
          Панель вкладок липкая — она сама держит свою обёртку и отступы, см.
          DestinationTabs. От неё отсчитывается всё, что ниже: боковые меню
          встают на 172 (104 панели + 60 её высоты + 8 просвета), по этой же
          линии считается подсветка разделов и якоря.
        */}
        <DestinationTabs slug={destination.slug} />

        {/*
          Якорь на случай, когда прокрутку обрезал браузер, см. useTabScroll.
          Он стоит здесь, а не на самой панели: у прилипшего элемента
          scrollIntoView считает, что он уже на месте, и не двигает страницу.
        */}
        <main id={CONTENT_ANCHOR} className="min-w-0 scroll-mt-[180px]">
          {children}
        </main>
      </div>
    </div>
  );
}
