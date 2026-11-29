import { Composition } from "remotion";
import { PurificationHook, HOOK_DURATION } from "./PurificationHook";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="PurificationHook"
      component={PurificationHook}
      durationInFrames={HOOK_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
