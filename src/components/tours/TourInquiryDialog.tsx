"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IoClose } from "react-icons/io5";
import { PoppinFont } from "@/components/ui/Fonts";
import TourInquiryForm from "@/components/contacts/TourInquiryForm";
import {
  INQUIRY_EVENT,
  formatDepartureDate,
  type InquiryRequest,
} from "@/lib/inquiry";
import { trackEvent } from "@/lib/analytics";

/**
 * Заявка на тур — окном поверх страницы тура.
 *
 * Раньше «Бронировать» уводил на отдельную страницу /booking: человек
 * терял из виду программу и цену, на которые только что смотрел, а чтобы
 * свериться с ними, приходилось возвращаться назад. Так устроено и у
 * stantrips: кнопка «Inquire» открывает форму окном, не уходя с тура.
 *
 * Окно — нативный <dialog>, открытый через showModal(). Он сам держит
 * фокус внутри, закрывается по Esc, делает остальную страницу недоступной
 * для скринридера и рисует затемнение. Свой оверлей пришлось бы учить всему
 * этому вручную.
 *
 * Открывается событием (см. lib/inquiry): кнопки живут в разных частях
 * страницы, а окно одно.
 */
export default function TourInquiryDialog({
  tourId,
  tourTitle,
}: {
  tourId: number;
  tourTitle: string;
}) {
  const t = useTranslations("Booking");
  const tp = useTranslations("TourPerPage");
  const locale = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState("");
  // Форма монтируется при первом открытии: до этого её поля на странице
  // никому не нужны, а в разметке тура были бы лишними.
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<InquiryRequest>).detail;
      setDate(detail?.date ?? "");
      setOpened(true);
      trackEvent("booking_start", {
        tour_id: tourId,
        tour_name: tourTitle,
        placement: detail?.placement ?? "tour",
        departure_date: detail?.date || undefined,
      });
      if (!ref.current?.open) ref.current?.showModal();
    };
    window.addEventListener(INQUIRY_EVENT, onOpen);
    return () => window.removeEventListener(INQUIRY_EVENT, onOpen);
  }, [tourId, tourTitle]);

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="tour-inquiry-title"
      // Щелчок по затемнению закрывает окно: у <dialog> затемнение — его
      // собственная подложка, и событие приходит на сам элемент.
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
      className="m-auto max-h-[92dvh] w-[min(44rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl bg-sandLight p-0 text-ink shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-xs"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-sand bg-sandLight px-5 py-4 sm:px-7">
        <div className="min-w-0">
          <h2
            id="tour-inquiry-title"
            className={`${PoppinFont.className} text-xl font-bold text-tile sm:text-2xl`}
          >
            {t("bookings")}
          </h2>
          <p className="mt-1 truncate text-sm text-inkMuted" title={tourTitle}>
            {tourTitle}
            {date &&
              ` · ${tp("departureDate")}: ${formatDepartureDate(date, locale)}`}
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={t("close")}
          className="shrink-0 rounded-full p-1 text-inkMuted transition-colors hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tileLight"
        >
          <IoClose size={26} />
        </button>
      </div>

      <div className="px-5 py-5 sm:px-7 sm:py-6">
        <p className="mb-5 text-sm text-inkMuted">{t("subtitle")}</p>
        {opened && (
          <TourInquiryForm
            tourTitle={tourTitle}
            departureDate={date}
            idPrefix="inquiry-"
            onSent={close}
            autoFocus
            className="rounded-xl bg-white p-5 ring-1 ring-sand sm:p-6"
          />
        )}
      </div>
    </dialog>
  );
}
