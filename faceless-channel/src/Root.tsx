import { Composition, Still } from "remotion";
import { PurificationHook, HOOK_DURATION } from "./PurificationHook";
import { StyleTest3D, STYLE_TEST_DURATION } from "./StyleTest3D";
import { PurificationHook3D, HOOK3D_DURATION } from "./PurificationHook3D";
import { ChannelBanner, ProfilePicture } from "./Brand";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Still
        id="ProfilePicture"
        component={ProfilePicture}
        width={800}
        height={800}
      />
      <Still
        id="ChannelBanner"
        component={ChannelBanner}
        width={2560}
        height={1440}
      />
      <Composition
        id="PurificationHook3D"
        component={PurificationHook3D}
        durationInFrames={HOOK3D_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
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
