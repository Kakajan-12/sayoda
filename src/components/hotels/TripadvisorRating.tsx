import React from "react";
import { MdStar } from "react-icons/md";

/**
 * Оценка отеля с TripAdvisor: «4,6 из 5 · 215 отзывов».
 *
 * Без значков и фирменных «кружков» TripAdvisor: их оформление — товарный
 * знак, а нам достаточно честной цифры с указанием источника. Число
 * переписывает редактор, поэтому рядом всегда стоит ссылка туда, где его
 * можно проверить, — если она заполнена.
 *
 * Компонент без хуков: годится и для клиентской карточки, и для серверной
 * страницы отеля. Подписи приходят готовыми.
 */
export default function TripadvisorRating({
  rating,
  reviews,
  url,
  locale,
  ratingLabel,
  reviewsLabel,
  linkLabel,
  size = "sm",
}: {
  rating: number;
  reviews: number | null | undefined;
  url?: string | null;
  locale: string;
  /** «{rating} из 5 на TripAdvisor» — с уже подставленным числом. */
  ratingLabel: (formatted: string) => string;
  /** «215 отзывов» — с уже подставленным числом. */
  reviewsLabel: (count: number) => string;
  /** Подпись ссылки на страницу отеля на TripAdvisor. */
  linkLabel?: string;
  size?: "sm" | "lg";
}) {
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rating);

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${size === "lg" ? "text-base" : "text-sm"}`}>
      <span className="inline-flex items-center gap-1 rounded-full bg-tileTint px-2.5 py-0.5 font-semibold text-tile">
        <MdStar aria-hidden className="text-brick" />
        {ratingLabel(formatted)}
      </span>
      {reviews != null && reviews > 0 && (
        <span className="text-inkMuted">{reviewsLabel(reviews)}</span>
      )}
      {url && linkLabel && (
        <a
          href={url}
          target="_blank"
          // nofollow: ссылка ведёт на чужой сайт как источник цифры, а не
          // как рекомендация, которой поисковик должен передать вес.
          rel="noopener noreferrer nofollow"
          className="font-medium text-tileMid underline-offset-2 hover:underline"
        >
          {linkLabel} <span aria-hidden>↗</span>
        </a>
      )}
    </div>
  );
}
