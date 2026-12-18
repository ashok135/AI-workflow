import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy — DeepMinute Studio & NilaTrack",
  description:
    "Privacy Policy for DeepMinute Studio and NilaTrack AI workflow automation.",
};

export default function PrivacyPage() {
  return (
    <div className="h-screen overflow-y-auto bg-slate-50 text-slate-800 px-6 py-12">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              DeepMinute Studio · NilaTrack
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Privacy Policy
            </h1>
            <p className="text-xs text-slate-500 mt-1">Last updated: December 18, 2026</p>
          </div>
          <Link
            href="/"
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            Back to Home
          </Link>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-bold text-slate-900">1. Purpose of This Application</h2>
          <p>
            DeepMinute Studio and NilaTrack (&quot;the App&quot;) form a private automation and
            operations dashboard operated by Ashok Kumar (
            <a href="mailto:ashokoracle135@gmail.com" className="text-blue-600 underline">
              ashokoracle135@gmail.com
            </a>
            ) to manage internal video rendering, content tracking, and authorized channel uploads.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-bold text-slate-900">2. Google User Data Accessed</h2>
          <p>
            When explicitly authorized via Google OAuth 2.0 by the account owner, the App requests
            only the minimum permissions needed for its configured workflows:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Uploading generated videos and thumbnails to the authorized YouTube channel.</li>
            <li>Archiving rendered video deliverables to the authorized Google Drive folder.</li>
            <li>Recording video metadata and publish links in the owner&apos;s Google Sheet.</li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-bold text-slate-900">3. How Data Is Used &amp; Stored</h2>
          <p>
            OAuth credentials and refresh tokens are stored privately on the owner&apos;s encrypted
            server infrastructure solely to execute owner-initiated or scheduled automation tasks.
            We do not sell, rent, trade, or share Google user data with third parties, advertisers,
            or external data brokers.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-bold text-slate-900">
            4. Limited Use &amp; Revocation
          </h2>
          <p>
            The App&apos;s use of information received from Google APIs adheres to the{" "}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 underline"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements. You can revoke access at any time via your{" "}
            <a
              href="https://myaccount.google.com/permissions"
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 underline"
            >
              Google Account Permissions
            </a>{" "}
            page or by contacting{" "}
            <a href="mailto:ashokoracle135@gmail.com" className="text-blue-600 underline">
              ashokoracle135@gmail.com
            </a>
            .
          </p>
        </section>

        <div className="pt-4 border-t border-slate-200 flex gap-4 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900 underline">
            Home
          </Link>
          <Link href="/terms" className="hover:text-slate-900 underline">
            Terms of Service
          </Link>
        </div>
      </div>
    </div>
  );
}
