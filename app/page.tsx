
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
});

const sans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const photos = [
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=500",
  "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=500",
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=500",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=500",
  "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=500",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=500",
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=500",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500",
  "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=500",
  "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=500",
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?w=500",
  "https://images.unsplash.com/photo-1472396961693-142e6e269027?w=500",
];

export default function Home() {
  return (
    <main className={`${display.variable} ${sans.variable} min-h-screen bg-[#111012] font-[family-name:var(--font-sans)] text-[#f5f0eb]`}>
      <div className="mx-auto min-h-screen max-w-[1100px] px-5 pb-10 pt-7 sm:px-10 sm:pt-10">

        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d9b88f] text-[#17120f]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </svg>
            </div>
            <span className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight">
              anvay<span className="text-[#d9b88f]">.</span>
            </span>
          </div>
          <span className="text-xs tracking-[0.15em] text-[#827b7a] uppercase">
            Your visual space
          </span>
        </header>

        <section className="mx-auto mt-16 max-w-2xl text-center sm:mt-24">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d9b88f]/20 bg-[#d9b88f]/[0.07] px-4 py-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d9b88f]" />
            <span className="text-[10px] font-medium tracking-[0.2em] text-[#d9b88f] uppercase">
              A home for your memories
            </span>
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-5xl leading-[1.05] font-semibold tracking-[-0.06em] sm:text-7xl">
            Every picture.
            <br />
            <span className="text-[#d9b88f] italic">A little piece of you.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-[#9b9291] sm:text-base">
            Bring your favourite moments together. Choose photos from your
            device and give them a beautiful place to live.
          </p>
        </section>

        <section className="mx-auto mt-12 max-w-3xl sm:mt-16">
          <div className="group relative overflow-hidden rounded-[28px] border border-dashed border-[#d9b88f]/35 bg-gradient-to-br from-[#d9b88f]/[0.08] via-[#211d20] to-[#211d20] px-6 py-12 text-center transition hover:border-[#d9b88f]/60 sm:rounded-[36px] sm:px-12 sm:py-16">

            <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-[#d9b88f]/10 blur-[100px]" />
            <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-[#76536e]/15 blur-[100px]" />

            <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] border border-[#d9b88f]/20 bg-[#d9b88f]/10 text-[#d9b88f] shadow-2xl shadow-black/20 transition duration-500 group-hover:-translate-y-1 group-hover:scale-105">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-9 w-9">
                <path d="M12 16V4m-5 5 5-5 5 5" />
                <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
              </svg>
            </div>

            <h2 className="relative mt-7 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight sm:text-3xl">
              Bring your memories in
            </h2>

            <p className="relative mx-auto mt-3 max-w-sm text-sm leading-6 text-[#9b9291]">
              Choose the photos you love from your device gallery.
              Your memories deserve a beautiful space.
            </p>

            <div className="relative mt-8 inline-flex items-center gap-3 rounded-2xl bg-[#d9b88f] px-7 py-4 text-sm font-semibold text-[#211912] shadow-xl shadow-[#d9b88f]/10 transition hover:-translate-y-0.5 hover:bg-[#e8cba8]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="m21 15-5-5L5 21" />
              </svg>
              Choose from gallery
            </div>

            <p className="relative mt-5 text-[11px] text-[#756e6d]">
              JPG, PNG, WEBP · Your device, your memories
            </p>
          </div>
        </section>

        {/* Decorative gallery preview */}
        <section className="mx-auto mt-16 max-w-3xl sm:mt-20">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#b69b7c] uppercase">
                A little inspiration
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold sm:text-2xl">
                Moments worth keeping
              </h3>
            </div>
            <span className="text-xs text-[#766f70]">The possibilities</span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
            {photos.map((photo, index) => (
              <div
                key={photo}
                className={`group relative overflow-hidden rounded-2xl bg-[#242022] ${
                  index === 1 || index === 6
                    ? "aspect-[3/4]"
                    : "aspect-square"
                }`}
              >
                <img
                  src={photo}
                  alt="Gallery inspiration"
                  className="h-full w-full object-cover opacity-75 transition duration-700 group-hover:scale-110 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-60" />
              </div>
            ))}
          </div>

          <p className="mt-5 text-center text-[11px] text-[#70696a]">
            A glimpse of what your visual space could look like.
          </p>
        </section>

        {/* Bottom */}
        <footer className="mx-auto mt-16 flex max-w-3xl flex-col items-center justify-between gap-3 border-t border-white/[0.07] py-7 text-center sm:flex-row">
          <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-[#b9aeaa]">
            anvay<span className="text-[#d9b88f]">.</span>
          </span>
          <p className="text-[11px] text-[#716a6b]">
            Made for the moments that matter.
          </p>
        </footer>
      </div>
    </main>
  );
}
