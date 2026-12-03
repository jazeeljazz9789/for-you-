export const DEFAULT_NAMES = {
  from: 'Your Forever',
  to: 'My Love',
};

export function getNames() {
  const params = new URLSearchParams(window.location.search);
  const from = (params.get('from') || DEFAULT_NAMES.from).trim() || DEFAULT_NAMES.from;
  const to = (params.get('to') || DEFAULT_NAMES.to).trim() || DEFAULT_NAMES.to;
  return { from, to };
}

/**
 * 12 curated memory exhibits arranged across West Wing, Central Atrium, and East Wing
 * of the 3D Museum (all photos from C:\Users\jazee\anazraf\images).
 */
export const EXHIBITS = [
  // --- WEST WING: Early Chapters ---
  {
    id: '1998',
    wing: 'West Wing · Early Chapters',
    file: '1776968929515.png',
    title: '1998 · Where It All Began',
    date: '1998',
    description: 'Two little hearts holding on before we even knew how much of life we would share.',
    aspect: 768 / 1364,
    scale: 1.05,
    pos: [-8.825, 2.02, -4.8],
    rotY: Math.PI / 2,
  },
  {
    id: 'little-garden',
    wing: 'West Wing · Early Chapters',
    file: 'IMG-20250521-WA0034.jpg.jpeg',
    title: 'Little Sunshine',
    date: 'Childhood',
    description: 'The sweetest smile among the orange blooms—already carrying so much warmth.',
    aspect: 961 / 1280,
    scale: 0.9,
    pos: [-8.825, 2.02, -9.2],
    rotY: Math.PI / 2,
  },
  {
    id: 'park-bench',
    wing: 'West Wing · Early Chapters',
    file: 'IMG_20191027_103134_240.jpg.jpeg',
    title: 'Quiet Afternoons',
    date: 'October 2019',
    description: 'Graceful, gentle, and effortlessly timeless on a sunny afternoon.',
    aspect: 480 / 640,
    scale: 0.88,
    pos: [-8.825, 2.02, -13.6],
    rotY: Math.PI / 2,
  },
  {
    id: 'crimson-saree',
    wing: 'West Wing · Early Chapters',
    file: 'Screenshot_2021-05-14-16-14-07-54_a63b0f8076346d26cbdc1b971a1da2a7.jpg.jpeg',
    title: 'Crimson & Gold',
    date: 'May 2021',
    description: 'A radiant moment frozen in crimson and gold.',
    aspect: 1080 / 1920,
    scale: 1.12,
    crop: { top: 0.1, bottom: 0.1 },
    pos: [-3.8, 2.02, -20.14],
    rotY: 0,
  },

  // --- CENTRAL ATRIUM & MONOLITH: Our Story ---
  {
    id: 'centerpiece-us',
    wing: 'Central Hall · Our Story',
    file: 'IMG_4510-01-01-01.jpeg',
    title: 'My Favorite Chapter',
    date: 'Us',
    description: 'Side by side under the trees—my favorite place in the entire world is right next to you.',
    aspect: 3024 / 4032,
    scale: 1.25,
    featured: true,
    pos: [0, 2.12, -11.375],
    rotY: 0,
  },
  {
    id: 'written-in-skies',
    wing: 'Central Hall · Our Story',
    file: 'file_0000000046d4720999b73bde09f38137.png',
    title: 'Written In The Skies',
    date: 'Always',
    description: 'Under every sky and through every storm, my heart always looks for yours.',
    aspect: 1122 / 1402,
    scale: 1.15,
    featured: true,
    pos: [0, 2.12, -12.625],
    rotY: Math.PI,
  },
  {
    id: 'dusk-silhouette',
    wing: 'Central Hall · Our Story',
    file: 'Snapchat-1011737034.jpg.jpeg',
    title: 'Always Together',
    date: 'Dusk',
    description: 'Even in quiet silhouette at sunset, I only ever see us.',
    aspect: 751 / 871,
    scale: 1.08,
    pos: [-4.3, 2.02, -5.26],
    rotY: 0,
  },
  {
    id: 'family-day',
    wing: 'Central Hall · Our Story',
    file: 'IMG_20250619_193201.jpg.jpeg',
    title: 'Joyful Milestones',
    date: 'June 2025',
    description: 'Warm smiles, cherished family, and days we will remember forever.',
    aspect: 2268 / 4032,
    scale: 1.12,
    pos: [4.3, 2.02, -5.26],
    rotY: 0,
  },

  // --- EAST WING: Moments & Grace ---
  {
    id: 'mirror-heart',
    wing: 'East Wing · Moments & Grace',
    file: 'Snapchat-1565926438.jpg.jpeg',
    title: 'Softest Glance',
    date: 'Everyday Magic',
    description: 'Every single glance of yours still makes my heart skip a beat.',
    aspect: 1080 / 1920,
    scale: 1.06,
    pos: [8.825, 2.02, -4.8],
    rotY: -Math.PI / 2,
  },
  {
    id: 'plum-grace',
    wing: 'East Wing · Moments & Grace',
    file: 'Snapchat-225725186.jpg.jpeg',
    title: 'Warmth & Grace',
    date: 'Golden Hour',
    description: 'In every color and every season, you carry light everywhere you go.',
    aspect: 1080 / 1440,
    scale: 0.94,
    pos: [8.825, 2.02, -9.2],
    rotY: -Math.PI / 2,
  },
  {
    id: 'midnight-elegance',
    wing: 'East Wing · Moments & Grace',
    file: 'Snapchat-526487211.jpg.jpeg',
    title: 'Starlit Black',
    date: 'Quiet Elegance',
    description: 'Simple, poised, and effortlessly unforgettable.',
    aspect: 720 / 960,
    scale: 0.88,
    pos: [8.825, 2.02, -13.6],
    rotY: -Math.PI / 2,
  },
  {
    id: 'arched-doors',
    wing: 'East Wing · Moments & Grace',
    file: 'Snapchat-1696791050.jpg.jpeg',
    title: 'Royal Grace',
    date: 'Celebration',
    description: 'Standing like poetry under the arches—the moment I knew you were my forever.',
    aspect: 1080 / 1440,
    scale: 1.04,
    pos: [3.8, 2.02, -20.14],
    rotY: 0,
  },
];

/**
 * Minimal white rectangular exhibition display pedestals with varied heights and dimensions.
 */
export const PEDESTALS = [
  {
    id: 'note-1',
    pos: [-6.0, 0, -7.2],
    size: [0.9, 0.92, 0.65],
    title: 'Hidden Note I · The Beginning',
    message: 'Every photo in this hall is a reason I thank God our paths crossed. Keep exploring—there is something waiting for you beyond the north arch.',
    symbol: '✦',
  },
  {
    id: 'note-2',
    pos: [6.0, 0, -7.2],
    size: [0.68, 1.14, 0.68],
    title: 'Hidden Note II · Little Things',
    message: 'It was never just the big milestones—it is your laugh, your kindness, and the calm I feel whenever you are near.',
    symbol: '♥',
  },
  {
    id: 'note-3',
    pos: [-3.3, 0, -14.8],
    size: [1.35, 0.56, 0.72],
    title: 'Hidden Note III · My Home',
    message: 'Home was never a place on a map. Every time I look at you, I realize home is wherever you are.',
    symbol: '✧',
  },
  {
    id: 'note-4',
    pos: [3.3, 0, -14.8],
    size: [0.76, 1.02, 0.58],
    title: 'Hidden Note IV · Forever Ahead',
    message: 'Head north through the gallery archway when you are ready—our next chapter is waiting for you there.',
    symbol: '❖',
  },
];
