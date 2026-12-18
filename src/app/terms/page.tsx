import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service — DeepMinute Studio & NilaTrack",
  description:
    "Terms of Service for DeepMinute Studio and NilaTrack AI workflow automation.",
};

export default function TermsPage() {
  return (
    <div className="h-screen overflow-y-auto bg-slate-50 text-slate-800 px-6 py-12">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              DeepMinute Studio · NilaTrack
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Terms of Service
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
          <h2 className="text-base font-bold text-slate-900">1. Acceptance of Terms</h2>
          <p>
            By accessing or connecting an account to DeepMinute Studio and NilaTrack (&quot;the
            Service&quot;), you agree to these Terms of Service and confirm that you are authorized
            to manage the connected Google, YouTube, and Drive resources.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-bold text-slate-900">2. Permitted Use</h2>
          <p>
            The Service is a private workflow orchestration and publishing tool intended solely for
            authorized content creation, asset archival, and channel management. Automated actions
            must comply with YouTube Terms of Service and applicable platform policies.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-bold text-slate-900">3. Service Availability</h2>
          <p>
            The Service is provided on an &quot;as-is&quot; basis without warranties of
            uninterrupted availability. Access may be paused, modified, or revoked at any time by
            the administrator or by revoking Google OAuth permissions.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600">
          <h2 className="text-base font-bold text-slate-900">4. Contact</h2>
          <p>
            For questions regarding these terms or account access, contact{" "}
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
          <Link href="/privacy" className="hover:text-slate-900 underline">
            Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}
