import {Composition} from 'remotion';
import {Intro, INTRO_DURATION} from './Intro';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="MacKittyIntro"
    component={Intro}
    durationInFrames={INTRO_DURATION}
    fps={30}
    width={1920}
    height={1080}
  />
);
