/**
 * Окно запроса по туру открывается событием, а не общим состоянием.
 *
 * Кнопок, которые его открывают, несколько, и живут они в разных местах
 * страницы: карточка брони у фотографии, строки расписания ниже, на всю
 * ширину. Расписание собирается на сервере, карточка — в браузере, и
 * общего родителя, через которого можно было бы передать состояние, у
 * них нет. Событие на window такого родителя не требует: кнопка его
 * шлёт, окно — одно на страницу — слушает.
 */
export const INQUIRY_EVENT = "sayoda:tour-inquiry";

export interface InquiryRequest {
  /** Дата выезда «ГГГГ-ММ-ДД», если человек выбрал её в расписании. */
  date?: string;
  /** Откуда открыли — для аналитики: карточка у фото или расписание. */
  placement: string;
}

export function openInquiry(request: InquiryRequest) {
  window.dispatchEvent(new CustomEvent(INQUIRY_EVENT, { detail: request }));
}

/** Адрес страницы заявки — запасной путь, когда окно открыть нельзя. */
export function bookingHref(tourId: number, tourTitle: string, date?: string) {
  const search = new URLSearchParams({
    tourId: String(tourId),
    tourTitle,
  });
  if (date) search.set("date", date);
  return `/booking?${search.toString()}`;
}

/**
 * Дата выезда словами: «2 апреля 2027 г.» вместо «2027-04-02».
 *
 * Считаем в UTC: дата пришла без времени, и в местном поясе к западу от
 * Гринвича «2 апреля» превратилось бы в «1 апреля».
 */
export function formatDepartureDate(iso: string, locale: string) {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return iso;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
