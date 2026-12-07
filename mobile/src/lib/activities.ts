import type { ArtName } from '../components/Illustration';
import { monthsBetween, todayISO } from './dates';

/**
 * Play ideas by age, paraphrased from the CDC's "Learn the Signs. Act Early." milestone pages
 * ("What you can do" and "More parenting tips and activities") and CDC positive parenting tips.
 * https://www.cdc.gov/act-early/milestones/index.html
 * Kept to everyday play; no medical, feeding or sleep advice.
 */
export type Activity = { art: ArtName; title: string; how: string };
export type AgeBand = { from: number; to: number; label: string; source: string; ideas: Activity[] };

export const ACTIVITY_SOURCE = 'Ideas from the CDC’s tips for each age.';

export const AGE_BANDS: AgeBand[] = [
  {
    from: 0, to: 3, label: 'Around 2 months', source: 'https://www.cdc.gov/act-early/milestones/2-months.html',
    ideas: [
      { art: 'ball', title: 'Tummy time', how: 'While they’re awake and you’re watching, lay them on their tummy with a toy at eye level.' },
      { art: 'chat', title: 'Baby talk back and forth', how: 'Copy their coos and sounds, then pause. See how long your “conversation” lasts.' },
      { art: 'mirror', title: 'Mirror time', how: 'Put a baby-safe mirror nearby so they can look at their own face.' },
      { art: 'music', title: 'Sing during care', how: 'Talk and sing while you dress, change or bathe them.' },
      { art: 'shapes', title: 'Look at bright pictures', how: 'Show colorful pictures or faces and talk about what you see.' },
      { art: 'rattle', title: 'Find the sound', how: 'Shake a rattle off to one side and see if they turn toward it.' },
    ],
  },
  {
    from: 3, to: 5, label: 'Around 4 months', source: 'https://www.cdc.gov/act-early/milestones/4-months.html',
    ideas: [
      { art: 'peekaboo', title: 'Peek-a-boo', how: 'Hide your face and pop out. Watch for smiles and giggles.' },
      { art: 'blocks', title: 'Floor play', how: 'Give them time on a blanket or play mat to reach, kick and move.' },
      { art: 'ball', title: 'Follow the toy', how: 'Slowly move a bright toy side to side and up and down for them to track.' },
      { art: 'heart', title: 'Gentle moves', how: 'Sing while you gently move their arms and legs.' },
      { art: 'rattle', title: 'Grab a rattle', how: 'Offer easy-to-hold toys like rattles or cloth books with bright pictures.' },
      { art: 'chat', title: 'Say their name', how: 'Use their name often so they start to know it.' },
    ],
  },
  {
    from: 5, to: 8, label: 'Around 6 months', source: 'https://www.cdc.gov/act-early/milestones/6-months.html',
    ideas: [
      { art: 'ball', title: 'Roll for it', how: 'During floor time, put a toy just out of reach to encourage rolling.' },
      { art: 'book', title: 'Read every day', how: 'Look at bright picture books, talk about them and answer their babbles.' },
      { art: 'tree', title: 'Name things on a walk', how: 'Point out cars, trees and animals as you go.' },
      { art: 'music', title: 'Silly sounds', how: 'Try whispers, claps and funny noises. Notice which ones they love.' },
      { art: 'blocks', title: 'Sitting practice', how: 'Hold them upright and give them something fun to look at while they balance.' },
      { art: 'ball', title: 'Drop and return', how: 'When they drop a toy, hand it back. They’re learning cause and effect.' },
    ],
  },
  {
    from: 8, to: 11, label: 'Around 9 months', source: 'https://www.cdc.gov/act-early/milestones/9-months.html',
    ideas: [
      { art: 'peekaboo', title: 'Peek-a-boo with a cloth', how: 'Drape a cloth over your head and let them pull it off.' },
      { art: 'peekaboo', title: 'Find the hidden toy', how: 'Hide a toy under a blanket and cheer when they find it.' },
      { art: 'bucket', title: 'Dump and fill', how: 'Dump blocks out of a container and fill it back up together.' },
      { art: 'ball', title: 'Come and get it', how: 'Set a toy just out of reach so they crawl or scoot to it.' },
      { art: 'heart', title: 'Wave bye-bye', how: 'Show “bye-bye” and simple baby signs, and see if they copy you.' },
      { art: 'blocks', title: 'Your turn, my turn', how: 'Pass a toy back and forth in a taking-turns game.' },
    ],
  },
  {
    from: 11, to: 14, label: 'Around 1 year', source: 'https://www.cdc.gov/act-early/milestones/1-year.html',
    ideas: [
      { art: 'drum', title: 'Pots and pans band', how: 'Hand over a pot and spoon or a small instrument and make some noise.' },
      { art: 'chat', title: 'Point and name', how: 'When they point, name the thing and cheer any try at saying it.' },
      { art: 'book', title: 'Lift-the-flap books', how: 'Read books with flaps or textures and describe the pictures.' },
      { art: 'box', title: 'Push a box', how: 'Let them push empty boxes or a push toy around to practice walking.' },
      { art: 'blocks', title: 'Blocks together', how: 'Play with blocks and other toys that keep their hands busy.' },
      { art: 'chat', title: 'Grow their words', how: 'If they say “truck”, answer “Yes, a big blue truck!”' },
    ],
  },
  {
    from: 14, to: 17, label: 'Around 15 months', source: 'https://www.cdc.gov/act-early/milestones/15-months.html',
    ideas: [
      { art: 'bubbles', title: 'Bubbles', how: 'Blow bubbles and talk about them as they pop them.' },
      { art: 'music', title: 'Songs with hand moves', how: 'Sing action songs and see if they copy the moves.' },
      { art: 'blocks', title: 'Stack and crash', how: 'Build a block tower for them to knock down.' },
      { art: 'peekaboo', title: 'Hide and seek', how: 'Hide close by and let them find you.' },
      { art: 'book', title: 'Family picture book', how: 'Make a little book of family, friends and pets and name everyone.' },
      { art: 'heart', title: 'Little helper', how: 'Let them fetch shoes or put socks in the basket.' },
    ],
  },
  {
    from: 17, to: 23, label: 'Around 18 months', source: 'https://www.cdc.gov/act-early/milestones/18-months.html',
    ideas: [
      { art: 'kitchen', title: 'Feed the teddy', how: 'Pretend to feed a stuffed animal with a spoon and take turns.' },
      { art: 'ball', title: 'Roll the ball', how: 'Roll a ball back and forth, or push toy cars together.' },
      { art: 'chat', title: 'Name body parts', how: 'Point to your nose, then theirs. Go through eyes, ears and toes.' },
      { art: 'hat', title: 'This or that?', how: 'Offer two choices, like which of two shirts to wear.' },
      { art: 'bubbles', title: 'Pop the bubbles', how: 'Blow bubbles and talk about what’s happening.' },
      { art: 'box', title: 'Push and pull toys', how: 'Give them a safe toy to push or pull around.' },
    ],
  },
  {
    from: 23, to: 29, label: 'Around 2 years', source: 'https://www.cdc.gov/act-early/milestones/2-years.html',
    ideas: [
      { art: 'crayons', title: 'Crayons or finger paint', how: 'Make simple art together and hang it up.' },
      { art: 'shapes', title: 'Simple puzzles', how: 'Do shape, color or animal puzzles and name each piece.' },
      { art: 'hat', title: 'Dress-up', how: 'Let them pretend with your hats, shoes and shirts.' },
      { art: 'bucket', title: 'Sand and water play', how: 'Use cups, spoons and funnels in the tub or a sandbox.' },
      { art: 'tree', title: 'Ready, set, go!', how: 'Play “ready, set, go” on the swing or at the park.' },
      { art: 'bucket', title: 'Tidy-up helper', how: 'Ask them to put toys or laundry in a basket, and praise the help.' },
    ],
  },
  {
    from: 29, to: 35, label: 'Around 2½ years', source: 'https://www.cdc.gov/act-early/milestones/30-months.html',
    ideas: [
      { art: 'box', title: 'Box car or house', how: 'Turn a big cardboard box into a car or house and decorate it together.' },
      { art: 'crayons', title: 'Chalk and drawing', how: 'Use crayons or sidewalk chalk. Draw lines and circles for them to copy.' },
      { art: 'shapes', title: 'Opposites', how: 'Talk about big and small, fast and slow, in and out.' },
      { art: 'tree', title: 'Follow the leader', how: 'Take turns leading with tiptoes, big steps and walking backward.' },
      { art: 'kitchen', title: 'Pretend cooking', how: 'Cook a pretend meal with safe kitchen things.' },
      { art: 'book', title: 'Library visit', how: 'Pick out books together and ask who, what and where questions.' },
    ],
  },
  {
    from: 35, to: 60, label: 'Around 3 years', source: 'https://www.cdc.gov/act-early/milestones/3-years.html',
    ideas: [
      { art: 'crayons', title: 'Art box', how: 'Keep paper and crayons handy and draw shapes together.' },
      { art: 'dough', title: 'Playdough', how: 'Squish, press and pinch playdough to build strong hands.' },
      { art: 'count', title: 'Count everything', how: 'Count stairs, toes and snacks together.' },
      { art: 'book', title: 'What happens next?', how: 'While reading, ask about the pictures and what might happen next.' },
      { art: 'tree', title: 'Outdoor adventure', how: 'Go to a park or trail and let them lead the play.' },
      { art: 'shapes', title: 'Matching game', how: 'Find things that are the same, like socks or cards.' },
    ],
  },
];

export function ageBandFor(birthDate: string, at = todayISO()): AgeBand | null {
  const months = monthsBetween(birthDate, at);
  if (months < 0) return null;
  return AGE_BANDS.find((b) => months >= b.from && months < b.to) ?? AGE_BANDS[AGE_BANDS.length - 1];
}

/** A few ideas for today. They change each day so Home stays fresh. */
export function todaysActivities(birthDate: string, count = 3, at = todayISO()): Activity[] {
  const band = ageBandFor(birthDate, at);
  if (!band) return [];
  const day = Math.floor(Date.parse(`${at}T00:00:00Z`) / 86400000);
  const start = (day * count) % band.ideas.length;
  return Array.from({ length: Math.min(count, band.ideas.length) }, (_, i) => band.ideas[(start + i) % band.ideas.length]);
}
