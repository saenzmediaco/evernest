/**
 * Finds songs with Apple's free public music search (no account or key needed).
 * Gives the name, artist, cover art, a 30-second sample and a link to the song in Apple Music.
 */
export type SongMatch = {
  id: string;
  title: string;
  artist: string;
  album: string;
  artwork_url: string | null;
  preview_url: string | null;
  link_url: string | null;
};

type AppleResult = {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
};

export async function searchSongs(term: string, signal?: AbortSignal): Promise<SongMatch[]> {
  const q = term.trim();
  if (q.length < 2) return [];
  const url = `https://itunes.apple.com/search?media=music&entity=song&limit=12&term=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Song search isn’t answering right now. You can still type the song in yourself.');
  const json = (await res.json()) as { results?: AppleResult[] };
  return (json.results ?? [])
    .filter((r) => r.trackName)
    .map((r) => ({
      id: String(r.trackId ?? `${r.trackName}-${r.artistName}`),
      title: r.trackName ?? '',
      artist: r.artistName ?? '',
      album: r.collectionName ?? '',
      // Ask for a sharper cover than the 100px thumbnail.
      artwork_url: r.artworkUrl100 ? r.artworkUrl100.replace('100x100bb', '600x600bb') : null,
      preview_url: r.previewUrl ?? null,
      link_url: r.trackViewUrl ?? null,
    }));
}
