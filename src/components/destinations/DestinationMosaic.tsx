import React from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { IMAGE_QUALITY } from "@/components/ui/ImageWithSkeleton";

export interface MosaicPhoto {
  href: string;
  src: string;
  /** Название места: подпись к фото и имя ссылки. */
  title: string;
}

/** Столбец мозаики: одно высокое фото или два друг над другом. */
type Column = MosaicPhoto[];

/**
 * Чередование столбцов. Подобрано на глаз так, чтобы высокие и двойные
 * столбцы не шли подряд по два: ровный ряд из одинаковых клеток читается
 * как таблица, а не как коллаж.
 */
const PATTERN: Array<1 | 2> = [1, 2, 2, 2, 1, 2, 1, 2, 2, 1];

/** Раскладывает фото по столбцам; последнему двойному не хватит пары — он станет высоким. */
function toColumns(photos: MosaicPhoto[]): Column[] {
  const columns: Column[] = [];
  let i = 0;
  for (const size of PATTERN) {
    if (i >= photos.length) break;
    const take = Math.min(size, photos.length - i);
    columns.push(photos.slice(i, i + take));
    i += take;
  }
  return columns;
}

/** Сколько столбцов встаёт слева от заголовка, остальные — справа. */
const LEFT = 3;

/**
 * Шапка-мозаика страны.
 *
 * Так устроена шапка страны у stantrips: вместо одного снимка — коллаж из
 * мест, и каждое фото ведёт на рассказ о нём. Одна фотография говорит
 * «вот страна»; коллаж показывает, что в ней есть, и сразу даёт пойти
 * посмотреть.
 *
 * Фото — из статей страны, тех же, что на вкладке «Достопримечательности».
 * Отдельного раздела под коллаж в админке нет и не нужно: новая статья о
 * месте сама попадает и сюда.
 *
 * Заголовок страны стоит отдельной плиткой на сплошном фоне, а не поверх
 * фотографий. На коллаже под надписью всегда окажется что-нибудь пёстрое,
 * и никакое затемнение не сделает её читаемой на всех снимках сразу.
 *
 * На телефоне коллаж не помещается: там сверху заголовок, под ним лента
 * фото, которую листают вбок. Лента — отдельная копия ссылок, а не тот же
 * коллаж: на широком экране она скрыта целиком (display: none), её фото
 * не грузятся и скринридером не читаются, так что повтора никто не видит.
 *
 * Снизу полоса фирменного цвета: на неё заезжает панель вкладок страны
 * (у неё отрицательный отступ, см. DestinationTabs). Без полосы панель
 * закрывала бы нижние подписи фотографий.
 */
export default function DestinationMosaic({
  photos,
  heading,
}: {
  photos: MosaicPhoto[];
  /** Плитка с названием страны — заголовок и подпись, их задаёт шапка. */
  heading: React.ReactNode;
}) {
  const columns = toColumns(photos);
  const left = columns.slice(0, LEFT);
  const right = columns.slice(LEFT);

  const renderColumn = (column: Column, index: number, hideBelowXl: boolean) => (
    <div
      key={index}
      // Справа столбцов больше, чем помещается на экране 1024: лишние
      // показываем только с xl, иначе каждое фото сжалось бы в полоску.
      className={`${hideBelowXl ? "hidden xl:flex" : "flex"} min-w-0 flex-1 flex-col gap-1`}
    >
      {column.map((photo, row) => (
        <Tile
          key={photo.href}
          photo={photo}
          sizes="(min-width: 1280px) 12vw, 16vw"
          // Коллаж — первый экран страны: верхние снимки грузим сразу.
          priority={row === 0 && index < LEFT}
        />
      ))}
    </div>
  );

  return (
    <section className="w-full bg-mainBlue pb-16 md:pb-20">
      <div className="flex gap-1 p-1 md:h-[440px] xl:h-[480px]">
        <div className="hidden min-w-0 flex-[3] gap-1 md:flex">
          {left.map((column, i) => renderColumn(column, i, false))}
        </div>

        <div className="flex w-full flex-col justify-center px-5 py-10 md:w-auto md:min-w-[17rem] md:flex-[1.6] md:px-6 md:py-0 xl:px-8">
          {heading}
        </div>

        <div className="hidden min-w-0 flex-[4] gap-1 md:flex">
          {right.map((column, i) => renderColumn(column, LEFT + i, i >= 3))}
        </div>
      </div>

      {/* Лента для телефона: те же места, листаются вбок. */}
      <ul className="flex snap-x snap-mandatory gap-1 overflow-x-auto px-1 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
        {photos.map((photo) => (
          <li key={photo.href} className="h-56 w-[45vw] max-w-[14rem] shrink-0 snap-start">
            <Tile photo={photo} sizes="45vw" alwaysCaption />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tile({
  photo,
  sizes,
  priority = false,
  alwaysCaption = false,
}: {
  photo: MosaicPhoto;
  sizes: string;
  priority?: boolean;
  /** На телефоне наведения нет — подпись видна всегда. */
  alwaysCaption?: boolean;
}) {
  return (
    <Link
      href={photo.href}
      className="group relative block h-full min-h-0 flex-1 overflow-hidden bg-tileDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
    >
      <Image
        src={photo.src}
        // Название места — в подписи ниже, она и даёт ссылке имя. В alt
        // оно же заставило бы скринридер читать его дважды подряд.
        alt=""
        fill
        sizes={sizes}
        quality={IMAGE_QUALITY}
        priority={priority}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      {/*
        Подпись проявляется при наведении и при фокусе с клавиатуры: на
        десятке фото постоянные подписи превратили бы коллаж в стену
        текста. Для скринридера подпись есть всегда: прозрачность её из
        дерева доступности не убирает.
      */}
      <span
        className={`pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-3 pb-2 pt-8 text-sm font-semibold leading-snug text-white transition-opacity duration-300 ${
          alwaysCaption
            ? ""
            : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
        }`}
      >
        {photo.title}
      </span>
    </Link>
  );
}
