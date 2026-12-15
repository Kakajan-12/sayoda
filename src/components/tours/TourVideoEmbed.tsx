"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { FaYoutube } from "react-icons/fa";
import { CONSENT_EVENT, readConsent } from "@/lib/consent";

/**
 * Проигрыватель YouTube, который грузится только с согласия.
 *
 * Устроен так же, как карта маршрута (TourMapEmbed): пока посетитель не
 * разрешил сторонние сервисы, вместо проигрывателя заглушка с кнопкой.
 * Проигрыватель YouTube ставит свои куки и сообщает Google о визите ещё до
 * нажатия «play» — без согласия так нельзя, и страница при этом не должна
 * тянуть полмегабайта скриптов ради ролика, который могут и не открыть.
 *
 * Домен youtube-nocookie.com — вариант проигрывателя, который не ставит
 * куки до начала просмотра. Согласия он не отменяет, но после нажатия
 * собирает меньше.
 *
 * Превью ролика на заглушке не показываем: картинка грузится с серверов
 * Google — то есть это тот же запрос, ради которого и нужна заглушка.
 */
export default function TourVideoEmbed({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  const t = useTranslations("TourPerPage");
  const [allowed, setAllowed] = useState(false);
  const [askedToShow, setAskedToShow] = useState(false);

  useEffect(() => {
    setAllowed(readConsent() === "granted");

    const onChange = (e: Event) =>
      setAllowed((e as CustomEvent).detail === "granted");
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  if (allowed || askedToShow) {
    return (
      <iframe
        // После нажатия кнопки ролик сразу играет — второй клик по
        // проигрывателю был бы лишним. При согласии, данном заранее,
        // автозапуска нет: человек ещё ничего не нажимал.
        src={`https://www.youtube-nocookie.com/embed/${videoId}${askedToShow ? "?autoplay=1" : ""}`}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full border-0"
      />
    );
  }

  return (
    <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-sandLight px-6 text-center">
      <FaYoutube className="size-12 text-brick" aria-hidden />
      <button
        type="button"
        onClick={() => setAskedToShow(true)}
        className="rounded-lg bg-brick px-5 py-2.5 font-semibold text-white transition hover:bg-brickDark"
      >
        {t("showVideo")}
      </button>
      <span className="text-xs text-inkMuted">{t("showVideoNote")}</span>
    </div>
  );
}
