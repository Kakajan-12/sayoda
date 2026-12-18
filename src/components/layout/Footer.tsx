import React from "react";
import Image from "next/image";
// Тот же логотип, что в шапке, — почему PNG без полей, а не прежний
// headerIcon.svg, сказано там.
import Logo from "../../../public/logo-sayoda.png";
import { getLocale, getTranslations } from "next-intl/server";
import { SlArrowRight } from "react-icons/sl";
import { Link } from "@/i18n/navigation";
import { BodyFont } from "@/components/ui/Fonts";
import SocialIcons from "./SocialIcons";
import TrackedContactLink from "@/components/contacts/TrackedContactLink";
import { getContacts, telHref } from "@/lib/api/contacts";
import { localizedField } from "@/lib/api/catalog";
import { getSettings } from "@/lib/api/settings";
import { destField, getDestinations } from "@/lib/api/destinations";
import { plainText } from "@/lib/utils";
import { IMAGE_QUALITY } from "@/components/ui/ImageWithSkeleton";

/**
 * Футер — Server Component.
 *
 * Раньше адрес, телефон и почту он подгружал в useEffect, поэтому в серверном
 * HTML отдавались пустые `tel:` и `mailto:` — краулер не видел ни одного
 * способа связи. Теперь те же данные читаются на сервере, а интерактивной
 * части здесь нет: всё, кроме иконок соцсетей, — статическая разметка.
 */

/*
 * Две колонки ссылок разведены по смыслу, а не по остаточному принципу.
 *
 * «Наши услуги» держались на двух пунктах — визе и отелях. Визовый раздел
 * убран (у каждого направления свой), и колонка осталась с одной ссылкой:
 * заголовок во всю ширину ради одной строки под ним. При этом «Туры» —
 * главное, что здесь продают, — лежали в соседних «Полезных ссылках»
 * вперемешку с «О нас» и «Блогом».
 *
 * Теперь слева то, что рассказывает о компании, справа то, что она
 * предлагает. Повторов между колонками нет.
 */
const usefulLinks = ["/about", "/blog", "/contacts"];
const serviceLinks = ["/tours", "/hotels", "/booking"];

const linkClass =
  "footerLink hover:text-brick hover:translate-x-1 transition-all duration-300";

/*
 * Весь футер — одной гарнитурой, основной гарнитурой сайта.
 *
 * Раньше он был набран Poppins с вкраплениями Quicksand. В Poppins нет
 * кириллицы, и на русской версии заголовки колонок и подписи «Адрес:»,
 * «Телефон:», «Почта:» браузер подменял системным шрифтом: рядом стояли
 * три разных шрифта, и футер выглядел сломанным. В Source Sans 3 есть и
 * кириллица, и туркменские буквы — все три языка набраны одинаково.
 */

export default async function Footer() {
  const locale = await getLocale();
  const t = await getTranslations("Footer");
  const useful = t.raw("useful") as string[];
  const services = t.raw("our") as string[];

  const [contacts, destinations, settings] = await Promise.all([
    getContacts(locale),
    getDestinations(),
    getSettings(),
  ]);

  return (
    <div
      className={`w-full py-10 lg:py-16 bg-mainBlue ${BodyFont.className} text-white`}
    >
      <div className="container mx-auto px-4">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 lg:grid-cols-3 md:grid-cols-2 items-start gap-3 sm:gap-10 lg:gap-16">
          <div className="flex flex-col gap-3 text-base">
            <Image
              className="mb-2 h-12 w-auto self-start"
              alt="Sayoda Travel"
              src={Logo}
              sizes="176px"
              quality={IMAGE_QUALITY}
            />

            {/* Абзацы, а не <h5>: это строки контактов, а не заголовки
                разделов, и в оглавлении страницы им делать нечего. */}
            <p>
              <span className="font-semibold">{t("location")}:</span>{" "}
              {contacts.address}
            </p>

            <p>
              <span className="font-semibold">{t("phone")}:</span>{" "}
              <TrackedContactLink
                href={telHref(contacts.phone)}
                event="phone_click"
                className="hover:text-mainLight transition-colors duration-300"
              >
                {contacts.phone}
              </TrackedContactLink>
            </p>

            <p>
              <span className="font-semibold">{t("email")}:</span>{" "}
              <TrackedContactLink
                href={`mailto:${contacts.email}`}
                event="email_click"
                className="break-all hover:text-mainLight transition-colors duration-300"
              >
                {contacts.email}
              </TrackedContactLink>
            </p>

            {/* Реквизиты показываем только когда заказчик заполнил их
                в админке — пустая строка «License:» доверия не добавляет. */}
            {settings.company_legal_name && (
              <p className="text-sm">{settings.company_legal_name}</p>
            )}
            {settings.license_number && (
              <p className="text-sm">
                {t("license")}: {settings.license_number}
              </p>
            )}

            <SocialIcons links={contacts.socials} />

            {/*
              Бейдж партнёра Tourist.com — код с partners.tourist.com/badges.
              Картинка грузится с их сервера: год «партнёр с …» и прочее они
              обновляют сами. Обычный <img>, а не next/image — это внешний
              SVG, оптимизатору с ним делать нечего. Вариант «Featured on»
              выбран потому, что у остальных в тексте обещание скидок для
              держателей Tourist Card, а скидок там у нас нет.
            */}
            <a
              href="https://tourist.com/p/100968?s=website"
              target="_blank"
              rel="noopener"
              className="mt-4 self-start opacity-90 transition-opacity duration-300 hover:opacity-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://badge.tourist.com/badge/100968.svg?variant=featured&theme=dark&lang=en&v=2"
                width={167}
                height={48}
                alt="Sayoda Travel on Tourist.com — verified partner"
                loading="lazy"
                decoding="async"
              />
            </a>
          </div>

          <div className="footerForCenters">
            <h5 className="min-h-8 text-xl font-semibold lg:min-h-14">{t("usefulTitle")}</h5>
            {usefulLinks.map((href, i) => (
              <Link
                className={linkClass}
                href={href}
                key={href}
              >
                <SlArrowRight className="w-3 h-3 text-brick" />
                {useful[i]}
              </Link>
            ))}
          </div>

          <div className="footerForCenters">
            <h5 className="min-h-8 text-xl font-semibold lg:min-h-14">{t("destinationsTitle")}</h5>
            {/* Ведём на страницу страны, а не на отфильтрованный список
                туров: заголовок блока обещает направление, и человек ждёт
                рассказ о стране, а не выборку из каталога. */}
            {destinations.map((dest) => (
              <Link
                className={linkClass}
                href={`/destinations/${dest.slug}`}
                key={dest.slug}
              >
                <SlArrowRight className="w-3 h-3 text-brick" />
                {plainText(destField(dest, "name", locale))}
              </Link>
            ))}
          </div>

          <div className="footerForCenters">
            <h5 className="min-h-8 text-xl font-semibold lg:min-h-14">{t("ourTitle")}</h5>
            {serviceLinks.map((href, i) => (
              <Link
                className={linkClass}
                href={href}
                key={href}
              >
                <SlArrowRight className="w-3 h-3 text-brick" />
                {services[i]}
              </Link>
            ))}
          </div>
        </div>

        {/* Ссылка на политику обязана быть доступна с любой страницы:
            в баннере согласия она есть, но человек может вернуться к
            вопросу позже, когда баннера уже нет. */}
        {/* Нижняя строка — одна: копирайт и политика слева, подпись
            разработчика справа. Раньше политика и «Powered by» стояли
            двумя отдельными строками по разным краям, и низ футера
            выглядел недособранным. На телефоне строка складывается в
            столбик. */}
        <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-5 text-sm text-white/80 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>© {new Date().getFullYear()} Sayoda Travel</span>
            <Link
              className="hover:text-white underline-offset-4 hover:underline"
              href="/privacy"
            >
              {t("privacyLink")}
            </Link>
          </div>

          <a
            href="https://hebent.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-white"
          >
            Powered by
            <Image
              src="/logo.svg"
              alt=""
              width={29}
              height={31}
              className="h-4 w-auto"
            />
            Hebent Tech
          </a>
        </div>
      </div>
    </div>
  );
}
