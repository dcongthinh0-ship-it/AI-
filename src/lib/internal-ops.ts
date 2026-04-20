import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export type CsvRecord = Record<string, string>;

export type InternalProspect = CsvRecord & {
  company_name: string;
  contact_name: string;
  email: string;
  niche: string;
  lead_score: string;
  lead_tier: string;
  status: string;
  tags: string;
};

export type OutreachReportRecord = CsvRecord & {
  campaign_id: string;
  stage: string;
  channel: string;
  company_name: string;
  recipient: string;
  status: string;
  next_follow_up_at: string;
  send_guard: string;
};

export type ReplyReviewRecord = CsvRecord & {
  reply_from: string;
  company_name: string;
  campaign_id: string;
  reply_category: string;
  requires_followup: string;
  suggested_action: string;
};

const AUTOMATION_OUTPUT_DIR = join(process.cwd(), "automation", "output");
const PROSPECTS_CSV_PATH = join(AUTOMATION_OUTPUT_DIR, "prospects.csv");
const REPLY_REVIEW_CSV_PATH = join(AUTOMATION_OUTPUT_DIR, "reply_review.csv");
const PROSPECT_CANDIDATE_FILES = [
  "prospects.csv",
  "growth-prospects.csv",
  "verify-prospects.csv",
];

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];

    if (character === '"') {
      if (inQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (character === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }

    current += character;
  }

  values.push(current);
  return values;
}

function readCsvFile(filePath: string): CsvRecord[] {
  if (!existsSync(filePath)) {
    return [];
  }

  const contents = readFileSync(filePath, "utf8").trim();
  if (!contents) {
    return [];
  }

  const lines = contents.split(/\r?\n/);
  if (lines.length <= 1) {
    return [];
  }

  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).filter(Boolean).map((line) => {
    const values = parseCsvLine(line);
    return headers.reduce<CsvRecord>((record, header, index) => {
      record[header] = values[index] ?? "";
      return record;
    }, {});
  });
}

function getActiveProspectsCsvPath(): string {
  for (const fileName of PROSPECT_CANDIDATE_FILES) {
    const filePath = join(AUTOMATION_OUTPUT_DIR, fileName);
    if (readCsvFile(filePath).length > 0) {
      return filePath;
    }
  }

  return PROSPECTS_CSV_PATH;
}

export function listProspects(limit = 12): InternalProspect[] {
  return readCsvFile(getActiveProspectsCsvPath()).slice(0, limit) as InternalProspect[];
}

export function getProspectCount(): number {
  return readCsvFile(getActiveProspectsCsvPath()).length;
}

export function getLatestSendReportFilePath(): string | null {
  if (!existsSync(AUTOMATION_OUTPUT_DIR)) {
    return null;
  }

  const reportFiles = readdirSync(AUTOMATION_OUTPUT_DIR)
    .filter((fileName) => fileName.startsWith("send_report_") && fileName.endsWith(".csv"))
    .map((fileName) => ({
      filePath: join(AUTOMATION_OUTPUT_DIR, fileName),
      modifiedTime: statSync(join(AUTOMATION_OUTPUT_DIR, fileName)).mtimeMs,
    }))
    .sort((left, right) => right.modifiedTime - left.modifiedTime);

  return reportFiles[0]?.filePath ?? null;
}

export function listLatestSendReportRows(limit = 12): OutreachReportRecord[] {
  const latestReportPath = getLatestSendReportFilePath();
  if (!latestReportPath) {
    return [];
  }

  return readCsvFile(latestReportPath).slice(0, limit) as OutreachReportRecord[];
}

export function getLatestSendReportRowCount(): number {
  const latestReportPath = getLatestSendReportFilePath();
  return latestReportPath ? readCsvFile(latestReportPath).length : 0;
}

export function getLatestSendReportFileName(): string | null {
  const latestReportPath = getLatestSendReportFilePath();
  return latestReportPath?.split("/").pop() ?? null;
}

export function listReplyReviewRows(limit = 12): ReplyReviewRecord[] {
  return readCsvFile(REPLY_REVIEW_CSV_PATH).slice(0, limit) as ReplyReviewRecord[];
}

export function getReplyReviewCount(): number {
  return readCsvFile(REPLY_REVIEW_CSV_PATH).length;
}

export function getProspectsCsvPath(): string {
  return getActiveProspectsCsvPath();
}

export function getReplyReviewCsvPath(): string {
  return REPLY_REVIEW_CSV_PATH;
}
