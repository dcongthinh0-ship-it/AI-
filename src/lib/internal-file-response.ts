import { existsSync, readFileSync } from "node:fs";

export function createCsvDownloadResponse(filePath: string, downloadName: string): Response {
  if (!existsSync(filePath)) {
    return new Response("File not found.", { status: 404 });
  }

  return new Response(readFileSync(filePath, "utf8"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${downloadName}"`,
    },
  });
}
