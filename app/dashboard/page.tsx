"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BrainCircuit,
  BookOpen,
  ChevronDown,
  CircleHelp,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  LayoutDashboard,
  Network,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  Zap,
  GitBranch,
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import * as faceapi from "face-api.js";
import { useRouter } from "next/navigation";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Knowledge", icon: BookOpen },
  { label: "Knowledge Graph", icon: Network },
  { label: "Collections", icon: Folder },
];

const graphNodes = [
  { x: 50, y: 48, size: 13, color: "#D6C29B" },
  { x: 28, y: 28, size: 8, color: "#A9A18E" },
  { x: 75, y: 25, size: 10, color: "#A5B2C4" },
  { x: 83, y: 59, size: 8, color: "#C7B58A" },
  { x: 30, y: 76, size: 10, color: "#9EA98F" },
  { x: 57, y: 17, size: 7, color: "#B4A58A" },
  { x: 56, y: 83, size: 8, color: "#A5B2C4" },
  { x: 13, y: 52, size: 6, color: "#A5B2C4" },
  { x: 92, y: 38, size: 6, color: "#B4A58A" },
  { x: 40, y: 12, size: 5, color: "#9EA98F" },
  { x: 70, y: 76, size: 6, color: "#D6C29B" },
  { x: 16, y: 85, size: 5, color: "#A5B2C4" },
];

const graphEdges = [
  [50, 48, 28, 28],
  [50, 48, 75, 25],
  [50, 48, 83, 59],
  [50, 48, 30, 76],
  [50, 48, 57, 17],
  [50, 48, 56, 83],
  [50, 48, 13, 52],
  [75, 25, 92, 38],
  [75, 25, 57, 17],
  [83, 59, 70, 76],
  [30, 76, 16, 85],
  [28, 28, 40, 12],
  [30, 76, 56, 83],
  [57, 17, 40, 12],
];


type Preview = { file: File; url: string };

type Collection = { id: string; name: string };

interface ImageItem {
  name: string;
  url: string;
  descriptor: Float32Array;
}

export default function Page() {

  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();
  const router = useRouter();
  const MODEL_URL = "/models";

  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [activeNav, setActiveNav] = useState("Overview");
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [groups, setgroups] = useState<string[][]>([])
  const [collections, setCollections] = useState<Collection[]>([]);
  const [activeCollection, setActiveCollection] = useState<Collection | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState<{ name: string; imageIds: string[] }>({
    name: "",
    imageIds: [],
  });
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [user, setUser] = useState<{
    name: string;
    email: string;
    profilePic: string;
    created_at: string;
  } | null>(null);


  const fetchUser = async () => {
    try {
      const userId = localStorage.getItem("user_id");

      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();

      console.log(data);

      if (data) setUser(data);

      if (error) {
        console.log(error);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const fetchCollections = async () => {
    try {
      const userId = localStorage.getItem("user_id");
      const { data, error } = await supabase
        .from("collections")
        .select("id, name")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) return console.log(error);
      setCollections(data ?? []);
    } catch (error) {
      console.log(error);
    }
  };



  const createCollection = async () => {

    const name = newName.name.trim();

    if (!name) return;

    setCreating(true);

    try {
      const userId = localStorage.getItem("user_id");

      if (!userId) return;

      const { data: newCollection, error: insertError } = await supabase
        .from("collections")
        .insert({ user_id: userId, name })
        .select("id, name")
        .single();

      if (insertError || !newCollection) {
        console.log(insertError);
        return;
      }

      const updatedCollections = [newCollection, ...collections]

      setCollections(updatedCollections);

      setActiveCollection(newCollection);

      const { error: updateError } = await supabase
        .from("users").update({
          collections: updatedCollections.map((c) => ({
            'name': c.name,
            'id': c.id,
            'imageIds': []
          }))
        }).eq("id", userId)


      if (updateError) console.log(updateError);

      setNewName({ ...newName, name: '', imageIds: [] })

      setShowCreate(false);

    } catch (error) {

      console.log(error);

    } finally {

      setCreating(false);
    }
  };


  const openPicker = () => {
    if (!activeCollection) {
      setShowCreate(true);
      return;
    }
    inputRef.current?.click();
  };

  useEffect(() => {
    fetchUser();
    fetchCollections();
  }, []);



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




  const handleImagesUpload = async (images: ImageItem[]) => {
    try {
      const userId = localStorage.getItem("user_id");

      if (!userId || !activeCollection) return;

      const uploadedIds: string[] = [];

      for (const image of images) {
        const response = await fetch(image.url);
        const fileBlob = await response.blob();

        const filePath = `${userId}/${crypto.randomUUID()}`;

        const { error: uploadError } = await supabase.storage
          .from("user-images")
          .upload(filePath, fileBlob, {
            contentType: fileBlob.type || "image/jpeg"
          });

        if (uploadError) {
          console.error(uploadError);
          continue;
        }

        const { data: urlData } = supabase.storage
          .from("user-images")
          .getPublicUrl(filePath);

        const { data: insertedImage, error: dbError } = await supabase
          .from("Images")
          .insert({
            userId,
            collection_id: activeCollection.id,
            file_name: image.name,
            url: urlData.publicUrl,
            embedding: Array.from(image.descriptor)
          })
          .select("id")
          .single();

        if (dbError) {
          console.error(dbError);
          continue;
        }

        if (insertedImage) {
          uploadedIds.push(insertedImage.id);
        }
      }

      if (uploadedIds.length === 0) return;

      const { data: userData, error: fetchError } = await supabase
        .from("users")
        .select("collections")
        .eq("id", userId)
        .single();

      if (fetchError) throw fetchError;

      const currentCollections = userData.collections || [];

      const updatedCollections = currentCollections.map((collection: any) => {
        if (collection.id === activeCollection.id) {
          return {
            ...collection,
            imageIds: [
              ...new Set([
                ...(collection.imageIds || []),
                ...uploadedIds
              ])
            ]
          };
        }

        return collection;
      });

      const { error: updateError } = await supabase
        .from("users")
        .update({ collections: updatedCollections })
        .eq("id", userId);

      if (updateError) throw updateError;

      setNewName(prev => ({
        ...prev,
        imageIds: [...prev.imageIds, ...uploadedIds]
      }));

    } catch (error) {
      console.error("Image upload failed:", error);
    }
  };





  const handleSubmit = async () => {
    try {
      if (!activeCollection) {
        setShowCreate(true);
        return;
      }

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

      const imagesWithFaces = extractFaces.filter((img): img is ImageItem => img.descriptor !== null);

      console.log("imagesWithFaces", imagesWithFaces);

      await handleImagesUpload(imagesWithFaces)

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
      sessionStorage.setItem("activeCollectionId", activeCollection.id);
      router.push("/graph");

    } catch (error) {

      console.log(error);

    }
  };


  console.log(groups)




  return (
    <main className="min-h-screen bg-[#090A0C] text-[#EAE9E4] selection:bg-[#C7B58A]/30">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-[#B69A63]/[0.045] blur-[170px]" />
        <div className="absolute -bottom-60 left-[25%] h-[550px] w-[550px] rounded-full bg-[#73839A]/[0.035] blur-[170px]" />
      </div>

      <div className="relative flex min-h-screen">
        <aside className="hidden w-[248px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0C0D0F]/90 px-5 py-6 lg:flex">
          <div className="mb-11 flex items-center gap-3 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C7B58A]/20 bg-[#C7B58A]/[0.09] text-[#C7B58A]">
              <BrainCircuit size={20} strokeWidth={1.5} />
            </div>
            <span className="text-[21px] font-semibold tracking-[-1.2px]">
              anvay<span className="text-[#C7B58A]">.</span>
            </span>
          </div>

          <button className="mb-8 flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-left transition hover:bg-white/[0.05]">
            {user?.profilePic ? (
              <img
                src={user.profilePic}
                referrerPolicy="no-referrer"
                alt={user.name || "Profile"}
                className="h-9 w-9 rounded-lg border border-white/10 object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#D6C29B] to-[#75664C] text-xs font-bold text-[#171610]">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">
                {user?.name || "Personal workspace"}
              </p>
              <p className="mt-1 truncate text-[10px] text-[#777B80]">
                {user?.email || "Loading profile..."}
              </p>
            </div>
            <ChevronDown size={14} className="text-[#777B80]" />
          </button>

          <div className="mb-3 px-2 text-[9px] font-semibold uppercase tracking-[2px] text-[#666A70]">
            WORKSPACE
          </div>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.label;

              return (
                <button
                  key={item.label}
                  onClick={() => setActiveNav(item.label)}
                  className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[12px] transition-all ${active
                    ? "border border-[#C7B58A]/10 bg-[#C7B58A]/[0.09] text-[#E2D2AF]"
                    : "border border-transparent text-[#85878A] hover:bg-white/[0.035] hover:text-white"
                    }`}
                >
                  <Icon size={16} strokeWidth={1.7} />
                  {item.label}
                  {item.label === "Knowledge Graph" && (
                    <span className="ml-auto rounded bg-white/[0.05] px-1.5 py-0.5 text-[9px] text-[#85878A]">
                      NEW
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between px-2 text-[9px] font-semibold uppercase tracking-[2px] text-[#666A70]">
              COLLECTIONS
              <button
                onClick={() => setShowCreate(true)}
                className="text-[#C7B58A] hover:text-white"
                title="New collection"
              >
                <FolderPlus size={13} />
              </button>
            </div>
            <div className="max-h-48 space-y-1 overflow-y-auto">
              {collections.length === 0 && (
                <p className="px-3 text-[10px] text-[#666A70]">
                  No collections yet
                </p>
              )}
              {collections.map((c) => (
                <div
                  key={c.id}
                  className={`group flex items-center gap-2 rounded-lg px-3 py-2 transition ${activeCollection?.id === c.id
                      ? "bg-[#C7B58A]/[0.09] text-[#E2D2AF]"
                      : "text-[#85878A] hover:bg-white/[0.035] hover:text-white"
                    }`}
                >
                  <button
                    onClick={() => setActiveCollection(c)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <Folder size={13} className="shrink-0" />
                    <span className="truncate text-[11px]">{c.name}</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sessionStorage.setItem("activeCollectionId", c.id);
                      router.push("/graph");
                    }}
                    title="View collection graph"
                    className="shrink-0 rounded-md p-1.5 text-[#777B80] opacity-0 transition hover:bg-[#C7B58A]/10 hover:text-[#D6C29B] group-hover:opacity-100"
                  >
                    <Network size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto">
            <div className="mb-5 rounded-xl border border-[#C7B58A]/10 bg-gradient-to-br from-[#C7B58A]/[0.09] to-transparent p-4">
              <div className="mb-3 flex items-center gap-2 text-[#C7B58A]">
                <Sparkles size={15} />
                <span className="text-[11px] font-medium">
                  Anvay Intelligence
                </span>
              </div>
              <p className="text-[11px] leading-5 text-[#929087]">
                Your knowledge, ready to work with any AI.
              </p>
              <button className="mt-4 flex items-center gap-2 text-[10px] font-medium text-[#D6C29B] transition hover:text-white">
                Explore connections <ArrowUpRight size={13} />
              </button>
            </div>

            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] text-[#85878A] transition hover:bg-white/[0.04] hover:text-white">
              <Settings2 size={16} /> Settings
            </button>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] text-[#85878A] transition hover:bg-white/[0.04] hover:text-white">
              <CircleHelp size={16} /> Help & support
            </button>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-white/[0.06] bg-[#090A0C]/85 px-5 backdrop-blur-2xl md:px-9">
            <div className="flex items-center gap-3 lg:hidden">
              <BrainCircuit size={21} className="text-[#C7B58A]" />
              <span className="text-lg font-semibold tracking-tight">
                anvay<span className="text-[#C7B58A]">.</span>
              </span>
            </div>

            <div className="hidden items-center gap-2 text-[11px] text-[#74777D] lg:flex">
              <span>Workspace</span>
              <span className="text-[#44474B]">/</span>
              <span className="text-[#E2DED3]">{activeNav}</span>
            </div>

            <div className="mx-4 flex h-10 w-full max-w-[400px] items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 transition focus-within:border-[#C7B58A]/30">
              <Search size={15} className="shrink-0 text-[#777B80]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search anything in your knowledge..."
                className="w-full bg-transparent text-xs text-[#EAE9E4] outline-none placeholder:text-[#656970]"
              />
              <span className="hidden shrink-0 rounded border border-white/[0.08] px-1.5 py-1 text-[9px] text-[#777B80] sm:block">
                ⌘ K
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="h-5 w-px bg-white/[0.08]" />
              <button
                className="flex items-center gap-2"
                title={user?.email || "Account"}
              >
                {user?.profilePic ? (
                  <img
                    src={user.profilePic}
                    referrerPolicy="no-referrer"
                    alt={user.name || "Profile"}
                    className="h-8 w-8 rounded-full border border-[#C7B58A]/25 object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C7B58A]/25 bg-gradient-to-br from-[#D6C29B] to-[#71644E] text-[11px] font-bold text-[#171610]">
                    {user?.name?.charAt(0)?.toUpperCase() || "U"}
                  </div>
                )}
                <ChevronDown
                  size={13}
                  className="hidden text-[#777B80] sm:block"
                />
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-[1600px] px-5 pb-10 pt-8 md:px-9">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[9px] font-medium uppercase tracking-[2.5px] text-[#89877E]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#A5B18C]" />
                  YOUR PERSONAL UNIVERSE
                </div>
                <h1 className="text-[29px] font-medium tracking-[-1.5px] md:text-[34px]">
                  Good to see you, {user?.name?.split(" ")[0] || "there"}.
                </h1>
                <p className="mt-2 text-[12px] text-[#85878A]">
                  {user?.email ||
                    "Your ideas, documents and knowledge — all in one place."}
                </p>
              </div>

              <button
                onClick={openPicker}
                className="flex h-10 items-center gap-2 rounded-lg bg-[#D6C29B] px-4 text-[11px] font-semibold text-[#171610] shadow-[0_4px_25px_rgba(199,181,138,0.12)] transition hover:bg-[#E6D6B4]"
              >
                <Plus size={15} /> Add knowledge
              </button>
            </div>

            <div className="mb-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[
                {
                  label: "Total documents",
                  value: files.length.toString(),
                  detail: "Files added this session",
                  icon: FileText,
                  color: "#D6C29B",
                },
                {
                  label: "Knowledge nodes",
                  value: "0",
                  detail: "Waiting for your first upload",
                  icon: Network,
                  color: "#A5B2C4",
                },
                {
                  label: "Collections",
                  value: collections.length.toString(),
                  detail: "Organize your knowledge",
                  icon: Folder,
                  color: "#A8B69B",
                },
                {
                  label: "AI connections",
                  value: "0",
                  detail: "Connect your AI tools",
                  icon: Zap,
                  color: "#C4A9B8",
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="group rounded-xl border border-white/[0.065] bg-[#111214]/80 p-4 transition duration-300 hover:border-white/[0.12] hover:bg-[#151619]"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-[10px] text-[#85878A]">
                        {stat.label}
                      </span>
                      <Icon
                        size={16}
                        style={{ color: stat.color }}
                        strokeWidth={1.6}
                      />
                    </div>
                    <div className="text-[27px] font-medium tracking-[-1px]">
                      {stat.value}
                    </div>
                    <p className="mt-1 text-[9px] text-[#666A70]">
                      {stat.detail}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_310px]">
              <div className="min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101113]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.055] px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C7B58A]/15 bg-[#C7B58A]/[0.07] text-[#C7B58A]">
                      <Network size={16} />
                    </div>
                    <div>
                      <h2 className="text-[12px] font-medium">
                        Knowledge graph
                      </h2>
                      <p className="mt-0.5 text-[9px] text-[#74777D]">
                        Visual map of your connected knowledge
                      </p>
                    </div>
                  </div>

                  <button className="flex items-center gap-2 rounded-lg border border-white/[0.07] px-3 py-2 text-[10px] text-[#85878A] transition hover:bg-white/[0.05] hover:text-white">
                    <GitBranch size={13} /> Explore graph
                    <ArrowUpRight size={12} />
                  </button>
                </div>

                <div className="relative min-h-[410px] overflow-hidden bg-[#0C0D0F]">
                  <div
                    className="pointer-events-none absolute inset-0 opacity-[0.055]"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle, #A8A08E 1px, transparent 1px)",
                      backgroundSize: "24px 24px",
                    }}
                  />

                  <div className="pointer-events-none absolute left-[10%] top-[5%] h-[400px] w-[400px] rounded-full bg-[#B69A63]/[0.035] blur-[100px]" />
                  <div className="pointer-events-none absolute bottom-0 right-0 h-[300px] w-[300px] rounded-full bg-[#73839A]/[0.035] blur-[100px]" />

                  <div className="pointer-events-none absolute inset-0 opacity-[0.5]">
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="h-full w-full"
                    >
                      <defs>
                        <linearGradient
                          id="edge"
                          x1="0"
                          y1="0"
                          x2="1"
                          y2="1"
                        >
                          <stop
                            offset="0"
                            stopColor="#C7B58A"
                            stopOpacity="0.03"
                          />
                          <stop
                            offset=".5"
                            stopColor="#C7B58A"
                            stopOpacity=".5"
                          />
                          <stop
                            offset="1"
                            stopColor="#8799B1"
                            stopOpacity=".08"
                          />
                        </linearGradient>
                      </defs>
                      {graphEdges.map((edge, i) => (
                        <line
                          key={i}
                          x1={edge[0]}
                          y1={edge[1]}
                          x2={edge[2]}
                          y2={edge[3]}
                          stroke="url(#edge)"
                          strokeWidth=".16"
                          strokeDasharray="1 1"
                        />
                      ))}
                    </svg>

                    {graphNodes.map((node, i) => (
                      <div
                        key={i}
                        className="absolute -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `${node.x}%`,
                          top: `${node.y}%`,
                        }}
                      >
                        <div
                          className="rounded-full"
                          style={{
                            width: node.size,
                            height: node.size,
                            background: node.color,
                            boxShadow: `0 0 16px ${node.color}70`,
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="relative z-10 flex min-h-[410px] items-center justify-center px-5 py-10">
                    <div
                      onDragEnter={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        if (
                          !e.currentTarget.contains(e.relatedTarget as Node)
                        ) {
                          setDragging(false);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                      }}
                      onClick={openPicker}
                      className={`group w-full max-w-[420px] cursor-pointer rounded-2xl border px-7 py-8 text-center backdrop-blur-2xl transition-all duration-300 ${dragging
                        ? "scale-[1.02] border-[#D6C29B]/60 bg-[#C7B58A]/[0.12]"
                        : "border-[#C7B58A]/20 bg-[#111214]/90 shadow-[0_20px_90px_rgba(0,0,0,0.5)] hover:-translate-y-1 hover:border-[#C7B58A]/40 hover:bg-[#151619]/95"
                        }`}
                    >
                      <div className="relative mx-auto mb-5 flex h-[58px] w-[58px] items-center justify-center rounded-[18px] border border-[#C7B58A]/25 bg-[#C7B58A]/[0.09] text-[#D6C29B] transition duration-300 group-hover:scale-105 group-hover:shadow-[0_0_35px_rgba(199,181,138,0.12)]">
                        {activeCollection ? (
                          <Upload size={23} strokeWidth={1.5} />
                        ) : (
                          <FolderPlus size={23} strokeWidth={1.5} />
                        )}
                      </div>

                      <div className="text-[18px] font-medium tracking-[-0.6px]">
                        {dragging
                          ? "Drop your files"
                          : activeCollection
                            ? `Add to "${activeCollection.name}"`
                            : "Create a collection to begin"}
                      </div>

                      <p className="mx-auto mt-2 max-w-[300px] text-[11px] leading-6 text-[#85878A]">
                        {activeCollection
                          ? "Add your documents, research, notes and ideas. Watch your knowledge come together."
                          : "Every upload lives inside a collection. Name one first, then start adding files."}
                      </p>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openPicker();
                        }}
                        className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-[#D6C29B] px-5 text-[11px] font-semibold text-[#171610] transition hover:bg-[#E6D6B4]"
                      >
                        <Plus size={15} />
                        {activeCollection
                          ? "Upload your first files"
                          : "Create collection"}
                      </button>

                      <div className="mt-5 flex flex-wrap justify-center gap-2">
                        {["PDF", "DOCX", "TXT", "MD", "IMAGES"].map(
                          (type) => (
                            <span
                              key={type}
                              className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2 py-1 text-[8px] tracking-wider text-[#777B80]"
                            >
                              {type}
                            </span>
                          ),
                        )}
                      </div>

                      <p className="mt-5 text-[9px] text-[#64676C]">
                        or simply drag and drop files anywhere here
                      </p>
                    </div>
                  </div>

                  <div className="absolute bottom-4 left-4 flex items-center gap-2">
                    <span className="rounded-md border border-white/[0.07] bg-[#101113]/80 px-2.5 py-1.5 text-[9px] text-[#74777D] backdrop-blur-xl">
                      GRAPH VIEW
                    </span>
                    <span className="rounded-md border border-white/[0.07] bg-[#101113]/80 px-2.5 py-1.5 text-[9px] text-[#74777D] backdrop-blur-xl">
                      3D SPACE
                    </span>
                  </div>

                  <div className="absolute bottom-4 right-4 flex items-center gap-2 text-[9px] text-[#74777D]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#A5B18C]" />
                    Waiting for knowledge
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <div className="rounded-2xl border border-white/[0.07] bg-[#111214] p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <h3 className="text-[12px] font-medium">Your storage</h3>
                    <HardDrive size={15} className="text-[#A99B80]" />
                  </div>

                  <div className="mb-2 flex items-end justify-between">
                    <span className="text-[25px] font-medium tracking-tight">
                      0 <span className="text-[12px] text-[#777B80]">MB</span>
                    </span>
                    <span className="text-[10px] text-[#777B80]">of 5 GB</span>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div className="h-full w-0 rounded-full bg-[#C7B58A]" />
                  </div>

                  <p className="mt-3 text-[9px] text-[#74777D]">
                    Your workspace is ready for its first files.
                  </p>
                </div>

                <div className="flex-1 rounded-2xl border border-[#C7B58A]/10 bg-gradient-to-br from-[#C7B58A]/[0.075] to-[#111214] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C7B58A]/15 bg-[#C7B58A]/[0.08] text-[#C7B58A]">
                      <BrainCircuit size={17} />
                    </div>
                    <span className="rounded-full border border-white/[0.08] px-2 py-1 text-[8px] uppercase tracking-wider text-[#85878A]">
                      Not connected
                    </span>
                  </div>

                  <h3 className="text-[13px] font-medium">
                    Bring AI into your world.
                  </h3>

                  <p className="mt-2 text-[11px] leading-6 text-[#85878A]">
                    Connect your knowledge to the AI tools you already use. One
                    library, multiple AI experiences.
                  </p>

                  <div className="my-5 h-px bg-white/[0.06]" />

                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] text-[#B9AD96]">
                      <Sparkles size={15} />
                    </div>
                    <div>
                      <p className="text-[10px] text-[#D0CDC4]">
                        AI-ready library
                      </p>
                      <p className="mt-1 text-[9px] text-[#74777D]">
                        Your context, wherever you work.
                      </p>
                    </div>
                  </div>

                  <button className="mt-5 flex items-center gap-2 text-[10px] font-medium text-[#D6C29B] transition hover:text-white">
                    Explore integrations <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            </div>

            {files.length > 0 && (
              <div className="mt-6 rounded-2xl border border-[#C7B58A]/15 bg-[#111214] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-[12px] font-medium">Selected files</h3>
                    <p className="mt-1 text-[10px] text-[#74777D]">
                      {files.length} files ready to be added
                      {activeCollection ? ` to "${activeCollection.name}"` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => setFiles([])}
                    className="text-[10px] text-[#85878A] hover:text-white"
                  >
                    Clear all
                  </button>
                </div>

                <div className="space-y-2">
                  {files.map((file, i) => (
                    <div
                      key={`${file.name}-${i}`}
                      className="flex items-center gap-3 rounded-lg bg-white/[0.025] px-3 py-2.5"
                    >
                      {file.type.startsWith("image/") ? (
                        <ImageIcon size={15} className="text-[#C7B58A]" />
                      ) : (
                        <FileText size={15} className="text-[#C7B58A]" />
                      )}
                      <span className="min-w-0 flex-1 truncate text-xs text-[#C5C1B7]">
                        {file.name}
                      </span>
                      <span className="text-[10px] text-[#77766E]">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                      <button
                        onClick={() =>
                          setFiles((prev) =>
                            prev.filter((_, index) => index !== i),
                          )
                        }
                        className="text-[#77766E] transition hover:text-white"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleSubmit}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#D6C29B] text-xs font-semibold text-[#171610] transition hover:bg-[#E6D6B4]"
                >
                  Continue with {files.length} files
                  <ArrowUpRight size={15} />
                </button>
              </div>
            )}

            <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-[9px] text-[#64676C]">
              <span className="flex items-center gap-2">
                <ShieldCheck size={12} className="text-[#A5B18C]" />
                Your personal knowledge workspace
              </span>
              <span className="tracking-[1.5px]">
                ANVAY · KNOWLEDGE WITHOUT BOUNDARIES
              </span>
            </footer>
          </div>
        </section>
      </div>

      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="w-full max-w-[400px] rounded-2xl border border-[#C7B58A]/20 bg-[#111214] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center gap-2 text-[#C7B58A]">
              <FolderPlus size={18} />
              <h3 className="text-[14px] font-medium text-[#EAE9E4]">
                New collection
              </h3>
            </div>
            <p className="mb-4 text-[11px] text-[#85878A]">
              Name it, then start uploading into it.
            </p>
            <input
              autoFocus
              value={newName.name}
              onChange={(e) =>
                setNewName((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
              onKeyDown={(e) => e.key === "Enter" && createCollection()}
              placeholder="e.g. Family photos"
              className="mb-4 h-10 w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 text-xs outline-none focus:border-[#C7B58A]/40"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowCreate(false)}
                className="h-9 rounded-lg px-4 text-[11px] text-[#85878A] hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={createCollection}
                disabled={!newName.name.trim() || creating}
                className="h-9 rounded-lg bg-[#D6C29B] px-4 text-[11px] font-semibold text-[#171610] disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create & continue"}
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </main>
  );
}