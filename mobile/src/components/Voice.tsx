import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Dialog } from '../lib/dialog';
import type { LocalVoice } from '../lib/data';
import { fonts, raised } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { MicIcon, PauseIcon, PlayIcon } from './Icons';

const MAX_SECONDS = 5 * 60;

function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Play / pause a voice note, with a thin progress line and the time. */
export function VoicePlayer({ url, seconds, onRemove }: { url: string; seconds?: number | null; onRemove?: () => void }) {
  const s = useStyles();
  const { colors } = useTheme();
  const player = useAudioPlayer(url, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const total = status.duration > 0 ? status.duration : seconds ?? 0;
  const progress = total > 0 ? Math.min(1, status.currentTime / total) : 0;

  useEffect(() => {
    if (status.didJustFinish) {
      player.pause();
      player.seekTo(0);
    }
  }, [status.didJustFinish, player]);

  async function toggle() {
    if (status.playing) {
      player.pause();
      return;
    }
    // Play through the speaker even when the phone's silent switch is on.
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
    player.play();
  }

  return (
    <View style={s.player}>
      <Pressable accessibilityRole="button" accessibilityLabel={status.playing ? 'Pause voice note' : 'Play voice note'} onPress={toggle} style={s.playBtn}>
        {status.playing ? <PauseIcon size={18} color={colors.onSage} /> : <View style={{ marginLeft: 2 }}><PlayIcon size={20} color={colors.onSage} /></View>}
      </Pressable>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={s.playerLabel}>Voice note</Text>
        <View style={s.track}>
          <View style={[s.fill, { width: `${progress * 100}%` }]} />
        </View>
      </View>
      <Text style={s.time}>{status.playing || status.currentTime > 0 ? clock(status.currentTime) : clock(total)}</Text>
      {onRemove ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Remove voice note" onPress={onRemove} hitSlop={10} style={s.remove}>
          <Text style={s.removeText}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Record a voice note for a moment. Shows the player once something is recorded. */
export function VoiceRecorder({
  value,
  existingUrl,
  existingSeconds,
  onChange,
  onRemoveExisting,
  canStart,
  plusTag,
}: {
  value: LocalVoice | null;
  existingUrl?: string | null;
  existingSeconds?: number | null;
  onChange: (voice: LocalVoice | null) => void;
  onRemoveExisting?: () => void;
  /** Checked before recording starts (EverNest Plus). Return false to stop. */
  canStart?: () => boolean;
  /** Show a small Plus label (voice notes are part of Plus). */
  plusTag?: boolean;
}) {
  const s = useStyles();
  const { colors } = useTheme();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 200);
  const [busy, setBusy] = useState(false);
  const seconds = state.durationMillis / 1000;

  async function start() {
    if (canStart && !canStart()) return;
    setBusy(true);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Dialog.alert('Microphone is off', 'To record a voice note, allow the microphone for this app in Settings.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e) {
      Dialog.alert('Couldn’t start recording', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    const length = recorder.currentTime || seconds;
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    if (recorder.uri && length >= 0.5) onChange({ uri: recorder.uri, seconds: length });
  }

  // Stop at the time limit so files stay small.
  useEffect(() => {
    if (state.isRecording && seconds >= MAX_SECONDS) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.isRecording, seconds]);

  if (state.isRecording) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Stop recording" onPress={stop} style={[s.recBox, s.recording]}>
        <View style={s.stopSquare} />
        <View style={{ flex: 1 }}>
          <Text style={[s.recTitle, { color: colors.onSage }]}>Recording… tap to stop</Text>
          <Text style={[s.recHint, { color: colors.onSage, opacity: 0.85 }]}>Up to 5 minutes</Text>
        </View>
        <Text style={[s.time, { color: colors.onSage }]}>{clock(seconds)}</Text>
      </Pressable>
    );
  }

  if (value) {
    return <VoicePlayer key={value.uri} url={value.uri} seconds={value.seconds} onRemove={() => onChange(null)} />;
  }

  if (existingUrl) {
    return <VoicePlayer url={existingUrl} seconds={existingSeconds} onRemove={onRemoveExisting} />;
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Record a voice note" disabled={busy} onPress={start} style={({ pressed }) => [s.recBox, pressed && { opacity: 0.8 }]}>
      <View style={s.micCircle}>
        <MicIcon size={20} color={colors.sageDark} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={s.recTitle}>Record a voice note</Text>
          {plusTag ? <View style={s.plusTag}><Text style={s.plusTagText}>Plus</Text></View> : null}
        </View>
        <Text style={[s.recHint, { color: colors.muted }]}>A first laugh, a babble, or the story in your own words</Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  recBox: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  recording: { backgroundColor: colors.sage, borderColor: colors.sage },
  micCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  mic: { fontSize: 20 },
  stopSquare: { width: 18, height: 18, borderRadius: 4, backgroundColor: colors.onSage, margin: 13 },
  recTitle: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  recHint: { ...fonts.body, fontSize: 12.5, marginTop: 1 },
  plusTag: { paddingHorizontal: 8, height: 20, borderRadius: 10, backgroundColor: colors.peach, justifyContent: 'center' },
  plusTagText: { ...fonts.bodyBold, fontSize: 11, color: colors.sageDark },
  player: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  playBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.sage, ...raised(colors.sage, mode), alignItems: 'center', justifyContent: 'center' },
  playIcon: { color: colors.onSage, fontSize: 16, marginLeft: 2 },
  playerLabel: { ...fonts.bodyBold, fontSize: 13, color: colors.ink },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.lineSoft, overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.sage },
  time: { ...fonts.bodySemi, fontSize: 13, color: colors.muted, minWidth: 34, textAlign: 'right' },
  remove: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paperWarm },
  removeText: { fontSize: 12, color: colors.muted },
}));
