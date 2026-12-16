'use client';

import { Inter } from "next/font/google";
import { ChangeEvent, useRef, useState } from "react";

const sans = Inter({ subsets: ["latin"] });

// Node positions (in %) for the graph preview
const SPOTS = [[22, 30], [76, 24], [82, 68], [30, 76], [52, 14], [12, 58]];
const GLOW = "linear-gradient(135deg,#FFFFFF 0%,#C9CDD3 50%,#8E949D 100%)";

function Logo() {
  return (
    <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M16 7L7 24h18L16 7z" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.8" />
      <circle cx="16" cy="7" r="4" fill="#fff" />
      <circle cx="7" cy="24" r="4" fill="#fff" />
      <circle cx="25" cy="24" r="4" fill="#AEB4BD" />
    </svg>
  );
}

export default function Home() {

  const inputRef = useRef(null)

  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<
    { file: File; url: string }[]
  >([]);


  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {

    if (!e.target.files) {
      console.log("no files")
    }

    const selectedFiles = Array.from(e.target.files ?? []);

    const Previews = selectedFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file)
    }));
    setFiles((prev: any) => [...prev, ...selectedFiles]);

    setPreviews((prev) => [...prev, ...Previews]);

  }

  const handSubmit = async () => {
    try {

      if (files.length === 0) return;

      console.log(files)

    } catch (error) {
      console.log(error)
    }

  }




  return (
    <main className={`${sans.className} min-h-dvh bg-[#08080A] text-[#EDEDEF] antialiased lg:pl-56`} style={{ colorScheme: "dark" }}>
      {/* Tabs on mobile, sidebar on web */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-white/[0.08] bg-[#0B0B0E]/95 pb-[env(safe-area-inset-bottom)] text-center text-[13px] font-medium text-[#8B8B94] backdrop-blur-xl lg:inset-y-0 lg:right-auto lg:flex lg:w-56 lg:flex-col lg:gap-0.5 lg:border-r lg:border-t-0 lg:p-3 lg:text-left">
        <div className="mb-6 hidden items-center gap-2 px-2.5 py-2 text-[15px] font-semibold text-white lg:flex">
          <Logo /> Anvay
        </div>
        <a className="py-4 text-white lg:rounded-lg lg:bg-white/[0.07] lg:px-2.5 lg:py-2" href="#">Upload</a>
        <a className="py-4 transition hover:text-white lg:px-2.5 lg:py-2" href="#">Graph</a>
        <a className="py-4 transition hover:text-white lg:px-2.5 lg:py-2" href="#">Shared</a>
      </nav>

      <header className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5 pt-[env(safe-area-inset-top)] box-content lg:px-8">
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <span className="lg:hidden"><Logo /></span>
          Upload
        </div>
        <span className="text-[13px] tabular-nums text-[#8B8B94]">{files.length} selected</span>
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-48 pt-8 lg:grid lg:h-[calc(100dvh-4rem)] lg:min-h-[640px] lg:max-w-none lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_auto_minmax(0,1fr)_auto] lg:gap-x-8 lg:p-6">
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] lg:col-start-2 lg:row-start-1 lg:pt-3 lg:text-[28px]">Add photos</h1>
        <p className="mt-1.5 text-[14px] text-[#8B8B94] lg:col-start-2 lg:row-start-2">Each photo becomes a node in your graph.</p>

        <input
          type="file"
          multiple
          accept="image/*,.pdf"
          ref={inputRef}
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="mt-6 rounded-[28px] lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:mt-0 bg-gradient-to-b from-white/20 via-white/[0.06] to-white/[0.02] p-px shadow-[0_40px_100px_-40px_rgba(190,198,210,0.45)]">
          <div className="overflow-hidden rounded-[27px] bg-[#0C0C11] lg:flex lg:h-full lg:flex-col">
            <div className="relative h-72 bg-[radial-gradient(circle_at_50%_50%,rgba(190,198,210,0.22),transparent_62%),radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] bg-[size:100%_100%,22px_22px] lg:h-auto lg:flex-1">
              <div className="pointer-events-none absolute left-1/2 top-1/2 hidden aspect-square h-[68%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07] shadow-[0_0_0_90px_rgba(255,255,255,0.012),inset_0_0_80px_rgba(190,198,210,0.08)] lg:block" />
              <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                {SPOTS.map(([x, y], i) => (
                  <line key={i} x1="50" y1="50" x2={x} y2={y} stroke="#D5D9DF" strokeOpacity={previews[i] ? 0.6 : 0.16} strokeWidth="1" vectorEffect="non-scaling-stroke" />
                ))}
              </svg>

              {SPOTS.map(([x, y], i) => (
                <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-[2px]" style={{ left: `${x}%`, top: `${y}%`, background: previews[i] ? GLOW : "rgba(255,255,255,0.14)" }}>
                  {previews[i] ? (
                    <img src={previews[i].url} alt="" className="h-14 w-14 rounded-full object-cover lg:h-28 lg:w-28" />
                  ) : (
                    <span className="block h-5 w-5 rounded-full bg-[#14141B]" />
                  )}
                </span>
              ))}

              <button
                aria-label="Browse gallery"
                onClick={() => {
                  inputRef.current!.click()
                }}
                className="absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-3xl font-light text-[#0C0C11] shadow-[0_0_60px_-6px_rgba(190,198,210,0.9)] transition hover:brightness-110"
                style={{ background: GLOW }}
              >
                +
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-4">
              <p className="text-[13px] text-[#8B8B94]">
                {files.length === 0 ? "Your graph is empty" : `${files.length} selected`}
              </p>
              <button
                onClick={() => {
                  inputRef.current!.click()
                }}
                className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-[13px] font-medium transition hover:bg-white/[0.12]"
              >
                Browse gallery
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2 lg:col-start-2 lg:row-start-3 lg:min-h-0 lg:grid-cols-2 lg:content-start lg:gap-3 lg:overflow-y-auto">
          {previews.length === 0 && (
            <p className="col-span-2 hidden rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-10 text-center text-[13px] text-[#8B8B94] lg:block">
              Photos you add will be listed here.
            </p>
          )}
          {previews.map((item, index) => (
            <div key={`${item.file.name}-${index}`} className="relative min-w-0">
              <img src={item.url} alt={item.file.name} className="aspect-square w-full rounded-xl object-cover ring-1 ring-inset ring-white/10" />

              <button
                aria-label={`Remove ${item.file.name}`}
                onClick={() => {
                  URL.revokeObjectURL(item.url);

                  setPreviews((prev) =>
                    prev.filter((_, i) => i !== index)
                  );

                  setFiles((prev) =>
                    prev.filter((_, i) => i !== index)
                  );
                }}
                className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-[11px] backdrop-blur"
              >
                ✕
              </button>

              <p className="mt-2 truncate text-[12px] font-medium">{item.file.name}</p>
              <p className="text-[12px] text-[#8B8B94]">{(item.file.size / (1024 * 1024)).toFixed(2)} MB</p>
            </div>
          ))}
        </div>

        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+3.25rem)] z-10 bg-[#08080A] px-5 py-3 lg:static lg:col-start-2 lg:row-start-4 lg:border-t lg:border-white/[0.08] lg:px-0 lg:pb-0 lg:pt-4">
          <button
            onClick={handSubmit}
            className={`w-full rounded-xl bg-gradient-to-b from-white to-[#D9D9E0] px-6 py-3.5 text-[14px] font-semibold text-[#08080A] transition hover:brightness-95 ${files.length === 0 ? "opacity-40" : ""}`}
          >
            Build my graph
          </button>
        </div>
      </section>
    </main>
  );
}