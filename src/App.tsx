import { useCallback, useState } from 'react';
import { BoardLayout } from './components/BoardLayout';
import { IntroVideo } from './components/IntroVideo';
import { SetupScreen } from './components/SetupScreen';
import { useGameStore } from './engine/store';

export default function App() {
  const phase = useGameStore((s) => s.phase);
  // Always launch on the Pre-Briefing / Intro flow on every page load or reload.
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [skipIntroGate, setSkipIntroGate] = useState<boolean>(false);
  const [introReplayCount, setIntroReplayCount] = useState<number>(0);

  const handleIntroFinish = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleWatchIntro = useCallback(() => {
    setSkipIntroGate(true);
    setIntroReplayCount((c) => c + 1);
    setShowIntro(true);
  }, []);

  if (showIntro) {
    return (
      <IntroVideo
        key={introReplayCount}
        skipGate={skipIntroGate}
        onFinish={handleIntroFinish}
      />
    );
  }

  if (phase === 'SETUP') {
    return <SetupScreen onWatchIntro={handleWatchIntro} />;
  }

  return <BoardLayout />;
}
