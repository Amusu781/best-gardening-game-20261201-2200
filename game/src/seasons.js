// seasons.js — the four-season campaign calendar for Sunpatch Hollow.
// One campaign year is 28 days: 7 days per season, shown as a strip of
// 28 cells on screen so the player plans around the season that is coming.

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, sky: '#bfe8c9', accent: '#5da32e', tip: 'Cool soil. Radish, lettuce and peas thrive.' },
  { id: 'summer', name: 'Summer', days: 7, sky: '#ffe9a8', accent: '#e8960f', tip: 'Long hot days. Tomatoes, corn and moonberries pay best.' },
  { id: 'autumn', name: 'Autumn', days: 7, sky: '#f6c98f', accent: '#b85c1e', tip: 'Golden light. Pumpkins, squash and cabbage ripen.' },
  { id: 'winter', name: 'Winter', days: 7, sky: '#dfe9f5', accent: '#5b7fa6', tip: 'Frost on the beds. Only frost turnips love it here.' },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;

// Day numbers are 1-based. Returns { season, dayInSeason } for a day.
export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[index], dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

// How many days remain in the current season, counting today.
export function daysLeftInSeason(day) {
  const { dayInSeason } = seasonForDay(day);
  return DAYS_PER_SEASON - dayInSeason + 1;
}
