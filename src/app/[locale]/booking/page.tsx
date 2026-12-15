"use client";

import React, { Suspense } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { PoppinFont } from "@/components/ui/Fonts";
import TourInquiryForm from "@/components/contacts/TourInquiryForm";
import { formatDepartureDate } from "@/lib/inquiry";

/**
 * Заявка на тур.
 *
 * Форма была сплошным полотном из одиннадцати полей без подписей: только
 * placeholder внутри, который исчезал, стоило начать печатать. Выглядели
 * все одинаково, поэтому читалась она как одиннадцать обязательных
 * вопросов.
 *
 * Для сравнения: у advantour, на который равняется заказчик, в форме
 * заявки пять полей, из них обязательны имя, фамилия, почта и сообщение.
 *
 * Здесь поля разделены на два блока — как с вами связаться и о поездке, —
 * у каждого своя подпись, обязательные помечены звёздочкой, необязательные
 * названы необязательными. Сам тур не поле ввода, а карточка сверху: его
 * всё равно нельзя было менять.
 *
 * Два поля убраны совсем:
 *
 * «Mr./Mrs.» никогда не показывалось — оно жило только в этом объекте и
 * уходило на сервер вечным «Mr.», подставляя в письмо обращение, которого
 * человек не выбирал.
 *
 * Гражданство было списком на 250 стран — самым тяжёлым, что есть на
 * странице, — и при этом необязательным. Для приглашения оно нужно, но
 * не в момент первого письма: оператор всё равно отвечает лично и
 * спрашивает паспортные данные. Оба столбца в базе остались, старые
 * заявки их сохранили, в админке они выводятся по условию.
 */

/*
 * Сама форма — в TourInquiryForm: та же форма открывается окном на
 * странице тура. Здесь остаются заголовок, карточка выбранного тура и
 * разбор адреса.
 */
const BookingPage = () => {
  const t = useTranslations("Booking");
  const tp = useTranslations("TourPerPage");
  const locale = useLocale();
  const searchParams = useSearchParams();

  const tourTitle = searchParams.get("tourTitle") || "";
  // Дата приходит из расписания тура. Что-то иное в адресе — не дата,
  // и в поле её не подставляем.
  const rawDate = searchParams.get("date") || "";
  const initialDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";

  return (
    <div className="bg-sandLight">
      <div className="container mx-auto max-w-4xl px-4 py-10 md:py-16">
        <h1
          className={`${PoppinFont.className} text-2xl font-bold text-balance text-tile sm:text-3xl lg:text-4xl`}
        >
          {t("title")}
        </h1>
        <p className="mt-3 text-inkMuted">{t("subtitle")}</p>

        {/* Выбранный тур — карточка, а не поле ввода: менять его в форме
            всё равно было нельзя, а поле только занимало место наравне
            с теми, что нужно заполнять. */}
        {tourTitle && (
          <div className="mt-6 rounded-xl bg-tileTint px-5 py-4">
            <p className="text-xs uppercase tracking-wide text-tile/70">
              {t("yourTour")}
            </p>
            <p className={`${PoppinFont.className} mt-1 font-semibold text-tile`}>
              {tourTitle}
            </p>
            {initialDate && (
              <p className="mt-1 text-sm text-tile/80">
                {tp("departureDate")}: {formatDepartureDate(initialDate, locale)}
              </p>
            )}
          </div>
        )}

        <TourInquiryForm
          tourTitle={tourTitle}
          departureDate={initialDate}
          className="mt-6 rounded-xl bg-white p-5 shadow-xs ring-1 ring-sand sm:p-8"
        />
      </div>
    </div>
  );
};

function BookingFallback() {
  const t = useTranslations("Booking");

  return (
    <div className="bg-sandLight">
      <div className="container mx-auto max-w-4xl px-4 py-10 md:py-16">
        <h1
          className={`${PoppinFont.className} text-2xl font-bold text-balance text-tile sm:text-3xl lg:text-4xl`}
        >
          {t("title")}
        </h1>
        <p className="mt-3 text-inkMuted">{t("subtitle")}</p>
      </div>
    </div>
  );
}

/**
 * Граница Suspense обязательна из-за useSearchParams: этот хук откладывает
 * отрисовку до момента, когда известен адрес, и без границы страница не
 * поддаётся предрендеру — сборка падает с missing-suspense-with-csr-bailout.
 *
 * Раньше это не всплывало, потому что весь сайт рендерился динамически и
 * предрендера просто не было. Как только вернулось статическое построение,
 * ограничение проявилось.
 */
export default function Page() {
  return (
    <Suspense fallback={<BookingFallback />}>
      <BookingPage />
    </Suspense>
  );
}
