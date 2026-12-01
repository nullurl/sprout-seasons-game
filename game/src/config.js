// Every tuning number, colour and layout rect in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. The garden is the hero on the left, the
// tools, inventories and season calendar live in the sidebar on the right.

export const FIELD = { width: 1280, height: 720 };

// Garden bed grid: 8 columns x 4 rows = 32 plots.
export const GARDEN = { x: 24, y: 108, cols: 8, rows: 4, plotW: 96, plotH: 108, gapX: 8, gapY: 10 };

// Sidebar: tools, seed and harvest inventories, season calendar.
export const SIDEBAR = { x: 884, y: 96, width: 372 };

// A season lasts 7 days; the game runs Spring, Summer, Autumn, Winter = 28 days.
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const START_COINS = 25;
export const GOAL_COINS = 150;

// Soil moisture: watering adds this much; each day-end drains MOISTURE_DECAY
// (more in Summer). A crop only grows on a day it ends with moisture above 0.
export const WATER_ADD = 60;
export const MOISTURE_DECAY = 30;
export const SUMMER_DECAY = 42;
// A planted crop left dry this many day-ends in a row withers and must be hoed clear.
export const DRY_WITHER_DAYS = 3;

// Five original crops. growDays = watered days to mature; season = the season
// whose bonus it earns (50% faster growth, double harvest). Mooncarrot is the
// hardy all-season crop and earns no bonus anywhere.
export const CROPS = [
  { id: 'sunberry', name: 'Sunberry', price: 3, sell: 6, growDays: 2, season: 'Spring', leaf: '#5da244', fruit: '#e85d75', flower: '#ffd166' },
  { id: 'mooncarrot', name: 'Mooncarrot', price: 2, sell: 5, growDays: 2, season: null, leaf: '#6faf4e', fruit: '#e8823a', flower: '#ffffff' },
  { id: 'embertomato', name: 'Embertomato', price: 4, sell: 9, growDays: 3, season: 'Summer', leaf: '#4d8f3a', fruit: '#d93a2b', flower: '#ffe066' },
  { id: 'cloudpumpkin', name: 'Cloudpumpkin', price: 5, sell: 12, growDays: 4, season: 'Autumn', leaf: '#5a9e46', fruit: '#e07b28', flower: '#ffb703' },
  { id: 'starflower', name: 'Starflower', price: 4, sell: 10, growDays: 3, season: 'Winter', leaf: '#5e8f5a', fruit: '#7fb069', flower: '#b388ff' },
];

export const SEASONS = [
  { name: 'Spring', color: '#7bc96f', dark: '#3e7a34', bonus: 'sunberry' },
  { name: 'Summer', color: '#f4c542', dark: '#8a6d1d', bonus: 'embertomato' },
  { name: 'Autumn', color: '#e07b28', dark: '#7a3f10', bonus: 'cloudpumpkin' },
  { name: 'Winter', color: '#7fb3d5', dark: '#2e5a78', bonus: 'starflower' },
];

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 budding, 4 mature.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Budding', 'Ready'];

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'Till soil / clear withered' },
  { id: 'water', name: 'Watering Can', key: '2', hint: 'Water a plot (+moisture)' },
  { id: 'harvest', name: 'Harvest Hand', key: '3', hint: 'Pick ripe crops' },
  { id: 'seeds', name: 'Seeds', key: '4', hint: 'Plant the chosen seed' },
];

export const PALETTE = {
  backdrop: '#20291f',
  skyTop: '#9fc98f',
  skyBottom: '#dcecc9',
  soilUntilled: '#8a6b4a',
  soilTilled: '#5d4128',
  soilWet: '#4a3220',
  soilEdge: '#3d2b18',
  grass: '#6fae5e',
  panel: '#f7f3e3',
  panelEdge: '#d8cfae',
  ink: '#2c2a1e',
  muted: '#6d6750',
  coin: '#f4c542',
  water: '#4aa8e0',
  danger: '#c0392b',
  accent: '#2e7d32',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-and-seasons.best';
