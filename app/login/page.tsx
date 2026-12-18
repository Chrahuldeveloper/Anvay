'use client'
import {
    ArrowUpRight,
    BrainCircuit,
    Check,
    Command,
    Fingerprint,
    Network,
    Sparkles,
} from "lucide-react";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from '../../Firebase'
import { createClient } from '@/utils/supabase/client'

import { useRouter } from 'next/navigation'

export default function Page() {
    const supabase = createClient()
    const router = useRouter()

    const handleGoogleLogin = async () => {
        try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);
            console.log("Logged in user:", result.user);
            const { data, error } = await supabase
                .from("users")
                .upsert(
                    {
                        name: result.user.displayName,
                        email: result.user.email,
                        profilePic: result.user.photoURL
                    },
                    { onConflict: "email" }
                )
                .select("id")
                .single();

            if (data?.id) {
                localStorage.setItem("user_id", data.id);
            }

            router.push("/")

            if (error) {
                console.log(error)
            }



        } catch (error) {
            console.error("Google login failed:", error);
        }
    };


    return (
        <main className="relative min-h-screen overflow-hidden bg-[#090A0B] text-[#F1EFE9]">

            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -left-48 -top-48 h-[650px] w-[650px] rounded-full bg-[#B69A63]/[0.09] blur-[160px]" />
                <div className="absolute -bottom-60 -right-40 h-[700px] w-[700px] rounded-full bg-[#777D91]/[0.07] blur-[170px]" />
                <div className="absolute right-[20%] top-[20%] h-[400px] w-[400px] rounded-full bg-[#B69A63]/[0.035] blur-[130px]" />

                <div
                    className="absolute inset-0 opacity-[0.025]"
                    style={{
                        backgroundImage:
                            "linear-gradient(rgba(255,255,255,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.4) 1px, transparent 1px)",
                        backgroundSize: "72px 72px",
                    }}
                />
            </div>

            <nav className="relative z-10 flex h-24 items-center justify-between px-7 md:px-16 lg:px-24">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C7B58A]/25 bg-gradient-to-br from-[#C7B58A]/20 to-[#777D91]/10 text-[#C7B58A] shadow-[0_0_25px_rgba(199,181,138,0.08)]">
                        <BrainCircuit size={22} strokeWidth={1.5} />
                    </div>
                    <span className="text-xl font-semibold tracking-[-1px]">
                        anvay<span className="text-[#C7B58A]">.</span>
                    </span>
                </div>

                <a
                    href="#"
                    className="flex items-center gap-2 text-xs text-[#85847D] transition hover:text-[#F1EFE9]"
                >
                    Explore Anvay <ArrowUpRight size={14} />
                </a>
            </nav>

            <section className="relative z-10 mx-auto flex min-h-[calc(100vh-160px)] max-w-[1400px] items-center px-7 py-12 md:px-16 lg:px-24">
                <div className="grid w-full items-center gap-20 lg:grid-cols-[1.15fr_0.85fr]">

                    <div className="max-w-[620px]">
                        <div className="mb-9 inline-flex items-center gap-2 rounded-full border border-[#C7B58A]/20 bg-[#C7B58A]/[0.06] px-3.5 py-2 text-[10px] font-medium uppercase tracking-[2px] text-[#C7B58A]">
                            <Sparkles size={13} />
                            A new way to organize knowledge
                        </div>

                        <h1 className="text-[52px] font-medium leading-[1.08] tracking-[-3px] sm:text-[68px] lg:text-[76px]">
                            Everything you
                            <br />
                            <span className="bg-gradient-to-r from-[#E3D5B2] via-[#C7B58A] to-[#95866A] bg-clip-text font-serif italic font-normal text-transparent">
                                know, connected.
                            </span>
                        </h1>

                        <p className="mt-8 max-w-[450px] text-[15px] leading-[1.9] text-[#929087]">
                            Everything you save, create and discover,
                            brought together in one intelligent knowledge
                            space. Connected, searchable and ready for AI.
                        </p>

                        <div className="relative mt-16 h-[250px] max-w-[520px] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111310]/80 shadow-[0_20px_70px_rgba(0,0,0,0.25)]">

                            <div className="absolute left-5 top-5 flex items-center gap-2 text-[9px] uppercase tracking-[2px] text-[#85847D]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#C7B58A] shadow-[0_0_10px_#C7B58A]" />
                                Your knowledge ecosystem
                            </div>

                            <svg
                                viewBox="0 0 520 250"
                                className="absolute inset-0 h-full w-full"
                                fill="none"
                            >
                                <defs>
                                    <linearGradient id="goldline">
                                        <stop stopColor="#8F8062" stopOpacity="0.08" />
                                        <stop offset=".5" stopColor="#C7B58A" stopOpacity="0.7" />
                                        <stop offset="1" stopColor="#777D91" stopOpacity="0.1" />
                                    </linearGradient>
                                    <radialGradient id="goldglow">
                                        <stop stopColor="#C7B58A" stopOpacity="0.2" />
                                        <stop offset="1" stopColor="#C7B58A" stopOpacity="0" />
                                    </radialGradient>
                                </defs>

                                <circle cx="260" cy="128" r="115" fill="url(#goldglow)" />

                                {[
                                    [260, 128, 115, 65],
                                    [260, 128, 390, 60],
                                    [260, 128, 400, 180],
                                    [260, 128, 130, 190],
                                    [260, 128, 260, 38],
                                    [260, 128, 260, 215],
                                    [115, 65, 260, 38],
                                    [390, 60, 260, 38],
                                    [400, 180, 260, 215],
                                    [130, 190, 260, 215],
                                    [115, 65, 130, 190],
                                    [390, 60, 400, 180],
                                ].map((p, i) => (
                                    <line
                                        key={i}
                                        x1={p[0]}
                                        y1={p[1]}
                                        x2={p[2]}
                                        y2={p[3]}
                                        stroke="url(#goldline)"
                                        strokeWidth="1"
                                    />
                                ))}
                            </svg>

                            {[
                                { x: "50%", y: "51%", s: 54, main: true },
                                { x: "22%", y: "26%", s: 27 },
                                { x: "75%", y: "24%", s: 34 },
                                { x: "77%", y: "72%", s: 28 },
                                { x: "25%", y: "76%", s: 32 },
                                { x: "50%", y: "15%", s: 23 },
                                { x: "50%", y: "86%", s: 24 },
                            ].map((n, i) => (
                                <div
                                    key={i}
                                    className="absolute -translate-x-1/2 -translate-y-1/2"
                                    style={{ left: n.x, top: n.y }}
                                >
                                    <div
                                        className={`rounded-full border border-[#C7B58A]/40 ${n.main
                                            ? "bg-gradient-to-br from-[#E3D5B2] to-[#8F8062] shadow-[0_0_45px_rgba(199,181,138,0.3)]"
                                            : "bg-gradient-to-br from-[#A99B80] to-[#42443E] shadow-[0_0_20px_rgba(169,155,128,0.15)]"
                                            }`}
                                        style={{ width: n.s, height: n.s }}
                                    />
                                </div>
                            ))}

                            <div className="absolute bottom-4 left-5 flex items-center gap-5 text-[9px] text-[#85847D]">
                                <span>IDEAS</span>
                                <span>DOCUMENTS</span>
                                <span>CONNECTIONS</span>
                            </div>

                            <div className="absolute bottom-4 right-5 text-[9px] tracking-widest text-[#85847D]">
                                ANVAY / GRAPH 001
                            </div>
                        </div>

                        <div className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-[11px] text-[#85847D]">
                            <span className="flex items-center gap-2">
                                <Check size={13} className="text-[#C7B58A]" />
                                Unified knowledge
                            </span>
                            <span className="flex items-center gap-2">
                                <Check size={13} className="text-[#C7B58A]" />
                                AI-ready context
                            </span>
                            <span className="flex items-center gap-2">
                                <Check size={13} className="text-[#C7B58A]" />
                                Connected intelligence
                            </span>
                        </div>
                    </div>

                    <div className="mx-auto w-full max-w-[420px] lg:ml-auto">

                        <div className="relative overflow-hidden rounded-[24px] border border-[#C7B58A]/[0.13] bg-[#141512]/95 p-8 shadow-[0_30px_100px_rgba(0,0,0,0.55)] backdrop-blur-2xl sm:p-11">

                            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#C7B58A]/[0.06] blur-[90px]" />

                            <div className="relative">
                                <div className="mb-9 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#C7B58A]/20 bg-gradient-to-br from-[#C7B58A]/15 to-[#777D91]/[0.08] text-[#C7B58A]">
                                    <Fingerprint size={27} strokeWidth={1.4} />
                                </div>

                                <p className="mb-3 text-[10px] font-medium uppercase tracking-[2.5px] text-[#C7B58A]">
                                    YOUR SPACE AWAITS
                                </p>

                                <h2 className="text-[32px] font-medium tracking-[-1.5px]">
                                    Welcome to Anvay.
                                </h2>

                                <p className="mt-3 text-[13px] leading-6 text-[#929087]">
                                    Sign in and pick up right where your
                                    knowledge journey left off.
                                </p>

                                <button onClick={handleGoogleLogin} className="mt-10 flex h-[58px] w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-b from-[#F0EDE5] to-[#DCD6C8] text-[13px] font-semibold text-[#191916] shadow-[0_8px_30px_rgba(199,181,138,0.08)] transition duration-300 hover:brightness-110 hover:shadow-[0_8px_35px_rgba(199,181,138,0.17)] active:scale-[0.99]">

                                    <svg viewBox="0 0 48 48" className="h-[19px] w-[19px]">
                                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.72 7.18l7.28 5.65c4.25-3.92 6.7-9.7 6.7-17.3z" />
                                        <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.93 23.93 0 0 0 0 21.56l7.98-6.19z" />
                                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.5-5.79l-7.28-5.65c-2.02 1.35-4.6 2.15-8.22 2.15-6.26 0-11.57-4.22-13.47-9.94l-7.98 6.19C6.51 43.62 14.62 48 24 48z" />
                                    </svg>

                                    Continue with Google
                                    <ArrowUpRight size={16} />
                                </button>

                                <div className="my-8 flex items-center gap-3">
                                    <div className="h-px flex-1 bg-white/[0.08]" />
                                    <span className="text-[9px] uppercase tracking-[1.5px] text-[#77766E]">
                                        Simple. Secure. Yours.
                                    </span>
                                    <div className="h-px flex-1 bg-white/[0.08]" />
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C7B58A]/10 bg-[#C7B58A]/[0.07] text-[#C7B58A]">
                                            <Network size={15} />
                                        </div>
                                        <span className="text-[11px] text-[#A49F91]">
                                            All your knowledge, connected.
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C7B58A]/10 bg-[#C7B58A]/[0.07] text-[#C7B58A]">
                                            <Command size={15} />
                                        </div>
                                        <span className="text-[11px] text-[#A49F91]">
                                            One library. Every AI.
                                        </span>
                                    </div>
                                </div>

                                <p className="mt-9 text-center text-[10px] leading-5 text-[#77766E]">
                                    By continuing, you agree to our{" "}
                                    <a href="#" className="text-[#C7B58A] transition hover:text-[#E3D5B2]">
                                        Terms
                                    </a>
                                    {" "}and{" "}
                                    <a href="#" className="text-[#C7B58A] transition hover:text-[#E3D5B2]">
                                        Privacy Policy
                                    </a>.
                                </p>
                            </div>
                        </div>

                        <p className="mt-6 text-center text-[10px] tracking-[1.5px] text-[#77766E]">
                            YOUR KNOWLEDGE DESERVES A BETTER HOME.
                        </p>
                    </div>
                </div>
            </section>

            <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] px-7 py-6 text-[10px] tracking-wide text-[#77766E] md:px-16 lg:px-24">
                <span>© 2026 ANVAY. ALL RIGHTS RESERVED.</span>
                <span>BUILT FOR THE WAY YOU THINK.</span>
            </footer>

        </main>
    );
}
