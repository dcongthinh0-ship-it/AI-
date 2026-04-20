import Link from "next/link";

import {
  getLatestSendReportFileName,
  getLatestSendReportRowCount,
  getProspectCount,
  getReplyReviewCount,
  listLatestSendReportRows,
  listProspects,
  listReplyReviewRows,
} from "@/lib/internal-ops";
import {
  getWaitlistCount,
  getWaitlistStorageDriver,
  listWaitlistEntries,
} from "@/lib/waitlist-repository";

export const dynamic = "force-dynamic";

export default async function InternalPage() {
  const [count, records] = await Promise.all([
    getWaitlistCount(),
    listWaitlistEntries(100),
  ]);
  const prospects = listProspects(8);
  const latestSendReportRows = listLatestSendReportRows(8);
  const replyReviewRows = listReplyReviewRows(8);
  const prospectCount = getProspectCount();
  const latestSendReportCount = getLatestSendReportRowCount();
  const latestSendReportFileName = getLatestSendReportFileName();
  const replyReviewCount = getReplyReviewCount();

  const storageDriver = getWaitlistStorageDriver();

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 pb-16 pt-8 sm:px-8 lg:px-10">
      <div className="grid gap-6 lg:grid-cols-[0.7fr_1.3fr]">
        <section className="rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_20px_60px_rgba(23,33,39,0.06)]">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
            RelayOps Internal
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[color:var(--foreground)]">
            Waitlist review dashboard
          </h1>
          <p className="mt-4 text-sm leading-7 text-[color:var(--muted)]">
            This view is intentionally lightweight: newest submissions first, a CSV export for handoff, and just enough context to review demand quickly.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-[color:var(--border)] bg-white/80 p-5">
              <p className="text-sm text-[color:var(--muted)]">Stored requests</p>
              <p className="mt-2 text-4xl font-semibold text-[color:var(--foreground)]">
                {count}
              </p>
            </div>
            <div className="rounded-3xl border border-[color:var(--border)] bg-white/80 p-5">
              <p className="text-sm text-[color:var(--muted)]">Storage driver</p>
              <p className="mt-2 text-2xl font-semibold capitalize text-[color:var(--foreground)]">
                {storageDriver}
              </p>
            </div>
            <div className="rounded-3xl border border-[color:var(--border)] bg-white/80 p-5">
              <p className="text-sm text-[color:var(--muted)]">Prospect rows</p>
              <p className="mt-2 text-4xl font-semibold text-[color:var(--foreground)]">
                {prospectCount}
              </p>
            </div>
            <div className="rounded-3xl border border-[color:var(--border)] bg-white/80 p-5">
              <p className="text-sm text-[color:var(--muted)]">Reply review rows</p>
              <p className="mt-2 text-4xl font-semibold text-[color:var(--foreground)]">
                {replyReviewCount}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/api/internal/waitlist/export"
              className="rounded-full bg-[color:var(--foreground)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Export CSV
            </Link>
            <Link
              href="/api/internal/prospects/export"
              className="rounded-full border border-[color:var(--border)] bg-white/80 px-5 py-3 text-sm font-semibold text-[color:var(--foreground)] transition hover:bg-white"
            >
              Export Prospects
            </Link>
            <Link
              href="/api/internal/replies/export"
              className="rounded-full border border-[color:var(--border)] bg-white/80 px-5 py-3 text-sm font-semibold text-[color:var(--foreground)] transition hover:bg-white"
            >
              Export Reply Review
            </Link>
            <Link
              href="/"
              className="rounded-full border border-[color:var(--border)] bg-white/80 px-5 py-3 text-sm font-semibold text-[color:var(--foreground)] transition hover:bg-white"
            >
              Back To Site
            </Link>
          </div>
        </section>

        <section className="rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_20px_60px_rgba(23,33,39,0.06)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
                Latest 100 records
              </p>
              <h2 className="mt-3 text-2xl font-semibold text-[color:var(--foreground)]">
                Incoming demand
              </h2>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
                  <th className="px-3">Name</th>
                  <th className="px-3">Company</th>
                  <th className="px-3">Email</th>
                  <th className="px-3">Need</th>
                  <th className="px-3">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr
                    key={record.id}
                    className="rounded-2xl border border-[color:var(--border)] bg-white/80 text-sm text-[color:var(--foreground)]"
                  >
                    <td className="rounded-l-2xl px-3 py-4 font-medium">{record.name}</td>
                    <td className="px-3 py-4">{record.company}</td>
                    <td className="px-3 py-4">
                      <a href={`mailto:${record.email}`} className="underline decoration-[color:var(--border)] underline-offset-4">
                        {record.email}
                      </a>
                    </td>
                    <td className="max-w-sm px-3 py-4 text-[color:var(--muted)]">
                      {record.useCase}
                    </td>
                    <td className="rounded-r-2xl px-3 py-4 text-[color:var(--muted)]">
                      {new Date(record.createdAt).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {records.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[color:var(--border)] bg-white/70 px-6 py-8 text-sm text-[color:var(--muted)]">
                No waitlist records yet.
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_20px_60px_rgba(23,33,39,0.06)]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
              Prospect queue
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-[color:var(--foreground)]">
              Leads ready for review
            </h2>
          </div>

          <div className="mt-6 space-y-3">
            {prospects.map((prospect) => (
              <article
                key={`${prospect.dedupe_key}-${prospect.collected_at}`}
                className="rounded-3xl border border-[color:var(--border)] bg-white/80 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[color:var(--foreground)]">
                      {prospect.company_name}
                    </h3>
                    <p className="mt-1 text-sm text-[color:var(--muted)]">
                      {prospect.contact_name || "Unknown contact"} · {prospect.email || prospect.website}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">
                    <span className="rounded-full border border-[color:var(--border)] px-3 py-1">
                      Score {prospect.lead_score}
                    </span>
                    <span className="rounded-full border border-[color:var(--border)] px-3 py-1">
                      Tier {prospect.lead_tier}
                    </span>
                    <span className="rounded-full border border-[color:var(--border)] px-3 py-1">
                      {prospect.status}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">
                  {prospect.niche} · {prospect.tags}
                </p>
              </article>
            ))}

            {prospects.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[color:var(--border)] bg-white/70 px-6 py-8 text-sm text-[color:var(--muted)]">
                No prospect CSV found yet. Run the lead collector to populate this queue.
              </div>
            ) : null}
          </div>
        </section>

        <section className="rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_20px_60px_rgba(23,33,39,0.06)]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
              Latest campaign
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-[color:var(--foreground)]">
              Outreach execution log
            </h2>
            <p className="mt-2 text-sm text-[color:var(--muted)]">
              {latestSendReportFileName
                ? `${latestSendReportFileName} · ${latestSendReportCount} rows`
                : "No send report yet."}
            </p>
          </div>

          <div className="mt-6 space-y-3">
            {latestSendReportRows.map((row) => (
              <article
                key={`${row.campaign_id}-${row.recipient}-${row.sent_at}`}
                className="rounded-3xl border border-[color:var(--border)] bg-white/80 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[color:var(--foreground)]">
                      {row.company_name || row.recipient}
                    </h3>
                    <p className="mt-1 text-sm text-[color:var(--muted)]">
                      {row.recipient} · {row.stage} · {row.channel}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">
                    <span className="rounded-full border border-[color:var(--border)] px-3 py-1">
                      {row.status}
                    </span>
                    <span className="rounded-full border border-[color:var(--border)] px-3 py-1">
                      {row.send_guard}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">
                  Next follow-up: {row.next_follow_up_at || "n/a"}
                </p>
              </article>
            ))}

            {latestSendReportRows.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[color:var(--border)] bg-white/70 px-6 py-8 text-sm text-[color:var(--muted)]">
                No outreach report found yet. Run the outreach dry-run to populate this log.
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_20px_60px_rgba(23,33,39,0.06)]">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
            Reply review
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-[color:var(--foreground)]">
            Inbox follow-up queue
          </h2>
        </div>

        <div className="mt-6 space-y-3">
          {replyReviewRows.map((reply) => (
            <article
              key={`${reply.reply_from}-${reply.received_at}`}
              className="rounded-3xl border border-[color:var(--border)] bg-white/80 p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-[color:var(--foreground)]">
                    {reply.company_name || reply.reply_from}
                  </h3>
                  <p className="mt-1 text-sm text-[color:var(--muted)]">
                    {reply.reply_from} · {reply.campaign_id}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs uppercase tracking-[0.15em] text-[color:var(--muted)]">
                  <span className="rounded-full border border-[color:var(--border)] px-3 py-1">
                    {reply.reply_category}
                  </span>
                  <span className="rounded-full border border-[color:var(--border)] px-3 py-1">
                    {reply.requires_followup === "yes" ? "needs action" : "closed"}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">
                {reply.suggested_action}
              </p>
            </article>
          ))}

          {replyReviewRows.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[color:var(--border)] bg-white/70 px-6 py-8 text-sm text-[color:var(--muted)]">
              No reply review file found yet. Run the reply tracker after you receive replies or use the sample CSV to generate one.
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
