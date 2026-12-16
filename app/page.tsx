'use client';

import { Gabarito } from "next/font/google";
import { ChangeEvent, useRef, useState } from "react";
import * as faceapi from "face-api.js";

const font = Gabarito({ subsets: ["latin"] });

// x %, y %, tilt in degrees
const PINS = [[20, 17, -8], [78, 14, 7], [81, 58, -5], [24, 82, 6], [72, 87, -7], [17, 49, 5]];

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
      <div className="hidden min-h-dvh bg-[radial-gradient(90%_45%_at_50%_55%,rgba(34,211,238,0.10),transparent_70%),linear-gradient(165deg,#02040A_0%,#061226_45%,#072A33_100%)] lg:block" />
      <main style={{ colorScheme: "dark" }} className={`${font.className} isolate min-h-dvh overflow-x-hidden text-white antialiased lg:hidden`}>
        <style>{`
        @keyframes drop { from { opacity: 0; scale: 1.5 } }
        @keyframes sway { 50% { rotate: 2deg } }
        .drop { animation: drop .45s cubic-bezier(.3,1.4,.5,1) backwards }
        .sway { animation: sway 5s ease-in-out infinite }
        button:focus-visible, a:focus-visible { outline: 3px solid #5EEAD4; outline-offset: 3px }
        @media (prefers-reduced-motion: reduce) { .drop, .sway { animation: none } }
      `}</style>

        <div aria-hidden className="fixed inset-0 -z-10 bg-[radial-gradient(90%_45%_at_50%_55%,rgba(34,211,238,0.10),transparent_70%),linear-gradient(165deg,#02040A_0%,#061226_45%,#072A33_100%)]" />

        <header className="box-content flex h-16 items-center justify-between px-5 pt-[env(safe-area-inset-top)]">
          <span className="text-[24px] font-black tracking-tight">anvay</span>
          <nav className="flex rounded-full bg-black/20 p-1 text-[13px] font-semibold">
            <a className="rounded-full bg-white px-3.5 py-1.5 text-black" href="#">Upload</a>
            <a className="px-3.5 py-1.5" href="#">Graph</a>
            <a className="px-3.5 py-1.5" href="#">Shared</a>
          </nav>
        </header>

        <section className="mx-auto max-w-xl px-5 pb-40 pt-5">
          <h1 className="text-[54px] font-black leading-[0.9] tracking-[-0.04em]">Your memories, connected.</h1>
          <p className="mt-3 text-[16px] font-medium text-[#8A9BB0]">Each photo becomes a node in your graph.</p>

          <input
            type="file"
            multiple
            accept="image/*,.pdf"
            ref={inputRef}
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="relative mt-6 h-[420px]">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <polygon points={PINS.slice().sort((a, b) => Math.atan2(a[1] - 50, a[0] - 50) - Math.atan2(b[1] - 50, b[0] - 50)).map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="#5EEAD4" strokeOpacity="0.45" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              {PINS.map(([x, y], i) => (
                <line key={i} x1="50" y1="50" x2={x} y2={y} stroke="#5EEAD4" strokeOpacity={previews[i] ? 1 : 0.45} strokeWidth={previews[i] ? 2.5 : 1.5} strokeDasharray={previews[i] ? undefined : "4 6"} vectorEffect="non-scaling-stroke" />
              ))}
            </svg>

            {PINS.map(([x, y, tilt], i) => (
              <div key={i} className="absolute w-24 -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%`, rotate: `${tilt}deg` }}>
                {previews[i] ? (
                  <div key={previews[i].url} className="drop">
                    <img src={previews[i].url} alt="" onClick={() => setActive(i)} className="sway h-28 w-24 cursor-pointer bg-white object-cover p-1.5 pb-4 shadow-[0_14px_24px_-8px_rgba(0,0,0,0.55)]" />
                  </div>
                ) : (
                  <div className="mx-auto h-24 w-20 border-2 border-dashed border-white/40 bg-white/10 backdrop-blur" />
                )}
                <span aria-hidden className="absolute -top-1.5 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-[#5EEAD4] shadow-[0_3px_5px_rgba(0,0,0,0.4)]" />
              </div>
            ))}

            <button
              aria-label="Browse gallery"
              onClick={() => {
                inputRef.current!.click()
              }}
              className="absolute left-1/2 top-1/2 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#5EEAD4] text-5xl font-medium text-[#04121C] shadow-[0_8px_0_#14877A] active:shadow-[0_2px_0_#14877A]"
            >
              +
            </button>
          </div>

          <div className="mt-6 rounded-[28px] border border-white/10 bg-[#07111F] p-4 text-white backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[16px] font-bold">
                {files.length === 0 ? "Your graph is empty" : `${files.length} selected`}
              </p>
              <button
                onClick={() => {
                  inputRef.current!.click()
                }}
                className="rounded-full bg-white/10 px-4 py-2 text-[14px] font-bold text-white"
              >
                Browse gallery
              </button>
            </div>

            {previews.map((item, index) => (
              <div key={`${item.file.name}-${index}`} className="mt-3 flex items-center gap-3 border-t border-white/10 pt-3">
                <img src={item.url} alt={item.file.name} onClick={() => setActive(index)} className="h-16 w-16 shrink-0 cursor-zoom-in rounded-2xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold">{item.file.name}</p>
                  <p className="text-[13px] text-[#8A9BB0]">{(item.file.size / (1024 * 1024)).toFixed(2)} MB</p>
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
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-[12px]"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>

        <div className="fixed inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#02040A] to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-8">
          <button
            onClick={handSubmit}
            className={`mx-auto block w-full max-w-xl rounded-full bg-gradient-to-r from-[#2563EB] to-[#0E7490] py-5 text-[18px] font-extrabold text-white shadow-[0_14px_40px_-12px_#1D6FB8] transition active:scale-[0.98] ${files.length === 0 ? "opacity-60" : ""}`}
          >
            Build my graph
          </button>
        </div>

        {active !== null && previews.length > 0 && (
          <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 bg-[#02040A]">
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
                <figure key={item.url} className="flex h-full w-full shrink-0 snap-center items-center justify-center p-6">
                  <div className="drop flex max-h-[80%] max-w-full flex-col bg-white p-3 text-[#04121C]">
                    <img src={item.url} alt={item.file.name} className="max-h-[60vh] max-w-full object-contain" />
                    <figcaption className="w-0 min-w-full truncate pt-3 text-center text-[15px] font-bold">{item.file.name}</figcaption>
                  </div>
                </figure>
              ))}
            </div>
            <button autoFocus onClick={() => setActive(null)} onKeyDown={(e) => { if (e.key === "Escape") setActive(null) }} aria-label="Close viewer" className="absolute right-4 top-[calc(env(safe-area-inset-top)+1rem)] grid h-11 w-11 place-items-center rounded-full bg-[#5EEAD4] text-[#04121C]">
              ✕
            </button>
          </div>
        )}
      </main>
    </>
  );
}