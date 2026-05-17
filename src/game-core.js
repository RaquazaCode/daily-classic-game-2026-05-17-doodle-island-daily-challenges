export const WORLD = {
  width: 1280,
  height: 720,
};

export const FIXED_STEP_MS = 1000 / 60;
export const FESTIVAL_TIME_LIMIT_MS = 84000;

export const DAY_CARDS = [
  {
    id: 'clean-jumps',
    title: 'Clean Jump Card',
    description: 'Perfect-jump 3 hurdles in Sprint Shrine.',
  },
  {
    id: 'bullseye-lanterns',
    title: 'Lantern Bullseye Card',
    description: 'Land a bullseye in Archery Grove.',
  },
  {
    id: 'rapids-trim',
    title: 'Rapids Trim Card',
    description: 'Boost through 3 glowing river gates in Swim Rapids.',
  },
];

const TRACK_LANES = [256, 370, 484];
const RIVER_LANES = [250, 362, 474];
const RUNNER_X = 280;
const ARCHER_X = 254;
const BOAT_X = 248;
const STAGE_INTRO_MS = 1450;

const STAGE_DEFS = [
  {
    id: 'sprint-shrine',
    name: 'Sprint Shrine',
    type: 'sprint',
    accent: '#f28444',
    sky: ['#ffd79d', '#f7b267'],
    ground: ['#0f7a6c', '#0b5d54'],
    objective: 'Lane-swap for ribbons and jump each hurdle cleanly.',
    finishDistance: 2460,
    speed: 310,
    items: [
      { kind: 'ribbon', lane: 1, distance: 250 },
      { kind: 'hurdle', lane: 1, distance: 420 },
      { kind: 'ribbon', lane: 0, distance: 580 },
      { kind: 'hurdle', lane: 0, distance: 760 },
      { kind: 'ribbon', lane: 2, distance: 930 },
      { kind: 'hurdle', lane: 2, distance: 1110 },
      { kind: 'ribbon', lane: 1, distance: 1280 },
      { kind: 'hurdle', lane: 1, distance: 1470 },
      { kind: 'ribbon', lane: 0, distance: 1650 },
      { kind: 'hurdle', lane: 0, distance: 1840 },
      { kind: 'ribbon', lane: 2, distance: 2010 },
      { kind: 'hurdle', lane: 2, distance: 2200 },
    ],
  },
  {
    id: 'archery-grove',
    name: 'Archery Grove',
    type: 'archery',
    accent: '#6c9dff',
    sky: ['#d8f0ff', '#97c4ff'],
    ground: ['#426a54', '#274639'],
    objective: 'Track moving lanterns and fire when the reticle settles.',
    targets: [
      { x: 918, baseY: 274, amplitude: 94, periodMs: 2200, phaseMs: 120, radius: 40 },
      { x: 980, baseY: 430, amplitude: 88, periodMs: 2040, phaseMs: 430, radius: 38 },
      { x: 1046, baseY: 320, amplitude: 116, periodMs: 2380, phaseMs: 610, radius: 42 },
      { x: 1118, baseY: 456, amplitude: 92, periodMs: 2150, phaseMs: 920, radius: 40 },
      { x: 1188, baseY: 286, amplitude: 104, periodMs: 2460, phaseMs: 1220, radius: 42 },
      { x: 1246, baseY: 388, amplitude: 78, periodMs: 1880, phaseMs: 1460, radius: 36 },
    ],
  },
  {
    id: 'swim-rapids',
    name: 'Swim Rapids',
    type: 'swim',
    accent: '#00c7c0',
    sky: ['#dbfff8', '#78e7da'],
    ground: ['#1f7fa1', '#145168'],
    objective: 'Ride the current, line up with gates, and dash through glows.',
    finishDistance: 2240,
    speed: 256,
    gates: [
      { lane: 1, distance: 270, glow: false },
      { lane: 2, distance: 520, glow: true },
      { lane: 0, distance: 800, glow: false },
      { lane: 1, distance: 1080, glow: true },
      { lane: 2, distance: 1360, glow: true },
      { lane: 0, distance: 1640, glow: false },
      { lane: 1, distance: 1920, glow: true },
      { lane: 2, distance: 2140, glow: false },
    ],
    rocks: [
      { lane: 0, distance: 410 },
      { lane: 1, distance: 690 },
      { lane: 2, distance: 950 },
      { lane: 0, distance: 1240 },
      { lane: 1, distance: 1490 },
      { lane: 2, distance: 1780 },
    ],
  },
];

const INPUT_KEYS = ['up', 'down', 'left', 'right', 'space'];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, amount) {
  return a + (b - a) * amount;
}

function normalizeInput(value = {}) {
  return {
    up: Boolean(value.up),
    down: Boolean(value.down),
    left: Boolean(value.left),
    right: Boolean(value.right),
    space: Boolean(value.space),
  };
}

function createStageState(stageIndex) {
  const def = STAGE_DEFS[stageIndex];
  const common = {
    ...def,
    elapsedMs: 0,
    introMs: STAGE_INTRO_MS,
    scoreGained: 0,
  };

  if (def.type === 'sprint') {
    return {
      ...common,
      laneIndex: 1,
      laneCooldownMs: 0,
      jumpMs: 0,
      progress: 0,
      ribbons: 0,
      hurdlesCleared: 0,
      perfectJumps: 0,
      hits: 0,
      items: def.items.map((item, index) => ({ ...item, id: `sprint-${index}`, resolved: false })),
    };
  }

  if (def.type === 'archery') {
    return {
      ...common,
      aimY: WORLD.height * 0.5,
      arrow: null,
      shotCooldownMs: 0,
      shots: 0,
      hits: 0,
      bullseyes: 0,
      targetIndex: 0,
      targets: def.targets.map((target, index) => ({ ...target, id: `archery-${index}`, hit: false })),
    };
  }

  return {
    ...common,
    laneIndex: 1,
    laneCooldownMs: 0,
    dashMs: 0,
    dashCooldownMs: 0,
    progress: 0,
    gatesPassed: 0,
    dashPerfects: 0,
    rockSkims: 0,
    misses: 0,
    gates: def.gates.map((gate, index) => ({ ...gate, id: `gate-${index}`, resolved: false })),
    rocks: def.rocks.map((rock, index) => ({ ...rock, id: `rock-${index}`, resolved: false })),
  };
}

function createInitialState(seed = 20260517) {
  return {
    seed,
    displayMs: 0,
    elapsedMs: 0,
    mode: 'title',
    stageIndex: 0,
    totalStages: STAGE_DEFS.length,
    currentStage: createStageState(0),
    score: 0,
    combo: 0,
    bestCombo: 0,
    finalBonus: 0,
    finishedAtMs: null,
    pointer: {
      x: WORLD.width * 0.5,
      y: WORLD.height * 0.5,
      down: false,
    },
    input: normalizeInput(),
    prevInput: normalizeInput(),
    stageResults: [],
    eventLog: [
      { atMs: 0, text: 'Festival ready. Press Enter to begin.' },
    ],
    stats: {
      sprintRibbons: 0,
      sprintPerfects: 0,
      sprintHits: 0,
      archeryHits: 0,
      archeryBullseyes: 0,
      archeryShots: 0,
      swimGates: 0,
      swimDashPerfects: 0,
      swimRockSkims: 0,
      swimMisses: 0,
    },
  };
}

function pushEvent(state, text) {
  state.eventLog.push({
    atMs: state.elapsedMs,
    text,
  });
  if (state.eventLog.length > 8) {
    state.eventLog.shift();
  }
}

function currentTimeLeftMs(state) {
  return Math.max(0, FESTIVAL_TIME_LIMIT_MS - state.elapsedMs);
}

function justPressed(state, key) {
  return state.input[key] && !state.prevInput[key];
}

function bumpCombo(state, basePoints, stage, text) {
  const comboBonus = Math.min(state.combo * 12, 84);
  const total = basePoints + comboBonus;
  state.score += total;
  stage.scoreGained += total;
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  pushEvent(state, `${text} +${total}`);
}

function awardFlat(state, stage, points, text) {
  state.score += points;
  stage.scoreGained += points;
  pushEvent(state, `${text} +${points}`);
}

function applyPenalty(state, stage, penalty, text) {
  state.score = Math.max(0, state.score - penalty);
  stage.scoreGained -= penalty;
  state.combo = 0;
  pushEvent(state, `${text} -${penalty}`);
}

function sprintRunnerY(stage) {
  const base = TRACK_LANES[stage.laneIndex];
  if (stage.jumpMs <= 0) {
    return base;
  }
  const ratio = 1 - stage.jumpMs / 520;
  return base - Math.sin(Math.PI * ratio) * 118;
}

function archeryTargetY(target, elapsedMs) {
  return target.baseY + Math.sin((elapsedMs + target.phaseMs) / target.periodMs * Math.PI * 2) * target.amplitude;
}

function updateSprintStage(state, stage, dtMs) {
  stage.elapsedMs += dtMs;
  stage.introMs = Math.max(0, stage.introMs - dtMs);
  stage.progress += stage.speed * (dtMs / 1000);
  stage.laneCooldownMs = Math.max(0, stage.laneCooldownMs - dtMs);
  stage.jumpMs = Math.max(0, stage.jumpMs - dtMs);

  if (stage.laneCooldownMs <= 0) {
    if (state.input.up) {
      stage.laneIndex = Math.max(0, stage.laneIndex - 1);
      stage.laneCooldownMs = 110;
    } else if (state.input.down) {
      stage.laneIndex = Math.min(TRACK_LANES.length - 1, stage.laneIndex + 1);
      stage.laneCooldownMs = 110;
    }
  }

  if (justPressed(state, 'space') && stage.jumpMs <= 0) {
    stage.jumpMs = 520;
  }

  for (const item of stage.items) {
    if (item.resolved) {
      continue;
    }

    const delta = item.distance - stage.progress;
    const sameLane = item.lane === stage.laneIndex;

    if (item.kind === 'ribbon') {
      if (sameLane && Math.abs(delta) <= 34) {
        item.resolved = true;
        stage.ribbons += 1;
        state.stats.sprintRibbons += 1;
        bumpCombo(state, 92, stage, 'Ribbon snatched');
      } else if (delta < -26) {
        item.resolved = true;
      }
      continue;
    }

    if (sameLane && Math.abs(delta) <= 26) {
      if (stage.jumpMs > 110 && stage.jumpMs < 410) {
        item.resolved = true;
        stage.hurdlesCleared += 1;
        const perfect = Math.abs(delta) <= 22;
        if (perfect) {
          stage.perfectJumps += 1;
          state.stats.sprintPerfects += 1;
        }
        bumpCombo(state, perfect ? 164 : 118, stage, perfect ? 'Perfect hurdle' : 'Clean hurdle');
      } else if (delta < -4) {
        item.resolved = true;
        stage.hits += 1;
        state.stats.sprintHits += 1;
        applyPenalty(state, stage, 68, 'Hurdle clipped');
      }
    } else if (delta < -26) {
      item.resolved = true;
    }
  }

  if (stage.progress >= stage.finishDistance) {
    const finishBonus = 260 + stage.ribbons * 16 + stage.perfectJumps * 30 - stage.hits * 22;
    awardFlat(state, stage, finishBonus, 'Sprint finish bonus');
    finishStage(state);
  }
}

function updateArcheryStage(state, stage, dtMs) {
  stage.elapsedMs += dtMs;
  stage.introMs = Math.max(0, stage.introMs - dtMs);
  stage.shotCooldownMs = Math.max(0, stage.shotCooldownMs - dtMs);

  const aimSpeed = 378 * (dtMs / 1000);
  if (state.input.up) {
    stage.aimY -= aimSpeed;
  }
  if (state.input.down) {
    stage.aimY += aimSpeed;
  }
  stage.aimY = clamp(stage.aimY, 172, 548);

  const activeTarget = stage.targets[stage.targetIndex];
  if (justPressed(state, 'space') && stage.shotCooldownMs <= 0 && !stage.arrow && activeTarget) {
    stage.arrow = {
      x: ARCHER_X + 34,
      y: stage.aimY,
      vx: 950,
    };
    stage.shotCooldownMs = 260;
    stage.shots += 1;
    state.stats.archeryShots += 1;
    pushEvent(state, 'Arrow released');
  }

  if (stage.arrow) {
    const wind = Math.sin((stage.elapsedMs + state.seed) / 520) * 18;
    stage.arrow.x += stage.arrow.vx * (dtMs / 1000);
    stage.arrow.y += wind * (dtMs / 1000);

    if (activeTarget) {
      const targetY = archeryTargetY(activeTarget, stage.elapsedMs);
      if (stage.arrow.x >= activeTarget.x - 8) {
        const error = Math.abs(stage.arrow.y - targetY);
        if (error <= activeTarget.radius) {
          const bullseye = error <= 16;
          const points = bullseye ? 188 : error <= 26 ? 148 : 112;
          stage.hits += 1;
          stage.targetIndex += 1;
          activeTarget.hit = true;
          state.stats.archeryHits += 1;
          if (bullseye) {
            stage.bullseyes += 1;
            state.stats.archeryBullseyes += 1;
          }
          bumpCombo(state, points, stage, bullseye ? 'Bullseye lantern' : 'Lantern tagged');
          stage.arrow = null;
        } else if (stage.arrow.x > activeTarget.x + 28) {
          applyPenalty(state, stage, 24, 'Arrow drifted wide');
          stage.arrow = null;
        }
      }
    }

    if (stage.arrow && (stage.arrow.x > WORLD.width + 60 || stage.arrow.y < 120 || stage.arrow.y > WORLD.height - 120)) {
      applyPenalty(state, stage, 18, 'Arrow lost to the grove');
      stage.arrow = null;
    }
  }

  if (stage.targetIndex >= stage.targets.length) {
    const efficiency = Math.max(0, stage.targets.length + 3 - stage.shots);
    const finishBonus = 320 + stage.bullseyes * 34 + efficiency * 24;
    awardFlat(state, stage, finishBonus, 'Archery finish bonus');
    finishStage(state);
  }
}

function updateSwimStage(state, stage, dtMs) {
  stage.elapsedMs += dtMs;
  stage.introMs = Math.max(0, stage.introMs - dtMs);
  stage.laneCooldownMs = Math.max(0, stage.laneCooldownMs - dtMs);
  stage.dashMs = Math.max(0, stage.dashMs - dtMs);
  stage.dashCooldownMs = Math.max(0, stage.dashCooldownMs - dtMs);

  if (stage.laneCooldownMs <= 0) {
    if (state.input.up) {
      stage.laneIndex = Math.max(0, stage.laneIndex - 1);
      stage.laneCooldownMs = 82;
    } else if (state.input.down) {
      stage.laneIndex = Math.min(RIVER_LANES.length - 1, stage.laneIndex + 1);
      stage.laneCooldownMs = 82;
    }
  }

  if (justPressed(state, 'space') && stage.dashCooldownMs <= 0) {
    stage.dashMs = 520;
    stage.dashCooldownMs = 1280;
    pushEvent(state, 'Festival dash engaged');
  }

  const speed = stage.speed + (stage.dashMs > 0 ? 168 : 0);
  stage.progress += speed * (dtMs / 1000);

  for (const gate of stage.gates) {
    if (gate.resolved) {
      continue;
    }
    const delta = gate.distance - stage.progress;
    const sameLane = gate.lane === stage.laneIndex;

    if (sameLane && Math.abs(delta) <= 36) {
      gate.resolved = true;
      stage.gatesPassed += 1;
      state.stats.swimGates += 1;
      const perfect = gate.glow && stage.dashMs > 0;
      if (perfect) {
        stage.dashPerfects += 1;
        state.stats.swimDashPerfects += 1;
      }
      bumpCombo(state, perfect ? 178 : gate.glow ? 132 : 96, stage, perfect ? 'Glowing gate dashed' : 'Gate cleared');
    } else if (delta < -40) {
      gate.resolved = true;
      stage.misses += 1;
      state.stats.swimMisses += 1;
      applyPenalty(state, stage, 44, 'Gate missed');
    }
  }

  for (const rock of stage.rocks) {
    if (rock.resolved) {
      continue;
    }
    const delta = rock.distance - stage.progress;
    if (Math.abs(delta) <= 14 && rock.lane === stage.laneIndex) {
      rock.resolved = true;
      if (stage.dashMs > 0) {
        stage.rockSkims += 1;
        state.stats.swimRockSkims += 1;
        bumpCombo(state, 74, stage, 'Rock skimmed clean');
      } else {
        stage.misses += 1;
        state.stats.swimMisses += 1;
        applyPenalty(state, stage, 58, 'Rapid rock bump');
      }
    } else if (delta < -28) {
      rock.resolved = true;
    }
  }

  if (stage.progress >= stage.finishDistance) {
    const finishBonus = 300 + stage.gatesPassed * 18 + stage.dashPerfects * 28 + stage.rockSkims * 16 - stage.misses * 14;
    awardFlat(state, stage, finishBonus, 'Rapids finish bonus');
    finishStage(state);
  }
}

function buildStageResult(stage) {
  if (stage.type === 'sprint') {
    return {
      id: stage.id,
      name: stage.name,
      score: stage.scoreGained,
      detail: `${stage.ribbons} ribbons, ${stage.perfectJumps} perfect jumps, ${stage.hits} hits`,
    };
  }

  if (stage.type === 'archery') {
    return {
      id: stage.id,
      name: stage.name,
      score: stage.scoreGained,
      detail: `${stage.hits}/${stage.targets.length} hits, ${stage.bullseyes} bullseyes, ${stage.shots} shots`,
    };
  }

  return {
    id: stage.id,
    name: stage.name,
    score: stage.scoreGained,
    detail: `${stage.gatesPassed} gates, ${stage.dashPerfects} glowing dashes, ${stage.misses} misses`,
  };
}

function getCardStatuses(state) {
  return DAY_CARDS.map((card) => {
    if (card.id === 'clean-jumps') {
      return { ...card, completed: state.stats.sprintPerfects >= 3 && state.stats.sprintHits === 0 };
    }
    if (card.id === 'bullseye-lanterns') {
      return { ...card, completed: state.stats.archeryBullseyes >= 1 };
    }
    return { ...card, completed: state.stats.swimDashPerfects >= 3 };
  });
}

function finishRun(state) {
  const cards = getCardStatuses(state);
  const cardsCompleted = cards.filter((card) => card.completed).length;
  const timeBonus = Math.floor(currentTimeLeftMs(state) / 1000) * 22;
  const comboBonus = state.bestCombo * 18;
  const cardBonus = cardsCompleted * 180;
  state.finalBonus = timeBonus + comboBonus + cardBonus;
  state.score += state.finalBonus;
  state.mode = 'finished';
  state.finishedAtMs = state.elapsedMs;
  pushEvent(state, `Festival complete +${state.finalBonus}`);
}

function finishStage(state) {
  const result = buildStageResult(state.currentStage);
  state.stageResults.push(result);

  if (state.stageIndex === STAGE_DEFS.length - 1) {
    finishRun(state);
    return;
  }

  state.stageIndex += 1;
  state.currentStage = createStageState(state.stageIndex);
  pushEvent(state, `${state.currentStage.name} begins`);
}

function updateRunningState(state, dtMs) {
  state.elapsedMs += dtMs;
  state.displayMs += dtMs;

  if (currentTimeLeftMs(state) <= 0) {
    state.mode = 'failed';
    state.combo = 0;
    pushEvent(state, 'Festival clock expired');
    return;
  }

  const stage = state.currentStage;
  if (stage.type === 'sprint') {
    updateSprintStage(state, stage, dtMs);
  } else if (stage.type === 'archery') {
    updateArcheryStage(state, stage, dtMs);
  } else {
    updateSwimStage(state, stage, dtMs);
  }
}

function sprintVisibleItems(stage) {
  return stage.items
    .filter((item) => !item.resolved && item.distance - stage.progress > -80)
    .slice(0, 6)
    .map((item) => ({
      id: item.id,
      kind: item.kind,
      lane: item.lane,
      x: RUNNER_X + (item.distance - stage.progress),
      y: TRACK_LANES[item.lane],
      distanceRemaining: Math.round(item.distance - stage.progress),
    }));
}

function archeryVisibleActors(stage) {
  const activeTarget = stage.targets[stage.targetIndex];
  return {
    target: activeTarget
      ? {
          id: activeTarget.id,
          x: activeTarget.x,
          y: archeryTargetY(activeTarget, stage.elapsedMs),
          radius: activeTarget.radius,
          index: stage.targetIndex + 1,
        }
      : null,
    arrow: stage.arrow ? { ...stage.arrow } : null,
  };
}

function swimVisibleActors(stage) {
  const gates = stage.gates
    .filter((gate) => !gate.resolved && gate.distance - stage.progress > -80)
    .slice(0, 5)
    .map((gate) => ({
      id: gate.id,
      lane: gate.lane,
      glow: gate.glow,
      x: BOAT_X + (gate.distance - stage.progress),
      y: RIVER_LANES[gate.lane],
      distanceRemaining: Math.round(gate.distance - stage.progress),
    }));

  const rocks = stage.rocks
    .filter((rock) => !rock.resolved && rock.distance - stage.progress > -80)
    .slice(0, 4)
    .map((rock) => ({
      id: rock.id,
      lane: rock.lane,
      x: BOAT_X + (rock.distance - stage.progress),
      y: RIVER_LANES[rock.lane],
      distanceRemaining: Math.round(rock.distance - stage.progress),
    }));

  return { gates, rocks };
}

function buildSnapshot(state) {
  const stage = state.currentStage;
  const cards = getCardStatuses(state);
  const base = {
    mode: state.mode,
    elapsedMs: Math.round(state.elapsedMs),
    timeLeftMs: Math.round(currentTimeLeftMs(state)),
    score: Math.round(state.score),
    combo: state.combo,
    bestCombo: state.bestCombo,
    finalBonus: state.finalBonus,
    pointer: { ...state.pointer },
    cards,
    stageResults: state.stageResults.map((entry) => ({ ...entry })),
    eventLog: state.eventLog.map((entry) => ({ ...entry })),
    stage: {
      index: state.stageIndex + 1,
      total: STAGE_DEFS.length,
      id: stage.id,
      name: stage.name,
      type: stage.type,
      objective: stage.objective,
      accent: stage.accent,
      introMs: Math.round(stage.introMs),
      elapsedMs: Math.round(stage.elapsedMs),
    },
  };

  if (stage.type === 'sprint') {
    return {
      ...base,
      player: {
        x: RUNNER_X,
        y: sprintRunnerY(stage),
        lane: stage.laneIndex,
        jumpActive: stage.jumpMs > 0,
        jumpMs: Math.round(stage.jumpMs),
      },
      stage: {
        ...base.stage,
        progress: Math.round(stage.progress),
        progressMax: stage.finishDistance,
        ribbons: stage.ribbons,
        perfectJumps: stage.perfectJumps,
        hits: stage.hits,
        visibleItems: sprintVisibleItems(stage),
      },
    };
  }

  if (stage.type === 'archery') {
    return {
      ...base,
      player: {
        x: ARCHER_X,
        y: stage.aimY,
        lane: null,
        jumpActive: false,
      },
      stage: {
        ...base.stage,
        shots: stage.shots,
        hits: stage.hits,
        bullseyes: stage.bullseyes,
        targetsTotal: stage.targets.length,
        ...archeryVisibleActors(stage),
      },
    };
  }

  return {
    ...base,
    player: {
      x: BOAT_X,
      y: RIVER_LANES[stage.laneIndex],
      lane: stage.laneIndex,
      dashActive: stage.dashMs > 0,
      dashMs: Math.round(stage.dashMs),
    },
    stage: {
      ...base.stage,
      progress: Math.round(stage.progress),
      progressMax: stage.finishDistance,
      gatesPassed: stage.gatesPassed,
      dashPerfects: stage.dashPerfects,
      misses: stage.misses,
      ...swimVisibleActors(stage),
    },
  };
}

export function renderGameToText(snapshot) {
  const payload = {
    coordinate_system: 'origin at top-left, +x to the right, +y downward',
    mode: snapshot.mode,
    score: snapshot.score,
    combo: snapshot.combo,
    time_left_ms: snapshot.timeLeftMs,
    stage: {
      index: snapshot.stage.index,
      total: snapshot.stage.total,
      id: snapshot.stage.id,
      name: snapshot.stage.name,
      type: snapshot.stage.type,
      objective: snapshot.stage.objective,
    },
    player: snapshot.player,
    cards: snapshot.cards.map((card) => ({
      id: card.id,
      completed: card.completed,
    })),
  };

  if (snapshot.stage.type === 'sprint') {
    payload.stage.progress = snapshot.stage.progress;
    payload.stage.progress_max = snapshot.stage.progressMax;
    payload.stage.visible_items = snapshot.stage.visibleItems;
  } else if (snapshot.stage.type === 'archery') {
    payload.stage.target = snapshot.stage.target;
    payload.stage.arrow = snapshot.stage.arrow;
    payload.stage.shots = snapshot.stage.shots;
    payload.stage.hits = snapshot.stage.hits;
    payload.stage.bullseyes = snapshot.stage.bullseyes;
  } else {
    payload.stage.progress = snapshot.stage.progress;
    payload.stage.progress_max = snapshot.stage.progressMax;
    payload.stage.gates = snapshot.stage.gates;
    payload.stage.rocks = snapshot.stage.rocks;
  }

  return JSON.stringify(payload);
}

export function createGame({ seed = 20260517 } = {}) {
  let state = createInitialState(seed);

  function setInputState(nextInput = {}) {
    state.input = normalizeInput(nextInput);
  }

  function setButton(name, down) {
    if (!INPUT_KEYS.includes(name)) {
      return;
    }
    state.input = {
      ...state.input,
      [name]: Boolean(down),
    };
  }

  function setAutomationPointer(x, y, down = state.pointer.down) {
    state.pointer = {
      x: clamp(x, 0, WORLD.width),
      y: clamp(y, 0, WORLD.height),
      down: Boolean(down),
    };
  }

  function resetToTitle() {
    state = createInitialState(seed);
    return buildSnapshot(state);
  }

  function start() {
    if (state.mode === 'running') {
      return buildSnapshot(state);
    }
    if (state.mode === 'finished' || state.mode === 'failed') {
      state = createInitialState(seed);
    }
    state.mode = 'running';
    pushEvent(state, `${state.currentStage.name} begins`);
    return buildSnapshot(state);
  }

  function togglePause() {
    if (state.mode === 'running') {
      state.mode = 'paused';
      pushEvent(state, 'Festival paused');
    } else if (state.mode === 'paused') {
      state.mode = 'running';
      pushEvent(state, 'Festival resumed');
    }
    return buildSnapshot(state);
  }

  function advance(ms) {
    let remaining = Math.max(0, ms);
    if (remaining === 0) {
      return buildSnapshot(state);
    }

    while (remaining > 0) {
      const dt = Math.min(remaining, FIXED_STEP_MS);
      if (state.mode === 'running') {
        updateRunningState(state, dt);
      } else {
        state.displayMs += dt;
      }
      state.prevInput = { ...state.input };
      remaining -= dt;
    }

    return buildSnapshot(state);
  }

  function getState() {
    return buildSnapshot(state);
  }

  return {
    advance,
    getState,
    resetToTitle,
    setAutomationPointer,
    setButton,
    setInputState,
    start,
    togglePause,
  };
}

export { STAGE_DEFS, TRACK_LANES, RIVER_LANES, RUNNER_X, ARCHER_X, BOAT_X, sprintRunnerY, archeryTargetY };
