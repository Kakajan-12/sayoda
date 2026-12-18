"use client";

import { useLocale, useTranslations } from "next-intl";
import React, { useState } from "react";
import { BASE_API_URL } from "@/i18n/api";
import BotTrap from "@/components/contacts/BotTrap";
import SuccessModal from "@/components/ui/SuccessModal";
import { trackEvent } from "@/lib/analytics";

/**
 * «Предложения гиду» — пожелания и замечания гиду после поездки.
 *
 * Отдельного маршрута на бэкенде нет: форма идёт тем же путём, что и
 * обратная связь (/send), — сохраняется заявкой в админке и приходит
 * письмом. Отличает её тема: «Guide suggestion: …» на английском при любом
 * языке сайта, чтобы в списке заявок такие обращения находились одним
 * взглядом и одним поиском.
 *
 * Имя и почта необязательны. Замечание о гиде часто хотят оставить без
 * подписи, а требование представиться отсекло бы именно те отзывы, ради
 * которых форма заведена. Почта нужна только тому, кто ждёт ответа.
 */
const ANONYMOUS = "Anonymous traveller";
const SUBJECT_PREFIX = "Guide suggestion";

const inputClass =
  "w-full rounded-lg border border-sand px-4 py-2.5 outline-hidden transition focus:border-tileLight";

const GuideSuggestionForm = () => {
  const t = useTranslations("GuideSuggestions");
  const locale = useLocale();

  const empty = { subject: "", message: "", name: "", email: "", contact_ref: "" };
  const [formData, setFormData] = useState(empty);
  const [sending, setSending] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);

    try {
      const res = await fetch(`${BASE_API_URL}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim() || ANONYMOUS,
          email: formData.email.trim(),
          subject: `${SUBJECT_PREFIX}: ${formData.subject.trim()}`,
          message: formData.message,
          contact_ref: formData.contact_ref,
          locale,
          pageUrl: window.location.href,
        }),
      });

      if (!res.ok) {
        setError(t("error"));
      } else {
        trackEvent("guide_suggestion_submit");
        setShowSuccessModal(true);
        setFormData(empty);
      }
    } catch {
      setError(t("error"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full">
      <form
        onSubmit={handleSubmit}
        className="relative grid grid-cols-1 gap-y-5 rounded-2xl bg-white px-6 py-8 ring-1 ring-sand sm:grid-cols-2 sm:gap-x-5"
      >
        <label className="flex flex-col gap-1.5 sm:col-span-full">
          <span className="text-sm font-medium text-tile">{t("subject")}</span>
          <input
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            className={inputClass}
            type="text"
            maxLength={200}
            placeholder={t("subjectPlaceholder")}
            required
          />
        </label>

        <label className="flex flex-col gap-1.5 sm:col-span-full">
          <span className="text-sm font-medium text-tile">{t("message")}</span>
          <textarea
            name="message"
            value={formData.message}
            onChange={handleChange}
            className={`${inputClass} h-40 resize-none`}
            placeholder={t("messagePlaceholder")}
            required
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-tile">
            {t("name")} <span className="font-normal text-mainBlueGray">({t("optional")})</span>
          </span>
          <input
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={inputClass}
            type="text"
            maxLength={120}
            autoComplete="name"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-tile">
            {t("email")} <span className="font-normal text-mainBlueGray">({t("optional")})</span>
          </span>
          <input
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={inputClass}
            type="email"
            autoComplete="email"
          />
        </label>

        <p className="text-sm text-mainBlueGray sm:col-span-full">{t("privacy")}</p>

        <BotTrap
          value={formData.contact_ref}
          onChange={(v) => setFormData((prev) => ({ ...prev, contact_ref: v }))}
        />

        <button
          type="submit"
          disabled={sending}
          className="col-span-full justify-self-center max-w-fit rounded-md bg-mainBlue px-10 py-2 text-white transition-colors duration-300 hover:bg-mainBlue/80 disabled:opacity-60"
        >
          {sending ? "..." : t("btn")}
        </button>
        {error && (
          <p role="alert" className="col-span-full text-red-600">
            {error}
          </p>
        )}
      </form>
      <SuccessModal
        open={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title={t("successTitle")}
        message={t("successMessage")}
        closeLabel={t("close")}
        titleId="guide-suggestion-success-title"
      />
    </div>
  );
};

export default GuideSuggestionForm;
