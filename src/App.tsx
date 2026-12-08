import { useCallback, useState } from 'react';
import { BoardLayout } from './components/BoardLayout';
import {
  INTRO_SESSION_STORAGE_KEY,
  IntroVideo,
} from './components/IntroVideo';
import { SetupScreen } from './components/SetupScreen';
import { useGameStore } from './engine/store';

function shouldPlayIntroThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_STORAGE_KEY) !== 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const phase = useGameStore((s) => s.phase);
  const [showIntro, setShowIntro] = useState<boolean>(() =>
    shouldPlayIntroThisSession(),
  );
  const [skipIntroGate, setSkipIntroGate] = useState<boolean>(false);
  const [introReplayCount, setIntroReplayCount] = useState<number>(0);

  const handleIntroFinish = useCallback(() => {
    setShowIntro(false);
    try {
      window.sessionStorage.setItem(INTRO_SESSION_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage access errors
    }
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
