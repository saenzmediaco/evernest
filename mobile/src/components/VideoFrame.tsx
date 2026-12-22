import { useEvent } from 'expo';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useVideoStill } from '../lib/videoStill';
import { fonts } from '../theme';

/** A still picture from a video, filling its box. Shows nothing until the picture is ready. */
export function VideoStillImage({ videoKey, uri }: { videoKey: string | null | undefined; uri: string | null | undefined }) {
  const still = useVideoStill(videoKey, uri);
  if (!still) return null;
  return <Image source={{ uri: still.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />;
}

/**
 * A playing video that fills its box without cropping: the video keeps its own shape,
 * and any space left beside it is filled with a soft blur of the same video.
 */
export function VideoFrame({ videoKey, uri, controls = false, auto = false, bottom = 0 }: { videoKey: string; uri: string; controls?: boolean; auto?: boolean; /** Space at the bottom covered by something else. */ bottom?: number }) {
  const still = useVideoStill(videoKey, uri);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const player = useVideoPlayer(uri, (p) => {
    p.loop = auto;
    if (auto) p.play();
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  let fitted = null;
  if (still && box) {
    const scale = Math.min(box.width / still.width, box.height / still.height);
    const width = Math.round(still.width * scale);
    const height = Math.round(still.height * scale);
    fitted = { position: 'absolute' as const, width, height, left: Math.round((box.width - width) / 2), top: Math.round((box.height - height) / 2) };
  }
  return (
    <View collapsable={false} style={StyleSheet.absoluteFill}>
      {still ? (
        <>
          <Image source={{ uri: still.uri }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} accessibilityIgnoresInvertColors />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(17,24,36,0.25)' }]} />
        </>
      ) : null}
      <View
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom }}
        onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {/* The sharp picture shows until the video itself is ready. */}
        {still && fitted ? <Image source={{ uri: still.uri }} style={fitted} contentFit="cover" accessibilityIgnoresInvertColors /> : null}
        <VideoView
          player={player}
          style={fitted ?? StyleSheet.absoluteFill}
          contentFit={fitted ? 'cover' : 'contain'}
          nativeControls={controls}
          fullscreenOptions={{ enable: controls }}
        />
        {status === 'loading' || status === 'idle' ? (
          <View pointerEvents="none" style={s.over}>
            <View style={s.spinner} accessibilityLabel="Loading the video">
              <ActivityIndicator color="#FFFFFF" />
            </View>
          </View>
        ) : status === 'error' ? (
          <View style={s.over}>
            <View style={s.problem}>
              <Text style={s.problemText}>This video couldn’t load. Check your connection and try again.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  player
                    .replaceAsync(uri)
                    .then(() => auto && player.play())
                    .catch(() => {});
                }}
                style={s.again}
              >
                <Text style={s.againText}>Try again</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  over: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  spinner: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(17,24,36,0.55)', alignItems: 'center', justifyContent: 'center' },
  problem: { maxWidth: 280, padding: 18, gap: 12, borderRadius: 20, backgroundColor: 'rgba(17,24,36,0.82)', alignItems: 'center' },
  problemText: { ...fonts.body, fontSize: 15, lineHeight: 21, color: '#FFFFFF', textAlign: 'center' },
  again: { minHeight: 44, paddingHorizontal: 20, borderRadius: 22, backgroundColor: '#FFFFFF', justifyContent: 'center' },
  againText: { ...fonts.bodyBold, fontSize: 15, color: '#29364D' },
});
