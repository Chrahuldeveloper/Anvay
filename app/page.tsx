'use client';

import { Inter } from "next/font/google";
import { ChangeEvent, useRef, useState } from "react";
import * as faceapi from "face-api.js";

const sans = Inter({ subsets: ["latin"] });

const SPOTS = [[22, 30], [76, 24], [82, 68], [30, 76], [52, 14], [12, 58]];
const GLOW = "linear-gradient(135deg,#FFFFFF 0%,#FFFFFF 50%,#B4B4B4 100%)";

function Logo() {
  return (
    <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M16 7L7 24h18L16 7z" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.8" />
      <circle cx="16" cy="7" r="4" fill="#fff" />
      <circle cx="7" cy="24" r="4" fill="#fff" />
      <circle cx="25" cy="24" r="4" fill="#FFFFFF" />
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
      <div className="hidden min-h-dvh bg-black lg:block" />
      <main className={`${sans.className} lg:hidden min-h-dvh bg-[#000000] text-[#EDEDED] antialiased`} style={{ colorScheme: "dark" }}>
        <style>{`
        @keyframes shine { to { background-position: -200% 0 } }
        @keyframes spin { to { rotate: 360deg } }
        @keyframes drift { 50% { translate: 8vw 6vh; scale: 1.2 } }
        .metal { background: linear-gradient(100deg,#8A8A8A,#fff 25%,#FFFFFF 45%,#fff 65%,#8A8A8A) 0 0 / 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: shine 7s linear infinite }
        .beam { animation: spin 8s linear infinite }
        .orbit { animation: spin 40s linear infinite }
        .drift { animation: drift 16s ease-in-out infinite }
        @keyframes rise { from { opacity: 0; transform: translateY(16px) } }
        @keyframes pop { from { opacity: 0; scale: 0.5 } }
        @keyframes float { 50% { margin-top: -9px } }
        @keyframes flow { to { stroke-dashoffset: -24 } }
        @keyframes halo { 0% { box-shadow: 0 0 0 0 rgba(255,255,255,0.35) } 100% { box-shadow: 0 0 0 28px rgba(255,255,255,0) } }
        .rise { animation: rise .7s cubic-bezier(.2,.8,.2,1) backwards }
        .pop { animation: pop .6s cubic-bezier(.3,1.5,.5,1) backwards }
        .float { animation: float 6s ease-in-out infinite }
        .flow { stroke-dasharray: 6 6; animation: flow 1.4s linear infinite }
        .halo { animation: halo 2.4s ease-out infinite }
        @media (prefers-reduced-motion: reduce) { .rise, .pop, .float, .flow, .halo, .metal, .beam, .orbit, .drift { animation: none } }
      `}</style>

        <div aria-hidden className="drift pointer-events-none fixed -top-40 left-1/4 h-[420px] w-[420px] rounded-full bg-[#FFFFFF]/[0.06] blur-[120px]" />

        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-white/[0.08] bg-[#000000]/95 pb-[env(safe-area-inset-bottom)] text-center text-[13px] font-medium text-[#8F8F8F] backdrop-blur-xl">
          <div className="mb-6 hidden items-center gap-2 px-2.5 py-2 text-[15px] font-semibold text-white">
            <Logo /> Anvay
          </div>
          <a className="py-4 text-white" href="#">Upload</a>
          <a className="py-4 transition hover:text-white" href="#">Graph</a>
          <a className="py-4 transition hover:text-white" href="#">Shared</a>
        </nav>

        <header className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5 pt-[env(safe-area-inset-top)] box-content">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <span className=""><Logo /></span>
            Upload
          </div>
          <span className="text-[13px] tabular-nums text-[#8F8F8F]">{files.length} selected</span>
        </header>

        <section className="relative mx-auto max-w-5xl px-5 pb-48 pt-8">
          <h1 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] metal">Your memories, connected.</h1>
          <p className="mt-1.5 text-[14px] text-[#8F8F8F]">Each photo becomes a node in your graph.</p>

          <input
            type="file"
            multiple
            accept="image/*,.pdf"
            ref={inputRef}
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="rise relative overflow-hidden mt-6 rounded-[28px] bg-gradient-to-b from-white/20 via-white/[0.06] to-white/[0.02] p-px shadow-[0_40px_100px_-40px_rgba(255,255,255,0.45)]">
            <div aria-hidden className="beam pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[200%] bg-[conic-gradient(transparent_0_78%,#FFFFFF_90%,transparent_100%)]" style={{ translate: "-50% -50%" }} />
            <div className="relative overflow-hidden rounded-[27px] bg-[#0A0A0A]">
              <div className="relative h-72 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.22),transparent_62%),radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] bg-[size:100%_100%,22px_22px]">
                <div className="pointer-events-none absolute left-1/2 top-1/2 hidden aspect-square h-[68%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07] shadow-[0_0_0_90px_rgba(255,255,255,0.012),inset_0_0_80px_rgba(255,255,255,0.08)]" />
                <div aria-hidden className="orbit pointer-events-none absolute left-1/2 top-1/2 aspect-square h-[82%] rounded-full border border-dashed border-[#FFFFFF]/20" style={{ translate: "-50% -50%" }}>
                  <span className="absolute -top-1 left-1/2 h-2 w-2 rounded-full bg-[#FFFFFF] shadow-[0_0_16px_4px_rgba(255,255,255,0.7)]" />
                </div>
                <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                  {SPOTS.map(([x, y], i) => (
                    <line key={i} className={previews[i] ? "flow" : ""} x1="50" y1="50" x2={x} y2={y} stroke="#FFFFFF" strokeOpacity={previews[i] ? 0.6 : 0.16} strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  ))}
                </svg>

                {SPOTS.map(([x, y], i) => (
                  <span key={i} className="float absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-[2px]" style={{ animationDelay: `${i * -0.9}s`, left: `${x}%`, top: `${y}%`, background: previews[i] ? GLOW : "rgba(255,255,255,0.14)" }}>
                    {previews[i] ? (
                      <img src={previews[i].url} alt="" onClick={() => setActive(i)} className="pop cursor-pointer transition duration-300 hover:scale-110 h-14 w-14 rounded-full object-cover" />
                    ) : (
                      <span className="block h-5 w-5 rounded-full bg-[#171717]" />
                    )}
                  </span>
                ))}

                <button
                  aria-label="Browse gallery"
                  onClick={() => {
                    inputRef.current!.click()
                  }}
                  className="halo absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-3xl font-light text-[#0A0A0A] shadow-[0_0_60px_-6px_rgba(255,255,255,0.9)] transition hover:brightness-110"
                  style={{ background: GLOW }}
                >
                  +
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-4">
                <p className="text-[13px] text-[#8F8F8F]">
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

          <div className="mt-6 grid grid-cols-3 gap-2">
            {previews.length === 0 && (
              <p className="col-span-2 hidden rounded-2xl border border-white/[0.08] bg-white/[0.02] px-5 py-10 text-center text-[13px] text-[#8F8F8F]">
                Photos you add will be listed here.
              </p>
            )}
            {previews.map((item, index) => (
              <div key={`${item.file.name}-${index}`} className="pop group relative min-w-0">
                <img src={item.url} alt={item.file.name} onClick={() => setActive(index)} className="cursor-zoom-in transition duration-500 group-hover:brightness-110 active:scale-95 aspect-square w-full rounded-xl object-cover ring-1 ring-inset ring-white/10" />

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
                <p className="text-[12px] text-[#8F8F8F]">{(item.file.size / (1024 * 1024)).toFixed(2)} MB</p>
              </div>
            ))}
          </div>

          <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+3.25rem)] z-10 bg-[#000000] px-5 py-3">
            <button
              onClick={handSubmit}
              className={`w-full rounded-xl bg-gradient-to-b from-[#FFFFFF] to-[#D4D4D4] px-6 py-3.5 text-[14px] font-semibold text-[#000000] transition hover:brightness-95 ${files.length === 0 ? "opacity-40" : ""}`}
            >
              Build my graph
            </button>
          </div>
        </section>

        {active !== null && previews.length > 0 && (
          <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="rise fixed inset-0 z-50 bg-black/95 backdrop-blur-xl">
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
                  <img src={item.url} alt={item.file.name} className="pop max-h-[80%] max-w-full rounded-2xl object-contain" />
                  <figcaption className="max-w-full truncate text-[13px] text-[#8F8F8F]">{item.file.name}</figcaption>
                </figure>
              ))}
            </div>
            <button autoFocus onClick={() => setActive(null)} onKeyDown={(e) => { if (e.key === "Escape") setActive(null) }} aria-label="Close viewer" className="absolute right-4 top-[calc(env(safe-area-inset-top)+1rem)] grid h-10 w-10 place-items-center rounded-full bg-white/10">
              ✕
            </button>
          </div>
        )}
      </main>
    </>
  );
}