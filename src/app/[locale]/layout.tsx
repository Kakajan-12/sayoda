import type { Metadata } from "next";
import { localeInfo } from "@/i18n/locales";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import FooterImage from "@/components/layout/FooterImage";
import Providers from "@/store/Provider";
import BodyWrapper from "@/store/BodyProvider";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { SITE_NAME, SITE_URL, alternatesFor } from "@/lib/site";
import OrganizationJsonLd from "@/components/seo/OrganizationJsonLd";
import Analytics from "@/components/seo/Analytics";
import ConsentDefaults from "@/components/seo/ConsentDefaults";
import ConsentBanner from "@/components/layout/ConsentBanner";
import ViewTracker from "@/components/seo/ViewTracker";
import ScrollToTop from "@/components/layout/ScrollToTop";
import WhatsAppButton from "@/components/contacts/WhatsAppButton";
import LiveChat from "@/components/contacts/LiveChat";
import { getContacts, whatsappHref } from "@/lib/api/contacts";
import { getSettings } from "@/lib/api/settings";
import { destField, getDestinations } from "@/lib/api/destinations";
import { plainText } from "@/lib/utils";
import { normalizeTawkId } from "@/lib/tawk";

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

  return {
    metadataBase: new URL(SITE_URL),
    // Дочерние маршруты задают только свой title — суффикс подставляется здесь.
    title: {
      default: t("home.title"),
      template: `%s | ${SITE_NAME}`,
    },
    description: t("home.description"),
    alternates: alternatesFor(locale),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: localeInfo(locale).og,
      url: alternatesFor(locale).canonical,
      title: t("home.title"),
      description: t("home.description"),
    },
    twitter: {
      card: "summary_large_image",
      title: t("home.title"),
      description: t("home.description"),
    },
    icons: {
      icon: [
        { url: "/favicon.ico" },
        { url: "/icon.png", type: "image/svg+xml" },
      ],
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
}>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  /*
   * Без этой строки весь сайт рендерился заново на каждый запрос.
   *
   * next-intl в серверных компонентах выясняет язык из заголовка, который
   * проставляет middleware, а чтение заголовков переводит страницу в
   * динамический рендер — и уже неважно, что в ней стоит revalidate. Так и
   * было: боевой сайт отдавал Cache-Control: no-store и X-Vercel-Cache: MISS
   * на каждой странице, то есть каждый посетитель запускал полный рендер и
   * свежие запросы к API на сервере.
   *
   * setRequestLocale кладёт язык в кэш запроса заранее, и до заголовков дело
   * не доходит. Библиотека сама указывает на этот приём в тексте ошибки
   * DYNAMIC_SERVER_USAGE.
   *
   * Вызов нужен в каждом макете и на каждой странице, которые должны
   * отдаваться из кэша: кэш живёт в пределах одного запроса, и родительский
   * вызов дочерним не засчитывается.
   */
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "Contact" });
  const [contacts, settings, destinations] = await Promise.all([
    getContacts(locale),
    getSettings(),
    getDestinations(),
  ]);

  /*
   * Страны для выпадающего списка в шапке.
   *
   * Готовим здесь, а не в самой шапке: она клиентская, и запрос из
   * браузера означал бы, что пяти ссылок на страницы стран нет в HTML
   * ни одной страницы сайта. Заодно в шапку уходит только нужное —
   * адрес и название, а не вся страна с разделами и картинками.
   */
  const countries = destinations
    .map((destination) => ({
      slug: destination.slug,
      name: plainText(destField(destination, "name", locale)),
    }))
    .filter((country) => country.slug && country.name);
  const whatsapp = whatsappHref(
    contacts,
    t("whatsappPrefill"),
    settings.whatsapp,
  );

  return (
    <html lang={localeInfo(locale).intl}>
      <Providers>
        <NextIntlClientProvider>
          <BodyWrapper>
            <OrganizationJsonLd locale={locale} />
            {/* Строго до Analytics: значения по умолчанию должны быть
                выставлены раньше, чем загрузится gtag.js, иначе Google
                успеет поставить куки до того, как узнает про отказ. */}
            <ConsentDefaults />
            <Analytics ga4Id={settings.ga4_id} />
            {/* Свой счётчик посещаемости — цифры для дашборда админки.
                Работает независимо от GA4: тот включается, только когда в
                настройках заполнен идентификатор. */}
            <ViewTracker />
            <ScrollToTop />
            <Header countries={countries} />
            {children}

            <FooterImage />
            <Footer />
            {whatsapp && (
              /* hasChat решает, в каком углу висеть кнопке: справа она
                 занимает место чата, слева уступает ему. */
              <WhatsAppButton
                href={whatsapp}
                label={t("whatsappLabel")}
                hasChat={normalizeTawkId(settings.tawk_id) !== null}
              />
            )}
            <LiveChat tawkId={settings.tawk_id} />
            <ConsentBanner />
          </BodyWrapper>
        </NextIntlClientProvider>
      </Providers>
    </html>
  );
}
