export function createPilot() {
  return {
    nextAction() {
      return {
        buttons: ['enter'],
      };
    },
  };
}

export function advanceWithPilot(game) {
  return {
    snapshot: game.getState(),
  };
}
