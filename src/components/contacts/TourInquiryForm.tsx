"use client";

import React, { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import BotTrap from "@/components/contacts/BotTrap";
import DateField from "@/components/contacts/DateField";
import { PoppinFont } from "@/components/ui/Fonts";
import {
  Field,
  Section,
  dateClass,
  inputClass,
  textareaClass,
} from "@/components/contacts/BookingFields";
import { BASE_API_URL } from "@/i18n/api";
import SubmitStatusModal, {
  type SubmitStatus,
} from "@/components/ui/SubmitStatusModal";
import { trackEvent } from "@/lib/analytics";

const EMPTY_FORM = {
  // Поле-ловушка для ботов, см. BotTrap. Человек его не видит.
  contact_ref: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  tour: "",
  travelers: "",
  departureDate: "",
  message: "",
};

/**
 * Форма заявки на тур.
 *
 * Одна и та же форма стоит в двух местах: на отдельной странице /booking и
 * во всплывающем окне на странице тура. Раньше она жила только на
 * странице, и кнопка «Бронировать» уводила человека с тура — прочь от
 * программы и цены, на которые он только что смотрел. Чтобы два места не
 * разъехались по полям и проверкам, форма вынесена сюда целиком: с
 * отправкой, ловушкой для ботов и окном результата.
 *
 * Тур и дату задаёт тот, кто форму показывает: страница — из адреса, окно
 * — из кнопки, которой его открыли.
 */
export default function TourInquiryForm({
  tourTitle,
  departureDate = "",
  idPrefix = "",
  onSent,
  autoFocus = false,
  className = "",
}: {
  tourTitle: string;
  /** Дата «ГГГГ-ММ-ДД» из расписания; пусто — человек выберет сам. */
  departureDate?: string;
  /**
   * Приставка к id полей. Подписи привязаны к полям по id, и на одной
   * странице двух полей с одинаковым id быть не должно.
   */
  idPrefix?: string;
  /** Вызывается, когда человек закрыл сообщение об успешной отправке. */
  onSent?: () => void;
  /**
   * Сразу поставить курсор в поле имени. Нужно в окне: без этого фокус
   * встаёт на крестик закрытия — первое, до чего дотягивается браузер, —
   * и человеку приходится сначала щёлкнуть по полю. На отдельной странице
   * не нужно: там над формой заголовок, который сначала читают.
   */
  autoFocus?: boolean;
  className?: string;
}) {
  const t = useTranslations("Booking");
  const tp = useTranslations("TourPerPage");
  const locale = useLocale();

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const sending = status === "sending";

  // Тур и дата приходят снаружи и могут смениться, пока форма открыта:
  // в окне это другая строка расписания. Набранное имя при этом остаётся.
  useEffect(() => {
    setFormData((prev) => ({ ...prev, tour: tourTitle, departureDate }));
  }, [tourTitle, departureDate]);

  const set = (name: string, value: string) =>
    setFormData((prev) => ({ ...prev, [name]: value }));

  const id = (name: string) => `${idPrefix}${name}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setError(null);

    try {
      const res = await fetch(`${BASE_API_URL}/send-tour`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          locale,
          pageUrl: window.location.href,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t("errorMsg"));
        setStatus("error");
        return;
      }

      trackEvent("booking_submit", {
        tour_name: formData.tour,
        travelers: formData.travelers,
        departure_date: formData.departureDate || undefined,
      });

      setStatus("success");
      // Тур и дату не сбрасываем: они относятся к странице, а не к заявке.
      setFormData((prev) => ({
        ...EMPTY_FORM,
        tour: prev.tour,
        departureDate: prev.departureDate,
      }));
    } catch {
      setError(t("errorMsg"));
      setStatus("error");
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className={`relative space-y-6 ${className}`}>
        <Section title={t("contact")}>
          <Field label={t("Iname")} htmlFor={id("firstName")} required>
            <input
              id={id("firstName")}
              name="firstName"
              type="text"
              autoComplete="given-name"
              autoFocus={autoFocus}
              required
              value={formData.firstName}
              onChange={(e) => set("firstName", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label={t("Isurname")} htmlFor={id("lastName")} optional>
            <input
              id={id("lastName")}
              name="lastName"
              type="text"
              autoComplete="family-name"
              value={formData.lastName}
              onChange={(e) => set("lastName", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label={t("Iemail")} htmlFor={id("email")} required>
            <input
              id={id("email")}
              name="email"
              type="email"
              autoComplete="email"
              required
              value={formData.email}
              onChange={(e) => set("email", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label={t("Iphone")} htmlFor={id("phone")} optional>
            <input
              id={id("phone")}
              name="phone"
              type="tel"
              autoComplete="tel"
              value={formData.phone}
              onChange={(e) => set("phone", e.target.value)}
              className={inputClass}
            />
          </Field>
        </Section>

        <Section title={t("sectionTrip")}>
          <Field
            label={tp("departureDate")}
            htmlFor={id("departureDate")}
            optional
          >
            <DateField
              id={id("departureDate")}
              value={formData.departureDate}
              onChange={(v) => set("departureDate", v)}
              className={dateClass}
            />
          </Field>

          <Field label={t("Itravelers")} htmlFor={id("travelers")} optional>
            <input
              id={id("travelers")}
              name="travelers"
              type="number"
              min={1}
              value={formData.travelers}
              onChange={(e) => set("travelers", e.target.value)}
              className={`${inputClass} no-spin`}
            />
          </Field>

          <Field
            label={t("Icomment")}
            htmlFor={id("message")}
            optional
            className="sm:col-span-2"
          >
            <textarea
              id={id("message")}
              name="message"
              rows={4}
              value={formData.message}
              onChange={(e) => set("message", e.target.value)}
              className={textareaClass}
            />
          </Field>
        </Section>

        <BotTrap
          value={formData.contact_ref}
          onChange={(v) => set("contact_ref", v)}
        />

        <div className="flex flex-col gap-3 border-t border-sand pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-inkMuted">{t("requiredNote")}</p>
          <button
            type="submit"
            disabled={sending}
            className={`${PoppinFont.className} shrink-0 rounded-xl bg-brick px-8 py-3 font-semibold text-white transition hover:bg-brickDark disabled:cursor-wait disabled:opacity-70`}
          >
            {sending ? "…" : t("send")}
          </button>
        </div>
      </form>

      {/*
        Результат отправки — окном поверх страницы, а не строчкой под
        кнопкой. В форме одиннадцать полей, и строчка появлялась ниже
        сгиба: человек нажимал «Отправить», на экране ничего не менялось,
        и он жал ещё раз.
      */}
      <SubmitStatusModal
        status={status}
        onClose={() => {
          const sent = status === "success";
          setStatus("idle");
          if (sent) onSent?.();
        }}
        sendingTitle={t("sendingTitle")}
        sendingMessage={t("sendingMsg")}
        successTitle={t("successTitle")}
        successMessage={t("successMsg")}
        errorTitle={t("errorTitle")}
        errorMessage={error ?? t("errorMsg")}
        closeLabel={t("close")}
        retryLabel={t("retry")}
      />
    </>
  );
}
