function inputFromButtons(buttons = []) {
  return {
    up: buttons.includes('up'),
    down: buttons.includes('down'),
    left: buttons.includes('left'),
    right: buttons.includes('right'),
    space: buttons.includes('space'),
  };
}

function sprintButtons(snapshot) {
  const nextItem = snapshot.stage.visibleItems[0];
  if (!nextItem) {
    return [];
  }

  if (snapshot.player.lane < nextItem.lane) {
    return ['down'];
  }
  if (snapshot.player.lane > nextItem.lane) {
    return ['up'];
  }

  if (
    nextItem.kind === 'hurdle' &&
    !snapshot.player.jumpActive &&
    nextItem.distanceRemaining <= 92 &&
    nextItem.distanceRemaining >= 34
  ) {
    return ['space'];
  }

  return [];
}

function archeryButtons(snapshot) {
  if (!snapshot.stage.target) {
    return [];
  }

  const error = snapshot.stage.target.y - snapshot.player.y;
  if (Math.abs(error) <= 8 && !snapshot.stage.arrow) {
    return ['space'];
  }
  if (error < 0) {
    return ['up'];
  }
  if (error > 0) {
    return ['down'];
  }
  return [];
}

function swimButtons(snapshot) {
  const nextGate = snapshot.stage.gates[0];
  if (!nextGate) {
    return [];
  }

  if (snapshot.player.lane < nextGate.lane) {
    return ['down'];
  }
  if (snapshot.player.lane > nextGate.lane) {
    return ['up'];
  }

  if (
    nextGate.glow &&
    !snapshot.player.dashActive &&
    nextGate.distanceRemaining <= 208 &&
    nextGate.distanceRemaining >= 108
  ) {
    return ['space'];
  }

  return [];
}

export function createPilot() {
  return {
    nextAction(snapshot) {
      if (snapshot.mode === 'title' || snapshot.mode === 'finished' || snapshot.mode === 'failed') {
        return {
          buttons: ['enter'],
          mouse_x: 640,
          mouse_y: 360,
        };
      }

      if (snapshot.mode === 'paused') {
        return {
          buttons: ['p'],
          mouse_x: 640,
          mouse_y: 360,
        };
      }

      let buttons = [];
      if (snapshot.stage.type === 'sprint') {
        buttons = sprintButtons(snapshot);
      } else if (snapshot.stage.type === 'archery') {
        buttons = archeryButtons(snapshot);
      } else {
        buttons = swimButtons(snapshot);
      }

      return {
        buttons,
        mouse_x: 640,
        mouse_y: 360,
      };
    },
  };
}

export function advanceWithPilot(game, pilot, ms) {
  const before = game.getState();
  const action = pilot.nextAction(before);
  const buttons = action.buttons ?? [];

  if (buttons.includes('enter')) {
    game.start();
  }
  if (buttons.includes('p')) {
    game.togglePause();
  }
  if (buttons.includes('r')) {
    game.resetToTitle();
  }

  game.setInputState(inputFromButtons(buttons));

  if (typeof action.mouse_x === 'number' && typeof action.mouse_y === 'number') {
    game.setAutomationPointer(action.mouse_x, action.mouse_y, buttons.includes('left_mouse_button'));
  }

  const snapshot = game.advance(ms);
  return { action, snapshot };
}
