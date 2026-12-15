import { BASE_API_URL } from "@/i18n/api";

/**
 * Отели и города.
 *
 * Раньше двенадцать отелей лежали прямо в коде — 318 строк в
 * hotelsFallback.ts, — и заказчик не мог ни добавить отель, ни поправить
 * адрес. Теперь это обычный раздел админки.
 *
 * Город приезжает вместе с отелем: и название на трёх языках для фильтра, и
 * слаг страны, чтобы отобрать отели одного направления. Отдельного запроса
 * за городами странице не нужно.
 */

/** Как часто перепроверяем — как у каталога и стран. */
export const HOTELS_REVALIDATE = 300;

export interface Hotel {
  id: number;
  city_id: number;
  sort_order: number;
  name_tk: string;
  name_en: string;
  name_ru: string;
  address_tk: string;
  address_en: string;
  address_ru: string;
  image: string | null;
  /**
   * Категория отеля, 1–5. null — не указана.
   *
   * Не путать с оценкой посетителей: её у нас нет и не будет, пока не
   * появятся настоящие отзывы. В прежней статике у отелей стояли
   * выдуманные 4.5 и «194 отзыва», и карточка рисовала их как настоящие.
   */
  stars: number | null;
  breakfast: number;
  kids_play_area: number;
  parking: number;
  wifi: number;
  included_breakfast: number;
  included_travel_tax: number;
  book_url: string | null;
  /** Адрес страницы отеля: /hotels/<slug>. Заполнен у всех с миграции 026. */
  slug?: string | null;
  /** Описание для страницы — простой текст, абзацы через пустую строку. */
  description_tk?: string | null;
  description_en?: string | null;
  description_ru?: string | null;
  /**
   * Оценка с TripAdvisor и число отзывов — редактор переписывает их руками,
   * см. миграцию 026. Ссылка ведёт туда, где их можно проверить.
   */
  tripadvisor_url?: string | null;
  tripadvisor_rating?: number | string | null;
  tripadvisor_reviews?: number | null;
  /** Плашка «Безопасное и гигиеничное проживание» — отмечает редактор (миграция 028). */
  safe_stays?: number;
  /** Из связанного города. */
  city_tk: string;
  city_en: string;
  city_ru: string;
  destination_id: number;
  /** Слаг страны, например "turkmenistan". */
  country: string;
}

export async function getHotels(): Promise<Hotel[]> {
  try {
    const res = await fetch(`${BASE_API_URL}/api/hotels`, {
      next: { revalidate: HOTELS_REVALIDATE },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as Hotel[]) : [];
  } catch {
    // Пустой список означает, что раздел не выведется. Для отелей это
    // лучше упавшей страницы: остальной сайт от недоступного API не
    // страдает.
    return [];
  }
}

/** Отель со страницы отеля — с фото для галереи. */
export interface HotelWithGallery extends Hotel {
  gallery: { id: number; image: string; sort_order: number }[];
}

/** Один отель по адресу страницы; null — такого нет или API недоступен. */
export async function getHotelBySlug(slug: string): Promise<HotelWithGallery | null> {
  try {
    const res = await fetch(
      `${BASE_API_URL}/api/hotels/slug/${encodeURIComponent(slug)}`,
      { next: { revalidate: HOTELS_REVALIDATE } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    return { ...(data as Hotel), gallery: Array.isArray(data.gallery) ? data.gallery : [] };
  } catch {
    return null;
  }
}

/**
 * Оценка TripAdvisor числом или null. MySQL отдаёт DECIMAL строкой («4.5»),
 * поэтому приводим здесь, а не в каждом месте показа.
 */
export function tripadvisorRating(hotel: Hotel): number | null {
  const n = Number(hotel.tripadvisor_rating);
  return hotel.tripadvisor_rating != null && Number.isFinite(n) && n >= 1 && n <= 5 ? n : null;
}

/**
 * Описание отеля строго на языке страницы, без отката на английский.
 *
 * У остальных полей откат уместен: название или город на другом языке
 * лучше пустоты. С описанием иначе: русская страница с английским текстом
 * для поиска — повтор английской, а для человека — непереведённая
 * страница. Описания на этом языке нет — страница закрыта от поисковиков,
 * см. страницу отеля.
 */
export function hotelDescription(hotel: Hotel, locale: string): string {
  const record = hotel as unknown as Record<string, string | null | undefined>;
  return String(record[`description_${locale}`] ?? "").trim();
}

/** Значение поля на нужном языке с откатом на английский, затем на туркменский. */
export function getLocalizedHotelField(
  hotel: Hotel,
  locale: string,
  field: "name" | "city" | "address",
) {
  const record = hotel as unknown as Record<string, string | null>;
  return String(
    record[`${field}_${locale}`] ||
      record[`${field}_en`] ||
      record[`${field}_tk`] ||
      "",
  ).trim();
}

/**
 * Города, по которым есть отели, в порядке их появления в списке.
 *
 * Считаются по самим отелям, а не отдельным запросом: город без единого
 * отеля в фильтре не нужен — по нему всё равно нечего показать.
 *
 * Ключ — id города, а не название: названия переводятся, а фильтр должен
 * переживать смену языка и не разъезжаться на «Ashgabat» и «Aşgabat».
 */
export function hotelCities(hotels: Hotel[], locale: string) {
  const seen = new Map<number, string>();
  for (const hotel of hotels) {
    if (!seen.has(hotel.city_id)) {
      seen.set(hotel.city_id, getLocalizedHotelField(hotel, locale, "city"));
    }
  }
  return Array.from(seen, ([id, label]) => ({ id, label }));
}
