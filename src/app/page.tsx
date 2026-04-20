import { WaitlistForm } from "@/components/waitlist-form";
import {
  advantages,
  brand,
  bookingHighlights,
  faqItems,
  heroHighlights,
  idealFor,
  processSteps,
  serviceCards,
} from "@/lib/site-content";
import { getWaitlistCount } from "@/lib/waitlist-repository";

export const dynamic = "force-dynamic";

export default async function Home() {
  const waitlistCount = await getWaitlistCount();
  const bookingUrl =
    process.env.NEXT_PUBLIC_BOOKING_URL ??
    process.env.OUTREACH_BOOKING_LINK ??
    "https://cal.com/relayops/intro";
  const pipelineMessage =
    waitlistCount > 0
      ? `${waitlistCount} teams have already joined the waitlist.`
      : "Founding client intake is now open.";

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 pb-16 pt-5 sm:px-8 lg:px-10">
      <header className="sticky top-0 z-20 mb-6 rounded-full border border-[color:var(--border)] bg-[color:var(--surface)]/90 px-5 py-4 backdrop-blur">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
              {brand.name}
            </p>
            <p className="mt-1 text-sm text-[color:var(--muted)]">
              AI automation systems for lean service teams
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="#services"
              className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm font-medium text-[color:var(--foreground)] transition hover:bg-white/80"
            >
              Services
            </a>
            <a
              href="#waitlist"
              className="rounded-full bg-[color:var(--foreground)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
            >
              {brand.secondaryCta}
            </a>
          </div>
        </div>
      </header>

      <section className="grid gap-8 pb-14 pt-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="space-y-8">
          <div className="inline-flex rounded-full border border-[color:var(--border)] bg-white/70 px-4 py-2 font-mono text-xs uppercase tracking-[0.25em] text-[color:var(--muted)]">
            Cold-start ready operator systems
          </div>

          <div className="space-y-5">
            <h1 className="max-w-4xl text-5xl font-semibold tracking-tight text-[color:var(--foreground)] sm:text-6xl">
              {brand.headline}
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-[color:var(--muted)]">
              {brand.subheadline}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[color:var(--accent)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              {brand.primaryCta}
            </a>
            <a
              href="#process"
              className="rounded-full border border-[color:var(--border)] bg-white/70 px-6 py-3 text-sm font-semibold text-[color:var(--foreground)] transition hover:bg-white"
            >
              See How It Works
            </a>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {heroHighlights.map((item) => (
              <div
                key={item}
                className="rounded-3xl border border-[color:var(--border)] bg-[color:var(--surface)] px-5 py-5 shadow-[0_20px_60px_rgba(23,33,39,0.06)]"
              >
                <p className="text-sm leading-6 text-[color:var(--foreground)]">{item}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_24px_80px_rgba(23,33,39,0.08)] sm:p-8">
          <div className="space-y-4">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-[color:var(--muted)]">
              Founding Client Intake
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--foreground)]">
              Tell us the bottleneck you want to remove first.
            </h2>
            <p className="text-base leading-7 text-[color:var(--muted)]">
              We will use your note to shape the first offer, prioritise fit, and respond with the most practical next step.
            </p>
            <div className="rounded-2xl border border-[color:var(--border)] bg-white/70 px-4 py-3 text-sm text-[color:var(--foreground)]">
              {pipelineMessage}
            </div>
          </div>

          <div id="waitlist" className="mt-6">
            <WaitlistForm />
          </div>
        </aside>
      </section>

      <section
        id="services"
        className="rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-10 sm:px-8 lg:px-10"
      >
        <div className="max-w-3xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
            Services
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--foreground)] sm:text-4xl">
            We build the operating layer that makes your service business easier to run.
          </h2>
          <p className="text-base leading-7 text-[color:var(--muted)]">
            The focus is practical automation, not novelty. Every system is designed to shorten response time, reduce operator drag, and make follow-through more consistent.
          </p>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {serviceCards.map((service) => (
            <article
              key={service.title}
              className="rounded-[1.75rem] border border-[color:var(--border)] bg-white/80 p-6"
            >
              <h3 className="text-xl font-semibold text-[color:var(--foreground)]">
                {service.title}
              </h3>
              <p className="mt-4 text-sm leading-7 text-[color:var(--muted)]">
                {service.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-8 py-14 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <div className="rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--foreground)] px-6 py-10 text-white sm:px-8 lg:px-10">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/60">
            Book A Demo
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            Book a workflow teardown before committing to a bigger build.
          </h2>
          <p className="mt-4 text-base leading-7 text-white/72">
            This section is scheduler-friendly by design. Plug in Calendly, Cal.com, or your preferred booking link through `NEXT_PUBLIC_BOOKING_URL` and the CTA is live.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-[color:var(--foreground)] transition hover:opacity-90"
            >
              {brand.primaryCta}
            </a>
            <a
              href="#waitlist"
              className="rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/8"
            >
              Prefer email first? Join the waitlist
            </a>
          </div>
        </div>

        <div className="rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-[0_20px_60px_rgba(23,33,39,0.05)] sm:p-8">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
            What happens on the call
          </p>
          <div className="mt-6 grid gap-4">
            {bookingHighlights.map((item) => (
              <div
                key={item}
                className="rounded-[1.5rem] border border-[color:var(--border)] bg-white/80 px-5 py-5 text-sm leading-7 text-[color:var(--foreground)]"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 py-14 lg:grid-cols-3">
        {advantages.map((advantage) => (
          <article
            key={advantage.title}
            className="rounded-[1.75rem] border border-[color:var(--border)] bg-white/75 p-6 shadow-[0_20px_60px_rgba(23,33,39,0.05)]"
          >
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
              Why RelayOps
            </p>
            <h3 className="mt-4 text-2xl font-semibold text-[color:var(--foreground)]">
              {advantage.title}
            </h3>
            <p className="mt-4 text-sm leading-7 text-[color:var(--muted)]">{advantage.body}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-8 rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--foreground)] px-6 py-10 text-white sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:px-10">
        <div className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/60">
            Best Fit
          </p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Best for teams with real demand and fragile internal follow-through.
          </h2>
          <p className="text-base leading-7 text-white/70">
            If leads arrive from several places, operators are overloaded, or delivery relies on manual reminders, this is the right stage to automate.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {idealFor.map((item) => (
            <div
              key={item}
              className="rounded-[1.5rem] border border-white/10 bg-white/5 px-5 py-5 text-sm leading-7 text-white/80"
            >
              {item}
            </div>
          ))}
        </div>
      </section>

      <section id="process" className="py-14">
        <div className="max-w-3xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
            Process
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--foreground)] sm:text-4xl">
            A simple build path from messy workflow to working system.
          </h2>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {processSteps.map((step, index) => (
            <article
              key={step.title}
              className="rounded-[1.75rem] border border-[color:var(--border)] bg-white/80 p-6"
            >
              <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
                Step {index + 1}
              </p>
              <h3 className="mt-4 text-xl font-semibold text-[color:var(--foreground)]">
                {step.title}
              </h3>
              <p className="mt-4 text-sm leading-7 text-[color:var(--muted)]">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-8 rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-10 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:px-10">
        <div className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[color:var(--muted)]">
            FAQ
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--foreground)]">
            Common questions before we start.
          </h2>
        </div>

        <div className="space-y-4">
          {faqItems.map((item) => (
            <article
              key={item.question}
              className="rounded-[1.5rem] border border-[color:var(--border)] bg-white/80 p-5"
            >
              <h3 className="text-lg font-semibold text-[color:var(--foreground)]">
                {item.question}
              </h3>
              <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">{item.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="flex flex-col gap-3 py-10 text-sm text-[color:var(--muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>{brand.name} builds lean automation systems for service businesses.</p>
        <div className="flex flex-wrap gap-4">
          <a href="mailto:founder@relayops.co">founder@relayops.co</a>
          <a href="#waitlist">Join The Waitlist</a>
        </div>
      </footer>
    </main>
  );
}
