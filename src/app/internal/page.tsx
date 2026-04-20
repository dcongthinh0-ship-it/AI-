import Link from "next/link";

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
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/api/internal/waitlist/export"
              className="rounded-full bg-[color:var(--foreground)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Export CSV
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
    </main>
  );
}
