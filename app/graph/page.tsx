
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import dynamic from "next/dynamic";
import * as THREE from "three";
import { createClient } from "@/utils/supabase/client";
import {
  ArrowLeft,
  ArrowUpRight,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useRouter } from "next/navigation";

const ForceGraph3D = dynamic(
  () => import("react-force-graph-3d"),
  { ssr: false }
);

type Asset = {
  id: string;
  file_name: string;
  url: string;
  collection_id: string;
  embedding: unknown;
};

type GraphNode = {
  id: string;
  name: string;
  url: string;
  embedding: number[] | null;
  group: number;
  x?: number;
  y?: number;
  z?: number;
};

type GraphLink = {
  source: string | GraphNode;
  target: string | GraphNode;
  distance: number;
};

type GraphData = {
  nodes: GraphNode[];
  links: GraphLink[];
};

const FACE_THRESHOLD = 0.5;
const MAX_CONNECTIONS_PER_NODE = 3;

const GOLD = "#D6C29B";

// Convert the embedding returned by Supabase into a number array.
// Supports JSON arrays and pgvector-style strings.
function parseEmbedding(value: unknown): number[] | null {
  try {
    let parsed = value;

    if (typeof parsed === "string") {
      parsed = JSON.parse(parsed);
    }

    if (Array.isArray(parsed)) {
      const numbers = parsed.map(Number);

      if (
        numbers.length > 0 &&
        numbers.every(Number.isFinite)
      ) {
        return numbers;
      }
    }

    return null;
  } catch {
    return null;
  }
}

function faceDistance(a: number[], b: number[]) {
  if (a.length !== b.length || a.length === 0) {
    return Infinity;
  }

  let sum = 0;

  for (let i = 0; i < a.length; i++) {
    const difference = a[i] - b[i];
    sum += difference * difference;
  }

  return Math.sqrt(sum);
}

// Build face-match connections using the embeddings already saved
// in your Images table.
function buildGraph(assets: Asset[]): GraphData {
  const nodes: GraphNode[] = assets.map((asset) => ({
    id: asset.id,
    name: asset.file_name,
    url: asset.url,
    embedding: parseEmbedding(asset.embedding),
    group: -1,
  }));

  const parent = nodes.map((_, index) => index);

  const find = (index: number): number => {
    if (parent[index] !== index) {
      parent[index] = find(parent[index]);
    }

    return parent[index];
  };

  const union = (a: number, b: number) => {
    const rootA = find(a);
    const rootB = find(b);

    if (rootA !== rootB) {
      parent[rootB] = rootA;
    }
  };

  const matches: {
    a: number;
    b: number;
    distance: number;
  }[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const first = nodes[i];

    if (!first.embedding) continue;

    for (let j = i + 1; j < nodes.length; j++) {
      const second = nodes[j];

      if (!second.embedding) continue;

      const distance = faceDistance(
        first.embedding,
        second.embedding
      );

      if (distance < FACE_THRESHOLD) {
        matches.push({ a: i, b: j, distance });
        union(i, j);
      }
    }
  }

  // Assign a cluster ID to each node.
  const clusterIds = new Map<number, number>();
  let nextCluster = 0;

  nodes.forEach((node, index) => {
    const root = find(index);

    if (!clusterIds.has(root)) {
      clusterIds.set(root, nextCluster++);
    }

    node.group = clusterIds.get(root)!;
  });

  // Keep only the strongest nearby connections to avoid
  // overcrowding the graph.
  const candidates = new Map<
    number,
    { index: number; distance: number }[]
  >();

  matches.forEach(({ a, b, distance }) => {
    if (!candidates.has(a)) candidates.set(a, []);
    if (!candidates.has(b)) candidates.set(b, []);

    candidates.get(a)!.push({ index: b, distance });
    candidates.get(b)!.push({ index: a, distance });
  });

  const selectedEdges = new Map<string, GraphLink>();

  candidates.forEach((neighbors, sourceIndex) => {
    neighbors
      .sort((a, b) => a.distance - b.distance)
      .slice(0, MAX_CONNECTIONS_PER_NODE)
      .forEach(({ index, distance }) => {
        const first = Math.min(sourceIndex, index);
        const second = Math.max(sourceIndex, index);
        const key = `${first}-${second}`;

        selectedEdges.set(key, {
          source: nodes[first].id,
          target: nodes[second].id,
          distance,
        });
      });
  });

  return {
    nodes,
    links: Array.from(selectedEdges.values()),
  };
}

// Make circular photo textures for the graph nodes.
const textureCache = new Map<string, THREE.Texture>();

function createPhotoTexture(url: string): THREE.Texture {
  const cached = textureCache.get(url);

  if (cached) return cached;

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;

  const context = canvas.getContext("2d");

  if (!context) {
    return new THREE.Texture();
  }

  context.fillStyle = "#171717";
  context.fillRect(0, 0, 256, 256);

  const canvasTexture = new THREE.CanvasTexture(canvas);
  canvasTexture.colorSpace = THREE.SRGBColorSpace;

  textureCache.set(url, canvasTexture);

  loader.load(
    url,
    (texture) => {
      const image = texture.image as HTMLImageElement;

      const size = Math.min(image.width, image.height);
      const sx = (image.width - size) / 2;
      const sy = (image.height - size) / 2;

      context.clearRect(0, 0, 256, 256);

      context.save();
      context.beginPath();
      context.arc(128, 128, 124, 0, Math.PI * 2);
      context.clip();

      context.drawImage(
        image,
        sx,
        sy,
        size,
        size,
        0,
        0,
        256,
        256
      );

      context.restore();

      canvasTexture.needsUpdate = true;
      texture.dispose();
    },
    undefined,
    (error) => {
      console.error("Could not load graph image:", url, error);
    }
  );

  return canvasTexture;
}

function createImageNode(node: GraphNode) {
  const group = new THREE.Group();

  const texture = createPhotoTexture(node.url);

  // Main image
  const imageMaterial = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });

  const imageSprite = new THREE.Sprite(imageMaterial);
  imageSprite.scale.set(11, 11, 1);
  group.add(imageSprite);

  // Golden outline
  const ringGeometry = new THREE.RingGeometry(5.7, 6.05, 64);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: GOLD,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });

  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  ring.position.z = 0.05;
  group.add(ring);

  // Subtle outer glow
  const glowMaterial = new THREE.SpriteMaterial({
    map: texture,
    color: GOLD,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const glow = new THREE.Sprite(glowMaterial);
  glow.scale.set(16, 16, 1);
  glow.position.z = -0.1;
  group.add(glow);

  return group;
}

function getLinkId(value: string | GraphNode): string {
  return typeof value === "object" ? value.id : value;
}

export default function GraphPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const graphRef = useRef<any>(null);

  const [assets, setAssets] = useState<Asset[]>([]);
  const [collectionName, setCollectionName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [search, setSearch] = useState("");
  const [showLabels, setShowLabels] = useState(false);

  // Fetch actual images from Supabase.
  useEffect(() => {
    let cancelled = false;

    const fetchImages = async () => {
      try {
        setLoading(true);
        setError("");

        const userId = localStorage.getItem("user_id");
        const collectionId = sessionStorage.getItem(
          "activeCollectionId"
        );

        if (!userId) {
          throw new Error("User session not found. Please sign in again.");
        }

        if (!collectionId) {
          throw new Error(
            "No collection selected. Go back and select a collection."
          );
        }

        // Fetch collection name.
        const { data: collection, error: collectionError } =
          await supabase
            .from("collections")
            .select("name")
            .eq("id", collectionId)
            .eq("user_id", userId)
            .maybeSingle();

        if (collectionError) throw collectionError;

        // Fetch uploaded images and their face embeddings.
        const { data, error: imageError } = await supabase
          .from("Images")
          .select("id, file_name, url, collection_id, embedding")
          .eq("collection_id", collectionId)
          .eq("userId", userId);

        if (imageError) throw imageError;

        if (cancelled) return;

        setCollectionName(collection?.name || "Your collection");
        setAssets((data || []) as Asset[]);
      } catch (err) {
        console.error("Graph loading failed:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong loading your images."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchImages();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const graphData = useMemo(
    () => buildGraph(Array.isArray(assets) ? assets : []),
    [assets]
  );

  const filteredGraph = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return graphData;

    const nodes = graphData.nodes.filter((node) =>
      node.name.toLowerCase().includes(query)
    );

    const visibleIds = new Set(nodes.map((node) => node.id));

    const links = graphData.links.filter(
      (link) =>
        visibleIds.has(getLinkId(link.source)) &&
        visibleIds.has(getLinkId(link.target))
    );

    return { nodes, links };
  }, [graphData, search]);

  const handleNodeClick = useCallback((node: object) => {
    const selected = node as GraphNode;

    setSelectedNode(selected);

    graphRef.current?.cameraPosition(
      {
        x: (selected.x || 0) + 20,
        y: (selected.y || 0) + 20,
        z: (selected.z || 0) + 75,
      },
      selected,
      1000
    );
  }, []);

  const resetCamera = () => {
    setSelectedNode(null);
    graphRef.current?.zoomToFit(1000, 100);
  };

  const zoomIn = () => {
    graphRef.current?.cameraPosition(
      undefined,
      undefined,
      500
    );
  };

  const nodeObject = useCallback((node: object) => {
    return createImageNode(node as GraphNode);
  }, []);

  const openImage = () => {
    if (!selectedNode?.url) return;

    window.open(
      selectedNode.url,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const matchedCount = graphData.nodes.filter(
    (node) =>
      graphData.nodes.some(
        (other) =>
          other.id !== node.id &&
          other.group === node.group
      )
  ).length;

  return (
    <main className="relative h-screen w-full overflow-hidden bg-[#07080B] text-[#EAE9E4]">
      {/* Atmosphere */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-[35%] top-[20%] h-[600px] w-[600px] rounded-full bg-[#B69A63]/[0.055] blur-[160px]" />
        <div className="absolute bottom-[-200px] right-[-100px] h-[500px] w-[500px] rounded-full bg-[#667A9A]/[0.045] blur-[150px]" />

        <div
          className="absolute inset-0 opacity-[0.09]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #A8A08E 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />
      </div>

      {/* Header */}
      <header className="absolute left-0 right-0 top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/[0.06] bg-[#08090D]/70 px-5 backdrop-blur-2xl md:px-8">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.035] text-white/55 transition hover:bg-white/10 hover:text-white"
            title="Go back"
          >
            <ArrowLeft size={16} />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[16px] font-semibold tracking-[-0.7px]">
                anvay<span className="text-[#D6C29B]">.</span>
              </span>
              <span className="text-white/20">/</span>
              <span className="text-[11px] text-[#C7B58A]">
                Knowledge Graph
              </span>
            </div>
            <p className="mt-1 max-w-[220px] truncate text-[9px] tracking-[0.12em] text-white/35">
              {collectionName || "YOUR KNOWLEDGE UNIVERSE"}
            </p>
          </div>
        </div>

        <div className="mx-5 hidden w-full max-w-[320px] items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.035] px-3.5 py-2.5 md:flex">
          <Search size={14} className="text-white/35" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find an image..."
            className="w-full bg-transparent text-[11px] outline-none placeholder:text-white/30"
          />
          {search && (
            <button onClick={() => setSearch("")}>
              <X size={13} className="text-white/40" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowLabels((value) => !value)}
            className="hidden rounded-lg border border-white/[0.08] bg-white/[0.035] px-3 py-2 text-[10px] text-white/55 transition hover:bg-white/10 sm:block"
          >
            {showLabels ? "Hide labels" : "Show labels"}
          </button>

          <button
            onClick={resetCamera}
            className="flex h-9 items-center gap-2 rounded-lg border border-[#C7B58A]/20 bg-[#C7B58A]/[0.07] px-3 text-[10px] text-[#D6C29B] transition hover:bg-[#C7B58A]/[0.14]"
          >
            <Maximize2 size={13} />
            <span className="hidden sm:inline">Recenter</span>
          </button>
        </div>
      </header>

      {/* Mobile search */}
      <div className="absolute left-5 right-5 top-[90px] z-20 md:hidden">
        <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#101116]/90 px-3.5 py-3 backdrop-blur-xl">
          <Search size={14} className="text-white/35" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find an image..."
            className="w-full bg-transparent text-[11px] outline-none placeholder:text-white/30"
          />
        </div>
      </div>

      {/* Graph */}
      <section className="absolute inset-0 z-10">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-4">
            <Loader2
              size={28}
              className="animate-spin text-[#D6C29B]"
            />
            <p className="text-[11px] tracking-[0.18em] text-white/40">
              BUILDING YOUR KNOWLEDGE UNIVERSE
            </p>
          </div>
        ) : error ? (
          <div className="flex h-full items-center justify-center px-6">
            <div className="max-w-md rounded-2xl border border-white/[0.08] bg-[#111214]/90 p-8 text-center backdrop-blur-xl">
              <ImageIcon
                size={30}
                className="mx-auto mb-4 text-[#C7B58A]"
              />
              <h2 className="text-lg font-medium">
                Couldn't load your graph
              </h2>
              <p className="mt-3 text-xs leading-6 text-white/45">
                {error}
              </p>
              <button
                onClick={() => router.back()}
                className="mt-6 rounded-lg bg-[#D6C29B] px-5 py-2.5 text-xs font-semibold text-[#171610]"
              >
                Go back
              </button>
            </div>
          </div>
        ) : filteredGraph.nodes.length === 0 ? (
          <div className="flex h-full items-center justify-center px-6">
            <div className="text-center">
              <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-[#C7B58A]/20 bg-[#C7B58A]/[0.06]">
                <ImageIcon
                  size={30}
                  strokeWidth={1.2}
                  className="text-[#D6C29B]"
                />
              </div>
              <h2 className="text-xl font-medium">
                {search ? "No matching images" : "Your universe is waiting"}
              </h2>
              <p className="mt-2 text-xs text-white/40">
                {search
                  ? "Try a different search term."
                  : "Upload images to this collection to see them appear here."}
              </p>
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="mt-4 text-xs text-[#D6C29B]"
                >
                  Clear search
                </button>
              )}
            </div>
          </div>
        ) : (
          <ForceGraph3D
            ref={graphRef}
            graphData={filteredGraph}
            backgroundColor="rgba(0,0,0,0)"
            nodeThreeObject={nodeObject}
            nodeThreeObjectExtend={false}
            nodeLabel={(node: object) => {
              const item = node as GraphNode;
              return showLabels ? item.name : "";
            }}
            onNodeClick={handleNodeClick}
            linkColor={(link: object) => {
              const item = link as GraphLink;
              const distance = item.distance || 0.5;
              return distance < 0.35
                ? "rgba(214,194,155,0.65)"
                : "rgba(166,157,135,0.3)";
            }}
            linkWidth={(link: object) => {
              const item = link as GraphLink;
              return Math.max(0.5, 1.6 - item.distance);
            }}
            linkOpacity={0.7}
            linkDirectionalParticles={3}
            linkDirectionalParticleWidth={1.5}
            linkDirectionalParticleSpeed={0.003}
            linkDirectionalParticleColor={() => "#D6C29B"}
            d3AlphaDecay={0.025}
            d3VelocityDecay={0.22}
            warmupTicks={80}
            cooldownTicks={150}
            enableNodeDrag
            enableNavigationControls
            showNavInfo={false}
            onEngineStop={() => {
              graphRef.current?.zoomToFit(800, 100);
            }}
          />
        )}
      </section>

      {/* Bottom left statistics */}
      {!loading && !error && (
        <div className="pointer-events-none absolute bottom-6 left-5 z-20 md:left-8">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0C11]/80 px-5 py-4 shadow-2xl backdrop-blur-2xl">
            <p className="text-[9px] tracking-[0.2em] text-white/35">
              KNOWLEDGE UNIVERSE
            </p>

            <div className="mt-3 flex items-center gap-7">
              <div>
                <p className="text-2xl font-light tabular-nums">
                  {graphData.nodes.length}
                </p>
                <p className="mt-1 text-[9px] text-white/35">
                  IMAGES
                </p>
              </div>

              <div>
                <p className="text-2xl font-light tabular-nums">
                  {graphData.links.length}
                </p>
                <p className="mt-1 text-[9px] text-white/35">
                  CONNECTIONS
                </p>
              </div>

              <div>
                <p className="text-2xl font-light tabular-nums">
                  {matchedCount}
                </p>
                <p className="mt-1 text-[9px] text-white/35">
                  MATCHED
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Graph controls */}
      {!loading && !error && graphData.nodes.length > 0 && (
        <div className="absolute bottom-6 right-5 z-20 flex flex-col gap-2 md:right-8">
          <button
            onClick={() => graphRef.current?.zoom(1.5, 400)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.09] bg-[#0B0C11]/85 text-white/60 backdrop-blur-xl transition hover:bg-white/10 hover:text-white"
            title="Zoom in"
          >
            <ZoomIn size={16} />
          </button>

          <button
            onClick={() => graphRef.current?.zoom(0.7, 400)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.09] bg-[#0B0C11]/85 text-white/60 backdrop-blur-xl transition hover:bg-white/10 hover:text-white"
            title="Zoom out"
          >
            <ZoomOut size={16} />
          </button>

          <button
            onClick={resetCamera}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.09] bg-[#0B0C11]/85 text-white/60 backdrop-blur-xl transition hover:bg-white/10 hover:text-white"
            title="Fit graph"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      )}

      {/* Selected image details */}
      {selectedNode && (
        <aside className="absolute right-5 top-[100px] z-30 w-[min(330px,calc(100vw-40px))] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0C0D12]/95 shadow-2xl shadow-black/50 backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
            <span className="text-[9px] tracking-[0.2em] text-white/40">
              IMAGE DETAILS
            </span>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-white/40 transition hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          <div className="p-4">
            <img
              src={selectedNode.url}
              alt={selectedNode.name}
              className="h-[190px] w-full rounded-xl border border-white/[0.08] bg-white/[0.03] object-cover"
            />

            <h3 className="mt-4 break-words text-sm font-medium">
              {selectedNode.name}
            </h3>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-white/40">
                Face cluster
              </span>
              <span className="rounded-lg border border-[#C7B58A]/20 bg-[#C7B58A]/[0.08] px-2.5 py-1 text-[10px] text-[#D6C29B]">
                Group {selectedNode.group + 1}
              </span>
            </div>

            <button
              onClick={openImage}
              className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#D6C29B] text-[11px] font-semibold text-[#171610] transition hover:bg-[#E6D6B4]"
            >
              Open original image
              <ArrowUpRight size={14} />
            </button>
          </div>
        </aside>
      )}
    </main>
  );
}
