import { createCsvDownloadResponse } from "@/lib/internal-file-response";
import { getReplyReviewCsvPath } from "@/lib/internal-ops";

export const runtime = "nodejs";

export async function GET() {
  return createCsvDownloadResponse(getReplyReviewCsvPath(), "relayops-reply-review.csv");
}
