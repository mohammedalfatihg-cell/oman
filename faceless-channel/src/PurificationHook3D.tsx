import "@fontsource/marhey/700.css";
import "@fontsource/mada/700.css";
import "@fontsource/mada/800.css";
import React, { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  Easing,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Opening minute of the purification video in real 3D: tactile rounded objects,
// studio light with cast shadows, a gradient studio wall and continuous
// transformations (no hard cuts). Headlines in Marhey, numbers and text in Mada.
// Numbers are illustrative placeholders until the real portfolio figures arrive.

export const HOOK3D_DURATION = 1800; // 60 s at 30 fps

const COL = {
  surface: "#F1F3F6",
  ink: "#0F2A4A",
  muted: "#6E7B8E",
  green: "#2FBF71",
  red: "#E5484D",
  amber: "#F2A93B",
  gold: "#E8B53A",
  sky: "#8FB3E8",
  white: "#FFFFFF",
  pink: "#FCA5A5",
};
const HEAD = '"Marhey"';
const BODY = '"Mada"';
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.65, 0, 0.35, 1);
const pop = (frame: number, fps: number, start: number, damping = 12) =>
  spring({ frame: frame - start, fps, config: { damping, stiffness: 120, mass: 0.9 } });

// ---------- textures ----------
const makeTexture = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, mip = false) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  if (!mip) {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
  }
  return t;
};
const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};
const textLine = (
  w: number,
  h: number,
  text: string,
  font: string,
  color: string,
  shadow = true,
) =>
  makeTexture(w, h, (ctx) => {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    if (shadow) {
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 10;
    }
    ctx.fillText(text, w / 2, h / 2 + 8);
  });

const buildTextures = () => {
  const card = makeTexture(2048, 1010, (ctx) => {
    const W = 2048;
    ctx.fillStyle = COL.ink;
    rr(ctx, W - 280, 110, 150, 150, 38);
    ctx.fill();
    ctx.strokeStyle = COL.green;
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(W - 238, 222);
    ctx.lineTo(W - 172, 150);
    ctx.moveTo(W - 222, 150);
    ctx.lineTo(W - 172, 150);
    ctx.lineTo(W - 172, 200);
    ctx.stroke();
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = COL.ink;
    ctx.font = `800 140px ${BODY}`;
    ctx.fillText("توزيعات أرباح", W - 326, 196);
    ctx.textAlign = "left";
    ctx.fillStyle = COL.muted;
    ctx.font = `700 96px ${BODY}`;
    ctx.fillText("الآن", 130, 196);
    ctx.direction = "ltr";
    ctx.textAlign = "right";
    ctx.fillStyle = COL.green;
    ctx.font = `800 400px ${BODY}`;
    const amount = "+3,450";
    ctx.fillText(amount, W - 120, 650);
    const aw = ctx.measureText(amount).width;
    ctx.direction = "rtl";
    ctx.fillStyle = COL.ink;
    ctx.font = `800 170px ${BODY}`;
    ctx.fillText("ريال", W - 120 - aw - 60, 690);
  });
  const question = makeTexture(512, 1024, (ctx) => {
    ctx.fillStyle = COL.white;
    ctx.font = `700 560px ${HEAD}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.fillText("؟", 256, 540);
  });
  const headline = textLine(2400, 380, "مو كلها لك؟", `700 230px ${HEAD}`, COL.white);
  const tileFront = makeTexture(512, 512, (ctx) => {
    ctx.fillStyle = "rgba(15,42,74,0.13)";
    rr(ctx, 156, 200, 200, 34, 17);
    ctx.fill();
    rr(ctx, 116, 268, 280, 34, 17);
    ctx.fill();
  }, true);
  const tileBack = (mixed: boolean) =>
    makeTexture(512, 512, (ctx) => {
      ctx.fillStyle = mixed ? COL.amber : COL.green;
      rr(ctx, 0, 0, 512, 512, 70);
      ctx.fill();
      const fg = mixed ? COL.ink : COL.white;
      ctx.strokeStyle = fg;
      ctx.fillStyle = fg;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (mixed) {
        rr(ctx, 232, 92, 48, 150, 24);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(256, 286, 28, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.lineWidth = 54;
        ctx.beginPath();
        ctx.moveTo(160, 196);
        ctx.lineTo(228, 266);
        ctx.lineTo(356, 124);
        ctx.stroke();
      }
      ctx.font = `800 118px ${BODY}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "rtl";
      ctx.fillText(mixed ? "مختلط" : "نقي", 256, 412);
    }, true);
  const counter = makeTexture(2400, 360, (ctx) => {
    ctx.font = `700 210px ${HEAD}`;
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    const rest = " من 10 مختلطة";
    ctx.textAlign = "left";
    const wRest = ctx.measureText(rest).width;
    const wNum = ctx.measureText("3").width;
    const x0 = (2400 - (wRest + wNum)) / 2;
    ctx.fillStyle = COL.white;
    ctx.fillText(rest, x0, 190);
    ctx.fillStyle = COL.amber;
    ctx.fillText("3", x0 + wRest, 190);
  });
  const barLabels = makeTexture(2400, 160, (ctx) => {
    ctx.font = `700 92px ${BODY}`;
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.fillStyle = COL.white;
    ctx.fillText("دخل الشركة", 2400 - 10, 80);
    ctx.textAlign = "left";
    ctx.fillStyle = COL.pink;
    ctx.fillText("جزء من مصدر محرم", 10, 80);
  });
  const pill = textLine(1600, 300, "3 سنوات بدون تطهير", `800 150px ${BODY}`, COL.white, false);
  const promise = (title: string, sub: string) =>
    makeTexture(2048, 320, (ctx) => {
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = COL.ink;
      ctx.font = `700 132px ${HEAD}`;
      ctx.fillText(title, 2048 - 400, 112);
      ctx.fillStyle = COL.muted;
      ctx.font = `700 80px ${BODY}`;
      ctx.fillText(sub, 2048 - 400, 240);
    });
  const promises = [
    promise("نفحص كل سهم", "حسب قوائم الهيئات الشرعية المنشورة"),
    promise("نحسب مبلغ التطهير", "الدخل المحرم ÷ عدد الأسهم × أسهمك"),
    promise("الجدول مجاناً", "رابطه في الوصف"),
  ];
  const coinNum = (n: string) =>
    makeTexture(256, 256, (ctx) => {
      ctx.fillStyle = COL.ink;
      ctx.font = `800 170px ${BODY}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(n, 128, 140);
    });
  const coins = [coinNum("1"), coinNum("2"), coinNum("3")];
  const calc = (caption: string, amount: string, color: string) =>
    makeTexture(1536, 980, (ctx) => {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "rtl";
      ctx.fillStyle = COL.muted;
      ctx.font = `700 92px ${BODY}`;
      ctx.fillText(caption, 768, 200);
      ctx.direction = "ltr";
      ctx.font = `800 400px ${BODY}`;
      const aw = ctx.measureText(amount).width;
      ctx.font = `800 150px ${BODY}`;
      const rw = ctx.measureText("ريال").width;
      const total = aw + 50 + rw;
      const right = 768 + total / 2;
      ctx.textAlign = "right";
      ctx.fillStyle = color;
      ctx.font = `800 400px ${BODY}`;
      ctx.fillText(amount, right, 600);
      ctx.direction = "rtl";
      ctx.fillStyle = COL.ink;
      ctx.font = `800 150px ${BODY}`;
      ctx.fillText("ريال", right - aw - 50, 650);
    });
  const calcA = calc("نصيب السهم من الدخل المحرم", "87", COL.ink);
  const calcB = calc("مع ربح البيع", "790", COL.red);
  const q1 = textLine(2600, 340, "هل يكفي تطهير نصيب السهم…", `700 190px ${HEAD}`, COL.white);
  const q2 = textLine(2600, 340, "أو حتى ربح البيع؟", `700 190px ${HEAD}`, COL.pink);
  const times9 = makeTexture(512, 512, (ctx) => {
    ctx.fillStyle = COL.ink;
    ctx.font = `800 250px ${BODY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "ltr";
    ctx.fillText("×9", 256, 280);
  });
  const wall = makeTexture(1024, 576, (ctx) => {
    const g = ctx.createRadialGradient(512, 250, 40, 512, 300, 640);
    g.addColorStop(0, "#3E6CC0");
    g.addColorStop(0.45, "#24498A");
    g.addColorStop(1, "#0E2142");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 576);
  }, true);
  return {
    card, question, headline, tileFront, pure: tileBack(false), mixed: tileBack(true), counter, barLabels, pill,
    promises, coins, calcA, calcB, q1, q2, times9, wall,
  };
};
type Tex = ReturnType<typeof buildTextures>;

// ---------- shared geometry and materials ----------
const geoCache = new Map<string, RoundedBoxGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d}|${r.toFixed(3)}`;
  let g = geoCache.get(k);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 5, r);
    geoCache.set(k, g);
  }
  return g;
};
const Matte: React.FC<{ color: string }> = ({ color }) => (
  <meshPhysicalMaterial color={color} roughness={0.55} metalness={0} clearcoat={0.35} clearcoatRoughness={0.45} />
);
const Label: React.FC<{ map: THREE.Texture; w: number; h: number; z?: number; opacity?: number }> = ({
  map,
  w,
  h,
  z = 0,
  opacity = 1,
}) => (
  <mesh position={[0, 0, z]}>
    <planeGeometry args={[w, h]} />
    <meshBasicMaterial map={map} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
  </mesh>
);

// ---------- layout ----------
const CARD = { w: 4.6, h: 1.8, d: 0.3, r: 0.16, stub: 0.95, gap: 0.05 };
const BODY_W = CARD.w - CARD.stub - CARD.gap;
const BODY_X = CARD.w / 2 - BODY_W / 2;
const STUB_X = -CARD.w / 2 + CARD.stub / 2;
const TILE = { s: 1.0, d: 0.3, r: 0.13, gap: 0.22, cols: 5 };
const GRID_W = TILE.cols * TILE.s + (TILE.cols - 1) * TILE.gap;
const tilePos = (i: number): [number, number] => {
  const step = TILE.s + TILE.gap;
  const col = i % TILE.cols;
  const row = Math.floor(i / TILE.cols);
  return [2 * step - col * step, step / 2 - row * step];
};
const MIXED = new Set([2, 5, 8]);

// ---------- scene 1: dividend card ----------
const DividendCard: React.FC<{ tex: Tex }> = ({ tex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame > 205) return null;
  const m = interpolate(frame, [150, 196], [0, 1], { ...clamp, easing: ease });
  const [tx, ty] = tilePos(0);
  const w = interpolate(m, [0, 1], [BODY_W, TILE.s]);
  const h = interpolate(m, [0, 1], [CARD.h, TILE.s]);
  const settle = interpolate(pop(frame, fps, 0, 10), [0, 1], [1.05, 1]);
  const textO = interpolate(frame, [148, 162], [1, 0], clamp);
  const swing = pop(frame, fps, 70, 11);
  const drop = pop(frame, fps, 88, 13);
  const red = interpolate(frame, [74, 88], [0, 1], clamp);
  const stubOut = interpolate(frame, [150, 172], [1, 0], clamp);
  const stubColor = "#" + new THREE.Color(COL.surface).lerp(new THREE.Color(COL.red), red).getHexString();
  const headO = interpolate(frame, [92, 104, 146, 160], [0, 1, 1, 0], clamp);
  const headS = interpolate(pop(frame, fps, 92), [0, 1], [0.85, 1]);
  return (
    <group scale={settle}>
      <mesh
        geometry={rbox(w, h, CARD.d, interpolate(m, [0, 1], [CARD.r, TILE.r]))}
        position={[interpolate(m, [0, 1], [BODY_X, tx]), interpolate(m, [0, 1], [0, ty]), 0]}
        castShadow
        receiveShadow
      >
        <Matte color={COL.surface} />
      </mesh>
      <group position={[BODY_X, 0, CARD.d / 2 + 0.003]}>
        <Label map={tex.card} w={BODY_W - 0.1} h={(BODY_W - 0.1) * (1010 / 2048)} opacity={textO} />
      </group>
      <group
        position={[STUB_X + CARD.stub / 2, 0, 0]}
        rotation={[0, interpolate(swing, [0, 1], [0, -0.75]), interpolate(drop, [0, 1], [0, 0.32])]}
      >
        <group
          position={[-CARD.stub / 2, interpolate(drop, [0, 1], [0, -0.55]), interpolate(drop, [0, 1], [0, 0.4])]}
          scale={stubOut}
        >
          <mesh geometry={rbox(CARD.stub, CARD.h, CARD.d, CARD.r)} castShadow receiveShadow>
            <Matte color={stubColor} />
          </mesh>
          <group position={[0, 0, CARD.d / 2 + 0.003]}>
            <Label map={tex.question} w={0.72} h={1.44} opacity={red} />
          </group>
        </group>
      </group>
      <group position={[0, 1.65, 0.6]} scale={headS}>
        <Label map={tex.headline} w={6.4} h={1.01} opacity={headO} />
      </group>
    </group>
  );
};

// ---------- scene 2: portfolio tiles, then they shrink into a corner badge ----------
const Tile: React.FC<{ i: number; tex: Tex }> = ({ i, tex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [x, y] = tilePos(i);
  const [ox, oy] = tilePos(0);
  const rise = i === 0 ? 1 : pop(frame, fps, 186 + i * 6, 13);
  const start = 250 + i * 8;
  const flip = interpolate(frame, [start, start + 20], [0, Math.PI], { ...clamp, easing: ease });
  const lift = Math.sin(flip) * 0.45;
  const mixed = MIXED.has(i);
  const pulse = mixed ? 1 + 0.07 * Math.max(0, Math.sin((frame - 425) / 4)) * interpolate(frame, [425, 432, 470, 480], [0, 1, 1, 0], clamp) : 1;
  if (frame < (i === 0 ? 196 : 186 + i * 6)) return null;
  return (
    <group
      position={[
        interpolate(rise, [0, 1], [ox, x]),
        interpolate(rise, [0, 1], [oy, y]),
        Math.sin(Math.min(rise, 1) * Math.PI) * 0.6 + lift + (pulse - 1) * 3,
      ]}
      rotation={[flip, interpolate(rise, [0, 1], [0.5, 0]), interpolate(rise, [0, 1], [-0.35, 0])]}
      scale={interpolate(rise, [0, 1], [0.7, 1]) * pulse}
    >
      <mesh geometry={rbox(TILE.s, TILE.s, TILE.d, TILE.r)} castShadow receiveShadow>
        <Matte color={COL.surface} />
      </mesh>
      <group position={[0, 0, TILE.d / 2 + 0.003]}>
        <Label map={tex.tileFront} w={0.92} h={0.92} />
      </group>
      <group position={[0, 0, -TILE.d / 2 - 0.003]} rotation={[Math.PI, 0, 0]}>
        <Label map={mixed ? tex.mixed : tex.pure} w={0.98} h={0.98} />
      </group>
    </group>
  );
};

const Portfolio: React.FC<{ tex: Tex }> = ({ tex }) => {
  const frame = useCurrentFrame();
  if (frame < 186 || frame > 1240) return null;
  const k = interpolate(frame, [600, 650], [0, 1], { ...clamp, easing: ease });
  const out = interpolate(frame, [1200, 1236], [1, 0.001], clamp);
  return (
    <group
      position={[interpolate(k, [0, 1], [0, 4.1]), interpolate(k, [0, 1], [0, 2.35]), interpolate(k, [0, 1], [0, 0.2])]}
      scale={interpolate(k, [0, 1], [1, 0.3]) * out}
    >
      {new Array(10).fill(0).map((_, i) => (
        <Tile key={i} i={i} tex={tex} />
      ))}
    </group>
  );
};

const GridNotes: React.FC<{ tex: Tex }> = ({ tex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 415 || frame > 640) return null;
  const out = interpolate(frame, [598, 622], [1, 0], clamp);
  const counter = pop(frame, fps, 420);
  const bar = interpolate(frame, [445, 492], [0.001, 1], { ...clamp, easing: ease });
  const pill = pop(frame, fps, 516, 11);
  const redW = 0.36;
  return (
    <group>
      <group position={[0, 1.95, 0.3]} scale={interpolate(counter, [0, 1], [0.7, 1])}>
        <Label map={tex.counter} w={6.6} h={0.99} opacity={counter * interpolate(frame, [508, 518], [1, 0], clamp)} />
      </group>
      {/* revenue bar grows from the right (RTL start) */}
      <group position={[GRID_W / 2, -1.62, 0.05]} scale={[bar * out + 0.001, 1, 1]}>
        <mesh geometry={rbox(GRID_W - redW, 0.32, 0.22, 0.12)} position={[-(GRID_W - redW) / 2, 0, 0]} castShadow receiveShadow>
          <Matte color={COL.green} />
        </mesh>
        <mesh geometry={rbox(redW, 0.32, 0.22, 0.12)} position={[-(GRID_W - redW) - redW / 2 - 0.02, 0, 0]} castShadow receiveShadow>
          <Matte color={COL.red} />
        </mesh>
      </group>
      <group position={[0, -2.02, 0.1]}>
        <Label map={tex.barLabels} w={GRID_W} h={GRID_W * (160 / 2400)} opacity={bar * out} />
      </group>
      <group position={[0, 1.95, 0.35]} scale={interpolate(pill, [0, 1], [0.5, 1]) * out + 0.001}>
        <mesh geometry={rbox(3.4, 0.62, 0.2, 0.3)} castShadow receiveShadow>
          <Matte color={COL.red} />
        </mesh>
        <group position={[0, 0, 0.103]}>
          <Label map={tex.pill} w={3.2} h={0.6} />
        </group>
      </group>
    </group>
  );
};

// ---------- scene 3: three promises ----------
const PROMISE_AT = [690, 860, 1010];
const Promises: React.FC<{ tex: Tex }> = ({ tex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 628 || frame > 1270) return null;
  const active = PROMISE_AT.reduce((a, t, j) => (frame >= t ? j : a), -1);
  return (
    <group position={[-0.45, 0.05, 0]}>
      {PROMISE_AT.map((at, i) => {
        const land = pop(frame, fps, at, 12);
        const leave = interpolate(frame, [1200 + i * 6, 1245 + i * 6], [0, 1], { ...clamp, easing: ease });
        const back = active > i && frame < 1110 ? 1 : 0;
        const y = 1.2 - i * 1.2;
        const coinIn = pop(frame, fps, 630 + i * 16, 10);
        const coinSpin = interpolate(coinIn, [0, 1], [-Math.PI * 2, 0]);
        const tint = "#" + new THREE.Color(COL.surface).lerp(new THREE.Color("#C3CBD6"), back * 0.6).getHexString();
        const coin = (
          <group position={[2.55, 0, 0.26]} rotation={[Math.PI / 2, coinSpin, 0]} scale={coinIn}>
            <mesh castShadow>
              <cylinderGeometry args={[0.36, 0.36, 0.14, 48]} />
              <meshPhysicalMaterial color={COL.gold} roughness={0.35} metalness={0.2} clearcoat={0.6} />
            </mesh>
            <group position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <Label map={tex.coins[i]} w={0.55} h={0.55} />
            </group>
          </group>
        );
        if (land < 0.001) {
          return coinIn > 0.001 ? (
            <group key={i} position={[0, y, 0]}>
              {coin}
            </group>
          ) : null;
        }
        return (
          <group
            key={i}
            position={[interpolate(leave, [0, 1], [0, -9]), interpolate(land, [0, 1], [y - 1.6, y]), -0.25 * back]}
            rotation={[interpolate(land, [0, 1], [-0.7, 0]), interpolate(leave, [0, 1], [0, 0.6]), 0]}
            scale={interpolate(land, [0, 1], [0.8, 1]) * (1 - 0.04 * back)}
          >
            <mesh geometry={rbox(6.2, 0.98, 0.26, 0.2)} castShadow receiveShadow>
              <Matte color={tint} />
            </mesh>
            <group position={[0, 0, 0.133]}>
              <Label map={tex.promises[i]} w={6.0} h={6.0 * (320 / 2048)} opacity={1 - back * 0.35} />
            </group>
            {/* numbered gold coin on the right; it was already waiting there */}
            <group position={[0, interpolate(land, [0, 1], [1.6, 0]), 0]} rotation={[interpolate(land, [0, 1], [0.7, 0]), 0, 0]}>
              {coin}
            </group>
          </group>
        );
      })}
    </group>
  );
};

// ---------- scene 4: the two opinions ----------
const CalcCard: React.FC<{ tex: THREE.Texture; x: number; start: number }> = ({ tex, x, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = pop(frame, fps, start, 12);
  if (e < 0.001) return null;
  return (
    <group
      position={[x, interpolate(e, [0, 1], [-2.6, -0.4]), 0]}
      rotation={[interpolate(e, [0, 1], [-0.8, 0]), 0, 0]}
      scale={interpolate(e, [0, 1], [0.8, 1])}
    >
      <mesh geometry={rbox(3.3, 2.1, 0.3, 0.2)} castShadow receiveShadow>
        <Matte color={COL.surface} />
      </mesh>
      <group position={[0, 0, 0.153]}>
        <Label map={tex} w={3.1} h={3.1 * (980 / 1536)} />
      </group>
    </group>
  );
};

const Opinions: React.FC<{ tex: Tex }> = ({ tex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 1225) return null;
  const q1 = pop(frame, fps, 1262);
  const q2 = pop(frame, fps, 1410);
  const badge = pop(frame, fps, 1590, 8);
  return (
    <group>
      <group position={[0, 2.05, 0.3]}>
        <Label map={tex.q1} w={6.8} h={0.89} opacity={q1} />
      </group>
      <group position={[0, 1.38, 0.3]}>
        <Label map={tex.q2} w={6.8} h={0.89} opacity={q2} />
      </group>
      <CalcCard tex={tex.calcA} x={1.95} start={1232} />
      <CalcCard tex={tex.calcB} x={-1.95} start={1260} />
      {badge > 0.001 ? (
        <group position={[0, -0.4, 0.55]} rotation={[Math.PI / 2, interpolate(badge, [0, 1], [-Math.PI * 1.5, 0]), 0]} scale={badge}>
          <mesh castShadow>
            <cylinderGeometry args={[0.62, 0.62, 0.2, 64]} />
            <meshPhysicalMaterial color={COL.gold} roughness={0.35} metalness={0.2} clearcoat={0.6} />
          </mesh>
          <group position={[0, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <Label map={tex.times9} w={0.95} h={0.95} />
          </group>
        </group>
      ) : null}
    </group>
  );
};

// ---------- floating props ----------
const PROP_COLORS = [COL.gold, COL.red, COL.green, COL.sky, COL.white, COL.gold, COL.sky];
const Props: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = useMemo(
    () =>
      new Array(16).fill(0).map((_, i) => {
        const a = random(`a${i}`) * Math.PI * 2;
        const rad = 3.6 + random(`r${i}`) * 2.6;
        return {
          x: Math.cos(a) * rad * 1.35,
          y: Math.sin(a) * rad * 0.62,
          z: -0.3 + random(`z${i}`) * 0.75,
          kind: Math.floor(random(`k${i}`) * 4),
          s: 0.14 + random(`s${i}`) * 0.16,
          color: PROP_COLORS[i % PROP_COLORS.length],
          spin: (random(`sp${i}`) - 0.5) * 0.03,
          delay: Math.floor(random(`d${i}`) * 24),
        };
      }),
    [],
  );
  return (
    <>
      {items.map((p, i) => {
        const inS = pop(frame, fps, p.delay, 10);
        const fy = Math.sin(frame / 38 + i) * 0.12;
        const rot = frame * p.spin;
        return (
          <mesh key={i} position={[p.x, p.y + fy, p.z]} rotation={[rot + i, rot * 1.3, rot * 0.7]} scale={p.s * inS} castShadow>
            {p.kind === 0 ? <sphereGeometry args={[1, 32, 32]} /> : null}
            {p.kind === 1 ? <capsuleGeometry args={[0.6, 1.4, 8, 24]} /> : null}
            {p.kind === 2 ? <torusGeometry args={[0.8, 0.32, 20, 48]} /> : null}
            {p.kind === 3 ? <boxGeometry args={[1.4, 1.4, 1.4]} /> : null}
            <Matte color={p.color} />
          </mesh>
        );
      })}
    </>
  );
};

// ---------- camera ----------
const CAM_K = [0, 150, 215, 420, 600, 665, 1200, 1262, 1600, HOOK3D_DURATION];
const CAM_POS: [number, number, number][] = [
  [-0.25, 0.15, 8.6],
  [0, 0.25, 8.0],
  [0.1, 0.4, 11.4],
  [0.3, 0.1, 11.8],
  [0.3, 0.1, 11.8],
  [0, 0.25, 10.8],
  [0.2, 0.3, 10.4],
  [0, 0.4, 11.0],
  [0, 0.4, 11.0],
  [0, 0.35, 9.4],
];
const CAM_LOOK: [number, number, number][] = [
  [0, 0.2, 0],
  [0, 0.2, 0],
  [0, -0.1, 0],
  [0, -0.35, 0],
  [0, -0.35, 0],
  [0, 0.1, 0],
  [0, 0.1, 0],
  [0, 0.25, 0],
  [0, 0.25, 0],
  [0, 0.2, 0],
];
const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const o = { ...clamp, easing: ease };
  const at = (arr: [number, number, number][], j: number) => interpolate(frame, CAM_K, arr.map((v) => v[j]), o);
  camera.position.set(at(CAM_POS, 0), at(CAM_POS, 1), at(CAM_POS, 2));
  camera.lookAt(at(CAM_LOOK, 0), at(CAM_LOOK, 1), at(CAM_LOOK, 2));
  return null;
};

const Scene: React.FC<{ tex: Tex }> = ({ tex }) => (
  <>
    <ambientLight intensity={0.35} />
    <hemisphereLight args={["#DDE8FF", "#0B1E38", 0.75]} />
    <directionalLight
      position={[-5, 6, 9]}
      intensity={2.4}
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-left={-9}
      shadow-camera-right={9}
      shadow-camera-top={6}
      shadow-camera-bottom={-6}
      shadow-bias={-0.0004}
      shadow-intensity={0.62}
    />
    <directionalLight position={[6, -1, 7]} intensity={0.55} color="#CFE0FF" />
    <pointLight position={[0, 1.2, 4]} intensity={6} distance={14} color="#9DB8E8" />
    <mesh position={[0, 0, -0.65]} receiveShadow>
      <planeGeometry args={[18, 10.2]} />
      <meshStandardMaterial map={tex.wall} roughness={0.95} />
    </mesh>
    <Props />
    <DividendCard tex={tex} />
    <Portfolio tex={tex} />
    <GridNotes tex={tex} />
    <Promises tex={tex} />
    <Opinions tex={tex} />
  </>
);

// ---------- 2D overlay: temporary on-screen narration until the voice arrives ----------
const LINES: [number, number, string][] = [
  [0, 150, "وصلت توزيعات أرباح محفظة القناة: 3,450 ريال… وجزء منها ما يحق لنا نصرفه."],
  [150, 375, "3 أسهم من أصل 10 في المحفظة طلعت مختلطة؛ يعني جزء من دخل الشركة جاي من مصدر محرم مثل الفوائد الربوية."],
  [375, 600, "ومن ثلاث سنوات تنصرف توزيعاتها كاملة… بدون ما ينحسب هذا الجزء ولا مرة. ويمكن محفظتك كذلك."],
  [600, 690, "في هذا الفيديو بنفتح المحفظة قدامك ونسوي ثلاث أشياء:"],
  [690, 860, "نفحص كل سهم حسب قوائم الهيئات الشرعية المنشورة، مو حسب رأينا."],
  [860, 1010, "نحسب مبلغ التطهير بمعادلة وحدة تطبقها في أقل من دقيقة."],
  [1010, 1200, "ونعطيك الجدول مجاناً، عشان تطلع رقم محفظتك أنت."],
  [1200, 1400, "بس فيه شي ما توقعناه: اللي أجازوا الأسهم المختلطة اشترطوا التطهير، لكنهم اختلفوا في سؤال مهم:"],
  [1400, 1580, "هل يكفي تطهير نصيب السهم من الدخل المحرم… أو لازم تطهّر حتى ربح البيع؟"],
  [1580, 1800, "وفي محفظة القناة، الفرق بين الرأيين تسعة أضعاف. يعني لو بعت أي سهم هذي السنة… هذا السؤال يخصك."],
];
const Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const line = LINES.find(([s, e]) => frame >= s && frame < e);
  const o = line
    ? Math.min(interpolate(frame, [line[0], line[0] + 6], [0, 1], clamp), interpolate(frame, [line[1] - 6, line[1]], [1, 0], clamp))
    : 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 190,
          background: "linear-gradient(to top, rgba(6,16,34,0.72), rgba(6,16,34,0))",
        }}
      />
      {line ? (
        <div
          dir="rtl"
          lang="ar"
          style={{
            position: "absolute",
            left: 160,
            right: 160,
            bottom: 44,
            textAlign: "center",
            color: COL.white,
            fontFamily: "Mada, sans-serif",
            fontWeight: 700,
            fontSize: 40,
            lineHeight: 1.45,
            textShadow: "0 3px 12px rgba(0,0,0,0.5)",
            opacity: o,
          }}
        >
          {line[2]}
        </div>
      ) : null}
      <div
        dir="rtl"
        lang="ar"
        style={{
          position: "absolute",
          top: 30,
          left: 36,
          padding: "4px 18px",
          borderRadius: 18,
          background: "rgba(255,255,255,0.14)",
          color: "rgba(255,255,255,0.8)",
          fontFamily: "Mada, sans-serif",
          fontWeight: 700,
          fontSize: 24,
        }}
      >
        أرقام توضيحية
      </div>
    </AbsoluteFill>
  );
};

export const PurificationHook3D: React.FC = () => {
  const { width, height } = useVideoConfig();
  const [handle] = useState(() => delayRender("Loading Marhey and Mada"));
  const [tex, setTex] = useState<Tex | null>(null);
  useEffect(() => {
    const sample = "توزيعات أرباح الآن ريال مو كلها لك؟ نقي مختلط من 10 نفحص نحسب الجدول هل يكفي ×9 +3,450 ÷";
    Promise.all([
      document.fonts.load(`700 100px ${HEAD}`, sample),
      document.fonts.load(`800 100px ${BODY}`, sample),
      document.fonts.load(`700 100px ${BODY}`, sample),
    ])
      .catch(() => undefined)
      .then(() => {
        setTex(buildTextures());
        continueRender(handle);
      });
  }, [handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#13284A" }}>
      {tex ? (
        <ThreeCanvas
          width={width}
          height={height}
          shadows="soft"
          camera={{ fov: 32, position: [-0.25, 0.15, 8.6], near: 0.1, far: 100 }}
          gl={{ antialias: true }}
        >
          <CameraRig />
          <Scene tex={tex} />
        </ThreeCanvas>
      ) : null}
      <Overlay />
    </AbsoluteFill>
  );
};
