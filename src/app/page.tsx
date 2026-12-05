export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/evernest-stacked-light.svg" alt="" width={220} height={160} className="mb-6 h-auto w-56" />
      <h1 className="text-4xl font-bold text-[#39473D]">Welcome to EverNest</h1>
      <p className="mt-4 text-lg text-gray-600">
        Preserve your child&apos;s memories, beautifully.
      </p>
    </main>
  );
}
