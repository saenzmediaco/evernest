import { router } from 'expo-router';
import type { Milestone } from './data';

/**
 * Hands a list of moments to the full-screen viewer, where you swipe left and right between them.
 * Kept in memory (not the link) so long lists and photo links don't go into the address.
 */
let current: { moments: Milestone[]; start: number; title?: string } = { moments: [], start: 0 };

export function openViewer(moments: Milestone[], start: number, title?: string) {
  current = { moments, start: Math.max(0, Math.min(start, moments.length - 1)), title };
  router.push('/viewer');
}

export function viewerList() {
  return current;
}
