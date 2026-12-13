import { useEffect, useState } from 'react';
import { setAudio, sfx, unlockAudio } from './game/audio';
import { createCareer } from './game/engine';
import { defaultRng } from './game/rng';
import {
  buildRecord,
  clearRecords,
  loadRecords,
  loadSettings,
  saveRecord,
  saveSettings,
  type CareerRecord,
  type RecordsData,
  type Settings,
} from './game/storage';
import type { Career, Profile } from './game/types';
import { CreateScreen } from './components/CreateScreen';
import { GameScreen } from './components/GameScreen';
import { HowToScreen } from './components/HowToScreen';
import { RecordsScreen } from './components/RecordsScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { TitleScreen } from './components/TitleScreen';

type Screen =
  | { id: 'title' }
  | { id: 'howto' }
  | { id: 'records' }
  | { id: 'settings'; back: 'title' }
  | { id: 'create' }
  | { id: 'game'; career: Career }
  | { id: 'results'; record: CareerRecord; isBest: boolean; saveError: boolean; replay: boolean };

export function App() {
  const [screen, setScreen] = useState<Screen>({ id: 'title' });
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [records, setRecords] = useState<RecordsData>(loadRecords);

  useEffect(() => {
    setAudio(settings.volume, settings.muted);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen.id]);

  const go = (s: Screen) => {
    unlockAudio();
    sfx.click();
    setScreen(s);
  };

  const startCareer = (p: Profile) => {
    unlockAudio();
    sfx.bounce();
    setScreen({ id: 'game', career: createCareer(p, defaultRng) });
  };

  const finish = (c: Career) => {
    const record = buildRecord(c);
    const { data, ok, isBest } = saveRecord(record);
    setRecords(data);
    setScreen({ id: 'results', record, isBest: isBest && data.plays > 1, saveError: !ok, replay: false });
  };

  return (
    <div className="app">
      {screen.id === 'title' && (
        <TitleScreen
          records={records}
          onStart={() => go({ id: 'create' })}
          onHowTo={() => go({ id: 'howto' })}
          onRecords={() => go({ id: 'records' })}
          onSettings={() => go({ id: 'settings', back: 'title' })}
        />
      )}
      {screen.id === 'howto' && <HowToScreen onBack={() => go({ id: 'title' })} />}
      {screen.id === 'create' && <CreateScreen onBack={() => go({ id: 'title' })} onCreate={startCareer} />}
      {screen.id === 'game' && (
        <GameScreen
          key={screen.career.id}
          initial={screen.career}
          settings={settings}
          onToggleMute={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
          onQuit={() => setScreen({ id: 'title' })}
          onFinish={finish}
        />
      )}
      {screen.id === 'results' && (
        <ResultsScreen
          key={screen.record.id}
          record={screen.record}
          isBest={screen.isBest}
          saveError={screen.saveError}
          replay={screen.replay}
          onAgain={() => go({ id: 'create' })}
          onRecords={() => go({ id: 'records' })}
          onHome={() => go({ id: 'title' })}
        />
      )}
      {screen.id === 'records' && (
        <RecordsScreen
          records={records}
          onBack={() => go({ id: 'title' })}
          onOpen={(r) => go({ id: 'results', record: r, isBest: false, saveError: false, replay: true })}
        />
      )}
      {screen.id === 'settings' && (
        <SettingsScreen
          settings={settings}
          onChange={setSettings}
          onBack={() => go({ id: 'title' })}
          onClearRecords={() => {
            clearRecords();
            setRecords(loadRecords());
          }}
        />
      )}
    </div>
  );
}
