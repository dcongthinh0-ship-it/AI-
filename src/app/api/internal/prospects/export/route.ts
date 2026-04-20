import { createCsvDownloadResponse } from "@/lib/internal-file-response";
import { getProspectsCsvPath } from "@/lib/internal-ops";

export const runtime = "nodejs";

export async function GET() {
  return createCsvDownloadResponse(getProspectsCsvPath(), "relayops-prospects.csv");
}
