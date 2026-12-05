/**
 * EverNest's privacy policy, shown in the app (Settings → Privacy policy) and on the website at /privacy.
 * Keep the website copy (src/app/privacy/page.tsx at the repo root) in step when this changes.
 */
export const PRIVACY_UPDATED = 'December 5, 2026';
/** Where people can reach us about their data. Set before publishing to the App Store. */
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '';

export const PRIVACY_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'The short version',
    body: [
      'EverNest keeps your family’s memories private. We never sell your information, show you ads, or track you across other apps. Only the people you invite can see your child’s nest, and you can delete your account and everything in it from Settings at any time.',
    ],
  },
  {
    title: 'What we keep',
    body: [
      'Your account: your email address, your password (stored scrambled, never readable), and the name you choose to show your family.',
      'Your nests: your child’s name and birthday, and everything you add: photos, videos, stories, places, the names of people in a moment, letters to the future, albums, hearts and notes.',
      'A small log of how often you use the AI features, so we can keep costs fair. It records counts, not your words.',
    ],
  },
  {
    title: 'Where it’s kept',
    body: [
      'Everything is stored with Supabase, our database and file host. Photos and videos are in private storage: they can only be opened by members of that nest, through links that expire.',
    ],
  },
  {
    title: 'The AI features',
    body: [
      'When you use “Help me write it”, Ask, or monthly recaps, the text of the relevant memories (titles, dates, stories and the names in them) is sent to Anthropic’s Claude to write the answer. Your photos and videos are never sent. Anthropic processes it only to answer that request and does not use it to train its models. If you don’t use these features, nothing is sent.',
    ],
  },
  {
    title: 'Who can see what',
    body: [
      'Only people you invite with a code can see a nest. Parents can add and edit; family members can see the moments shared with them and leave hearts and notes. Each moment can be shared with parents only, the whole family, or chosen people.',
      'We don’t share your information with anyone else, except where the law requires it.',
    ],
  },
  {
    title: 'Notifications',
    body: ['Reminders for letters to the future are scheduled on your phone. They aren’t sent through our servers.'],
  },
  {
    title: 'Deleting your account',
    body: [
      'Go to Settings → Delete account. Nests you started pass to their co-parent if there is one; otherwise the nest and every photo, video, story and letter in it are deleted for good. You’re removed from every nest you joined. Moments you added to someone else’s nest stay with that family.',
    ],
  },
  {
    title: 'Children',
    body: [
      'EverNest is made for parents and their families, not for children to use. Parents decide what is kept about their child and can change or delete it at any time.',
    ],
  },
  {
    title: 'Changes and questions',
    body: [
      'If this policy changes, we’ll update the date above and tell you in the app for any important change.',
    ],
  },
];
