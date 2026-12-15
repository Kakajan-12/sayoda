"use client";

import React from "react";
import { Link } from "@/i18n/navigation";
import { bookingHref, openInquiry } from "@/lib/inquiry";

/**
 * Кнопка «Бронировать», открывающая окно заявки.
 *
 * По разметке это ссылка на страницу /booking, а не кнопка. Пока скрипты
 * страницы не загрузились — или не загрузятся вовсе, — она ведёт туда, и
 * заявку всё равно можно отправить. Когда скрипты работают, переход
 * отменяется и вместо него открывается окно поверх тура.
 *
 * Клик с Ctrl или средней кнопкой не перехватываем: так открывают ссылку в
 * новой вкладке, и человек именно этого и хотел.
 */
export default function InquiryLink({
  tourId,
  tourTitle,
  date,
  placement,
  className,
  children,
}: {
  tourId: number;
  tourTitle: string;
  date?: string;
  placement: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={bookingHref(tourId, tourTitle, date)}
      onClick={(event) => {
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        openInquiry({ date, placement });
      }}
      // Ссылка ведёт себя как кнопка: скринридер должен знать, что по ней
      // откроется окно, а не новая страница.
      aria-haspopup="dialog"
      className={className}
    >
      {children}
    </Link>
  );
}
