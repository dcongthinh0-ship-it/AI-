import { listWaitlistEntries } from "@/lib/waitlist-repository";
import { serializeWaitlistRecordsToCsv } from "@/lib/waitlist-csv";

export const runtime = "nodejs";

export async function GET() {
  const records = await listWaitlistEntries();
  const csv = serializeWaitlistRecordsToCsv(records);
  const fileDate = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="relayops-waitlist-${fileDate}.csv"`,
    },
  });
}
