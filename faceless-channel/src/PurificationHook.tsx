import "@fontsource/cairo/400.css";
import "@fontsource/cairo/700.css";
import "@fontsource/cairo/900.css";
import React, { useEffect, useState } from "react";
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

// Opening minute of the purification video, in the channel's motion style:
// tactile "soft 3D" UI objects on navy, continuous morphs, no hard cuts.
// Numbers are illustrative placeholders until the real portfolio figures arrive.

export const HOOK_DURATION = 1800; // 60 s at 30 fps

const C = {
  navy: "#0F2A4A",
  navyLight: "#1E4B7A",
  surface: "#EEF1F6",
  surfaceDark: "#D9E0EA",
  ink: "#0F2A4A",
  muted: "#6B7A90",
  green: "#22C55E",
  red: "#EF4444",
  amber: "#F59E0B",
  gold: "#E8B53A",
  white: "#FFFFFF",
};

const FONT = "Cairo, sans-serif";

const softShadow =
  "0 40px 80px rgba(3,10,25,0.45), 0 10px 22px rgba(3,10,25,0.28), inset 0 2px 0 rgba(255,255,255,0.95), inset 0 -10px 18px rgba(15,42,74,0.10)";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.65, 0, 0.35, 1);

const pop = (frame: number, fps: number, start: number, damping = 13) =>
  spring({ frame: frame - start, fps, config: { damping, stiffness: 140, mass: 0.9 } });

// ---------- subtitles (the narration, in the channel's voice) ----------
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

const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const line = LINES.find(([s, e]) => frame >= s && frame < e);
  if (!line) return null;
  const [s, e, text] = line;
  const o = Math.min(
    interpolate(frame, [s, s + 6], [0, 1], clamp),
    interpolate(frame, [e - 6, e], [1, 0], clamp),
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 46,
        display: "flex",
        justifyContent: "center",
        opacity: o,
      }}
    >
      <div
        dir="rtl"
        lang="ar"
        style={{
          maxWidth: 1500,
          padding: "12px 34px",
          borderRadius: 22,
          background: "rgba(5,14,30,0.62)",
          color: C.white,
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 38,
          lineHeight: 1.5,
          textAlign: "center",
        }}
      >
        {text}
      </div>
    </div>
  );
};

// ---------- background ----------
const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const colors = [C.gold, C.green, C.red, "#8FB3E8", C.surface];
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 42%, ${C.navyLight} 0%, ${C.navy} 62%, #081A30 100%)`,
      }}
    >
      {new Array(16).fill(0).map((_, i) => {
        const x = random(`x${i}`) * 1920;
        const y = random(`y${i}`) * 1080;
        const size = 8 + random(`s${i}`) * 26;
        const pill = random(`p${i}`) > 0.5;
        const dx = Math.sin(frame / (60 + i * 7) + i) * 24;
        const dy = Math.cos(frame / (75 + i * 5) + i * 2) * 18;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + dx,
              top: y + dy,
              width: pill ? size * 2.2 : size,
              height: size,
              borderRadius: size,
              background: colors[i % colors.length],
              opacity: 0.18 + random(`o${i}`) * 0.22,
              boxShadow: "0 6px 14px rgba(0,0,0,0.25)",
              rotate: `${random(`r${i}`) * 180 + frame * 0.05}deg`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- scene 1: the dividend card + its torn stub, morphing into tile 0 ----------
const GRID = { cols: 5, tile: 200, gap: 34, cy: 440 };
const tileCenter = (i: number) => {
  const step = GRID.tile + GRID.gap;
  const totalW = GRID.cols * GRID.tile + (GRID.cols - 1) * GRID.gap;
  const col = i % GRID.cols;
  const row = Math.floor(i / GRID.cols);
  return {
    x: 960 + totalW / 2 - GRID.tile / 2 - col * step, // index 0 sits top-right (RTL)
    y: GRID.cy - step / 2 + row * step,
  };
};

const DividendCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame > 205) return null;

  const settle = interpolate(pop(frame, fps, 0, 11), [0, 1], [1.06, 1]);
  const m = interpolate(frame, [150, 196], [0, 1], { ...clamp, easing: ease });
  const t0 = tileCenter(0);
  const w = interpolate(m, [0, 1], [1040, GRID.tile]);
  const h = interpolate(m, [0, 1], [400, GRID.tile]);
  const x = interpolate(m, [0, 1], [960, t0.x]);
  const y = interpolate(m, [0, 1], [440, t0.y]);
  const radius = interpolate(m, [0, 1], [44, 30]);
  const contentO = interpolate(m, [0, 0.35], [1, 0], clamp);

  const stubW = 210;
  const perf = interpolate(frame, [40, 60], [0, 1], clamp);
  const tear = pop(frame, fps, 72, 12);
  const stubRed = interpolate(frame, [70, 84], [0, 1], clamp);
  const stubFade = interpolate(frame, [150, 175], [1, 0], clamp);
  const clipLeft = tear > 0.02 ? (stubW / 1040) * 100 * (1 - m) : 0;

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: x - w / 2,
          top: y - h / 2,
          width: w,
          height: h,
          borderRadius: radius,
          background: `linear-gradient(160deg, ${C.surface}, ${C.surfaceDark})`,
          boxShadow: softShadow,
          scale: String(settle),
          clipPath: `inset(0 0 0 ${clipLeft}% round ${radius}px)`,
          overflow: "hidden",
        }}
      >
        <div
          dir="rtl"
          lang="ar"
          style={{
            position: "absolute",
            inset: 0,
            right: 0,
            left: stubW,
            padding: "46px 56px",
            fontFamily: FONT,
            color: C.ink,
            opacity: contentO,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div
              style={{
                width: 74,
                height: 74,
                borderRadius: 20,
                background: C.navy,
                boxShadow: "inset 0 2px 0 rgba(255,255,255,0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: C.green,
                fontSize: 44,
                fontWeight: 900,
              }}
            >
              ↗
            </div>
            <div style={{ fontSize: 44, fontWeight: 700 }}>توزيعات أرباح</div>
            <div style={{ marginInlineStart: "auto", fontSize: 30, color: C.muted }}>الآن</div>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginTop: 34 }}>
            <span dir="ltr" style={{ fontSize: 150, fontWeight: 900, color: C.green, lineHeight: 1 }}>
              +3,450
            </span>
            <span style={{ fontSize: 64, fontWeight: 700 }}>ريال</span>
          </div>
        </div>
        {/* perforation line between card body and stub */}
        <div
          style={{
            position: "absolute",
            left: stubW - 2,
            top: 28,
            bottom: 28,
            width: 0,
            borderLeft: `5px dashed rgba(15,42,74,${0.35 * perf * contentO})`,
          }}
        />
      </div>

      {/* the stub that tears away */}
      <div
        style={{
          position: "absolute",
          left: 960 - 520,
          top: 440 - 200,
          width: stubW,
          height: 400,
          borderRadius: "44px 14px 14px 44px",
          background: interpolate(stubRed, [0, 1], [0, 1]) > 0.5 ? C.red : C.surfaceDark,
          border: `5px solid rgba(255,255,255,${stubRed})`,
          boxShadow: softShadow,
          translate: `${interpolate(tear, [0, 1], [0, -70])}px ${interpolate(tear, [0, 1], [0, 140])}px`,
          rotate: `${interpolate(tear, [0, 1], [0, -11])}deg`,
          opacity: stubFade * interpolate(frame, [0, 70, 72], [0, 0, 1], clamp),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: C.white,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 130,
        }}
      >
        {stubRed > 0.5 ? "؟" : ""}
      </div>

      {/* thumbnail line */}
      <div
        dir="rtl"
        lang="ar"
        style={{
          position: "absolute",
          top: 60,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 92,
          color: C.white,
          textShadow: "0 8px 30px rgba(0,0,0,0.45)",
          opacity: interpolate(frame, [92, 104, 150, 168], [0, 1, 1, 0], clamp),
          scale: String(interpolate(pop(frame, fps, 92), [0, 1], [0.8, 1])),
        }}
      >
        مو كلها لك؟
      </div>
    </>
  );
};

// ---------- scene 2: the portfolio grid ----------
const MIXED = new Set([2, 5, 8]);

const Tile: React.FC<{ i: number }> = ({ i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = tileCenter(i);
  const enter = i === 0 ? 1 : pop(frame, fps, 182 + i * 7);
  const flipStart = 270 + i * 13;
  const flip = interpolate(frame, [flipStart, flipStart + 18], [0, 180], { ...clamp, easing: ease });
  const mixed = MIXED.has(i);
  const pulse = mixed ? 1 + 0.06 * Math.max(0, Math.sin((frame - 430) / 5)) * interpolate(frame, [430, 440, 470, 480], [0, 1, 1, 0], clamp) : 1;

  const face: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: 30,
    backfaceVisibility: "hidden",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: FONT,
    boxShadow: softShadow,
  };

  return (
    <div
      style={{
        position: "absolute",
        left: c.x - GRID.tile / 2,
        top: c.y - GRID.tile / 2,
        width: GRID.tile,
        height: GRID.tile,
        perspective: 900,
        scale: String(enter * pulse),
        opacity: frame < 196 && i === 0 ? 0 : 1,
      }}
    >
      <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", rotate: `y ${flip}deg` }}>
        <div style={{ ...face, background: `linear-gradient(160deg, ${C.surface}, ${C.surfaceDark})` }}>
          <div style={{ width: 70, height: 14, borderRadius: 7, background: C.surfaceDark, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.15)" }} />
          <div style={{ width: 110, height: 14, borderRadius: 7, background: C.surfaceDark, marginTop: 16, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.15)" }} />
        </div>
        <div
          dir="rtl"
          lang="ar"
          style={{
            ...face,
            rotate: "y 180deg",
            background: mixed
              ? `linear-gradient(160deg, #FBBF24, ${C.amber})`
              : `linear-gradient(160deg, #4ADE80, ${C.green})`,
            color: mixed ? C.ink : C.white,
          }}
        >
          <div style={{ fontSize: 84, fontWeight: 900, lineHeight: 1 }}>{mixed ? "!" : "✓"}</div>
          <div style={{ fontSize: 38, fontWeight: 700, marginTop: 6 }}>{mixed ? "مختلط" : "نقي"}</div>
        </div>
      </div>
    </div>
  );
};

const PortfolioGrid: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < 170 || frame > 1240) return null;
  // after scene 2 the grid shrinks into a small portfolio badge at top-right
  const k = interpolate(frame, [600, 648], [0, 1], { ...clamp, easing: ease });
  const scale = interpolate(k, [0, 1], [1, 0.3]);
  const tx = interpolate(k, [0, 1], [0, 640]);
  const ty = interpolate(k, [0, 1], [0, -300]);
  const out = interpolate(frame, [1200, 1236], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ scale: String(scale), translate: `${tx}px ${ty}px`, opacity: out, transformOrigin: "960px 440px" }}>
      {new Array(10).fill(0).map((_, i) => (
        <Tile key={i} i={i} />
      ))}
    </AbsoluteFill>
  );
};

const GridAnnotations: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 400 || frame > 640) return null;
  const out = interpolate(frame, [600, 620], [1, 0], clamp);
  const counter = pop(frame, fps, 420);
  const bar = interpolate(frame, [445, 490], [0, 1], { ...clamp, easing: ease });
  const chip = pop(frame, fps, 520);
  const barW = 1136;
  return (
    <AbsoluteFill style={{ opacity: out, fontFamily: FONT }}>
      <div
        dir="rtl"
        lang="ar"
        style={{
          position: "absolute",
          top: 92,
          left: 0,
          right: 0,
          textAlign: "center",
          color: C.white,
          fontWeight: 900,
          fontSize: 66,
          scale: String(interpolate(counter, [0, 1], [0.7, 1])),
          opacity: counter,
        }}
      >
        <span style={{ color: C.amber }}>3</span> من 10 مختلطة
      </div>
      <div
        style={{
          position: "absolute",
          top: 690,
          left: 960 - barW / 2,
          width: barW * bar,
          height: 46,
          borderRadius: 23,
          overflow: "hidden",
          boxShadow: "0 14px 30px rgba(0,0,0,0.35), inset 0 2px 0 rgba(255,255,255,0.4)",
          display: "flex",
          flexDirection: "row-reverse",
        }}
      >
        <div style={{ flex: 94, background: C.green }} />
        <div style={{ flex: 6, background: C.red }} />
      </div>
      <div
        dir="rtl"
        lang="ar"
        style={{
          position: "absolute",
          top: 742,
          left: 960 - barW / 2,
          width: barW,
          display: "flex",
          justifyContent: "space-between",
          color: C.white,
          fontSize: 32,
          fontWeight: 700,
          opacity: bar,
        }}
      >
        <span>دخل الشركة</span>
        <span style={{ color: "#FCA5A5" }}>جزء من مصدر محرم</span>
      </div>
      <div
        dir="rtl"
        lang="ar"
        style={{
          position: "absolute",
          top: 800,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: chip,
          scale: String(interpolate(chip, [0, 1], [0.6, 1])),
        }}
      >
        <div
          style={{
            padding: "8px 30px",
            borderRadius: 40,
            border: `4px solid ${C.red}`,
            color: C.white,
            fontSize: 36,
            fontWeight: 900,
            background: "rgba(239,68,68,0.12)",
          }}
        >
          3 سنوات بدون تطهير
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- scene 3: three promises ----------
const PROMISES = [
  { at: 690, title: "نفحص كل سهم", sub: "حسب قوائم الهيئات الشرعية المنشورة" },
  { at: 860, title: "نحسب مبلغ التطهير", sub: "الدخل المحرم ÷ عدد الأسهم × أسهمك" },
  { at: 1010, title: "الجدول مجاناً", sub: "رابطه في الوصف" },
];

const Promises: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 615 || frame > 1260) return null;
  const leave = interpolate(frame, [1200, 1245], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      {PROMISES.map((p, i) => {
        const y = 330 + i * 190;
        const ghost = pop(frame, fps, 625 + i * 8);
        const land = pop(frame, fps, p.at, 12);
        const active = PROMISES.findIndex((q, j) => frame >= q.at && (j === PROMISES.length - 1 || frame < PROMISES[j + 1].at));
        const dim = active > i && frame < 1100 ? 0.55 : 1;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: 860 - 540,
                top: y - 80,
                width: 1080,
                height: 160,
                borderRadius: 34,
                border: "4px dashed rgba(255,255,255,0.28)",
                opacity: ghost * (1 - land) * (1 - leave),
              }}
            />
            <div
              dir="rtl"
              lang="ar"
              style={{
                position: "absolute",
                left: 860 - 540,
                top: y - 80,
                width: 1080,
                height: 160,
                borderRadius: 34,
                background: `linear-gradient(160deg, ${C.surface}, ${C.surfaceDark})`,
                boxShadow: softShadow,
                display: "flex",
                alignItems: "center",
                gap: 34,
                padding: "0 40px",
                color: C.ink,
                opacity: land * dim * (1 - leave),
                translate: `${interpolate(land, [0, 1], [0, 0]) - leave * 260}px ${interpolate(land, [0, 1], [90, 0])}px`,
                scale: String(interpolate(land, [0, 1], [0.85, 1])),
              }}
            >
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 48,
                  flex: "0 0 96px",
                  background: `linear-gradient(160deg, #F6CF6A, ${C.gold})`,
                  boxShadow: "0 10px 20px rgba(0,0,0,0.25), inset 0 2px 0 rgba(255,255,255,0.7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 56,
                  fontWeight: 900,
                  color: C.ink,
                }}
              >
                {i + 1}
              </div>
              <div>
                <div style={{ fontSize: 54, fontWeight: 900, lineHeight: 1.2 }}>{p.title}</div>
                <div style={{ fontSize: 32, fontWeight: 700, color: C.muted }}>{p.sub}</div>
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- scene 4: the two opinions ----------
const CalcCard: React.FC<{ x: number; start: number; caption: string; amount: string; color: string }> = ({
  x,
  start,
  caption,
  amount,
  color,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = pop(frame, fps, start, 12);
  return (
    <div
      dir="rtl"
      lang="ar"
      style={{
        position: "absolute",
        left: x - 300,
        top: 600 - 190,
        width: 600,
        height: 380,
        borderRadius: 44,
        background: `linear-gradient(160deg, ${C.surface}, ${C.surfaceDark})`,
        boxShadow: softShadow,
        fontFamily: FONT,
        color: C.ink,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [160, 0])}px`,
      }}
    >
      <div style={{ fontSize: 36, fontWeight: 700, color: C.muted, textAlign: "center", padding: "0 30px" }}>{caption}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: 10 }}>
        <span dir="ltr" style={{ fontSize: 150, fontWeight: 900, color, lineHeight: 1.1 }}>
          {amount}
        </span>
        <span style={{ fontSize: 54, fontWeight: 700 }}>ريال</span>
      </div>
    </div>
  );
};

const Opinions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < 1215) return null;
  const q1 = pop(frame, fps, 1260);
  const q2 = pop(frame, fps, 1410);
  const badge = pop(frame, fps, 1590, 8);
  const push = interpolate(frame, [1600, 1800], [1, 1.06], clamp);
  return (
    <AbsoluteFill style={{ scale: String(push) }}>
      <div
        dir="rtl"
        lang="ar"
        style={{
          position: "absolute",
          top: 118,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 900,
          color: C.white,
          fontSize: 64,
          lineHeight: 1.35,
          textShadow: "0 8px 30px rgba(0,0,0,0.45)",
        }}
      >
        <div style={{ opacity: q1, translate: `0px ${interpolate(q1, [0, 1], [30, 0])}px` }}>
          هل يكفي تطهير نصيب السهم…
        </div>
        <div style={{ opacity: q2, translate: `0px ${interpolate(q2, [0, 1], [30, 0])}px`, color: "#FCA5A5" }}>
          أو حتى ربح البيع؟
        </div>
      </div>
      <CalcCard x={1330} start={1235} caption="نصيب السهم من الدخل المحرم" amount="87" color={C.ink} />
      <CalcCard x={590} start={1262} caption="مع ربح البيع" amount="790" color={C.red} />
      <div
        style={{
          position: "absolute",
          left: 960 - 95,
          top: 600 - 95,
          width: 190,
          height: 190,
          borderRadius: 95,
          background: `linear-gradient(160deg, #F6CF6A, ${C.gold})`,
          boxShadow: "0 24px 50px rgba(0,0,0,0.45), inset 0 3px 0 rgba(255,255,255,0.7)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 84,
          color: C.ink,
          scale: String(badge),
          rotate: `${interpolate(badge, [0, 1], [-30, 0])}deg`,
        }}
      >
        <span dir="ltr">×9</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- assembly ----------
const IllustrativeTag: React.FC = () => (
  <div
    dir="rtl"
    lang="ar"
    style={{
      position: "absolute",
      top: 34,
      left: 40,
      padding: "6px 20px",
      borderRadius: 20,
      background: "rgba(255,255,255,0.12)",
      color: "rgba(255,255,255,0.75)",
      fontFamily: FONT,
      fontWeight: 700,
      fontSize: 24,
    }}
  >
    أرقام توضيحية
  </div>
);

export const PurificationHook: React.FC = () => {
  const [handle] = useState(() => delayRender("Loading Cairo font"));
  useEffect(() => {
    Promise.all([
      document.fonts.load('900 60px "Cairo"'),
      document.fonts.load('700 60px "Cairo"'),
      document.fonts.load('400 60px "Cairo"'),
    ])
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: C.navy }}>
      <Background />
      <PortfolioGrid />
      <DividendCard />
      <GridAnnotations />
      <Promises />
      <Opinions />
      <IllustrativeTag />
      <Subtitles />
    </AbsoluteFill>
  );
};
