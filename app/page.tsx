
'use client';

import { ChangeEvent, useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import { useRouter } from "next/navigation";

const font = {
  className: "[font-family:-apple-system,BlinkMacSystemFont,'SF_Pro_Display','Inter','Helvetica_Neue',sans-serif]"
};

type Preview = { file: File; url: string };

function Graph3D({
  previews,
  onOpen,
  onAdd
}: {
  previews: Preview[];
  onOpen: (i: number) => void;
  onAdd: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const data = useRef(previews);
  const images = useRef(new Map<string, HTMLImageElement>());
  const view = useRef({
    x: 0,
    y: -0.3,
    down: false,
    moved: 0,
    px: 0,
    py: 0
  });
  const hits = useRef<{ i: number; x: number; y: number; r: number }[]>([]);

  data.current = previews;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const sphere = (i: number, n: number, r: number) => {
      const y = 1 - (2 * (i + 0.5)) / n;
      const s = Math.sqrt(1 - y * y);
      const a = i * 2.39996;

      return [
        Math.cos(a) * s * r,
        y * r,
        Math.sin(a) * s * r
      ];
    };

    const dust = Array.from({ length: 70 }, (_, i) => sphere(i, 70, 1));

    const links = dust.flatMap((p, i) =>
      dust
        .map((q, j) => [
          Math.hypot(
            p[0] - q[0],
            p[1] - q[1],
            p[2] - q[2]
          ),
          j
        ])
        .sort((a, b) => a[0] - b[0])
        .slice(1, 3)
        .map(([, j]) => [i, j])
    );

    let frame = 0;

    const draw = () => {
      const v = view.current;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const d = window.devicePixelRatio || 1;

      if (
        canvas.width !== Math.round(w * d) ||
        canvas.height !== Math.round(h * d)
      ) {
        canvas.width = Math.round(w * d);
        canvas.height = Math.round(h * d);
      }

      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (!v.down && !still) v.x += 0.0025;

      const wide = w >= 1024;
      const cx = wide ? w * 0.64 : w / 2;
      const cy = h * (wide ? 0.5 : 0.45);
      const R = Math.min(w, h) * (wide ? 0.38 : 0.34);
      const size = Math.max(1, Math.min(w, h) / 650);

      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.15 + (i % 5) * 0.09})`;

        ctx.fillRect(
          (i * 137.5 + v.x * (6 + (i % 3) * 8) + w * 10) % w,
          (i * 91.7) % h,
          1 + (i % 7 === 0 ? 1 : 0),
          1 + (i % 7 === 0 ? 1 : 0)
        );
      }

      const project = ([x, y, z]: number[]) => {
        const x1 = x * Math.cos(v.x) - z * Math.sin(v.x);
        const z1 = x * Math.sin(v.x) + z * Math.cos(v.x);

        const y1 = y * Math.cos(v.y) - z1 * Math.sin(v.y);
        const z2 = y * Math.sin(v.y) + z1 * Math.cos(v.y);

        const s = 3 / (3 + z2);

        return {
          x: cx + x1 * R * s,
          y: cy + y1 * R * s,
          s,
          z: z2
        };
      };

      const line = (
        a: { x: number; y: number },
        b: { x: number; y: number },
        color: string
      ) => {
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      };

      const pts = dust.map(project);

      links.forEach(([i, j]) => {
        line(
          pts[i],
          pts[j],
          `rgba(148,163,184,${0.14 * pts[i].s ** 3})`
        );
      });

      pts.forEach((p) => {
        ctx.fillStyle = `rgba(210,210,215,${Math.max(0.1, 0.5 - p.z * 0.4)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2 * p.s, 0, 7);
        ctx.fill();
      });

      const list = data.current;
      const center = project([0, 0, 0]);
      const t = performance.now() / 2500;

      const nodes = list.map((item, i) => ({
        item,
        i,
        ...project(
          sphere(i, list.length, list.length === 1 ? 0.7 : 0.85)
        )
      }));

      nodes.forEach((n) => {
        line(center, n, "rgba(148,163,184,0.38)");

        const k = still ? 0.5 : (t + n.i * 0.17) % 1;

        ctx.fillStyle = "#A5B4FC";
        ctx.beginPath();

        ctx.arc(
          center.x + (n.x - center.x) * k,
          center.y + (n.y - center.y) * k,
          2.5,
          0,
          7
        );

        ctx.fill();
      });

      hits.current = [];

      [...nodes, { ...center, item: null, i: -1 }]
        .sort((a, b) => b.z - a.z)
        .forEach((n) => {
          const r = (n.item ? 28 : 36) * n.s * size;

          ctx.save();

          ctx.shadowColor = n.item ? "#818CF8" : "#A5B4FC";
          ctx.shadowBlur = 30;
          ctx.fillStyle = n.item ? "#202127" : "#A5B4FC";

          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, 7);
          ctx.fill();

          ctx.shadowBlur = 0;

          if (n.item) {
            let img = images.current.get(n.item.url);

            if (!img) {
              img = new Image();
              img.src = n.item.url;
              images.current.set(n.item.url, img);
            }

            if (img.complete && img.naturalWidth) {
              const side = Math.min(
                img.naturalWidth,
                img.naturalHeight
              );

              ctx.clip();

              ctx.drawImage(
                img,
                (img.naturalWidth - side) / 2,
                (img.naturalHeight - side) / 2,
                side,
                side,
                n.x - r,
                n.y - r,
                r * 2,
                r * 2
              );
            }

            ctx.strokeStyle = "white";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          } else {
            ctx.fillStyle = "#111318";
            ctx.font = `${r * 1.2}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("+", n.x, n.y);
          }

          ctx.restore();

          hits.current.push({
            i: n.i,
            x: n.x,
            y: n.y,
            r
          });
        });

      frame = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="3D preview of your photo graph. Drag to rotate."
      className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
      onPointerDown={(e) => {
        Object.assign(view.current, {
          down: true,
          moved: 0,
          px: e.clientX,
          py: e.clientY
        });

        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const v = view.current;

        if (!v.down) return;

        const dx = e.clientX - v.px;
        const dy = e.clientY - v.py;

        v.x -= dx * 0.006;
        v.y = Math.max(
          -1.2,
          Math.min(1.2, v.y - dy * 0.006)
        );

        v.moved += Math.abs(dx) + Math.abs(dy);

        v.px = e.clientX;
        v.py = e.clientY;
      }}
      onPointerCancel={() => {
        view.current.down = false;
      }}
      onPointerUp={(e) => {
        view.current.down = false;

        if (view.current.moved > 6) return;

        const box = e.currentTarget.getBoundingClientRect();

        const hit = [...hits.current]
          .reverse()
          .find(
            (n) =>
              Math.hypot(
                e.clientX - box.left - n.x,
                e.clientY - box.top - n.y
              ) < n.r
          );

        if (hit) hit.i < 0 ? onAdd() : onOpen(hit.i);
      }}
    />
  );
}

export default function page() {
  
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [active, setActive] = useState<number | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) {
      console.log("no files");
    }

    const selectedFiles = Array.from(e.target.files ?? []);

    const Previews = selectedFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file)
    }));

    setFiles((prev: any) => [...prev, ...selectedFiles]);
    setPreviews((prev) => [...prev, ...Previews]);
  };

  console.log(files);
  console.log(previews);

  const MODEL_URL = "/models";

  const [groups, setgroups] = useState<string[][]>([])


  const handleImageUpload = async ()=>{

    try {
      
      


    } catch (error) {
      console.log(error)
    }

  }



  const handSubmit = async () => {

    try {
      const used = new Set<number>();

      const threshold = 0.5;

      const newgroup: string[][] = []

      if (files.length === 0) return;

      console.log(files);

      await faceapi.tf.setBackend("cpu");
      await faceapi.tf.ready();

      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
      ]);

      console.log("loaded");

      const extractFaces = await Promise.all(
        previews.map(async (item) => {
          const img = await faceapi.bufferToImage(item.file);

          const detection = await faceapi
            .detectSingleFace(
              img,
              new faceapi.TinyFaceDetectorOptions()
            )
            .withFaceLandmarks()
            .withFaceDescriptor();

          return {
            name: item.file.name,
            descriptor: detection ? detection.descriptor : null,
            url: item.url
          };
        })
      );

      console.log(extractFaces);

      const imagesWithFaces = extractFaces.filter((img) => {
        return img.descriptor !== null;
      });

      console.log("imagesWithFaces", imagesWithFaces);

      for (let i = 0; i < imagesWithFaces.length; i++) {

        if (used.has(i)) continue

        const group = [imagesWithFaces[i].url]

        used.add(i)

        for (let j = i + 1; j < imagesWithFaces.length; j++) {

          if (used.has(j)) continue;

          const distance = faceapi.euclideanDistance(
            imagesWithFaces[i].descriptor!,
            imagesWithFaces[j].descriptor!
          );

          if (distance < threshold) {
            group.push(imagesWithFaces[j].url)
            used.add(j)
          }

          console.log({
            image1: imagesWithFaces[i].url,
            image2: imagesWithFaces[j].url,
            distance,
            isMatch: distance < threshold
          });
        }

        newgroup.push(group);
      }

      setgroups(newgroup)
      sessionStorage.setItem("imageGroups", JSON.stringify(newgroup));
      router.push("/graph");

    } catch (error) {
      console.log(error);
    }
  };


  console.log(groups)

  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const scroller = useRef<HTMLDivElement | null>(null);

  const browse = () => inputRef.current!.click();

  const build = async () => {
    setBusy(true);

    try {
      await handSubmit();
    } finally {
      setBusy(false);
    }
  };
  const step = (dir: number) =>
    scroller.current?.scrollBy({
      left: dir * scroller.current.clientWidth,
      behavior: "smooth"
    });

  return (
    <main
      style={{ colorScheme: "dark" }}
      className={`${font.className} isolate min-h-dvh overflow-x-hidden bg-[#090A0D] text-[#F3F3F0] antialiased selection:bg-indigo-400/30`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setDragging(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);

        const dropped = Array.from(e.dataTransfer.files).filter(
          (f) => f.type.startsWith("image/")
        );

        handleFileChange({
          target: { files: dropped }
        } as unknown as ChangeEvent<HTMLInputElement>);
      }}
    >
      <style>{`
        @keyframes rise {
          from {
            opacity: 0;
            translate: 0 18px;
            filter: blur(8px);
          }
        }

        .rise {
          animation: rise .7s cubic-bezier(.2,.8,.2,1) backwards;
        }

        button:focus-visible,
        a:focus-visible {
          outline: 2px solid #A5B4FC;
          outline-offset: 4px;
        }

        .premium-scroll::-webkit-scrollbar {
          height: 3px;
          width: 4px;
        }

        .premium-scroll::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,.18);
          border-radius: 20px;
        }

        @media (prefers-reduced-motion: reduce) {
          .rise {
            animation: none;
          }
        }
      `}</style>

      <div
        aria-hidden
        className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_45%,rgba(99,102,241,0.09),transparent_42%),radial-gradient(ellipse_at_10%_90%,rgba(99,102,241,0.045),transparent_40%),linear-gradient(145deg,#101116,#090A0D_55%,#0D0E13)]"
      />

      <header className="relative z-20 mx-auto flex h-[82px] max-w-[1500px] items-center justify-between border-b border-white/[0.07] px-6 lg:px-12">
        <a href="#" className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.06]">
            <span className="text-[19px] font-semibold tracking-tighter">
              a.
            </span>
          </div>

          <span className="text-[21px] font-semibold tracking-[-0.06em]">
            anvay<span className="text-[#85899A]">.</span>
          </span>
        </a>

        <nav className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.025] p-1">
          <a
            href="#"
            className="rounded-full bg-white/[0.10] px-5 py-2 text-[12px] font-medium text-white"
          >
            Workspace
          </a>

          <a
            href="#"
            className="rounded-full px-5 py-2 text-[12px] text-white/45 transition hover:text-white"
          >
            Graph
          </a>

          <a
            href="#"
            className="rounded-full px-5 py-2 text-[12px] text-white/45 transition hover:text-white"
          >
            Shared
          </a>
        </nav>

        <div className="hidden items-center gap-2 text-[11px] text-white/40 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          LOCAL WORKSPACE
        </div>
      </header>

      <input
        type="file"
        multiple
        accept="image/*,.pdf"
        ref={inputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="fixed inset-0">
        <Graph3D
          previews={previews}
          onOpen={setActive}
          onAdd={browse}
        />
      </div>

      <section className="pointer-events-none relative z-10 mx-auto flex min-h-[calc(100dvh-82px)] max-w-[1500px] flex-col justify-between gap-8 px-6 pb-6 pt-12 lg:px-12 lg:py-10">

        <div className="pointer-events-none rise max-w-[470px] lg:mt-[10vh]">
          <div className="mb-7 flex items-center gap-3">
            <span className="h-px w-8 bg-indigo-300/70" />

            <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40">
              A new way to remember
            </span>
          </div>

          <h1 className="text-[48px] font-medium leading-[1.04] tracking-[-0.065em] text-[#F5F5F2] sm:text-[58px] lg:text-[76px]">
            Your memories,
            <span className="block text-[#777C8C]">
              connected.
            </span>
          </h1>

          <p className="mt-6 max-w-[330px] text-[14px] leading-[1.9] text-white/45 lg:text-[15px]">
            A visual space for your photographs. Discover connections,
            organize moments, and bring your memories together.
          </p>

          <div className="mt-9 hidden items-center gap-5 text-[11px] text-white/40 lg:flex">
            <span>01 — ADD PHOTOS</span>
            <span className="h-px w-8 bg-white/15" />
            <span>02 — CONNECT</span>
          </div>
        </div>

        <div className="pointer-events-auto rise mx-auto w-full max-w-[850px] [animation-delay:.15s]">

          <div className="overflow-hidden rounded-[22px] border border-white/[0.10] bg-[#14151A]/90 shadow-[0_25px_80px_rgba(0,0,0,0.55)] backdrop-blur-3xl">

            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:px-6">

              <div className="shrink-0 sm:w-[170px]">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                  <p className="text-[13px] font-semibold text-white/90">
                    Your collection
                  </p>
                </div>

                <p className="mt-1 text-[11px] text-white/35">
                  {files.length} photos in your library
                </p>
              </div>

              <div className="premium-scroll flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
                {previews.length === 0 ? (
                  <p className="py-3 text-[11px] text-white/35">
                    Your photos will appear here
                  </p>
                ) : (
                  previews.map((item, index) => (
                    <div
                      key={item.url}
                      className="group relative shrink-0"
                    >
                      <img
                        src={item.url}
                        alt={item.file.name}
                        onClick={() => setActive(index)}
                        className="h-12 w-12 cursor-zoom-in rounded-xl border border-white/10 object-cover transition hover:scale-105"
                      />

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
                        className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#E8E9F0] text-[10px] text-black opacity-0 transition group-hover:opacity-100"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  onClick={browse}
                  className="rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-[11px] font-medium text-white/75 transition hover:bg-white/10"
                >
                  + Add photos
                </button>

                <button
                  onClick={build}
                  disabled={busy || files.length === 0}
                  className="rounded-xl bg-[#E8E9F0] px-5 py-3 text-[11px] font-semibold text-[#111217] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                  {busy ? "Building..." : "Build graph ↗"}
                </button>
              </div>
            </div>
          </div>

          <p className="mt-3 text-center text-[10px] tracking-wide text-white/30">
            Drag to rotate · Select a node to explore
          </p>
        </div>
      </section>

      {dragging && (
        <div className="pointer-events-none fixed inset-4 z-40 grid place-items-center rounded-[28px] border border-dashed border-indigo-300/70 bg-black/80 text-center text-[17px] font-medium tracking-tight text-white backdrop-blur-xl">
          <div>
            <div className="mb-3 text-3xl text-indigo-300">＋</div>
            Drop photographs to add them
          </div>
        </div>
      )}

      {active !== null && previews.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          className="fixed inset-0 z-50 bg-[#08090D]/95 backdrop-blur-2xl"
          onKeyDown={(e) => {
            if (e.key === "Escape") setActive(null);

            if (e.key === "ArrowLeft") {
              e.preventDefault();
              step(-1);
            }

            if (e.key === "ArrowRight") {
              e.preventDefault();
              step(1);
            }
          }}
        >
          <div
            ref={(el) => {
              scroller.current = el;

              if (el && !el.dataset.ready) {
                el.dataset.ready = "1";
                el.scrollLeft = active * el.clientWidth;
              }
            }}
            className="flex h-full snap-x snap-mandatory overflow-x-auto"
          >
            {previews.map((item) => (
              <figure
                key={item.url}
                className="flex h-full w-full shrink-0 snap-center items-center justify-center p-6"
              >
                <div className="rise flex max-h-[80%] max-w-full flex-col rounded-2xl border border-white/10 bg-[#17181E] p-3 shadow-2xl">
                  <img
                    src={item.url}
                    alt={item.file.name}
                    className="max-h-[60vh] max-w-full rounded-lg object-contain"
                  />

                  <figcaption className="w-0 min-w-full truncate pt-3 text-center text-[12px] font-medium text-white/75">
                    {item.file.name}
                  </figcaption>
                </div>
              </figure>
            ))}
          </div>

          <button
            autoFocus
            onClick={() => setActive(null)}
            aria-label="Close viewer"
            className="absolute right-5 top-[calc(env(safe-area-inset-top)+1rem)] grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white hover:text-black"
          >
            ✕
          </button>

          <button
            onClick={() => step(-1)}
            aria-label="Previous photo"
            className="absolute left-5 top-1/2 hidden h-12 w-12 rounded-full border border-white/10 bg-white/5 text-2xl text-white/70 transition hover:bg-white/15 lg:block"
          >
            ‹
          </button>

          <button
            onClick={() => step(1)}
            aria-label="Next photo"
            className="absolute right-5 top-1/2 hidden h-12 w-12 rounded-full border border-white/10 bg-white/5 text-2xl text-white/70 transition hover:bg-white/15 lg:block"
          >
            ›
          </button>
        </div>
      )}
    </main>
  );
}
