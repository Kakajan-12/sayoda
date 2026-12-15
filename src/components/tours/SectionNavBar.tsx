"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

type NavLink = { href: string; label: string };

/** Просвет между панелью и началом раздела после перехода по ссылке. */
const GAP = 12;

/**
 * Панель разделов тура: прилипает под шапкой и подсвечивает раздел,
 * который сейчас на экране.
 *
 * Почему не position: sticky. Панель стоит в левой колонке героя, а
 * разделы «Что включено», «Даты», «Галерея», «Карта» идут уже ниже героя,
 * на всю ширину. Липкий элемент не выходит за своего родителя, поэтому
 * отлипал бы ровно там, где он нужнее всего, — посередине страницы. А
 * поднять панель на уровень страницы нельзя: тогда она во всю ширину и
 * наезжает на липкую карточку брони справа.
 *
 * Поэтому панель в потоке остаётся где была, а когда она уходит под шапку,
 * появляется её закреплённая копия той же ширины и на той же позиции по
 * горизонтали — то есть над левой колонкой, не задевая карточку. Пропадает
 * копия, когда кончился последний раздел из списка: ниже идут похожие
 * туры, к которым панель отношения не имеет.
 *
 * Высоту шапки читаем у неё самой при каждой прокрутке: полоса контактов
 * над меню схлопывается, и шапка меняет высоту на ходу.
 */
export default function SectionNavBar({
  links,
  label,
}: {
  links: NavLink[];
  label: string;
}) {
  const placeholderRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [fixed, setFixed] = useState(false);
  const [box, setBox] = useState({ left: 0, width: 0, top: 0 });
  const [active, setActive] = useState<string | null>(null);

  const headerBottom = () =>
    document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;

  const update = useCallback(() => {
    const holder = placeholderRef.current;
    if (!holder) return;

    const top = headerBottom();
    const rect = holder.getBoundingClientRect();
    const barHeight = barRef.current?.offsetHeight ?? rect.height;

    // Последний раздел, до которого панель имеет смысл.
    const last = document.querySelector(links[links.length - 1]?.href ?? "");
    const lastBottom = last?.getBoundingClientRect().bottom ?? -Infinity;

    const shouldFix = rect.top < top && lastBottom > top + barHeight;
    setFixed(shouldFix);

    /*
     * Ширина. Пока справа видна липкая карточка брони, панель повторяет
     * левую колонку и карточку не задевает. Ниже героя карточки уже нет —
     * там разделы идут во всю ширину, и узкая панель выглядела бы
     * обрубленной: справа от неё просвечивал бы фон раздела. Тогда панель
     * занимает всю ширину контейнера.
     */
    const column = document.querySelector("[data-booking-column]");
    const cardVisible =
      column !== null &&
      column.getBoundingClientRect().bottom > top + barHeight &&
      getComputedStyle(column).display !== "none" &&
      // На узком экране карточка стоит в потоке над текстом, а не сбоку.
      window.matchMedia("(min-width: 1024px)").matches;

    const container = holder.closest(".container");
    if (!cardVisible && container) {
      const box = container.getBoundingClientRect();
      const style = getComputedStyle(container);
      const padLeft = parseFloat(style.paddingLeft) || 0;
      const padRight = parseFloat(style.paddingRight) || 0;
      setBox({
        left: box.left + padLeft,
        width: box.width - padLeft - padRight,
        top,
      });
    } else {
      setBox({ left: rect.left, width: rect.width, top });
    }

    /*
     * Подсвечен последний раздел, чей верх поднялся выше линии чтения —
     * трети экрана под панелью. Линия по самому краю панели не годится:
     * раздел, заголовок которого виден прямо под ней, ещё не считался бы
     * начатым, и подсветка отставала бы от того, что человек читает. А
     * последний раздел на короткой странице до края не доезжает вовсе —
     * страница кончается раньше.
     */
    const line =
      top + barHeight + Math.min(window.innerHeight * 0.3, 240);
    let current: string | null = null;
    for (const link of links) {
      const section = document.querySelector(link.href);
      if (section && section.getBoundingClientRect().top <= line) {
        current = link.href;
      }
    }
    setActive(current);
  }, [links]);

  useEffect(() => {
    let frame = 0;
    // Не чаще кадра: прокрутка шлёт события десятками за кадр.
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [update]);

  /*
   * Переход по ссылке считаем сами. scroll-margin у разделов рассчитан на
   * одну шапку и не знает про панель: раздел вставал бы под неё, и его
   * заголовок оказывался закрыт.
   */
  const go = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const section = document.querySelector(href);
    if (!section) return;
    event.preventDefault();

    const barHeight =
      barRef.current?.offsetHeight ??
      placeholderRef.current?.offsetHeight ??
      0;
    const y =
      window.scrollY +
      section.getBoundingClientRect().top -
      headerBottom() -
      barHeight -
      GAP;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    // Адрес обновляем, но без прыжка: ссылку на раздел можно отправить.
    history.replaceState(null, "", href);
  };

  const list = (
    <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {links.map((link) => {
        const on = active === link.href;
        return (
          <li key={link.href} className="shrink-0">
            <a
              href={link.href}
              onClick={(event) => go(event, link.href)}
              aria-current={on ? "location" : undefined}
              className={`block whitespace-nowrap border-b-2 px-4 py-3 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tileLight ${
                on
                  ? "border-brick text-tile"
                  : "border-transparent text-inkMuted hover:border-brick hover:text-tile"
              }`}
            >
              {link.label}
            </a>
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav aria-label={label} className="mt-8">
      {/* Место в потоке держим всегда: иначе в момент прилипания текст
          ниже подпрыгивал бы на высоту панели. */}
      <div ref={placeholderRef} className="border-b border-sand pb-px">
        <div className={fixed ? "invisible" : undefined}>{list}</div>
      </div>

      {fixed && (
        <div
          ref={barRef}
          // z-30 — под шапкой (z-40), над содержимым страницы.
          className="fixed z-30 border-b border-sand bg-white/95 shadow-sm backdrop-blur-xs"
          style={{ top: box.top, left: box.left, width: box.width }}
        >
          {list}
        </div>
      )}
    </nav>
  );
}
