// The screenshot scenes behind ?shot=cover|ramp|bonus|over. The cover stages one frozen
// moment of real play — the ball just flipped off the left flipper, a bumper lit —
// painted through a close-up camera so the ball reads clearly at a glance; the game
// itself never zooms. The other scenes seed a plausible mid-game state and freeze it,
// so the renderer paints exactly that moment.
import { FLIPPER, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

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
  if (name === 'cover') {
    world.reset();
    state.score = 5400;
    state.multiplier = 2;
    state.ballNumber = 1;
    state.ballsLeft = 3;
    state.ballSave = 0;
    // Ball just flipped off the left flipper, rising toward the bumpers; the flipper
    // is still raised, one bumper is lit and flashing, one NEO lane is lit.
    state.ball.x = 575;
    state.ball.y = 560;
    state.ball.vx = -120;
    state.ball.vy = -300;
    state.table.flippers.left.angle = FLIPPER.activeAngle;
    state.table.bumpers[0].lit = true;
    state.table.bumpers[0].flash = 0.25;
    state.table.bumpers[2].lit = true;
    state.table.rollovers[0].lit = true;
    state.serving = false;
    state.frozen = true;
    // Close-up on the flipper action: the ball fills the frame instead of sitting
    // 22 px wide in a full-table shot. The window (x 359-941, y 341-669) sits
    // fully inside the field, so there is no empty band, both flippers fit whole
    // (the right one at rest reaches y 690 on screen), and the side strips are
    // only thin dark edges — no half-cut panel text. The full table, lit bumpers
    // and score are in the other three shots.
    return { screen: SCREEN_PLAY, best: 5400, camera: { x: 650, y: 505, scale: 2.2 } };
  }
  world.reset();
  for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, autopilot(state), true);
  return { screen: SCREEN_TITLE, best: 0 };
}
