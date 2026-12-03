import { assert } from '../../../morelord-core/scripts/testing/in-game.js';
import { TrainingSelectionApp } from '../apps/creation-apps.mjs';

export const trainingPickerCheck = {
  id: 'downtime.shared-training-picker',
  async run() {
    let selected;
    const app = new TrainingSelectionApp({ choices: [
      { value: 'skill:ste', label: 'Stealth', category: 'Skills', trainingValue: 'skill:ste' }
    ], onSelect: choice => { selected = choice; } });
    try {
      await app.render({ force: true });
      assert(app.element.querySelector('h2').textContent === 'Select Training', 'Training keeps its title');
      assert(!app.element.querySelector('[data-selected-list]'), 'Training remains single selection');
      const button = app.element.querySelector('[data-training-choice]');
      await app.options.actions.chooseOption.call(app, { preventDefault() {} }, button);
      assert(selected.trainingValue === 'skill:ste' && !app.rendered, 'Core returns the complete training choice');
    } finally { if (app.rendered) await app.close(); }
  }
};
