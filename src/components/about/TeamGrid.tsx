"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { IoClose } from "react-icons/io5";
import { HiOutlineUser } from "react-icons/hi";
import { PoppinFont } from "@/components/ui/Fonts";
import { IMAGE_QUALITY } from "@/components/ui/ImageWithSkeleton";
import type { TeamCard } from "@/lib/api/team";

/**
 * Карточки команды с профилем по нажатию.
 *
 * Так устроена страница «Who we are» у stantrips: сетка карточек — фото,
 * имя, должность, — а по нажатию окно с подробностями: языки, стаж,
 * рассказ, контакты. В сетке только то, что считывается с одного взгляда;
 * всё остальное — тому, кто захотел узнать о человеке больше.
 *
 * Окно — нативный <dialog>, как у заявки на тур: фокус внутри, Esc,
 * затемнение и недоступность фона для скринридера — его собственные.
 * Окно одно на всю сетку, меняется только содержимое.
 */
export default function TeamGrid({ members }: { members: TeamCard[] }) {
  const t = useTranslations("Team");
  const ref = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<TeamCard | null>(null);

  const open = (member: TeamCard) => {
    setActive(member);
    if (!ref.current?.open) ref.current?.showModal();
  };
  const close = () => ref.current?.close();

  const bio = (active?.bio ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
        {members.map((member) => (
          <li key={member.id}>
            <button
              type="button"
              onClick={() => open(member)}
              aria-haspopup="dialog"
              className="group flex h-full w-full flex-col items-center rounded-2xl bg-white p-5 text-center ring-1 ring-sand transition hover:-translate-y-0.5 hover:shadow-md hover:ring-tileLight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tileLight motion-reduce:hover:translate-y-0"
            >
              <Avatar member={member} size="md" />
              <span className={`${PoppinFont.className} mt-4 font-semibold text-tile`}>
                {member.name}
              </span>
              {member.role && <span className="mt-1 text-sm text-inkMuted">{member.role}</span>}
              <span className="mt-3 text-sm font-medium text-tileMid group-hover:underline">
                {t("viewProfile")} <span aria-hidden>→</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={ref}
        aria-labelledby="team-profile-name"
        onClick={(event) => {
          if (event.target === ref.current) close();
        }}
        className="m-auto max-h-[90dvh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-xs"
      >
        {active && (
          <div className="p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <Avatar member={active} size="lg" />
              <div className="min-w-0 flex-1 pt-1">
                <h2
                  id="team-profile-name"
                  className={`${PoppinFont.className} text-xl font-bold text-tile sm:text-2xl`}
                >
                  {active.name}
                </h2>
                {active.role && <p className="mt-1 text-inkMuted">{active.role}</p>}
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

            {(active.languages || active.experienceYears !== null) && (
              <dl className="mt-6 grid gap-3 rounded-xl bg-sandLight p-4 text-sm sm:grid-cols-2">
                {active.languages && (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-inkMuted">{t("languages")}</dt>
                    <dd className="mt-0.5 font-medium">{active.languages}</dd>
                  </div>
                )}
                {active.experienceYears !== null && (
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-inkMuted">{t("experience")}</dt>
                    <dd className="mt-0.5 font-medium">
                      {t("years", { count: active.experienceYears })}
                    </dd>
                  </div>
                )}
              </dl>
            )}

            {bio.length > 0 && (
              <div className="mt-5 space-y-3 leading-relaxed">
                {bio.map((paragraph, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            )}

            {(active.email || active.phone) && (
              <ul className="mt-6 space-y-1 border-t border-sand pt-4 text-sm">
                {active.email && (
                  <li>
                    <a href={`mailto:${active.email}`} className="text-tileMid hover:underline">
                      {active.email}
                    </a>
                  </li>
                )}
                {active.phone && (
                  <li>
                    <a href={`tel:${active.phone.replace(/[^\d+]/g, "")}`} className="text-tileMid hover:underline">
                      {active.phone}
                    </a>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}

/** Фото в круге или значок, если фото нет. */
export function Avatar({ member, size }: { member: TeamCard; size: "md" | "lg" }) {
  const box = size === "lg" ? "size-20" : "size-28";
  return (
    <span className={`relative block ${box} shrink-0 overflow-hidden rounded-full bg-tileTint ring-1 ring-sand`}>
      {member.photo ? (
        <Image
          src={member.photo}
          // Имя стоит рядом текстом — в alt оно читалось бы дважды.
          alt=""
          fill
          sizes={size === "lg" ? "80px" : "112px"}
          quality={IMAGE_QUALITY}
          className="object-cover"
        />
      ) : (
        <HiOutlineUser aria-hidden className="absolute inset-0 m-auto size-1/2 text-tileMid" />
      )}
    </span>
  );
}
