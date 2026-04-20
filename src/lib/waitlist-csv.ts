import type { WaitlistRecord } from "./waitlist-repository";

const WAITLIST_EXPORT_HEADERS = [
  "id",
  "name",
  "email",
  "company",
  "use_case",
  "created_at",
] as const;

function escapeCsvValue(value: string | number): string {
  const normalized = String(value ?? "");
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replaceAll('"', '""')}"`;
  }

  return normalized;
}

export function serializeWaitlistRecordsToCsv(records: WaitlistRecord[]): string {
  const rows = records.map((record) =>
    [
      record.id,
      record.name,
      record.email,
      record.company,
      record.useCase,
      record.createdAt,
    ]
      .map(escapeCsvValue)
      .join(","),
  );

  return [WAITLIST_EXPORT_HEADERS.join(","), ...rows].join("\n");
}
