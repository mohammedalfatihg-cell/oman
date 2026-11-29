import "@fontsource/el-messiri/600.css";
import "@fontsource/el-messiri/700.css";
import React, { useEffect, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { AbsoluteFill, continueRender, delayRender, useVideoConfig } from "remotion";

// Channel identity stills for «حلال بالأرقام»: profile picture (800x800) and
// banner (2560x1440, text kept inside YouTube's 1546x423 safe area).

export const CHANNEL_NAME = "حلال بالأرقام";
const FONT = '"El Messiri"';
const COL = { surface: "#F1F3F6", ink: "#0F2A4A", green: "#2FBF71", amber: "#F2A93B", gold: "#E8B53A", red: "#E5484D", sky: "#8FB3E8" };

const tex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
};
const wallTexture = () =>
  tex(1024, 1024, (ctx) => {
    const g = ctx.createRadialGradient(512, 430, 40, 512, 512, 760);
    g.addColorStop(0, "#3E6CC0");
    g.addColorStop(0.45, "#24498A");
    g.addColorStop(1, "#0E2142");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
  });
const tileFace = (kind: "pure" | "mixed") =>
  tex(512, 512, (ctx) => {
    ctx.fillStyle = kind === "pure" ? COL.green : COL.amber;
    ctx.beginPath();
    ctx.roundRect(0, 0, 512, 512, 70);
    ctx.fill();
    const fg = kind === "pure" ? "#FFFFFF" : COL.ink;
    ctx.strokeStyle = fg;
    ctx.fillStyle = fg;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (kind === "pure") {
      ctx.lineWidth = 64;
      ctx.beginPath();
      ctx.moveTo(140, 262);
      ctx.lineTo(222, 344);
      ctx.lineTo(372, 172);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(228, 110, 56, 190, 28);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(256, 372, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  });
const coinFace = (label: string) =>
  tex(256, 256, (ctx) => {
    ctx.fillStyle = COL.ink;
    ctx.font = `700 150px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = "rtl";
    ctx.fillText(label, 128, 142);
  });

const Matte: React.FC<{ color: string }> = ({ color }) => (
  <meshPhysicalMaterial color={color} roughness={0.55} clearcoat={0.35} clearcoatRoughness={0.45} />
);
const Tile: React.FC<{ pos: [number, number, number]; rot?: [number, number, number]; s?: number; face: THREE.Texture }> = ({
  pos,
  rot = [0, 0, 0],
  s = 1,
  face,
}) => (
  <group position={pos} rotation={rot} scale={s}>
    <mesh geometry={new RoundedBoxGeometry(1, 1, 0.3, 5, 0.14)} castShadow receiveShadow>
      <Matte color={COL.surface} />
    </mesh>
    <mesh position={[0, 0, 0.153]}>
      <planeGeometry args={[0.98, 0.98]} />
      <meshBasicMaterial map={face} transparent toneMapped={false} />
    </mesh>
  </group>
);
const Coin: React.FC<{ pos: [number, number, number]; s?: number; face: THREE.Texture; tilt?: number }> = ({ pos, s = 1, face, tilt = 0 }) => (
  <group position={pos} rotation={[Math.PI / 2 + tilt, 0, tilt * 0.6]} scale={s}>
    <mesh castShadow>
      <cylinderGeometry args={[0.5, 0.5, 0.16, 64]} />
      <meshPhysicalMaterial color={COL.gold} roughness={0.35} metalness={0.2} clearcoat={0.6} />
    </mesh>
    <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.8, 0.8]} />
      <meshBasicMaterial map={face} transparent toneMapped={false} />
    </mesh>
  </group>
);
const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.35} />
    <hemisphereLight args={["#DDE8FF", "#0B1E38", 0.75]} />
    <directionalLight
      position={[-5, 6, 9]}
      intensity={2.4}
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-left={-12}
      shadow-camera-right={12}
      shadow-camera-top={7}
      shadow-camera-bottom={-7}
      shadow-bias={-0.0004}
      shadow-intensity={0.6}
    />
    <directionalLight position={[6, -1, 7]} intensity={0.55} color="#CFE0FF" />
  </>
);
const LookAt: React.FC<{ pos: [number, number, number] }> = ({ pos }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...pos);
  camera.lookAt(0, 0, 0);
  return null;
};

const useFontsReady = () => {
  const [handle] = useState(() => delayRender("Loading El Messiri"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all([document.fonts.load(`700 100px ${FONT}`, CHANNEL_NAME + " ٪ ريال"), document.fonts.load(`600 100px ${FONT}`, "الاستثمار")])
      .catch(() => undefined)
      .then(() => {
        setReady(true);
        continueRender(handle);
      });
  }, [handle]);
  return ready;
};

export const ProfilePicture: React.FC = () => {
  const { width, height } = useVideoConfig();
  const ready = useFontsReady();
  if (!ready) return null;
  const wall = wallTexture();
  return (
    <AbsoluteFill style={{ backgroundColor: "#13284A" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" camera={{ fov: 30, position: [0, 0, 6] }} gl={{ antialias: true }}>
        <LookAt pos={[0.25, 0.3, 6.2]} />
        <Lights />
        <mesh position={[0, 0, -0.6]} receiveShadow>
          <planeGeometry args={[8, 8]} />
          <meshStandardMaterial map={wall} roughness={0.95} />
        </mesh>
        <Tile pos={[0.12, 0.18, 0.1]} rot={[0.12, -0.28, 0.06]} s={1.7} face={tileFace("pure")} />
        <Coin pos={[-0.62, -0.58, 0.75]} s={0.85} face={coinFace("٪")} tilt={0.25} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const ChannelBanner: React.FC = () => {
  const { width, height } = useVideoConfig();
  const ready = useFontsReady();
  if (!ready) return null;
  const wall = wallTexture();
  const pure = tileFace("pure");
  const mixed = tileFace("mixed");
  return (
    <AbsoluteFill style={{ backgroundColor: "#13284A" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" camera={{ fov: 30, position: [0, 0, 14] }} gl={{ antialias: true }}>
        <LookAt pos={[0, 0, 14]} />
        <Lights />
        <mesh position={[0, 0, -0.6]} receiveShadow>
          <planeGeometry args={[30, 17]} />
          <meshStandardMaterial map={wall} roughness={0.95} />
        </mesh>
        {/* objects flank the safe area so the title stays clear */}
        <Tile pos={[4.15, 0.35, 0.2]} rot={[0.15, -0.35, 0.1]} s={1.25} face={pure} />
        <Tile pos={[5.35, -0.55, 0.0]} rot={[-0.1, -0.25, -0.12]} s={0.95} face={mixed} />
        <Tile pos={[-4.3, -0.35, 0.2]} rot={[-0.12, 0.35, -0.08]} s={1.15} face={pure} />
        <Coin pos={[-5.4, 0.55, 0.5]} s={1.1} face={coinFace("٪")} tilt={0.3} />
        <Coin pos={[3.2, -0.95, 0.6]} s={0.7} face={coinFace("+")} tilt={-0.35} />
        <mesh position={[-3.2, 0.95, 0.4]} rotation={[0.6, 0.3, 0.9]} scale={0.22} castShadow>
          <capsuleGeometry args={[0.6, 1.4, 8, 24]} />
          <Matte color={COL.red} />
        </mesh>
        <mesh position={[5.9, 0.95, 0.3]} scale={0.25} castShadow>
          <sphereGeometry args={[1, 32, 32]} />
          <Matte color={COL.sky} />
        </mesh>
      </ThreeCanvas>
      <div
        dir="rtl"
        lang="ar"
        style={{
          position: "absolute",
          left: (2560 - 1546) / 2,
          width: 1546,
          top: (1440 - 423) / 2,
          height: 423,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'El Messiri', sans-serif",
          color: "#FFFFFF",
          textShadow: "0 8px 30px rgba(0,0,0,0.35)",
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 150, lineHeight: 1.15 }}>{CHANNEL_NAME}</div>
        <div style={{ fontWeight: 600, fontSize: 52, marginTop: 6 }}>الاستثمار الحلال للمبتدئين… محسوب أمامك على الشاشة</div>
        <div style={{ fontWeight: 600, fontSize: 36, marginTop: 14, color: "#CFE0FF" }}>فيديو جديد كل أحد وثلاثاء وخميس</div>
      </div>
    </AbsoluteFill>
  );
};
