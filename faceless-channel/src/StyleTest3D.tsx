import "@fontsource/readex-pro/600.css";
import "@fontsource/readex-pro/700.css";
import "@fontsource/almarai/700.css";
import "@fontsource/almarai/800.css";
import "@fontsource/noto-kufi-arabic/700.css";
import "@fontsource/noto-kufi-arabic/800.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource/baloo-bhaijaan-2/700.css";
import "@fontsource/baloo-bhaijaan-2/800.css";
import "@fontsource/lemonada/700.css";
import "@fontsource/marhey/700.css";
import "@fontsource/mada/800.css";
import "@fontsource/el-messiri/700.css";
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

// 12-second style test: real 3D (soft studio light, cast shadows, objects with
// thickness) for the purification hook. Dividend card -> stub tears off ->
// card becomes tile 0 -> portfolio tiles rise and flip to pure / mixed.

export const STYLE_TEST_DURATION = 360;

const COL = {
  wall: "#1B3A66",
  surface: "#F1F3F6",
  ink: "#0F2A4A",
  muted: "#7A8798",
  green: "#2FBF71",
  red: "#E5484D",
  amber: "#F2A93B",
  gold: "#E8B53A",
  sky: "#8FB3E8",
  white: "#FFFFFF",
};
export const DEFAULT_FONT = "Almarai";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.65, 0, 0.35, 1);

const pop = (frame: number, fps: number, start: number, damping = 12) =>
  spring({ frame: frame - start, fps, config: { damping, stiffness: 120, mass: 0.9 } });

// ---------- canvas textures (Arabic shaping is done by the browser) ----------
const makeTexture = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, mip = true) => {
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

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

const useTextures = (ready: boolean, font: string) =>
  useMemo(() => {
    if (!ready) return null;
    const FONT = `"${font}"`;
    const card = makeTexture(2048, 1010, (ctx) => {
      const W = 2048;
      // app icon
      ctx.fillStyle = COL.ink;
      roundRect(ctx, W - 130 - 150, 110, 150, 150, 38);
      ctx.fill();
      ctx.strokeStyle = COL.green;
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(W - 130 - 108, 222);
      ctx.lineTo(W - 130 - 42, 150);
      ctx.moveTo(W - 130 - 92, 150);
      ctx.lineTo(W - 130 - 42, 150);
      ctx.lineTo(W - 130 - 42, 200);
      ctx.stroke();
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = COL.ink;
      ctx.font = `800 140px ${FONT}`;
      ctx.fillText("توزيعات أرباح", W - 130 - 150 - 46, 192);
      ctx.textAlign = "left";
      ctx.fillStyle = COL.muted;
      ctx.font = `700 96px ${FONT}`;
      ctx.fillText("الآن", 130, 192);
      // amount
      ctx.direction = "ltr";
      ctx.textAlign = "right";
      ctx.fillStyle = COL.green;
      ctx.font = `800 380px ${FONT}`;
      const amount = "+3,450";
      ctx.fillText(amount, W - 120, 640);
      const aw = ctx.measureText(amount).width;
      ctx.direction = "rtl";
      ctx.fillStyle = COL.ink;
      ctx.font = `800 170px ${FONT}`;
      ctx.fillText("ريال", W - 120 - aw - 60, 690);
    }, false);
    const question = makeTexture(512, 1024, (ctx) => {
      ctx.fillStyle = COL.white;
      ctx.font = `800 560px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "rtl";
      ctx.fillText("؟", 256, 520);
    });
    const headline = makeTexture(2400, 360, (ctx) => {
      ctx.fillStyle = COL.white;
      ctx.font = `800 240px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.direction = "rtl";
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 10;
      ctx.fillText("مو كلها لك؟", 1200, 190);
    }, false);
    const tileFront = makeTexture(512, 512, (ctx) => {
      ctx.fillStyle = "rgba(15,42,74,0.13)";
      roundRect(ctx, 156, 200, 200, 34, 17);
      ctx.fill();
      roundRect(ctx, 116, 268, 280, 34, 17);
      ctx.fill();
    });
    const tileBack = (mixed: boolean) =>
      makeTexture(512, 512, (ctx) => {
        ctx.fillStyle = mixed ? COL.amber : COL.green;
        roundRect(ctx, 0, 0, 512, 512, 70);
        ctx.fill();
        const fg = mixed ? COL.ink : COL.white;
        ctx.strokeStyle = fg;
        ctx.fillStyle = fg;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (mixed) {
          roundRect(ctx, 232, 96, 48, 150, 24);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(256, 290, 28, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.lineWidth = 54;
          ctx.beginPath();
          ctx.moveTo(160, 200);
          ctx.lineTo(228, 270);
          ctx.lineTo(356, 128);
          ctx.stroke();
        }
        ctx.font = `800 118px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.direction = "rtl";
        ctx.fillText(mixed ? "مختلط" : "نقي", 256, 412);
      });
    const wall = makeTexture(1024, 576, (ctx) => {
      const g = ctx.createRadialGradient(512, 250, 40, 512, 300, 640);
      g.addColorStop(0, "#3E6CC0");
      g.addColorStop(0.45, "#24498A");
      g.addColorStop(1, "#0E2142");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 576);
    });
    return { card, question, headline, tileFront, wall, pure: tileBack(false), mixed: tileBack(true) };
  }, [ready, font]);

// ---------- geometry helpers ----------
const roundedBox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 5, r);

const CARD = { w: 4.6, h: 1.8, d: 0.3, r: 0.16, stub: 0.95, gap: 0.05 };
const BODY_W = CARD.w - CARD.stub - CARD.gap;
const BODY_X = CARD.w / 2 - BODY_W / 2; // body sits on the right
const STUB_X = -CARD.w / 2 + CARD.stub / 2;

const TILE = { s: 1.0, d: 0.3, r: 0.13, gap: 0.22, cols: 5 };
const tilePos = (i: number): [number, number] => {
  const step = TILE.s + TILE.gap;
  const col = i % TILE.cols;
  const row = Math.floor(i / TILE.cols);
  return [2 * step - col * step, step / 2 - row * step]; // index 0 = top-right (RTL)
};
const MIXED = new Set([2, 5, 8]);

const matte = (color: string) => ({ color, roughness: 0.55, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45 });

// ---------- scene pieces ----------
const DividendCard: React.FC<{ tex: NonNullable<ReturnType<typeof useTextures>> }> = ({ tex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = interpolate(frame, [150, 196], [0, 1], { ...clamp, easing: ease });
  const [tx, ty] = tilePos(0);
  const w = interpolate(m, [0, 1], [BODY_W, TILE.s]);
  const h = interpolate(m, [0, 1], [CARD.h, TILE.s]);
  const x = interpolate(m, [0, 1], [BODY_X, tx]);
  const y = interpolate(m, [0, 1], [0, ty]);
  const geo = useMemo(() => roundedBox(w, h, CARD.d, interpolate(m, [0, 1], [CARD.r, TILE.r])), [w, h, m]);
  const settle = interpolate(pop(frame, fps, 0, 10), [0, 1], [1.05, 1]);
  const textO = interpolate(frame, [148, 162], [1, 0], clamp);

  // stub: swings open on its hinge, turns red, then drops away
  const swing = pop(frame, fps, 70, 11);
  const drop = pop(frame, fps, 88, 13);
  const red = interpolate(frame, [74, 88], [0, 1], clamp);
  const stubOut = interpolate(frame, [150, 172], [1, 0], clamp);
  const stubColor = new THREE.Color(COL.surface).lerp(new THREE.Color(COL.red), red);
  const stubGeo = useMemo(() => roundedBox(CARD.stub, CARD.h, CARD.d, CARD.r), []);
  const hingeX = STUB_X + CARD.stub / 2;

  const headO = interpolate(frame, [92, 104, 146, 160], [0, 1, 1, 0], clamp);
  const headS = interpolate(pop(frame, fps, 92), [0, 1], [0.85, 1]);

  if (frame > 205) return null;
  return (
    <group scale={settle}>
      <mesh geometry={geo} position={[x, y, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial {...matte(COL.surface)} />
      </mesh>
      <mesh position={[BODY_X, 0, CARD.d / 2 + 0.002]}>
        <planeGeometry args={[BODY_W - 0.1, (BODY_W - 0.1) * (1010 / 2048)]} />
        <meshBasicMaterial map={tex.card} transparent opacity={textO} toneMapped={false} />
      </mesh>
      {/* stub hinge group */}
      <group
        position={[hingeX, 0, 0]}
        rotation={[0, interpolate(swing, [0, 1], [0, -0.75]), interpolate(drop, [0, 1], [0, 0.32])]}
      >
        <group position={[-CARD.stub / 2, interpolate(drop, [0, 1], [0, -0.55]), interpolate(drop, [0, 1], [0, 0.4])]} scale={stubOut}>
          <mesh geometry={stubGeo} castShadow receiveShadow>
            <meshPhysicalMaterial {...matte("#ffffff")} color={stubColor} />
          </mesh>
          <mesh position={[0, 0, CARD.d / 2 + 0.002]}>
            <planeGeometry args={[0.72, 1.44]} />
            <meshBasicMaterial map={tex.question} transparent opacity={red} toneMapped={false} />
          </mesh>
        </group>
      </group>
      {/* headline floating above */}
      <mesh position={[0, 1.65, 0.6]} scale={headS}>
        <planeGeometry args={[6.4, 0.96]} />
        <meshBasicMaterial map={tex.headline} transparent opacity={headO} toneMapped={false} />
      </mesh>
    </group>
  );
};

const Tile: React.FC<{ i: number; tex: NonNullable<ReturnType<typeof useTextures>> }> = ({ i, tex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const geo = useMemo(() => roundedBox(TILE.s, TILE.s, TILE.d, TILE.r), []);
  const [x, y] = tilePos(i);
  const rise = i === 0 ? 1 : pop(frame, fps, 186 + i * 6, 13);
  const start = 250 + i * 8;
  const [ox, oy] = tilePos(0);
  const flip = interpolate(frame, [start, start + 20], [0, Math.PI], { ...clamp, easing: ease });
  const lift = Math.sin(flip) * 0.45;
  const mixed = MIXED.has(i);
  if (frame < (i === 0 ? 196 : 186 + i * 6)) return null;
  return (
    <group
      position={[
        interpolate(rise, [0, 1], [ox, x]),
        interpolate(rise, [0, 1], [oy, y]),
        Math.sin(Math.min(rise, 1) * Math.PI) * 0.6 + lift,
      ]}
      rotation={[flip, interpolate(rise, [0, 1], [0.5, 0]), interpolate(rise, [0, 1], [-0.35, 0])]}
      scale={interpolate(rise, [0, 1], [0.7, 1])}
    >
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial {...matte(COL.surface)} />
      </mesh>
      <mesh position={[0, 0, TILE.d / 2 + 0.002]}>
        <planeGeometry args={[0.92, 0.92]} />
        <meshStandardMaterial map={tex.tileFront} transparent roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, -TILE.d / 2 - 0.002]} rotation={[Math.PI, 0, 0]}>
        <planeGeometry args={[0.98, 0.98]} />
        <meshBasicMaterial map={mixed ? tex.mixed : tex.pure} transparent toneMapped={false} />
      </mesh>
    </group>
  );
};

const PROP_COLORS = [COL.gold, COL.red, COL.green, COL.sky, COL.white, COL.gold, COL.sky];
const Props: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = useMemo(
    () =>
      new Array(14).fill(0).map((_, i) => {
        const a = random(`a${i}`) * Math.PI * 2;
        const rad = 3.4 + random(`r${i}`) * 2.6;
        return {
          x: Math.cos(a) * rad * 1.3,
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
            <meshPhysicalMaterial {...matte(p.color)} />
          </mesh>
        );
      })}
    </>
  );
};

const Scene: React.FC<{ tex: NonNullable<ReturnType<typeof useTextures>> }> = ({ tex }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, STYLE_TEST_DURATION], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  return (
    <>
      <color attach="background" args={[COL.wall]} />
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
        shadow-radius={8}
        shadow-bias={-0.0004}
        shadow-intensity={0.62}
      />
      <directionalLight position={[6, -1, 7]} intensity={0.55} color="#CFE0FF" />
      <pointLight position={[0, 1.2, 4]} intensity={6} distance={14} color="#9DB8E8" />
      {/* studio wall that receives the shadows */}
      <mesh position={[0, 0, -0.65]} receiveShadow>
        <planeGeometry args={[17, 9.6]} />
        <meshStandardMaterial map={tex.wall} roughness={0.95} />
      </mesh>
      <group position={[0, 0, 0]} rotation={[0, interpolate(t, [0, 1], [0.05, -0.04]), 0]}>
        <Props />
        <DividendCard tex={tex} />
        {new Array(10).fill(0).map((_, i) => (
          <Tile key={i} i={i} tex={tex} />
        ))}
      </group>
    </>
  );
};

export const StyleTest3D: React.FC<{ font?: string }> = ({ font = DEFAULT_FONT }) => {
  const { width, height } = useVideoConfig();
  const [handle] = useState(() => delayRender("Loading Readex Pro"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sample = "توزيعات أرباح الآن ريال مو كلها لك؟ نقي مختلط +3,450";
    Promise.all([document.fonts.load(`800 100px "${font}"`, sample), document.fonts.load(`700 100px "${font}"`, sample)])
      .then(() => setReady(true))
      .catch(() => setReady(true));
  }, [font]);
  const tex = useTextures(ready, font);
  useEffect(() => {
    if (tex) continueRender(handle);
  }, [tex, handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: COL.wall }}>
      {tex ? (
        <ThreeCanvas
          width={width}
          height={height}
          shadows="soft"
          camera={{ fov: 32, position: [-0.3, 0.2, 12.5], near: 0.1, far: 100 }}
          gl={{ antialias: true }}
        >
          <CameraRig />
          <Scene tex={tex} />
        </ThreeCanvas>
      ) : null}
    </AbsoluteFill>
  );
};

// moves the default R3F camera from the frame number only
const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const t = interpolate(frame, [0, STYLE_TEST_DURATION], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const k = [0, 150, 215, STYLE_TEST_DURATION];
  const o = { ...clamp, easing: ease };
  camera.position.set(
    interpolate(frame, k, [-0.25, 0, 0.1, 0.8], o),
    interpolate(frame, k, [0.15, 0.25, 0.6, 0.9], o),
    interpolate(frame, k, [8.6, 8.0, 11.2, 10.6], o),
  );
  camera.lookAt(interpolate(frame, k, [0, 0, 0, 0.1], o), interpolate(frame, k, [0.2, 0.2, 0.05, 0.05], o), 0);
  void t;
  return null;
};

