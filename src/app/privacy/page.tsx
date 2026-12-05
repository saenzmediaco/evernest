// The same policy the phone app shows (mobile/src/lib/privacy.ts is the one source of truth).
import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from '../../../mobile/src/lib/privacy';

export const metadata = { title: 'Privacy policy · EverNest' };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-[#1D1D1B]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/evernest-horizontal-light.svg" alt="EverNest" width={180} height={50} className="mb-10 h-auto w-44" />
      <h1 className="text-3xl font-semibold">Privacy policy</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated {PRIVACY_UPDATED}</p>
      {PRIVACY_SECTIONS.map((sec) => (
        <section key={sec.title} className="mt-8">
          <h2 className="text-xl font-semibold">{sec.title}</h2>
          {sec.body.map((p, i) => (
            <p key={i} className="mt-3 leading-relaxed text-gray-700">
              {p}
            </p>
          ))}
        </section>
      ))}
    </main>
  );
}
