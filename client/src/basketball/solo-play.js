import { SoloGame } from "./solo-game.ts";
import { createSoloHUD } from "./solo-hud.js";
import { createSoloView } from "./solo-view.js";

/** A practice ball belongs to this visit. The campus walk supplies motion and the animation clock. */
export function startSoloBasketball(scene, parent, schedule, frameTarget) {
  const game = new SoloGame();
  const view = createSoloView(scene);
  let player = null;
  function cancel() {
    if (game.cancelCharge()) schedule();
  }
  const hud = createSoloHUD(parent, {
    interact() {
      if (player && game.interact(player)) schedule();
    },
    begin(at = performance.now()) {
      if (!player || !game.begin(player, at)) return;
      frameTarget(game.preview(player).hoop);
      schedule();
    },
    release(at = performance.now()) {
      if (player && game.release(player, at)) schedule();
    },
    cancel,
  });
  return {
    update(state, time) {
      player = state;
      game.tick(time, state);
      view.update(game, state, time);
      hud.update(game, state, time);
      return game.phase === "held" || game.phase === "charging" || game.phase === "flight";
    },
    hide() {
      player = null;
      cancel();
      hud.hide();
      view.hide();
    },
  };
}
