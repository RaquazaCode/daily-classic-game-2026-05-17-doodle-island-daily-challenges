export const WORLD = {
  width: 1280,
  height: 720,
};

export const FIXED_STEP_MS = 1000 / 60;

export function createGame() {
  return {
    getState() {
      return {
        mode: 'title',
        score: 0,
        stage: {
          index: 1,
          name: 'Sprint Shrine',
        },
      };
    },
  };
}

export function renderGameToText(snapshot) {
  return JSON.stringify({
    mode: snapshot.mode,
    stage: snapshot.stage,
    score: snapshot.score,
    coordinate_system: 'origin at top-left, +x right, +y down',
  });
}
