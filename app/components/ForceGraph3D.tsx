import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  PixelRatio,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import { Renderer, loadAsync } from "expo-three";
import * as THREE from "three";


export type ImageSource = string | number;
export type GraphSelection = { group: number; index: number; source: ImageSource };

type Props = {
  groups?: ImageSource[][];
  onSelect?: (selection: GraphSelection | null) => void;
  showHint?: boolean;
};

type SimNode = {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  group: number; index: number; phase: number;
};
type Link = { a: number; b: number; group: number; phase: number };

// Aurora palette: each collection gets its own light colour
const PALETTE = [
  "#5EEAD4", "#A78BFA", "#F9A8D4", "#FCD34D", "#7DD3FC",
  "#86EFAC", "#FDBA74", "#C4B5FD", "#67E8F9", "#F0ABFC",
];

const DEFAULT_GROUPS: ImageSource[][] = Array.from({ length: 6 }, (_, g) =>
  Array.from({ length: 4 + (g % 3) * 2 }, (_, i) => `https://picsum.photos/seed/g${g}-${i}/512/512`)
);

const NODE_SIZE = 18;
const CARD_HS = 0.36; // half-size of the glass card inside its plane (uv units)
const LINK_REST = 14;
const ROTATE_SPEED = 0.006;
const FOCUS_DISTANCE = 55;
const MIN_PHI = 0.25;
const MAX_PHI = Math.PI - 0.25;

const MOTE_COUNT = 700;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeOutBack = (t: number) => {
  const c = 1.6;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};
// radius of the sphere on which collections are arranged
const spaceRadius = (G: number) => (G === 1 ? 0 : 40 + 20 * Math.sqrt(G));


/* ---------- shaders ---------- */

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}`;

const BG_VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Dark midnight backdrop with three slow aurora curtains (teal, violet, rose).
// uCam shifts them as you orbit, so the sky has parallax.
const BG_FRAG = `
uniform float uTime;
uniform float uAspect;
uniform vec2 uCam;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 uv = vUv;
  vec2 p = vec2(uv.x * uAspect, uv.y) + uCam;
  vec3 col = mix(vec3(0.012, 0.016, 0.04), vec3(0.03, 0.02, 0.08), uv.y);
  col += vec3(0.0, 0.06, 0.07) * pow(1.0 - uv.y, 3.0);

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float t = uTime * (0.05 + 0.02 * fi);
    float y = 0.55 + 0.1 * fi + 0.12 * sin(p.x * (1.3 + 0.5 * fi) + t * 2.0 + fi * 2.0)
            + 0.16 * fbm(vec2(p.x * 0.8 + fi * 7.0, t));
    float d = uv.y - y;
    // sharp lower edge, long soft fade upward
    float edge = smoothstep(-0.04, 0.0, d);
    float fade = exp(-max(d, 0.0) * (3.0 + fi));
    float ray = 0.35 + 0.65 * noise(vec2(p.x * (10.0 + 4.0 * fi) + t * 3.0, fi * 3.0 + uv.y * 0.6));
    vec3 c = fi < 0.5 ? vec3(0.1, 0.9, 0.7) : (fi < 1.5 ? vec3(0.5, 0.3, 1.0) : vec3(1.0, 0.4, 0.8));
    col += c * edge * fade * ray * (0.16 - 0.03 * fi);
  }

  col *= 1.0 - 0.5 * smoothstep(0.35, 1.0, distance(uv, vec2(0.5)));
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

// Soft drifting bokeh orbs that float through the gallery volume
const MOTE_VERT = `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
uniform float uPR;
varying float vTw;
varying vec3 vColor;
void main() {
  vec3 p = position + vec3(sin(uTime * 0.11 + aPhase), cos(uTime * 0.13 + aPhase * 1.3), sin(uTime * 0.09 + aPhase * 0.7)) * 8.0;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vTw = 0.5 + 0.5 * sin(uTime * 0.7 + aPhase * 3.0);
  vColor = aColor;
  gl_PointSize = min(aSize * uPR * (500.0 / max(-mv.z, 1.0)), 60.0 * uPR);
  gl_Position = projectionMatrix * mv;
}`;

const MOTE_FRAG = `
varying float vTw;
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float disc = (1.0 - smoothstep(0.3, 0.5, d)) * 0.2;
  float rim = smoothstep(0.34, 0.46, d) * (1.0 - smoothstep(0.46, 0.5, d)) * 0.35;
  gl_FragColor = vec4(vColor, (disc + rim) * mix(0.45, 1.0, vTw));
}`;

const LINE_VERT = `
attribute vec3 aColor;
varying vec3 vColor;
void main() {
  vColor = aColor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const LINE_FRAG = `
varying vec3 vColor;
void main() { gl_FragColor = vec4(vColor, 1.0); }`;

const FLOW_VERT = `
attribute vec3 aColor;
uniform float uPR;
varying vec3 vColor;
void main() {
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = 4.5 * uPR * (160.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}`;

const FLOW_FRAG = `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vColor, pow(1.0 - smoothstep(0.0, 0.5, d), 2.2));
}`;

const NEBULA_VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// Soft pool of coloured light behind each collection; uWisp = 0 gives a smooth glow
const NEBULA_FRAG = `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uTime;
uniform float uSeed;
uniform float uWisp;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv - 0.5;
  float d = clamp(length(p) * 2.0, 0.0, 1.0);
  float n = fbm(p * 3.0 + uSeed + uTime * 0.015);
  float n2 = fbm(p * 6.0 - n * 2.2 + uSeed * 1.7);
  float wisps = smoothstep(0.2, 0.85, n * 0.6 + n2 * 0.6);
  float shape = pow(1.0 - d, 2.0) * mix(1.0, wisps * 1.6, uWisp);
  vec3 col = mix(uColor, uColor.gbr * 0.7 + 0.2, n2 * 0.6 * uWisp);
  gl_FragColor = vec4(col, shape * uIntensity);
}`;

const PHOTO_VERT = `
varying vec2 vUv;
varying float vDepth;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

// Each photo is a rounded glass card: bright frame in the collection colour,
// diagonal gloss, a light sweep that glides across, and a soft halo around it.
const PHOTO_FRAG = `
uniform sampler2D uMap;
uniform float uLoaded;
uniform float uDim;
uniform float uSelected;
uniform float uOpacity;
uniform float uTime;
uniform float uFocus;
uniform vec3 uColor;
uniform vec2 uCover;
varying vec2 vUv;
varying float vDepth;
const float HS = ${CARD_HS.toFixed(2)};
const float RAD = 0.09;
void main() {
  vec2 p = vUv - 0.5;
  vec2 q = abs(p) - vec2(HS - RAD);
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - RAD;
  if (sd > 0.14) discard;

  vec3 tex = texture2D(uMap, p / (2.0 * HS) * uCover + 0.5).rgb;
  float shimmer = 0.5 + 0.5 * sin(uTime * 2.2 - (p.x + p.y) * 9.0);
  vec3 photo = mix(uColor * (0.14 + 0.14 * shimmer), tex, uLoaded);

  // glass: gloss in the top-left corner, a travelling sweep, darker rim inside the edge
  photo += smoothstep(0.1, 0.45, p.y - p.x) * 0.09;
  float sw = (p.x * 0.8 - p.y * 0.5) - (fract(uTime * 0.12 + uColor.r * 3.0) * 2.4 - 1.2);
  photo += (1.0 - smoothstep(0.0, 0.07, abs(sw))) * 0.14 * (0.4 + uSelected);
  photo *= 1.0 - 0.35 * smoothstep(-0.08, 0.0, sd);

  float inside = 1.0 - smoothstep(-0.003, 0.003, sd);
  float fw = 0.014 + 0.01 * uSelected;
  float frame = smoothstep(-fw - 0.004, -fw, sd) * (1.0 - smoothstep(-0.002, 0.002, sd));
  vec3 frameCol = mix(uColor, vec3(1.0), 0.45 + 0.45 * uSelected);
  float pulse = 0.88 + 0.12 * sin(uTime * 1.5);
  float glow = exp(-max(sd, 0.0) * mix(22.0, 13.0, uSelected)) * (0.3 + 0.5 * uSelected) * pulse * (1.0 - inside);

  vec3 col = uColor;
  float a = glow;
  col = mix(col, photo, inside); a = max(a, inside);
  col = mix(col, frameCol, frame); a = max(a, frame);

  float fog = 1.0 - smoothstep(uFocus - 30.0, uFocus + 160.0, vDepth);
  col *= mix(0.35, 1.0, fog) * mix(1.0, 0.28, uDim);
  a *= mix(0.6, 1.0, fog) * mix(1.0, 0.45, uDim) * uOpacity;
  gl_FragColor = vec4(col, a);
}`;


/* ---------- graph + physics ---------- */

function buildGraph(groups: ImageSource[][]) {
  const nodes: SimNode[] = [];
  const links: Link[] = [];
  const members: number[][] = [];
  const G = groups.length;
  const R = spaceRadius(G);
  const anchors = new Float32Array(G * 3);
  const jitter = () => (Math.random() - 0.5) * 12;

  groups.forEach((group, g) => {
    // spread the collections evenly over a flattened sphere (Fibonacci layout)
    const yy = G === 1 ? 0 : 1 - (2 * (g + 0.5)) / G;
    const rr = Math.sqrt(Math.max(0, 1 - yy * yy));
    const ang = g * 2.399963;
    const ax = Math.cos(ang) * rr * R, ay = yy * R * 0.55, az = Math.sin(ang) * rr * R;
    anchors.set([ax, ay, az], g * 3);

    const ids: number[] = [];
    group.forEach((_, i) => {
      ids.push(nodes.length);
      nodes.push({
        x: ax + jitter(), y: ay + jitter(), z: az + jitter(),
        vx: 0, vy: 0, vz: 0, group: g, index: i, phase: Math.random() * Math.PI * 2,
      });
    });
    members.push(ids);

    const n = ids.length;
    const add = (a: number, b: number) => links.push({ a: ids[a], b: ids[b], group: g, phase: Math.random() });
    if (n <= 5) {
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) add(a, b);
    } else {
      for (let a = 0; a < n; a++) { add(a, (a + 1) % n); add(a, (a + 2) % n); }
    }
  });

  return { nodes, links, members, anchors, R };
}

function stepPhysics(nodes: SimNode[], links: Link[], members: number[][], cen: Float32Array, anchors: Float32Array) {
  const G = members.length;
  for (let g = 0; g < G; g++) {
    let x = 0, y = 0, z = 0;
    for (const id of members[g]) { x += nodes[id].x; y += nodes[id].y; z += nodes[id].z; }
    const n = members[g].length;
    cen[g * 3] = x / n; cen[g * 3 + 1] = y / n; cen[g * 3 + 2] = z / n;
  }

  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
      let d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 4900) continue;
      d2 = Math.max(d2, 4);
      const d = Math.sqrt(d2);
      const f = (a.group === b.group ? 36 : 140) / d2 / d;
      a.vx += dx * f; a.vy += dy * f; a.vz += dz * f;
      b.vx -= dx * f; b.vy -= dy * f; b.vz -= dz * f;
    }
  }

  for (let g = 0; g < G; g++) {
    for (let h = g + 1; h < G; h++) {
      const dx = cen[g * 3] - cen[h * 3], dy = cen[g * 3 + 1] - cen[h * 3 + 1], dz = cen[g * 3 + 2] - cen[h * 3 + 2];
      const d2 = Math.max(dx * dx + dy * dy + dz * dz, 100);
      const f = 380 / d2 / Math.sqrt(d2);
      for (const id of members[g]) { nodes[id].vx += dx * f; nodes[id].vy += dy * f; nodes[id].vz += dz * f; }
      for (const id of members[h]) { nodes[id].vx -= dx * f; nodes[id].vy -= dy * f; nodes[id].vz -= dz * f; }
    }
  }

  for (const l of links) {
    const a = nodes[l.a], b = nodes[l.b];
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
    const f = ((d - LINK_REST) * 0.02) / d;
    a.vx += dx * f; a.vy += dy * f; a.vz += dz * f;
    b.vx -= dx * f; b.vy -= dy * f; b.vz -= dz * f;
  }

  for (const n of nodes) {
    const g = n.group * 3;
    // pull toward own cluster, and keep each cluster near its slot on the sphere
    n.vx = (n.vx + (cen[g] - n.x) * 0.012 + (anchors[g] - cen[g]) * 0.004) * 0.86;
    n.vy = (n.vy + (cen[g + 1] - n.y) * 0.012 + (anchors[g + 1] - cen[g + 1]) * 0.004) * 0.86;
    n.vz = (n.vz + (cen[g + 2] - n.z) * 0.012 + (anchors[g + 2] - cen[g + 2]) * 0.004) * 0.86;
    const s = Math.hypot(n.vx, n.vy, n.vz);
    if (s > 4) { n.vx *= 4 / s; n.vy *= 4 / s; n.vz *= 4 / s; }
    n.x += n.vx; n.y += n.vy; n.z += n.vz;
  }
}

const MOTE_COLORS = [
  [0.37, 0.92, 0.83], [0.65, 0.55, 0.98], [0.98, 0.66, 0.83], [0.99, 0.83, 0.3], [0.49, 0.83, 0.99],
];


/* ---------- component ---------- */

export default function ForceGraph3D({ groups = DEFAULT_GROUPS, onSelect, showHint = true }: Props) {
  const groupsRef = useRef(groups);
  groupsRef.current = groups;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const cleanupRef = useRef<(() => void) | null>(null);
  const size = useRef({ w: 1, h: 1 });
  const [glError, setGlError] = useState<string | null>(null);
  const [selection, setSelection] = useState<{ group: number; count: number; color: string } | null>(null);
  const shown = useRef(selection);
  if (selection) shown.current = selection;

  const graphKey = useMemo(() => groups.map((g) => g.map(String).join(",")).join("|"), [groups]);

  const c = useRef({
    theta: 0.6, phi: 1.05, vTheta: 0, vPhi: 0, zoom: 1,
    dragging: false, lastInteraction: 0, touches: 0, pinched: false,
    pinchDist: 0, pinchZoom: 1, prevDx: 0, prevDy: 0, moved: 0,
    startTime: 0, startX: 0, startY: 0,
    onTap: null as null | ((x: number, y: number) => void),
  }).current;

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        Object.assign(c, {
          dragging: true, vTheta: 0, vPhi: 0, prevDx: 0, prevDy: 0, touches: 1, moved: 0,
          pinched: false, startTime: Date.now(), lastInteraction: Date.now(),
          startX: e.nativeEvent.locationX, startY: e.nativeEvent.locationY,
        });
      },
      onPanResponderMove: (e: GestureResponderEvent, g) => {
        const t = e.nativeEvent.touches;
        c.lastInteraction = Date.now();
        if (t.length >= 2) {
          const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
          if (c.touches < 2) { c.pinchDist = d; c.pinchZoom = c.zoom; c.pinched = true; }
          else if (c.pinchDist > 0 && d > 0) c.zoom = clamp((c.pinchZoom * c.pinchDist) / d, 0.35, 2.5);
          c.touches = t.length; c.prevDx = g.dx; c.prevDy = g.dy;
          return;
        }
        if (c.touches >= 2) { c.touches = t.length; c.prevDx = g.dx; c.prevDy = g.dy; return; }
        const ddx = g.dx - c.prevDx, ddy = g.dy - c.prevDy;
        c.prevDx = g.dx; c.prevDy = g.dy;
        c.moved = Math.max(c.moved, Math.hypot(g.dx, g.dy));
        c.theta -= ddx * ROTATE_SPEED;
        c.phi = clamp(c.phi - ddy * ROTATE_SPEED, MIN_PHI, MAX_PHI);
      },
      onPanResponderRelease: (_, g) => {
        c.dragging = false;
        if (c.pinched) return;
        if (c.moved < 8 && Date.now() - c.startTime < 350) c.onTap?.(c.startX, c.startY);
        else { c.vTheta = -g.vx * ROTATE_SPEED * 16; c.vPhi = -g.vy * ROTATE_SPEED * 16; }
      },
      onPanResponderTerminate: () => { c.dragging = false; },
    })
  ).current;

  useEffect(() => () => cleanupRef.current?.(), []);

  const cardAnim = useRef(new Animated.Value(0)).current;
  const hintAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(cardAnim, { toValue: selection ? 1 : 0, damping: 18, stiffness: 170, useNativeDriver: true }).start();
  }, [selection, cardAnim]);
  useEffect(() => {
    if (!showHint) return;
    hintAnim.setValue(0);
    Animated.sequence([
      Animated.delay(2200),
      Animated.timing(hintAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.delay(3200),
      Animated.timing(hintAnim, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]).start();
  }, [graphKey, showHint, hintAnim]);

  const setupScene = (gl: ExpoWebGLRenderingContext) => {
    cleanupRef.current?.();
    const groups = groupsRef.current.filter((g) => g.length > 0);
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const pr = PixelRatio.get();
    let disposed = false;
    setSelection(null);

    const renderer = new Renderer({ gl });
    renderer.setSize(W, H);
    renderer.setClearColor(0x05060f, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 5000);
    const clock = new THREE.Clock();

    /* aurora backdrop */
    const bgMat = new THREE.ShaderMaterial({
      vertexShader: BG_VERT, fragmentShader: BG_FRAG,
      uniforms: { uTime: { value: 0 }, uAspect: { value: W / H }, uCam: { value: new THREE.Vector2() } },
      depthTest: false, depthWrite: false,
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
    bg.frustumCulled = false;
    bg.renderOrder = -10;
    scene.add(bg);

    /* graph */
    const { nodes, links, members, anchors, R } = buildGraph(groups);
    const N = nodes.length, G = members.length, L = links.length;
    const colors = groups.map((_, g) => new THREE.Color(PALETTE[g % PALETTE.length]));
    const cen = new Float32Array(G * 3);
    const disp = new Float32Array(N * 3);
    const gDim = new Float32Array(G);

    /* floating bokeh light */
    const mPos = new Float32Array(MOTE_COUNT * 3), mSize = new Float32Array(MOTE_COUNT);
    const mPhase = new Float32Array(MOTE_COUNT), mCol = new Float32Array(MOTE_COUNT * 3);
    const moteR = R * 2.2 + 140;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(1 - u * u), dist = moteR * (0.25 + 0.75 * Math.cbrt(Math.random()));
      mPos.set([Math.cos(a) * rr * dist, u * dist, Math.sin(a) * rr * dist], i * 3);
      mSize[i] = 2 + Math.random() * 7;
      mPhase[i] = Math.random() * 6.28;
      mCol.set(MOTE_COLORS[Math.floor(Math.random() * MOTE_COLORS.length)], i * 3);
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
    moteGeo.setAttribute("aSize", new THREE.BufferAttribute(mSize, 1));
    moteGeo.setAttribute("aPhase", new THREE.BufferAttribute(mPhase, 1));
    moteGeo.setAttribute("aColor", new THREE.BufferAttribute(mCol, 3));
    const moteMat = new THREE.ShaderMaterial({
      vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG,
      uniforms: { uTime: { value: 0 }, uPR: { value: pr } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    motes.frustumCulled = false;
    motes.renderOrder = -6;
    scene.add(motes);

    /* soft light pools */
    const glowGeo = new THREE.PlaneGeometry(1, 1);
    const makeGlow = (color: THREE.Color, intensity: number, wisp: number, seed: number) => {
      const m = new THREE.Mesh(
        glowGeo,
        new THREE.ShaderMaterial({
          vertexShader: NEBULA_VERT, fragmentShader: NEBULA_FRAG,
          uniforms: {
            uColor: { value: color }, uIntensity: { value: intensity },
            uTime: { value: 0 }, uSeed: { value: seed }, uWisp: { value: wisp },
          },
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        })
      );
      m.renderOrder = -3;
      scene.add(m);
      return m;
    };
    const halo = makeGlow(new THREE.Color(0.3, 0.45, 0.9), 0, 0.6, 3.1);
    halo.scale.setScalar(R * 3.2 + 160);

    /* one coloured light pool behind each collection */
    const pools = colors.map((color, g) => {
      const m = makeGlow(color, 0, 0.55, g * 7.3 + 1.0);
      m.renderOrder = -2;
      return m;
    });

    const linePos = new Float32Array(L * 6), lineCol = new Float32Array(L * 6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    lineGeo.setAttribute("aColor", new THREE.BufferAttribute(lineCol, 3));
    const lines = new THREE.LineSegments(
      lineGeo,
      new THREE.ShaderMaterial({
        vertexShader: LINE_VERT, fragmentShader: LINE_FRAG,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    lines.frustumCulled = false;
    lines.renderOrder = -1;
    scene.add(lines);

    const flowPos = new Float32Array(L * 6), flowCol = new Float32Array(L * 6);
    const flowGeo = new THREE.BufferGeometry();
    flowGeo.setAttribute("position", new THREE.BufferAttribute(flowPos, 3));
    flowGeo.setAttribute("aColor", new THREE.BufferAttribute(flowCol, 3));
    const flows = new THREE.Points(
      flowGeo,
      new THREE.ShaderMaterial({
        vertexShader: FLOW_VERT, fragmentShader: FLOW_FRAG, uniforms: { uPR: { value: pr } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    flows.frustumCulled = false;
    flows.renderOrder = -1;
    scene.add(flows);

    const photoGeo = new THREE.PlaneGeometry(NODE_SIZE, NODE_SIZE);
    const textures: THREE.Texture[] = [];
    const loaded = new Float32Array(N);
    const photos = nodes.map((n, i) => {
      const uniforms = {
        uMap: { value: null as THREE.Texture | null },
        uLoaded: { value: 0 }, uDim: { value: 0 }, uSelected: { value: 0 },
        uOpacity: { value: 0 }, uTime: { value: 0 }, uFocus: { value: 200 },
        uColor: { value: colors[n.group] }, uCover: { value: new THREE.Vector2(1, 1) },
      };
      const mesh = new THREE.Mesh(
        photoGeo,
        new THREE.ShaderMaterial({ vertexShader: PHOTO_VERT, fragmentShader: PHOTO_FRAG, uniforms, transparent: true, depthWrite: false })
      );
      mesh.userData.node = i;
      mesh.renderOrder = 1;
      mesh.scale.setScalar(0.0001);
      scene.add(mesh);

      loadAsync(groups[n.group][n.index])
        .then((tex: THREE.Texture) => {
          if (disposed) { tex.dispose(); return; }
          tex.generateMipmaps = false;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
          const img = tex.image as { width?: number; height?: number } | undefined;
          const aspect = img?.width && img?.height ? img.width / img.height : 1;
          uniforms.uCover.value.set(aspect > 1 ? 1 / aspect : 1, aspect > 1 ? 1 : aspect); // object-fit: cover
          uniforms.uMap.value = tex;
          textures.push(tex);
          loaded[i] = 1;
        })
        .catch(() => { });
      return mesh;
    });

    let selected = -1;
    const nodeScale = new Float32Array(N).fill(1);
    const nodeSel = new Float32Array(N);
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    c.onTap = (x, y) => {
      ndc.set((x / size.current.w) * 2 - 1, -(y / size.current.h) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const lim = CARD_HS + 0.02;
      const hit = raycaster
        .intersectObjects(photos, false)
        .find((h) => h.uv && Math.abs(h.uv.x - 0.5) < lim && Math.abs(h.uv.y - 0.5) < lim && h.object.scale.x > 0.3);
      const next = hit ? (hit.object.userData.node as number) : -1;
      selected = next === selected ? -1 : next;
      c.zoom = 1;
      if (selected >= 0) {
        const n = nodes[selected];
        setSelection({ group: n.group, count: groups[n.group].length, color: PALETTE[n.group % PALETTE.length] });
        onSelectRef.current?.({ group: n.group, index: n.index, source: groups[n.group][n.index] });
      } else {
        setSelection(null);
        onSelectRef.current?.(null);
      }
    };

    /* camera rig */
    const halfV = THREE.MathUtils.degToRad(camera.fov / 2);
    const halfMin = Math.min(halfV, Math.atan(Math.tan(halfV) * camera.aspect));
    const spherical = new THREE.Spherical();
    const camTarget = new THREE.Vector3();
    const wantTarget = new THREE.Vector3();
    let camRadius = 1400; // starts far away, then glides in
    let boundR = 40;

    let frameId = 0;
    const render = () => {
      if (disposed) return;
      frameId = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();

      stepPhysics(nodes, links, members, cen, anchors);

      let cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        disp[i * 3] = n.x;
        disp[i * 3 + 1] = n.y + Math.sin(t * 0.8 + n.phase) * 0.8;
        disp[i * 3 + 2] = n.z;
        cx += n.x; cy += n.y; cz += n.z;
      }
      cx /= N || 1; cy /= N || 1; cz /= N || 1;
      let maxD = 0;
      for (const n of nodes) maxD = Math.max(maxD, Math.hypot(n.x - cx, n.y - cy, n.z - cz));
      boundR += (maxD - boundR) * 0.05;

      if (!c.dragging) {
        c.theta += c.vTheta;
        c.phi = clamp(c.phi + c.vPhi, MIN_PHI, MAX_PHI);
        c.vTheta *= 0.95;
        c.vPhi *= 0.9;
        if (selected < 0 && Date.now() - c.lastInteraction > 2500) c.theta += 0.0012;
      }
      if (selected >= 0) wantTarget.set(disp[selected * 3], disp[selected * 3 + 1], disp[selected * 3 + 2]);
      else wantTarget.set(cx, cy, cz);
      camTarget.lerp(wantTarget, 0.07);
      const fit = ((boundR + NODE_SIZE) / Math.sin(halfMin)) * 0.9;
      camRadius += ((selected >= 0 ? FOCUS_DISTANCE : fit) * c.zoom - camRadius) * 0.05;
      spherical.set(camRadius, c.phi, c.theta);
      camera.position.setFromSpherical(spherical).add(camTarget);
      camera.lookAt(camTarget);

      const selGroup = selected >= 0 ? nodes[selected].group : -1;
      for (let g = 0; g < G; g++) {
        gDim[g] += ((selGroup < 0 || g === selGroup ? 0 : 1) - gDim[g]) * 0.1;
      }

      const intro = clamp((t - 0.6) / 1.6, 0, 1);

      // ambient halo
      halo.quaternion.copy(camera.quaternion);
      const haloU = (halo.material as THREE.ShaderMaterial).uniforms;
      haloU.uIntensity.value = 0.16 * clamp(t / 1.5, 0, 1);
      haloU.uTime.value = t;

      members.forEach((ids, g) => {
        let r = 0;
        for (const id of ids) r = Math.max(r, Math.hypot(nodes[id].x - cen[g * 3], nodes[id].y - cen[g * 3 + 1], nodes[id].z - cen[g * 3 + 2]));
        const m = pools[g];
        m.position.set(cen[g * 3], cen[g * 3 + 1], cen[g * 3 + 2]);
        m.quaternion.copy(camera.quaternion);
        m.scale.setScalar(r * 3 + 50);
        const u = (m.material as THREE.ShaderMaterial).uniforms;
        u.uTime.value = t;
        u.uIntensity.value = (0.38 + (g === selGroup ? 0.15 : 0)) * (1 - 0.85 * gDim[g]) * intro;
      });

      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        const appear = easeOutBack(clamp((t - 0.6 - Math.min(i * 0.03, 1.4)) / 0.9, 0, 1));
        const targetScale = i === selected ? 1.85 : n.group === selGroup ? 1.08 : 1;
        nodeScale[i] += (targetScale - nodeScale[i]) * 0.12;
        nodeSel[i] += ((i === selected ? 1 : 0) - nodeSel[i]) * 0.12;

        const mesh = photos[i];
        mesh.position.set(disp[i * 3], disp[i * 3 + 1], disp[i * 3 + 2]);
        // face the camera, with a gentle floating tilt that settles flat when selected
        mesh.quaternion.copy(camera.quaternion);
        const calm = 1 - nodeSel[i];
        mesh.rotateY(Math.sin(t * 0.6 + n.phase) * 0.18 * calm);
        mesh.rotateX(Math.cos(t * 0.5 + n.phase) * 0.1 * calm);
        mesh.scale.setScalar(Math.max(0.0001, nodeScale[i] * appear));
        mesh.renderOrder = i === selected ? 2 : 1;

        const u = (mesh.material as THREE.ShaderMaterial).uniforms;
        u.uLoaded.value += (loaded[i] - u.uLoaded.value) * 0.08;
        u.uDim.value = gDim[n.group];
        u.uSelected.value = nodeSel[i];
        u.uOpacity.value = clamp(appear, 0, 1);
        u.uTime.value = t;
        u.uFocus.value = camRadius;
      }

      for (let k = 0; k < L; k++) {
        const l = links[k];
        const ia = l.a * 3, ib = l.b * 3, o = k * 6;
        const col = colors[l.group];
        const lit = (1 - 0.88 * gDim[l.group]) * intro;
        const li = 0.26 * lit;
        for (let s = 0; s < 3; s++) {
          linePos[o + s] = disp[ia + s];
          linePos[o + 3 + s] = disp[ib + s];
        }
        lineCol[o] = lineCol[o + 3] = col.r * li;
        lineCol[o + 1] = lineCol[o + 4] = col.g * li;
        lineCol[o + 2] = lineCol[o + 5] = col.b * li;

        // beads of light travelling along each thread
        for (let p = 0; p < 2; p++) {
          const f = (t * 0.18 + l.phase + p * 0.5) % 1;
          const fade = Math.sin(f * Math.PI) * lit;
          const q = o + p * 3;
          for (let s = 0; s < 3; s++) flowPos[q + s] = disp[ia + s] + (disp[ib + s] - disp[ia + s]) * f;
          flowCol[q] = (col.r * 0.5 + 0.5) * fade;
          flowCol[q + 1] = (col.g * 0.5 + 0.5) * fade;
          flowCol[q + 2] = (col.b * 0.5 + 0.5) * fade;
        }
      }
      lineGeo.attributes.position.needsUpdate = true;
      lineGeo.attributes.aColor.needsUpdate = true;
      flowGeo.attributes.position.needsUpdate = true;
      flowGeo.attributes.aColor.needsUpdate = true;

      bgMat.uniforms.uTime.value = t;
      (bgMat.uniforms.uCam.value as THREE.Vector2).set(c.theta * 0.08, c.phi * 0.08);
      moteMat.uniforms.uTime.value = t;
      motes.rotation.y = t * 0.006;

      renderer.render(scene, camera);
      gl.endFrameEXP();
    };
    const loop = () => {
      try {
        render();
      } catch (e) {
        disposed = true;
        console.error("[ForceGraph3D] render error", e);
        setGlError(String((e as Error)?.message ?? e));
      }
    };
    loop();

    cleanupRef.current = () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      c.onTap = null;
      textures.forEach((tx) => tx.dispose());
      scene.traverse((o) => {
        const obj = o as THREE.Mesh;
        obj.geometry?.dispose?.();
        (obj.material as THREE.Material | undefined)?.dispose?.();
      });
      renderer.dispose();
    };
  };

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    try {
      setGlError(null);
      setupScene(gl);
    } catch (e) {
      console.error("[ForceGraph3D] setup error", e);
      setGlError(String((e as Error)?.message ?? e));
    }
  };

  const card = shown.current;

  return (
    <View
      style={styles.root}
      onLayout={(e: LayoutChangeEvent) => {
        size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
      }}
      {...responder.panHandlers}
    >
      <StatusBar hidden />
      <GLView style={{ flex: 1 }} onContextCreate={onContextCreate} />
      {glError && (
        <View pointerEvents="none" style={styles.error}>
          <Text style={styles.errorText}>3D view failed: {glError}</Text>
        </View>
      )}

      <Animated.View pointerEvents="none" style={[styles.hint, { opacity: hintAnim }]}>
        <Text style={styles.hintText}>Drag to orbit, pinch to zoom, tap a photo to fly to it</Text>
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.card,
          {
            opacity: cardAnim,
            transform: [{ translateY: cardAnim.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }],
          },
        ]}
      >
        <View style={[styles.dot, { backgroundColor: card?.color, shadowColor: card?.color }]} />
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.cardTitle}>Collection {(card?.group ?? 0) + 1}</Text>
          <Text style={styles.cardSub}>
            {card?.count} similar {card?.count === 1 ? "photo" : "photos"}. Tap empty space to go back to the full gallery.
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: "100%", minHeight: "100%", backgroundColor: "#05060f" },
  error: { position: "absolute", top: 100, left: 20, right: 20, padding: 14, borderRadius: 14, backgroundColor: "rgba(127,29,29,0.85)" },
  errorText: { color: "#FEE2E2", fontSize: 13 },
  hint: { position: "absolute", top: 56, left: 0, right: 0, alignItems: "center" },
  hintText: {
    color: "rgba(226,248,244,0.85)",
    fontSize: 13,
    letterSpacing: 0.2,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: "rgba(94,234,212,0.1)",
  },
  card: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 44,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: "rgba(8,12,28,0.78)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(170,230,230,0.3)",
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 14,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  cardTitle: { color: "#F0FDFA", fontSize: 17, fontWeight: "600" },
  cardSub: { color: "rgba(220,240,245,0.62)", fontSize: 13, marginTop: 2 },
});