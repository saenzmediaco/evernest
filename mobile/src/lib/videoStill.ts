import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { createVideoPlayer, type VideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/** A still picture from a video, with its shape (width and height after rotation). */
export type VideoStill = { uri: string; width: number; height: number };

const WAIT_MS = 20000;
const MAX_SIDE = 1080;

/** Finished and running work, by video. Failed ones are dropped so they can be tried again. */
const stills = new Map<string, Promise<VideoStill | null>>();
/** Finished pictures, so a card that comes back on screen shows its picture at once. */
const ready = new Map<string, VideoStill>();
/** One video at a time: each needs its own player, and phones only allow a few. */
let line: Promise<unknown> = Promise.resolve();

const folder = () => new Directory(Paths.cache, 'video-stills');
const safeName = (key: string) => key.replace(/[^a-zA-Z0-9-]/g, '_').slice(-120);

/** Pictures made earlier stay on the phone; the shape is kept in the file name. */
function saved(key: string): VideoStill | null {
  const dir = folder();
  if (!dir.exists) return null;
  const start = `${safeName(key)}@`;
  for (const f of dir.list()) {
    if (!(f instanceof File) || !f.name.startsWith(start)) continue;
    const size = /@(\d+)x(\d+)\.jpg$/.exec(f.name);
    if (size) return { uri: f.uri, width: Number(size[1]), height: Number(size[2]) };
  }
  return null;
}

function whenReady(player: VideoPlayer): Promise<void> {
  if (player.status === 'readyToPlay') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = (error?: Error) => {
      clearTimeout(timer);
      sub.remove();
      if (error) reject(error);
      else resolve();
    };
    const timer = setTimeout(() => done(new Error('The video took too long to load.')), WAIT_MS);
    const sub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') done();
      else if (status === 'error') done(new Error('The video could not be read.'));
    });
  });
}

async function make(key: string, uri: string): Promise<VideoStill | null> {
  const player = createVideoPlayer(uri);
  try {
    player.muted = true;
    await whenReady(player);
    // A moment in, because the very first frame is often dark or blurry.
    const [frame] = await player.generateThumbnailsAsync([Math.min(0.5, player.duration / 2)], { maxWidth: MAX_SIDE, maxHeight: MAX_SIDE });
    if (!frame) return null;
    const image = await ImageManipulator.manipulate(frame).renderAsync();
    const picture = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
    const dir = folder();
    dir.create({ intermediates: true, idempotent: true });
    const target = new File(dir, `${safeName(key)}@${picture.width}x${picture.height}.jpg`);
    await new File(picture.uri).move(target, { overwrite: true });
    return { uri: target.uri, width: picture.width, height: picture.height };
  } finally {
    player.release();
  }
}

function stillFor(key: string, uri: string): Promise<VideoStill | null> {
  const known = stills.get(key);
  if (known) return known;
  const work = line.then(() => saved(key) ?? make(key, uri)).catch(() => null);
  line = work;
  stills.set(key, work);
  work.then((still) => {
    if (still) ready.set(key, still);
    else stills.delete(key);
  });
  return work;
}

/**
 * The still picture for a video, or null while it's being made (or if it can't be).
 * `key` names the video for good (its storage path), because the links to it change.
 */
export function useVideoStill(key: string | null | undefined, uri: string | null | undefined): VideoStill | null {
  const [made, setMade] = useState<{ key: string; still: VideoStill } | null>(null);
  useEffect(() => {
    if (!key || !uri || Platform.OS === 'web' || ready.has(key)) return;
    let active = true;
    stillFor(key, uri).then((still) => active && still && setMade({ key, still }));
    return () => {
      active = false;
    };
  }, [key, uri]);
  if (!key) return null;
  return made?.key === key ? made.still : ready.get(key) ?? null;
}
