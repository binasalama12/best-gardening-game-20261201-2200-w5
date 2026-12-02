// Fern Hollow — the calendar: days tick forward, seasons turn every
// seven days, and the year wraps after Winter.

import { SEASONS, DAYS_PER_SEASON } from './config.js';

export function createCalendar(startDay = 1) {
  return { day: startDay }; // day 1 is the first day of Spring, year 1
}

export function seasonIndex(cal) {
  const within = (cal.day - 1) % (DAYS_PER_SEASON * SEASONS.length);
  return Math.floor(within / DAYS_PER_SEASON);
}

export function seasonName(cal) {
  return SEASONS[seasonIndex(cal)];
}

// 1-based day inside the current season (1..7).
export function dayInSeason(cal) {
  return ((cal.day - 1) % DAYS_PER_SEASON) + 1;
}

export function yearOf(cal) {
  return Math.floor((cal.day - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
}

export function advanceDay(cal) {
  cal.day += 1;
  return cal;
}

// Jump straight to a given absolute day; used by the screenshot scenes.
export function setDay(cal, day) {
  cal.day = Math.max(1, Math.floor(day));
  return cal;
}
