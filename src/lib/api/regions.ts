import { BASE_API_URL } from "@/i18n/api";

/** Регион страны — велаят, область. См. миграцию 027 на бэкенде. */
export interface Region {
  id: number;
  destination_id: number;
  sort_order: number;
  name_tk: string;
  name_en: string;
  name_ru: string;
}

/**
 * Регионы одной страны в порядке, заданном в админке. Нет ответа — пустой
 * список, и вкладка «Достопримечательности» покажет статьи одной сеткой,
 * как до появления регионов.
 */
export async function getRegions(destinationId: number): Promise<Region[]> {
  try {
    const res = await fetch(`${BASE_API_URL}/api/regions?destination=${destinationId}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as Region[]) : [];
  } catch {
    return [];
  }
}

/** Название региона на языке страницы с откатом на английский и туркменский. */
export function regionName(region: Region, locale: string): string {
  const record = region as unknown as Record<string, string>;
  return String(record[`name_${locale}`] || region.name_en || region.name_tk || "").trim();
}
