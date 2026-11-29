import { Composition } from "remotion";
import { PurificationHook, HOOK_DURATION } from "./PurificationHook";
import { StyleTest3D, STYLE_TEST_DURATION } from "./StyleTest3D";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StyleTest3D"
        component={StyleTest3D}
        durationInFrames={STYLE_TEST_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="PurificationHook"
        component={PurificationHook}
        durationInFrames={HOOK_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
