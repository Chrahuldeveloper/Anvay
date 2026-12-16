'use client';

import { Bricolage_Grotesque, Manrope } from "next/font/google";
import { ChangeEvent, useRef, useState } from "react";
import * as faceapi from "face-api.js";

const display = Bricolage_Grotesque({ subsets: ["latin"] });
const sans = Manrope({ subsets: ["latin"] });

const SPOTS = [[20, 24], [79, 20], [83, 70], [27, 80], [53, 9], [10, 55]];
const SIZES = [64, 56, 68, 58, 46, 48];
const STARS = [[8, 12], [35, 18], [68, 8], [92, 42], [70, 90], [45, 92], [6, 86], [38, 62], [64, 36], [94, 92]];
const AURORA = "linear-gradient(120deg,#8B7CFF 0%,#C9A7FF 45%,#FFB38A 100%)";

function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M16 7L7 24h18L16 7z" stroke="#C9A7FF" strokeOpacity="0.6" strokeWidth="1.8" />
      <circle cx="16" cy="7" r="4" fill="#8B7CFF" />
      <circle cx="7" cy="24" r="4" fill="#F5F3FF" />
      <circle cx="25" cy="24" r="4" fill="#FFB38A" />
    </svg>
  );
}

export default function Home() {

  const inputRef = useRef(null)

  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<
    { file: File; url: string }[]
  >([]);


  const [active, setActive] = useState<number | null>(null)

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

  console.log(files)

  console.log(previews)


  const cosineSimilarity = (a: Float32Array, b: Float32Array): number => {

    let dot = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i <= a.length; i++) {
      dot += a[i] * b[i]
      normA += a[i] * a[i]
      normB += b[i] * b[i]
    }

    return dot / (Math.sqrt(normA) * Math.sqrt(normB))

  }


  const MODEL_URL = '/models';

  const handSubmit = async () => {
    try {

      const threshold = 0.5

      if (files.length === 0) return;

      console.log(files)

      await faceapi.tf.setBackend('cpu');

      await faceapi.tf.ready();

      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);

      console.log("loaded")
      const extractFaces = await Promise.all(
        previews.map(async (item) => {
          const img = await faceapi.bufferToImage(item.file);
          const detection = await faceapi
            .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptor();

          return {
            name: item.file.name,
            descriptor: detection ? detection.descriptor : null,
          };
        })
      );

      console.log(extractFaces);

      const imagesWithFaces = extractFaces.filter((img)=>{return img.descriptor!==null})

      console.log('imagesWithFaces', imagesWithFaces)
      for (let i = 0; i < imagesWithFaces.length; i++) {
        for (let j = i + 1; j < imagesWithFaces.length; j++) {
          const similarity = cosineSimilarity(
            imagesWithFaces[i].descriptor!,
            imagesWithFaces[j].descriptor!
          );

          console.log({
            image1: imagesWithFaces[i].name,
            image2: imagesWithFaces[j].name,
            similarity: Number(similarity.toFixed(4)),
            isMatch: similarity > threshold,
          });
        }
      }


    } catch (error) {
      console.log(error)
    }

  }


  return (
    <>
      <div className="hidden min-h-dvh bg-[#07061A] lg:block" />
      <main className={`${sans.className} relative min-h-dvh overflow-x-hidden bg-[#07061A] text-[#F5F3FF] antialiased lg:hidden`} style={{ colorScheme: "dark" }}>
        <style>{`
        @keyframes spin { to { rotate: 360deg } }
        @keyframes rise { from { opacity: 0; transform: translateY(16px) } }
        @keyframes pop { from { opacity: 0; scale: 0.6 } }
        @keyframes float { 50% { margin-top: -10px } }
        @keyframes flow { to { stroke-dashoffset: -24 } }
        @keyframes breathe { 50% { opacity: .55; scale: 1.15 } }
        @keyframes comet { from { stroke-dashoffset: 100 } to { stroke-dashoffset: 0 } }
        @keyframes shine { to { background-position: -200% 0 } }
        @keyframes ripple { from { opacity: .7; scale: 1 } to { opacity: 0; scale: 2.2 } }
        .comet { stroke-dasharray: 4 96; animation: comet 2.8s linear infinite }
        .shine { background: linear-gradient(100deg,#F5F3FF 20%,#C9A7FF 38%,#FFB38A 50%,#F5F3FF 68%) 0 0 / 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: shine 8s linear infinite }
        .ripple { animation: ripple 3s ease-out infinite }
        .rise { animation: rise .7s cubic-bezier(.2,.8,.2,1) backwards }
        .pop { animation: pop .6s cubic-bezier(.3,1.5,.5,1) backwards }
        .float { animation: float 6s ease-in-out infinite }
        .flow { stroke-dasharray: 5 7; animation: flow 1.2s linear infinite }
        .spin-slow { animation: spin 14s linear infinite }
        .breathe { animation: breathe 6s ease-in-out infinite }
        button:focus-visible, a:focus-visible { outline: 2px solid #FFB38A; outline-offset: 3px }
        @media (prefers-reduced-motion: reduce) { .rise, .pop, .float, .flow, .spin-slow, .breathe, .comet, .shine, .ripple { animation: none } .comet, .ripple { display: none } }
      `}</style>

        {/* aurora backdrop */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(rgba(201,167,255,0.18)_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_at_50%_55%,#000,transparent_70%)]" />
        <div aria-hidden className="breathe pointer-events-none absolute -left-32 -top-24 h-96 w-96 rounded-full bg-[#5B45FF]/40 blur-[110px]" />
        <div aria-hidden className="pointer-events-none absolute -right-40 top-56 h-96 w-96 rounded-full bg-[#FF7A59]/20 blur-[120px]" />

        <header className="relative box-content flex h-16 items-center justify-between px-5 pt-[env(safe-area-inset-top)]">
          <div className={`${display.className} flex items-center gap-2 text-[19px] font-bold tracking-tight`}>
            <Logo /> Anvay
          </div>
          <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[12px] font-semibold tabular-nums backdrop-blur-xl">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FFB38A] shadow-[0_0_10px_2px_#FFB38A]" />
            {files.length} selected
          </span>
        </header>

        <section className="relative mx-auto max-w-xl px-5 pb-64 pt-6">
          <h1 className={`${display.className} shine pb-1 text-[50px] font-extrabold leading-[0.95] tracking-[-0.045em]`}>
            Your memories, connected.
          </h1>
          <p className="rise mt-3 text-[15px] text-[#A9A4CC]">Each photo becomes a node in your graph.</p>

          <input
            type="file"
            multiple
            accept="image/*,.pdf"
            ref={inputRef}
            onChange={handleFileChange}
            className="hidden"
          />

          {/* the graph */}
          <div className="rise relative -mx-5 mt-4 h-[360px]">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id="edge" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100">
                  <stop stopColor="#8B7CFF" />
                  <stop offset="1" stopColor="#FFB38A" />
                </linearGradient>
              </defs>
              {[22, 36, 48].map((r) => (
                <ellipse key={r} cx="50" cy="50" rx={r} ry={r * 0.88} fill="none" stroke="#C9A7FF" strokeOpacity="0.12" vectorEffect="non-scaling-stroke" />
              ))}
              {SPOTS.map(([x, y], i) => (
                <path key={i} className={previews[i] ? "flow" : ""} d={`M50 50 Q ${(50 + x) / 2 + (y - 50) * 0.22} ${(50 + y) / 2 - (x - 50) * 0.22} ${x} ${y}`} fill="none" stroke="url(#edge)" strokeOpacity={previews[i] ? 1 : 0.3} strokeWidth={previews[i] ? 1.8 : 1} vectorEffect="non-scaling-stroke" />
              ))}
              {SPOTS.map(([x, y], i) => (
                <path key={`comet-${i}`} className="comet" pathLength={100} d={`M${x} ${y} Q ${(50 + x) / 2 + (y - 50) * 0.22} ${(50 + y) / 2 - (x - 50) * 0.22} 50 50`} fill="none" stroke="#FFE3D1" strokeOpacity={previews[i] ? 1 : 0.45} strokeWidth="0.7" strokeLinecap="round" style={{ animationDelay: `${i * -0.47}s` }} />
              ))}
              {STARS.map(([x, y], i) => (
                <line key={i} x1={x} y1={y} x2={x} y2={y} stroke="#F5F3FF" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>

            {SPOTS.map(([x, y], i) => (
              <span key={i} className="float absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-[2px]" style={{ animationDelay: `${i * -0.9}s`, left: `${x}%`, top: `${y}%`, background: previews[i] ? AURORA : "rgba(201,167,255,0.25)", boxShadow: previews[i] ? "0 0 32px -2px rgba(139,124,255,0.85)" : "none" }}>
                {previews[i] ? (
                  <img src={previews[i].url} alt="" onClick={() => setActive(i)} className="pop cursor-pointer rounded-full border-2 border-[#07061A] object-cover transition duration-300 hover:scale-110" style={{ width: SIZES[i], height: SIZES[i] }} />
                ) : (
                  <span className="block rounded-full bg-[#141130]" style={{ width: SIZES[i] / 2.4, height: SIZES[i] / 2.4 }} />
                )}
              </span>
            ))}

            <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2">
              <div aria-hidden className="breathe absolute -inset-6 rounded-full bg-[#8B7CFF]/40 blur-2xl" />
              <div aria-hidden className="ripple pointer-events-none absolute inset-0 rounded-full border border-[#C9A7FF]" />
              <div aria-hidden className="ripple pointer-events-none absolute inset-0 rounded-full border border-[#FFB38A]" style={{ animationDelay: "-1.5s" }} />
              <div aria-hidden className="spin-slow absolute inset-0 rounded-full bg-[conic-gradient(#8B7CFF,#FFB38A,transparent_70%,#8B7CFF)]" />
              <button
                aria-label="Browse gallery"
                onClick={() => {
                  inputRef.current!.click()
                }}
                className="absolute inset-[3px] grid place-items-center rounded-full bg-[#100D29] text-4xl font-light transition active:scale-95"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-full border border-white/10 bg-white/[0.04] py-2 pl-5 pr-2 backdrop-blur-xl">
            <p className="text-[13px] font-medium text-[#A9A4CC]">
              {files.length === 0 ? "Your graph is empty" : `${files.length} selected`}
            </p>
            <button
              onClick={() => {
                inputRef.current!.click()
              }}
              className="rounded-full bg-[#F5F3FF] px-5 py-2.5 text-[13px] font-bold text-[#07061A] transition active:scale-95"
            >
              Browse gallery
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            {previews.map((item, index) => (
              <div key={`${item.file.name}-${index}`} className={`pop group relative aspect-square min-w-0 overflow-hidden rounded-3xl ring-1 ring-white/10 ${index === 0 ? "col-span-2 row-span-2" : ""}`}>
                <img src={item.url} alt={item.file.name} onClick={() => setActive(index)} className="h-full w-full cursor-zoom-in object-cover transition duration-500 group-hover:scale-105" />

                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07061A] to-transparent px-3 pb-2.5 pt-8">
                  <p className="truncate text-[12px] font-bold">{item.file.name}</p>
                  <p className="text-[11px] tabular-nums text-[#C9C4E8]">{(item.file.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>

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
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-[#07061A]/60 text-[11px] backdrop-blur-md"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* floating dock */}
        <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-20 mx-auto max-w-md rounded-[30px] border border-white/10 bg-[#110E2B]/80 p-2 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
          <button
            onClick={handSubmit}
            className={`${display.className} w-full rounded-[22px] py-4 text-[16px] font-bold text-[#0D0A24] transition active:scale-[0.98] ${files.length === 0 ? "opacity-40" : "shadow-[0_0_36px_-6px_#8B7CFF]"}`}
            style={{ background: AURORA }}
          >
            Build my graph
          </button>
          <nav className="mt-1 grid grid-cols-3 text-center text-[13px] font-semibold text-[#8D88B3]">
            <a className="rounded-[20px] bg-white/[0.08] py-2 text-[#F5F3FF]" href="#"><svg className="mx-auto mb-1" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 16V4m-5 5 5-5 5 5M5 20h14" /></svg>Upload</a>
            <a className="py-2 transition hover:text-white" href="#"><svg className="mx-auto mb-1" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5 5 18h14L12 5Zm0-2v4M3 19h4m10 0h4" /></svg>Graph</a>
            <a className="py-2 transition hover:text-white" href="#"><svg className="mx-auto mb-1" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0M16 3a4 4 0 0 1 0 8m2 3a7 7 0 0 1 4 7" /></svg>Shared</a>
          </nav>
        </div>

        {active !== null && previews.length > 0 && (
          <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="rise fixed inset-0 z-50 bg-[#07061A]/95 backdrop-blur-2xl">
            <div
              ref={(el) => {
                if (el && !el.dataset.ready) {
                  el.dataset.ready = "1"
                  el.scrollLeft = active * el.clientWidth
                }
              }}
              className="flex h-full snap-x snap-mandatory overflow-x-auto"
            >
              {previews.map((item) => (
                <figure key={item.url} className="flex h-full w-full shrink-0 snap-center flex-col items-center justify-center gap-4 p-5">
                  <img src={item.url} alt={item.file.name} className="pop max-h-[78%] max-w-full rounded-[28px] object-contain shadow-[0_30px_100px_-20px_rgba(139,124,255,0.6)]" />
                  <figcaption className="max-w-full truncate rounded-full bg-white/[0.07] px-4 py-2 text-[13px] text-[#C9C4E8]">{item.file.name}</figcaption>
                </figure>
              ))}
            </div>
            <button autoFocus onClick={() => setActive(null)} onKeyDown={(e) => { if (e.key === "Escape") setActive(null) }} aria-label="Close viewer" className="absolute right-4 top-[calc(env(safe-area-inset-top)+1rem)] grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/10">
              ✕
            </button>
          </div>
        )}
      </main>
    </>
  );
}