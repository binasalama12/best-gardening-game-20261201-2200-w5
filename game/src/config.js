// Fern Hollow — static data: theme palette, crops, seasons.
// Everything the other modules need to agree on lives here so the
// numbers can be tuned in one place.

// Canvas is fixed by the competition brief: exactly the 1280x720
// screenshot window, so every HUD element is laid out to fit inside it.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Deep-shade hollow palette: fern greens, bark browns, mushroom cream,
// and a gold accent for the light that slips through the canopy.
export const PALETTE = {
  fernDark: '#1d3a24',
  fern: '#2e5d3a',
  fernLight: '#4c8a58',
  moss: '#6fae6a',
  barkDark: '#3a2a1c',
  bark: '#5b4230',
  barkLight: '#7d5f45',
  soilDark: '#2c2016',
  soil: '#453322',
  soilWet: '#241a10',
  cream: '#efe3c8',
  creamDim: '#cdbd97',
  gold: '#e8b64c',
  goldSoft: '#f2d488',
  skySpring: '#9db98a',
  skySummer: '#7fae62',
  skyAutumn: '#b08a4e',
  skyWinter: '#aebfc4',
  water: '#5f9ec4',
  panel: '#22301f',
  panelEdge: '#0f1a10',
};

// The hollow holds ten long beds: five along the contour, two rows deep.
// Index 0..4 is the upper row, 5..9 the lower row.
export const BED_COLS = 5;
export const BED_ROWS = 2;
export const BED_COUNT = BED_COLS * BED_ROWS;

// Four crops, each with its own price, pace and favourite season.
// growDays counts days of decent moisture needed to reach maturity;
// stages are always 0 (seed), 1 (sprout), 2 (growing), 3 (ripe).
export const CROPS = [
  {
    id: 'fern',
    name: 'Fern Shoot',
    short: 'Fern',
    seedCost: 4,
    sellPrice: 11,
    growDays: 3,
    bestSeason: 'Spring',
    tint: '#58b368',
    tintDark: '#2f7a3e',
  },
  {
    id: 'chanterelle',
    name: 'Chanterelle',
    short: 'Chant.',
    seedCost: 7,
    sellPrice: 20,
    growDays: 4,
    bestSeason: 'Autumn',
    tint: '#e8a33d',
    tintDark: '#b06f1e',
  },
  {
    id: 'garlic',
    name: 'Wild Garlic',
    short: 'Garlic',
    seedCost: 6,
    sellPrice: 18,
    growDays: 5,
    bestSeason: 'Winter',
    tint: '#cfe8b0',
    tintDark: '#7fae62',
  },
  {
    id: 'hazelnut',
    name: 'Hazelnut',
    short: 'Hazel',
    seedCost: 9,
    sellPrice: 26,
    growDays: 6,
    bestSeason: 'Summer',
    tint: '#a5713d',
    tintDark: '#6e4520',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Seasons rotate every seven days, Spring first.
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;

// Harvest bonus when a crop is picked in its favourite season.
export const SEASON_BONUS = 1.5;

// Economy starting point.
export const START_COINS = 30;
export const START_SEEDS = { fern: 3, chanterelle: 2, garlic: 2, hazelnut: 1 };
