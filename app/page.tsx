'use client';

import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { ChangeEvent, useRef, useState } from "react";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-display",
});
const body = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

const MAIN = "linear-gradient(120deg,#06B6D4 0%,#38BDF8 50%,#BAE6FD 100%)";
const AMBER = "linear-gradient(120deg,#FDE68A 0%,#FBBF24 50%,#F59E0B 100%)";
const INK = "#031018"; 

const photos = [
  "linear-gradient(160deg,#FFE0B0 0%,#F59E4B 50%,#7A3B12 100%)",
  "linear-gradient(180deg,#BDEBF2 0%,#3FA9C4 55%,#0F4A63 100%)",
  "linear-gradient(160deg,#F3E6C4 0%,#C99A5B 55%,#4E3A22 100%)",
  "linear-gradient(170deg,#D3EBD4 0%,#6FB48A 55%,#1F5043 100%)",
  "linear-gradient(160deg,#DCE7F5 0%,#7FA0D6 55%,#243A66 100%)",
];

const sources = [
  { name: "Gallery", c: "#22D3EE" },
  { name: "Camera", c: "#FBBF24" },
  { name: "Drive", c: "#3B82F6" },
  { name: "Link", c: "#2DD4BF" },
];

const files = [
  { name: "IMG_2841.heic", size: "4.2 MB", p: 100, g: photos[0], n: "01" },
  { name: "hampi-sunset.jpg", size: "2.8 MB", p: 72, g: photos[1], n: "02" },
  { name: "family-diwali.png", size: "6.1 MB", p: 34, g: photos[2], n: "03" },
];

const nodes: [number, number, number, boolean?][] = [
  [120, 140, 5], [260, 90, 3], [380, 210, 6], [520, 120, 4], [660, 70, 3],
  [780, 190, 9, true], [930, 110, 4], [1060, 200, 5], [1120, 60, 3],
  [200, 330, 4], [350, 420, 9, true], [520, 360, 4], [690, 330, 5],
  [860, 400, 4], [1010, 350, 9, true], [1130, 440, 3],
  [150, 560, 3], [320, 640, 5], [500, 580, 4], [700, 650, 3],
  [880, 600, 5], [1050, 620, 4],
];
const links: [number, number][] = [
  [0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[2,10],[2,9],[9,10],[10,11],
  [11,3],[11,12],[12,5],[12,13],[13,14],[14,7],[14,15],[10,17],[17,16],[17,18],
  [18,11],[18,19],[19,20],[20,13],[20,21],[21,14],[0,9],[5,13],
];

function Logo() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M8 22L16 8l8 14" stroke="#38BDF8" strokeWidth="1.8" strokeLinejoin="round" opacity="0.8" />
      <path d="M8 22h16" stroke="#38BDF8" strokeWidth="1.8" opacity="0.8" />
      <circle cx="16" cy="8" r="3.6" fill="#FBBF24" />
      <circle cx="8" cy="22" r="3.6" fill="#E6F1FA" />
      <circle cx="24" cy="22" r="3.6" fill="#38BDF8" />
    </svg>
  );
}

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

const mini = [
  { x: 48, y: 42, g: photos[1], s: 46 },
  { x: 62, y: 118, g: photos[3], s: 38 },
  { x: 246, y: 36, g: photos[0], s: 48 },
  { x: 258, y: 112, g: photos[4], s: 40 },
  { x: 150, y: 14, g: photos[2], s: 34 },
];
const miniLinks: [number, number, number, number][] = [
  [150, 78, 48, 42], [150, 78, 62, 118], [150, 78, 246, 36], [150, 78, 258, 112], [150, 78, 150, 14],
  [48, 42, 62, 118], [246, 36, 258, 112], [150, 14, 246, 36], [48, 42, 150, 14],
];




export default function Home() {

  const inputRef = useRef(null)

  const [files, setFiles] = useState<File[]>([]);


  const handleFileChange = (e  : ChangeEvent<HTMLInputElement>)=>{

    if(!e.target.files){
      console.log("no files")
    }

    const selectedFiles = Array.from(e.target.files!);
    setFiles((prev:any) => [...prev, ...selectedFiles]);

  }

  const handSubmit = async ()=>{

    try {

      
      
      if (files.length === 0) return;

      console.log(files)
      
    } catch (error) {
      console.log(error)
    }

  }




  return (
    <main
      className={`${display.variable} ${body.variable} relative min-h-screen overflow-hidden bg-[#030712] text-[#E6F1FA] antialiased`}
      style={{ fontFamily: "var(--font-body), system-ui, sans-serif", colorScheme: "dark" }}
    >
      <div className="pointer-events-none absolute -right-40 -top-40 h-[720px] w-[720px] rounded-full bg-[#0EA5E9] opacity-[0.20] blur-[160px]" />
      <div className="pointer-events-none absolute -bottom-48 -left-32 h-[560px] w-[560px] rounded-full bg-[#1D4ED8] opacity-[0.22] blur-[160px]" />
      <div className="pointer-events-none absolute right-[30%] top-[45%] h-[300px] w-[300px] rounded-full bg-[#FBBF24] opacity-[0.05] blur-[130px]" />

      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <defs>
          <filter id="glow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <radialGradient id="fade" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0.15" />
          </radialGradient>
          <mask id="m"><rect width="1200" height="800" fill="url(#fade)" /></mask>
        </defs>
        <g mask="url(#m)">
          {links.map(([a, b], i) => (
            <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="1" />
          ))}
          {nodes.map(([x, y, r, hub], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={r * 2.2} fill={hub ? "#FBBF24" : "#38BDF8"} opacity="0.55" filter="url(#glow)" />
              <circle cx={x} cy={y} r={r} fill={hub ? "#FDE68A" : "#BAE6FD"} />
            </g>
          ))}
        </g>
      </svg>

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="text-[22px] font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
            Anvay
          </span>
        </div>
        <nav className="hidden items-center gap-9 text-[15px] font-medium text-[#8AA0B8] md:flex">
          <a className="text-[#E6F1FA]" href="#">Upload</a>
          <a className="transition hover:text-[#E6F1FA]" href="#">Graph</a>
          <a className="transition hover:text-[#E6F1FA]" href="#">Shared</a>
        </nav>
        <div className="flex items-center gap-3">
          <button className="hidden rounded-full border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-medium backdrop-blur transition hover:bg-white/[0.09] sm:block">
            Help
          </button>
          <div className="grid h-10 w-10 place-items-center rounded-full text-sm font-bold" style={{ background: AMBER, color: INK }}>
            A
          </div>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid max-w-7xl gap-16 px-6 pb-24 pt-6 lg:grid-cols-[1fr_580px] lg:items-center lg:gap-12 lg:px-10 lg:pt-12">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/[0.07] py-1.5 pl-3 pr-4 text-[13px] font-medium text-[#BAE6FD] backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[#38BDF8] opacity-60 blur-[2px]" />
              <span className="relative h-2 w-2 rounded-full bg-[#BAE6FD]" />
            </span>
            3D photo graph
          </span>

          <h1 className="mt-7 text-[52px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[68px]" style={{ fontFamily: "var(--font-display)" }}>
            Every photo is a{" "}
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: MAIN }}>
              node.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-[18px] leading-relaxed text-[#8AA0B8]">
            Pick photos from your gallery and Anvay links them into a living 3D
            graph you can orbit, zoom and explore.
          </p>

          <div className="mt-10 grid max-w-md gap-3">
            {[
              ["Pick from your gallery", "Each photo you choose becomes a node."],
              ["Watch them connect", "Related moments pull together into clusters."],
              ["Explore in 3D", "Orbit, zoom and dive into any memory."],
            ].map(([t, d], i) => (
              <div key={t} className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 backdrop-blur">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[15px] font-bold text-[#BAE6FD] shadow-[0_0_20px_-4px_rgba(56,189,248,0.6)]">
                  {i + 1}
                </span>
                <div>
                  <p className="text-[16px] font-semibold leading-tight">{t}</p>
                  <p className="mt-0.5 text-sm text-[#5B7089]">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[580px]">
          <div className="absolute inset-x-8 -bottom-8 h-24 rounded-full opacity-35 blur-3xl" style={{ background: MAIN }} />

          <div className="relative rounded-[38px] p-[1.5px]" style={{ background: "linear-gradient(145deg,#BAE6FD 0%,#38BDF8 30%,#2563EB 68%,rgba(37,99,235,0.10) 100%)" }}>
            <div className="relative overflow-hidden rounded-[37px] bg-[#070F1C] p-6">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-[#0EA5E9] opacity-[0.18] blur-[80px]" />

              <div className="relative flex items-center justify-between">
                <div>
                  <h2 className="text-[26px] font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                    Add to your graph
                  </h2>
                  <p className="mt-0.5 text-sm text-[#5B7089]">Step 1 of 2 · Choose your photos</p>
                </div>
                <span className="rounded-full border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-3.5 py-1.5 text-[13px] font-semibold text-[#FCD34D]">
                  3 nodes
                </span>
              </div>

              <div
                className="relative mt-6 overflow-hidden rounded-[28px] border-2 border-dashed border-[#38BDF8]/35 px-6 pb-8 pt-8 text-center"
                style={{
                  background:
                    "radial-gradient(ellipse at 50% 0%,rgba(14,165,233,0.26) 0%,rgba(29,78,216,0.10) 50%,rgba(7,15,28,0) 78%)",
                }}
              >
                <div className="relative mx-auto mb-7 h-[156px] w-[300px]">
                  <svg className="absolute inset-0" width="300" height="156" viewBox="0 0 300 156" fill="none" aria-hidden>
                    {miniLinks.map(([x1, y1, x2, y2], i) => (
                      <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#38BDF8" strokeOpacity={i < 5 ? 0.7 : 0.28} strokeWidth={i < 5 ? 1.6 : 1} strokeDasharray={i < 5 ? "0" : "3 4"} />
                    ))}
                  </svg>
                  {mini.map((m, i) => (
                    <span
                      key={i}
                      className="absolute rounded-full border-2 border-[#BAE6FD]/80 shadow-[0_0_22px_-2px_rgba(56,189,248,0.75)]"
                      style={{ left: m.x - m.s / 2, top: m.y - m.s / 2, width: m.s, height: m.s, background: m.g }}
                    />
                  ))}
                  <span className="absolute grid h-[54px] w-[54px] place-items-center rounded-full border-4 border-[#070F1C] shadow-[0_0_36px_-2px_rgba(251,191,36,0.8)]" style={{ left: 123, top: 51, background: AMBER }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </span>
                </div>

                <p className="text-[22px] font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                  Drop photos to create nodes
                </p>
                <p className="mt-1.5 text-[15px] text-[#8AA0B8]">or pick them from your gallery</p>

              <input
                type="file"
                multiple
                accept="image/*,.pdf" 
                ref={inputRef}
                onChange={handleFileChange}
              />

                <button onClick={()=>{
                  inputRef.current!.click()
                }} className="mt-6 rounded-full px-8 py-3.5 text-[15px] font-bold shadow-[0_16px_40px_-10px_rgba(56,189,248,0.7)] transition hover:-translate-y-0.5" style={{ background: MAIN, color: INK }}>
                  Browse gallery
                </button>

                <p className="mt-5 text-[13px] text-[#4A5E76]">JPG, PNG, HEIC · up to 25 MB each</p>
              </div>

              <div className="relative mt-5 grid grid-cols-4 gap-2.5">
                {sources.map((s) => (
                  <div key={s.name} className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.03] py-3.5 transition hover:bg-white/[0.08]">
                    <span className="h-8 w-8 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%,#fff9,${s.c} 45%,${s.c}66)`, boxShadow: `0 0 20px -2px ${s.c}aa` }} />
                    <span className="text-[13px] font-medium text-[#B7C8D9]">{s.name}</span>
                  </div>
                ))}
              </div>

              <div className="relative mt-5 space-y-2.5">
                {files.map((f) => (
                  <div key={f.name} className="flex items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-2.5 pr-4">
                    <span className="h-12 w-12 shrink-0 rounded-full border-2 border-[#BAE6FD]/60 shadow-[0_0_16px_-2px_rgba(56,189,248,0.6)]" style={{ background: f.g }} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-[14px] font-semibold">
                          {f.name} <span className="ml-1.5 text-[11px] font-medium text-[#38BDF8]">Node {f.n}</span>
                        </p>
                        <p className="shrink-0 text-[12px] text-[#5B7089]">{f.size}</p>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full" style={{ width: `${f.p}%`, background: MAIN, boxShadow: "0 0 12px rgba(56,189,248,0.8)" }} />
                      </div>
                    </div>
                    {f.p === 100 ? (
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full" style={{ background: AMBER }}>
                        <Check />
                      </span>
                    ) : (
                      <span className="w-9 shrink-0 text-right text-[13px] font-semibold text-[#B7C8D9]">{f.p}%</span>
                    )}
                  </div>
                ))}
              </div>

              <button onClick={handSubmit}  className="relative mt-6 w-full overflow-hidden rounded-[22px] py-4 text-[16px] font-bold shadow-[0_20px_44px_-12px_rgba(56,189,248,0.75)]" style={{ background: MAIN, color: INK }}>
                <span className="absolute inset-0 bg-gradient-to-b from-white/35 to-transparent" />
                <span className="relative">Build my graph</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}