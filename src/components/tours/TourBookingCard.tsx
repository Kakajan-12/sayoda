"use client";

import React from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { MdOutlineAccessTime } from "react-icons/md";
import { useTranslations } from "next-intl";
import { PoppinFont } from "@/components/ui/Fonts";
import { trackEvent } from "@/lib/analytics";
import InquiryLink from "@/components/tours/InquiryLink";

/**
 * Карточка брони — рядом с главной фотографией тура.
 *
 * Кнопка заявки сначала стояла в самом низу страницы, потом переехала в
 * колонку рядом с программой. Теперь она в первом экране, справа от фото:
 * цена — главный вопрос, ради которого страницу открывают, и до неё не
 * должно быть прокрутки.
 *
 * Высота — по содержимому, а не по соседней фотографии. Растянутая до её
 * высоты карточка оставляла между ценой и кнопками двести пикселей пустоты:
 * кнопка уезжала от цены так далеко, что связь между ними терялась.
 */
export default function TourBookingCard({
  tourId,
  tourTitle,
  price,
  days,
  whatsappHref,
}: {
  tourId: number;
  tourTitle: string;
  price: number;
  days: number | null;
  whatsappHref: string | null;
}) {
  const t = useTranslations("TourPerPage");
  const tb = useTranslations("Booking");
  const tc = useTranslations("Contact");

  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-sand shadow-xs">
      <div className="flex items-end justify-between gap-3 border-b border-sand pb-4">
        {/* Цена 0 — цену ещё не назначили; «0$» читалось бы как «бесплатно». */}
        {Number(price) > 0 ? (
          <span className="leading-tight">
            <span className="block text-sm text-inkMuted">{t("from")}</span>
            <span
              className={`${PoppinFont.className} block text-3xl font-bold text-brick`}
            >
              {price}$
            </span>
            <span className="block text-sm text-inkMuted">{t("perPerson")}</span>
          </span>
        ) : (
          <span
            className={`${PoppinFont.className} text-xl font-bold leading-tight text-brick`}
          >
            {t("priceOnRequest")}
          </span>
        )}

        {days !== null && (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-tileTint px-3 py-1.5 text-sm font-semibold text-tile">
            <MdOutlineAccessTime className="h-4 w-4" aria-hidden />
            {t("days", { count: days })}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {/* Заявка открывается окном поверх тура, а не отдельной страницей:
            программа и цена остаются перед глазами. Событие начала заявки
            для аналитики шлёт само окно, см. TourInquiryDialog. */}
        <InquiryLink
          tourId={tourId}
          tourTitle={tourTitle}
          placement="tour_sidebar"
          className="block w-full rounded-xl bg-brick px-4 py-3.5 text-center text-lg font-semibold text-white transition hover:bg-brickDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tileLight"
        >
          {tb("bookings")}
        </InquiryLink>

        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent("whatsapp_click", {
                placement: "tour_sidebar",
                tour_id: tourId,
              })
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3.5 text-lg font-semibold text-white transition hover:brightness-95"
          >
            <FaWhatsapp className="h-6 w-6" aria-hidden />
            {tc("askOnWhatsapp")}
          </a>
        )}
      </div>
    </div>
  );
}
