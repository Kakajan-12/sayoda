import { BASE_API_URL } from "@/i18n/api";
import { mediaUrl } from "@/lib/api/catalog";

/** Как часто обновляется команда на сайте — как остальной контент. */
export const TEAM_REVALIDATE = 300;

/** Сотрудник в виде, готовом к показу: поля уже на языке страницы. */
export interface TeamCard {
  id: number;
  name: string;
  role: string;
  /** Рассказ — абзацы через пустую строку. */
  bio: string;
  photo: string;
  languages: string;
  experienceYears: number | null;
  email: string;
  phone: string;
}

/**
 * Опубликованные сотрудники на языке страницы.
 *
 * Поле на нужном языке с откатом на английский, затем на туркменский:
 * имя или должность на другом языке лучше пустой карточки. Сотрудник без
 * имени ни на одном языке не показывается — такую карточку бэкенд и
 * сохранить не даст, но старую запись лучше пропустить, чем показать
 * безымянной.
 */
export async function getTeam(locale: string): Promise<TeamCard[]> {
  try {
    const res = await fetch(`${BASE_API_URL}/api/team`, {
      next: { revalidate: TEAM_REVALIDATE },
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows)) return [];

    const pick = (row: Record<string, unknown>, base: string) =>
      String(row[`${base}_${locale}`] || row[`${base}_en`] || row[`${base}_tk`] || "").trim();

    return rows
      .map((row) => ({
        id: Number(row.id),
        name: pick(row, "name"),
        role: pick(row, "role"),
        bio: pick(row, "bio"),
        photo: row.photo ? mediaUrl(String(row.photo)) : "",
        languages: String(row.languages ?? "").trim(),
        experienceYears:
          row.experience_years === null || row.experience_years === undefined
            ? null
            : Number(row.experience_years),
        email: String(row.email ?? "").trim(),
        phone: String(row.phone ?? "").trim(),
      }))
      .filter((member) => member.name);
  } catch {
    // Нет ответа — нет блока. Страница «О нас» от этого не ломается.
    return [];
  }
}
