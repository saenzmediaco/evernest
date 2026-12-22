import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useVideoStill } from '../lib/videoStill';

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
  let fitted = null;
  if (still && box) {
    const scale = Math.min(box.width / still.width, box.height / still.height);
    const width = Math.round(still.width * scale);
    const height = Math.round(still.height * scale);
    fitted = { position: 'absolute' as const, width, height, left: Math.round((box.width - width) / 2), top: Math.round((box.height - height) / 2) };
  }
  return (
    <View style={StyleSheet.absoluteFill}>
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
        <VideoView
          player={player}
          style={fitted ?? StyleSheet.absoluteFill}
          contentFit={fitted ? 'cover' : 'contain'}
          nativeControls={controls}
          fullscreenOptions={{ enable: controls }}
        />
      </View>
    </View>
  );
}
