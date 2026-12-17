
'use client';

import  { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import * as THREE from 'three';
import { Orbit, Sparkles } from 'lucide-react';

const ForceGraph3D = dynamic(
  () => import('react-force-graph-3d'),
  { ssr: false }
);

type GraphNode = {
  id: string;
  url: string;
  group: number;
  name: string;
  x?: number;
  y?: number;
  z?: number;
};

type GraphLink = {
  source: string;
  target: string;
  group: number;
};

const COLORS = [
  '#A78BFA',
  '#67E8F9',
  '#F0ABFC',
  '#818CF8',
  '#6EE7B7',
  '#FBBF24',
  '#FB7185',
  '#38BDF8',
];

export default function Page() {
  const graphRef = useRef<any>(null);

  const spriteCache = useRef(new Map<string, THREE.Group>());
  const textureCache = useRef(new Map<string, THREE.Texture>());

  const [imageGroups, setImageGroups] = useState<string[][]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width: 1200, height: 800 });

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('imageGroups');

      if (stored) {
        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          setImageGroups(parsed.filter(Array.isArray));
        }
      }
    } catch (error) {
      console.error('Unable to load image groups:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const update = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    update();
    window.addEventListener('resize', update);

    return () => window.removeEventListener('resize', update);
  }, []);

  const graphData = useMemo(() => {
    const nodeMap = new Map<string, GraphNode>();
    const links: GraphLink[] = [];
    const linkKeys = new Set<string>();

    imageGroups.forEach((group, groupIndex) => {
      const unique = [...new Set(group)];

      unique.forEach((url) => {
        if (!nodeMap.has(url)) {
          nodeMap.set(url, {
            id: url,
            url,
            group: groupIndex,
            name: `Memory ${nodeMap.size + 1}`,
          });
        }
      });

      for (let i = 0; i < unique.length; i++) {
        for (let j = i + 1; j < unique.length; j++) {
          const key = [unique[i], unique[j]].sort().join('|||');

          if (linkKeys.has(key)) continue;

          linkKeys.add(key);

          links.push({
            source: unique[i],
            target: unique[j],
            group: groupIndex,
          });
        }
      }
    });

    return {
      nodes: Array.from(nodeMap.values()),
      links,
    };
  }, [imageGroups]);

  const totalImages = graphData.nodes.length;
  const totalGroups = imageGroups.length;

  const createImageNode = useCallback((node: GraphNode) => {
    const cached = spriteCache.current.get(node.id);

    if (cached) return cached;

    const color = COLORS[node.group % COLORS.length];

    const group = new THREE.Group();

    const ringGeometry = new THREE.RingGeometry(8.5, 9.2, 64);

    const ringMaterial = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    group.add(ring);

    const glowMaterial = new THREE.SpriteMaterial({
      color,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.set(25, 25, 1);
    group.add(glow);

    const imageMaterial = new THREE.SpriteMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const image = new THREE.Sprite(imageMaterial);
    image.scale.set(15, 15, 1);
    group.add(image);

    spriteCache.current.set(node.id, group);

    const loader = new THREE.TextureLoader();

    loader.load(
      node.url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;

        textureCache.current.set(node.id, texture);

        imageMaterial.map = texture;
        imageMaterial.opacity = 1;
        imageMaterial.needsUpdate = true;

        const aspect = texture.image.width / texture.image.height;
        const maxSize = 15;

        image.scale.set(
          aspect >= 1 ? maxSize : maxSize * aspect,
          aspect >= 1 ? maxSize / aspect : maxSize,
          1
        );
      },
      undefined,
      () => {
        imageMaterial.color.set(color);
        imageMaterial.opacity = 0.65;
      }
    );

    return group;
  }, []);

  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelected(node.id);

    graphRef.current?.cameraPosition(
      {
        x: node.x || 0,
        y: node.y || 0,
        z: (node.z || 0) + 75,
      },
      node,
      1100
    );
  }, []);

  const resetView = useCallback(() => {
    setSelected(null);
    graphRef.current?.zoomToFit(1200, 120);
  }, []);

  useEffect(() => {
    if (!totalImages) return;

    const timer = setTimeout(() => {
      const graph = graphRef.current;
      if (!graph) return;

      graph.d3Force('charge')?.strength(-260);
      graph.d3Force('link')?.distance(65).strength(0.45);
      graph.d3Force('center')?.strength(0.035);

      graph.cameraPosition(
        { x: 0, y: 0, z: 360 },
        undefined,
        0
      );

      graph.zoomToFit(1300, 100);
    }, 800);

    return () => clearTimeout(timer);
  }, [totalImages]);

  useEffect(() => {
    if (!totalImages) return;

    let timer: ReturnType<typeof setTimeout>;

    timer = setTimeout(() => {
      const scene = graphRef.current?.scene();
      if (!scene) return;

      const count = 1800;
      const positions = new Float32Array(count * 3);
      const sizes = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 1800;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 1800;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 1800;

        sizes[i] = Math.random() * 1.5 + 0.3;
      }

      const geometry = new THREE.BufferGeometry();

      geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(positions, 3)
      );

      geometry.setAttribute(
        'size',
        new THREE.BufferAttribute(sizes, 1)
      );

      const material = new THREE.PointsMaterial({
        color: '#B9B5FF',
        size: 1.15,
        transparent: true,
        opacity: 0.65,
        sizeAttenuation: true,
        depthWrite: false,
      });

      const stars = new THREE.Points(geometry, material);
      stars.name = 'anvay-starfield';

      scene.add(stars);
    }, 1000);

    return () => {
      clearTimeout(timer);

      const scene = graphRef.current?.scene();
      const stars = scene?.getObjectByName('anvay-starfield');

      if (stars) {
        scene.remove(stars);

        if (stars instanceof THREE.Points) {
          stars.geometry.dispose();

          if (Array.isArray(stars.material)) {
            stars.material.forEach((material) => material.dispose());
          } else {
            stars.material.dispose();
          }
        }
      }
    };
  }, [totalImages]);

  useEffect(() => {
    return () => {
      textureCache.current.forEach((texture) => texture.dispose());

      spriteCache.current.forEach((group) => {
        group.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            if (Array.isArray(object.material)) {
              object.material.forEach((material) => material.dispose());
            } else {
              object.material.dispose();
            }
          }

          if (object instanceof THREE.Sprite) {
            object.material.dispose();
          }
        });
      });

      textureCache.current.clear();
      spriteCache.current.clear();
    };
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#030308] text-white">

      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">

        <div className="absolute left-[15%] top-[10%] h-[600px] w-[600px] rounded-full bg-violet-700/[0.10] blur-[180px]" />

        <div className="absolute bottom-[-15%] right-[5%] h-[650px] w-[650px] rounded-full bg-blue-700/[0.10] blur-[190px]" />

        <div className="absolute left-[45%] top-[50%] h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-700/[0.045] blur-[160px]" />

        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(180,170,255,0.55) 0.65px, transparent 0.65px)',
            backgroundSize: '34px 34px',
          }}
        />

        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,#030308_100%)]" />

        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/40" />
      </div>

      {/* 3D force universe */}
      {!loading && totalImages > 0 && (
        <div className="absolute inset-0 z-10">
          <ForceGraph3D
            ref={graphRef}
            graphData={graphData}
            width={dimensions.width}
            height={dimensions.height}
            backgroundColor="rgba(0,0,0,0)"
            nodeThreeObject={createImageNode}
            nodeThreeObjectExtend={false}
            nodeLabel={(node: any) => node.name}
            nodeColor={(node: any) =>
              COLORS[node.group % COLORS.length]
            }
            nodeRelSize={7}
            nodeResolution={32}
            nodeOpacity={1}
            linkColor={(link: any) =>
              COLORS[(link.group || 0) % COLORS.length]
            }
            linkOpacity={0.30}
            linkWidth={(link: any) => {
              const source =
                typeof link.source === 'object'
                  ? link.source.id
                  : link.source;

              const target =
                typeof link.target === 'object'
                  ? link.target.id
                  : link.target;

              return selected &&
                (source === selected || target === selected)
                ? 2.2
                : 0.75;
            }}
            linkDirectionalParticles={3}
            linkDirectionalParticleWidth={2.2}
            linkDirectionalParticleSpeed={0.006}
            linkDirectionalParticleColor={(link: any) =>
              COLORS[(link.group || 0) % COLORS.length]
            }
            linkDirectionalArrowLength={0}
            onNodeClick={handleNodeClick}
            onBackgroundClick={() => setSelected(null)}
            enableNodeDrag
            enableNavigationControls
            showNavInfo={false}
            warmupTicks={100}
            cooldownTicks={Infinity}
            d3AlphaDecay={0.018}
            d3VelocityDecay={0.28}
          />
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#030308]">
          <div className="text-center">
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
              <div className="absolute inset-0 animate-ping rounded-full border border-violet-400/20" />
              <Orbit size={30} className="text-violet-300" />
            </div>

            <p className="mt-6 text-[10px] uppercase tracking-[0.4em] text-white/40">
              Mapping your universe
            </p>
          </div>
        </div>
      )}

      {!loading && totalImages === 0 && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          <div className="text-center">
            <Orbit size={36} className="mx-auto text-violet-300" />

            <h1 className="mt-6 text-2xl font-light tracking-tight">
              Your universe is waiting.
            </h1>

            <p className="mt-3 text-sm text-white/35">
              Return to your collection and build your spatial graph.
            </p>

            <button
              onClick={() => window.history.back()}
              className="mt-7 rounded-full border border-white/10 bg-white/[0.06] px-6 py-3 text-xs text-white/70 transition hover:bg-white/10"
            >
              Return to collection
            </button>
          </div>
        </div>
      )}

      {!loading && totalImages > 0 && (
        <>
          <header className="pointer-events-none absolute left-0 right-0 top-0 z-30 flex items-center justify-between px-7 py-7 md:px-12">

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.045] shadow-[0_0_35px_rgba(139,92,246,0.12)] backdrop-blur-xl">
                <Orbit size={19} className="text-violet-300" />
              </div>

              <div>
                <h1 className="text-[13px] font-semibold tracking-[0.24em]">
                  ANVAY<span className="text-violet-400">.</span>
                </h1>

                <p className="mt-1 text-[8px] uppercase tracking-[0.3em] text-white/35">
                  Spatial memories
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-full border border-white/[0.09] bg-black/30 px-4 py-2.5 backdrop-blur-xl">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>

              <span className="text-[9px] uppercase tracking-[0.2em] text-white/55">
                Spatial engine active
              </span>
            </div>
          </header>

          <div className="pointer-events-none absolute right-7 top-24 z-30 flex gap-5 md:right-12">
            <div className="text-right">
              <p className="text-xl font-light tabular-nums tracking-tight">
                {String(totalImages).padStart(2, '0')}
              </p>

              <p className="mt-1 text-[8px] uppercase tracking-[0.25em] text-white/35">
                Memories
              </p>
            </div>

            <div className="h-9 w-px bg-white/10" />

            <div className="text-right">
              <p className="text-xl font-light tabular-nums tracking-tight">
                {String(totalGroups).padStart(2, '0')}
              </p>

              <p className="mt-1 text-[8px] uppercase tracking-[0.25em] text-white/35">
                Clusters
              </p>
            </div>
          </div>

          {selected && (
            <div className="pointer-events-none absolute left-1/2 top-24 z-30 -translate-x-1/2 rounded-full border border-violet-300/20 bg-black/45 px-5 py-2.5 text-[9px] uppercase tracking-[0.2em] text-violet-200/80 backdrop-blur-xl">
              Memory focused
            </div>
          )}

          <div className="absolute bottom-8 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/[0.10] bg-[#111018]/75 p-2 shadow-[0_10px_60px_rgba(0,0,0,0.5)] backdrop-blur-2xl">

            <button
              onClick={() => {
                const camera = graphRef.current?.camera();

                if (camera) {
                  graphRef.current.cameraPosition({
                    x: camera.position.x * 0.8,
                    y: camera.position.y * 0.8,
                    z: camera.position.z * 0.8,
                  }, undefined, 400);
                }
              }}
              className="rounded-full px-5 py-2.5 text-[9px] uppercase tracking-[0.18em] text-white/55 transition hover:bg-white/10 hover:text-white"
            >
              Zoom in
            </button>

            <div className="h-5 w-px bg-white/10" />

            <button
              onClick={resetView}
              className="flex items-center gap-2 rounded-full bg-white/[0.08] px-6 py-3 text-[9px] uppercase tracking-[0.2em] text-white/85 transition hover:bg-violet-500/20"
            >
              <Sparkles size={13} className="text-violet-300" />
              Recenter universe
            </button>

            <div className="h-5 w-px bg-white/10" />

            <button
              onClick={() => {
                const camera = graphRef.current?.camera();

                if (camera) {
                  graphRef.current.cameraPosition({
                    x: camera.position.x * 1.25,
                    y: camera.position.y * 1.25,
                    z: camera.position.z * 1.25,
                  }, undefined, 400);
                }
              }}
              className="rounded-full px-5 py-2.5 text-[9px] uppercase tracking-[0.18em] text-white/55 transition hover:bg-white/10 hover:text-white"
            >
              Zoom out
            </button>
          </div>

          <div className="pointer-events-none absolute bottom-10 right-10 z-20 hidden text-right md:block">
            <p className="text-[8px] uppercase tracking-[0.24em] text-white/30">
              Drag to explore
            </p>

            <p className="mt-2 text-[8px] uppercase tracking-[0.24em] text-white/30">
              Scroll to navigate · Select a memory
            </p>
          </div>
        </>
      )}
    </main>
  );
}
