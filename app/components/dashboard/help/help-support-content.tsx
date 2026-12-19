"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  ExternalLink,
  LifeBuoy,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import {
  HELP_CONTACT,
  HELP_FAQS,
  HELP_QUICK_TOPICS,
  HELP_SUBJECT_OPTIONS,
} from "@/lib/dashboard/help-support-data";

export function HelpSupportContent() {
  const [toast, setToast] = useState<string | null>(null);
  const [subject, setSubject] = useState<string>(HELP_SUBJECT_OPTIONS[0]);
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) return;
    setMessage("");
    setToast(
      "Thanks — your message was recorded. Our care team will reply to your registered email.",
    );
    window.setTimeout(() => setToast(null), 4000);
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <header className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md lg:flex-row lg:items-center lg:justify-between lg:p-gutter-lg">
          <div className="flex min-w-0 items-start gap-gutter-md">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <LifeBuoy className="h-6 w-6" aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-headline-lg font-semibold text-on-surface">
                Help & Support
              </h1>
              <p className="max-w-2xl text-body-md text-on-surface-variant">
                Guides for the doctor portal, answers to common questions, and
                ways to reach the Speed 24/7 care team.
              </p>
            </div>
          </div>
          <p className="text-body-sm text-on-surface-variant lg:text-right">
            {HELP_CONTACT.responseTime}
          </p>
        </header>

        <section
          aria-label="Contact Speed 24/7 support"
          className="grid grid-cols-1 gap-gutter-md md:grid-cols-3"
        >
          <ContactCard
            icon={Mail}
            title="Email"
            primary={HELP_CONTACT.email}
            href={`mailto:${HELP_CONTACT.email}`}
            hint="Best for account, billing, and non-urgent requests"
            actionLabel="Send email"
          />
          <ContactCard
            icon={Phone}
            title="Phone"
            primary={HELP_CONTACT.phoneDisplay}
            href={`tel:${HELP_CONTACT.phoneTel}`}
            hint={HELP_CONTACT.hours}
            actionLabel="Call support"
          />
          <ContactCard
            icon={MessageCircle}
            title="WhatsApp"
            primary={HELP_CONTACT.whatsAppDisplay}
            href={`https://wa.me/${HELP_CONTACT.whatsAppTel}`}
            hint="Quick clinic-hours questions"
            actionLabel="Open WhatsApp"
            external
          />
        </section>

        <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-12">
          <div className="flex flex-col gap-gutter-lg xl:col-span-7">
            <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:p-gutter-lg">
              <div>
                <h2 className="text-headline-md font-semibold text-on-surface">
                  Quick topics
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Jump to the part of the portal you need help with.
                </p>
              </div>
              <ul className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
                {HELP_QUICK_TOPICS.map((topic) => (
                  <li key={topic.id}>
                    <Link
                      href={topic.href}
                      className="flex h-full flex-col gap-1 rounded border border-outline bg-surface-container-low p-gutter-md transition-colors hover:border-primary/40 hover:bg-surface-container"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-label-lg font-medium text-on-surface">
                          {topic.title}
                        </span>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-primary"
                          aria-hidden
                        />
                      </span>
                      <span className="text-body-sm text-on-surface-variant">
                        {topic.description}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <FaqSection />
          </div>

          <section
            aria-label="Message support"
            className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-md lg:p-gutter-lg xl:col-span-5"
          >
            <div>
              <h2 className="text-headline-md font-semibold text-on-surface">
                Message the care team
              </h2>
              <p className="mt-1 text-body-sm text-on-surface-variant">
                We route this to{" "}
                <a
                  href={`mailto:${HELP_CONTACT.email}`}
                  className="font-medium text-primary hover:underline"
                >
                  {HELP_CONTACT.email}
                </a>{" "}
                and your registered doctor profile email.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg font-medium text-on-surface">
                  Topic
                </span>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="rounded border border-outline bg-surface-container-low px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none"
                >
                  {HELP_SUBJECT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-label-lg font-medium text-on-surface">
                  How can we help?
                </span>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={5}
                  placeholder="Describe what you were trying to do and what happened…"
                  className="w-full resize-y rounded border border-outline bg-surface-container-low p-3 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
              >
                <Send className="h-4 w-4" aria-hidden />
                Submit message
              </button>
              <p className="text-label-sm text-on-surface-variant">
                This demo form does not send mail yet. For real assistance, use
                email or phone above.
              </p>
            </form>

            <div className="flex items-start gap-gutter-sm rounded border border-outline bg-surface-container-low p-gutter-md">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <div className="flex flex-col gap-0.5">
                <span className="text-label-lg font-medium text-on-surface">
                  Support hours
                </span>
                <span className="text-body-sm text-on-surface-variant">
                  {HELP_CONTACT.hours}
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>

      {toast ? (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 max-w-sm rounded-md border border-outline bg-dark-teal px-4 py-3 text-body-sm text-white shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </>
  );
}

function ContactCard({
  icon: Icon,
  title,
  primary,
  href,
  hint,
  actionLabel,
  external = false,
}: {
  icon: typeof Mail;
  title: string;
  primary: string;
  href: string;
  hint: string;
  actionLabel: string;
  external?: boolean;
}) {
  return (
    <article className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md">
      <div className="flex items-center gap-gutter-sm">
        <span className="flex h-9 w-9 items-center justify-center rounded bg-primary-container text-on-primary-container">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <h2 className="text-title-md font-semibold text-on-surface">{title}</h2>
      </div>
      <p className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface tabular-nums">
        {primary}
      </p>
      <p className="text-body-sm text-on-surface-variant">{hint}</p>
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className="mt-auto inline-flex w-fit items-center gap-1.5 text-label-lg font-medium text-primary hover:text-secondary"
      >
        {actionLabel}
        {external ? (
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        ) : null}
      </a>
    </article>
  );
}

function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(HELP_FAQS[0]?.id ?? null);

  return (
    <section className="flex flex-col rounded-md border border-outline bg-surface-container">
      <div className="border-b border-outline p-gutter-md lg:px-gutter-lg">
        <h2 className="text-headline-md font-semibold text-on-surface">
          Frequently asked questions
        </h2>
        <p className="text-body-sm text-on-surface-variant">
          Common questions from doctors using Speed 24/7.
        </p>
      </div>
      <ul className="divide-y divide-outline">
        {HELP_FAQS.map((faq) => {
          const open = openId === faq.id;
          return (
            <li key={faq.id}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : faq.id)}
                className="flex w-full items-start justify-between gap-gutter-md px-gutter-md py-gutter-md text-left hover:bg-surface-container-low lg:px-gutter-lg"
              >
                <span className="text-label-lg font-medium text-on-surface">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-on-surface-variant transition-transform ${
                    open ? "rotate-180" : ""
                  }`}
                  aria-hidden
                />
              </button>
              {open ? (
                <p className="px-gutter-md pb-gutter-md text-body-md leading-relaxed text-on-surface-variant lg:px-gutter-lg">
                  {faq.answer}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}