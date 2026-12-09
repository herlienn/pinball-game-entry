// The screenshot scenes behind ?shot=cover|ramp|bonus|over. The cover plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (flip when the ball drops toward a flipper, launch again after a drain), so the frame is
// what a real game looks like and the same seed always gives the same frame. The other
// scenes seed a plausible mid-game state — a ball riding the Coral Ramp, a PEARL BANK bonus
// at x3, a finished game — and freeze it, so the renderer paints exactly that moment.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 22;

/** Flip a side when the ball is falling toward that flipper. */
function autopilot(state) {
  const ball = state.ball;
  const falling = ball.vy > 80 && ball.y > 470 && ball.y < 680;
  return {
    left: falling && ball.x > 430 && ball.x < 665,
    right: falling && ball.x > 595 && ball.x < 830,
    plunger: false,
    nudgeLeft: false,
    nudgeRight: false,
  };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score
 * to show. Any other name stages the title.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'ramp') {
    world.reset();
    state.score = 2450;
    state.multiplier = 2;
    state.ball.ramp = {
      path: state.table.ramp.path,
      t: 0.45,
      length: state.table.ramp.path.length - 1,
      exit: state.table.ramp.exit,
      kind: 'ramp',
      points: 500,
    };
    const point = state.table.ramp.path[Math.floor(0.45 * (state.table.ramp.path.length - 1))];
    state.ball.x = point.x;
    state.ball.y = point.y;
    state.table.bumpers[0].lit = true;
    state.table.rollovers[0].lit = true;
    state.serving = false;
    state.frozen = true;
    return { screen: SCREEN_PLAY, best: 2450 };
  }
  if (name === 'bonus') {
    world.reset();
    state.score = 12480;
    state.multiplier = 3;
    state.bonus = 4;
    for (const target of state.table.dropTargets) target.down = true;
    for (const lane of state.table.rollovers) lane.lit = true;
    state.ball.x = 700;
    state.ball.y = 500;
    state.ball.vx = -120;
    state.ball.vy = 220;
    state.serving = false;
    state.banner = 'PEARL BANK +1000';
    state.bannerUntil = 99999;
    state.frozen = true;
    return { screen: SCREEN_PLAY, best: 12480 };
  }
  if (name === 'over') {
    world.reset();
    state.score = 18350;
    state.ballsLeft = 0;
    state.ballNumber = 3;
    state.ballSave = 0;
    state.frozen = true;
    return { screen: SCREEN_OVER, best: 18350 };
  }
  if (name !== 'cover') {
    world.reset();
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, autopilot(state), true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.reset();
  let charge = 0;
  let launched = false;
  for (let i = 0; i < COVER_SECONDS / STEP; i += 1) {
    if (state.ballsLeft <= 0) {
      world.reset();
      charge = 0;
      launched = false;
    }
    let input = autopilot(state);
    if (state.serving) {
      if (!launched) {
        charge += STEP;
        input = { ...input, plunger: charge < 0.85 };
        if (charge >= 0.85) launched = true;
      } else {
        input = { ...input, plunger: false };
        launched = false;
        charge = 0;
      }
    }
    world.step(STEP, input, false);
  }
  return { screen: SCREEN_PLAY, best: state.score };
}
