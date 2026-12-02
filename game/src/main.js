// Fern Hollow — bootstrap and input. Builds the game state, wires the
// mouse and keyboard to the tools, runs the day cycle, and keeps the
// canvas repainting. Also applies a ?shot= scene when one is asked for.

import { VIEW_W, VIEW_H, START_COINS, START_SEEDS } from './config.js';
import { createCalendar, advanceDay, seasonName } from './calendar.js';
import { createGarden, growOvernight, morningDew } from './garden.js';
import { createPlayer, useTool, buySeed, sellHarvest, TOOLS } from './tools.js';
import { playSfx } from './sound.js';
import { draw, hitTest, bedRect } from './render.js';
import { applyShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = {
  garden: createGarden(),
  calendar: createCalendar(1),
  player: createPlayer(),
  message: 'Welcome to Fern Hollow. Pick the seed tool, then click a bed to plant.',
  now: 0,
  shot: 0,
  sfx: playSfx,
};
state.player.coins = START_COINS;
state.player.seeds = { ...START_SEEDS };
state.player.harvest = { fern: 0, chanterelle: 0, garlic: 0, hazelnut: 0 };

const shot = shotFromUrl();
if (shot) applyShot(state, shot);

function endDay() {
  const before = seasonName(state.calendar);
  growOvernight(state.garden);
  morningDew(state.garden, 6);
  advanceDay(state.calendar);
  const after = seasonName(state.calendar);
  playSfx('day');
  state.message =
    after !== before
      ? `A new season settles over the hollow: ${after}. (Day ${state.calendar.day})`
      : `Day ${state.calendar.day} dawns in ${after}. The shaded beds held their moisture overnight.`;
}

function moveGardenerToBed(index) {
  const r = bedRect(index);
  state.player.x = Math.max(70, Math.min(830, r.x + r.w / 2 - 30));
  state.player.face = 1;
}

canvas.addEventListener('click', (ev) => {
  const box = canvas.getBoundingClientRect();
  const x = ((ev.clientX - box.left) / box.width) * VIEW_W;
  const y = ((ev.clientY - box.top) / box.height) * VIEW_H;
  const hit = hitTest(state, x, y);
  if (hit.kind === 'bed') {
    moveGardenerToBed(hit.index);
    state.message = useTool(state, state.garden.beds[hit.index]);
  } else if (hit.kind === 'tool') {
    state.player.tool = hit.tool;
    state.message = `Tool in hand: ${TOOLS.find((t) => t.id === hit.tool).name}.`;
  } else if (hit.kind === 'selectCrop') {
    state.player.cropIndex = hit.index;
    state.player.tool = 'seed';
    state.message = 'Seed in hand — click an empty bed to plant it.';
  } else if (hit.kind === 'buy') {
    state.message = buySeed(state, hit.cropId);
  } else if (hit.kind === 'sell') {
    state.message = sellHarvest(state);
  } else if (hit.kind === 'endDay') {
    endDay();
  }
});

window.addEventListener('keydown', (ev) => {
  const tool = TOOLS.find((t) => t.key === ev.key);
  if (tool) {
    state.player.tool = tool.id;
    state.message = `Tool in hand: ${tool.name}.`;
  } else if (ev.key === 'e' || ev.key === 'E') {
    endDay();
  } else if (ev.key === 'q' || ev.key === 'Q') {
    state.player.cropIndex = (state.player.cropIndex + 1) % 4;
    state.player.tool = 'seed';
  }
});

function frame(now) {
  state.now = now;
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
