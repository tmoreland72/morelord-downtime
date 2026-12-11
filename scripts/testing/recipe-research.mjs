import { assert } from '../../../morelord-core/scripts/testing/in-game.js';
import { RecipeResearchService, RECIPE_RESEARCH_ACTIVITY_ID } from '../activities/research/research-activity.mjs';
import { ResearchProjectApp } from '../apps/research-project-app.mjs';
import { ProjectDetailApp } from '../apps/detail-apps.mjs';
import { getHiddenRecipeIds, setHiddenRecipeIds } from '../../../morelord-craftworks/scripts/core/settings.mjs';

export function recipeResearchCheck({ onRendered = async () => {} } = {}) {
  return { id: 'downtime.one-hour-recipe-research', async run() {
    assert(game.world.id === 'dev1' && game.user.isGM, 'Dev1 GM required.');
    const ID = 'morelord-craftworks', api = game.modules.get(ID).api, downtime = MorelordDowntime;
    const hidden = getHiddenRecipeIds(), enabled = game.settings.get(ID, 'discoverRecipesThroughResearch');
    const player = MorelordCore.users.list().find(user => !user.isGM);
    assert(player, 'A non-ignored player is required for the character fixture.');
    const actor = await Actor.create({ name: 'One-hour research regression', type: 'character', ownership: { [player.id]: 3 } });
    const id = `hour-research-${foundry.utils.randomID()}`;
    let app, project, pool, details, recipes;
    try {
      await game.settings.set(ID, 'discoverRecipesThroughResearch', true);
      api.recipes._recipes.set(id, { ...structuredClone(api.recipes.all()[0]), id, name: 'One-hour research regression recipe' });
      await setHiddenRecipeIds(new Set([...hidden, id]));
      app = new ResearchProjectApp({ activityType: RECIPE_RESEARCH_ACTIVITY_ID });
      app.ownerUuid = actor.uuid;
      await app.render({ force: true });
      assert(app.element.querySelector('.ml-actor-identity'), 'Researcher uses the shared Core actor selector.');
      assert(!app.element.querySelector('[name="componentUuid"]'), 'General research does not ask for a monster component.');
      assert(!app.element.querySelector('[data-action="create"]').disabled, 'Start Research is available for unknown recipes.');
      for (const theme of ['dark', 'light']) for (const width of [680, 360]) {
        app.element.classList.remove('theme-dark', 'theme-light'); app.element.classList.add('themed', `theme-${theme}`);
        app.setPosition({ width }); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const body = app.element.querySelector('.ml-app-shell');
        assert(body.scrollWidth <= body.clientWidth + 1, 'Research form fits at normal and narrow widths.');
        assert(app.element.querySelector('.window-content > .ml-form-footer'), 'Core moves the opaque footer outside the scroll body.');
        await onRendered(app, `recipe-research-${theme}-${width}`);
      }
      project = await downtime.research.createProject({ owner: { uuid: actor.uuid, name: actor.name }, activityType: RECIPE_RESEARCH_ACTIVITY_ID });
      pool = await downtime.segments.create({ name: 'One-hour recipe research fixture', status: 'open', participants: [{ actorUuid: actor.uuid, availableHours: 1 }] });
      const input = { segmentId: pool.id, projectId: project.id, participantActorUuids: [actor.uuid], hours: 0.5 };
      await downtime.allocations.request(input);
      assert(!(await downtime.projects.get(project.id)).metadata.research.outcome, 'Half an hour does not reveal a recipe.');
      const result = await downtime.allocations.request(input);
      recipes = result.project.metadata.research.outcome.recipes;
      assert(result.project.status === 'completed' && recipes.length === 1, 'One hour completes the Project and reveals exactly one recipe.');
      assert(actor.getFlag(ID, 'researchedRecipeIds').includes(recipes[0].id), 'Only the researching character learns the recipe.');
      assert(getHiddenRecipeIds().has(recipes[0].id), 'Learning does not reveal the recipe globally.');
      const learned = JSON.stringify(actor.getFlag(ID, 'researchedRecipeIds'));
      await new RecipeResearchService().complete({ ...project, metadata: { research: { outcome: null } } });
      assert(JSON.stringify(actor.getFlag(ID, 'researchedRecipeIds')) === learned, 'Retrying completion does not award a second recipe.');
      let rejected = false; try { await downtime.allocations.request(input); } catch { rejected = true; }
      assert(rejected, 'A completed Project rejects further time.');
      details = new ProjectDetailApp({ projectId: project.id }); await details.render({ force: true });
      assert(details.element.querySelectorAll('[data-action="openResearchRecipe"]').length === 1, 'Project Details saves one View Recipe action.');
      assert(!details.element.textContent.includes('up to five'), 'General research does not show the Drakkenheim instructions.');
      await onRendered(details, 'recipe-research-results');
      return { hours: 1, discoveries: 1, partialTime: true, retrySafe: true };
    } finally {
      await details?.close(); await app?.close();
      if (pool) await downtime.segments.remove(pool.id);
      if (project) await downtime.projects.remove(project.id);
      api.recipes._recipes.delete(id); await setHiddenRecipeIds(hidden);
      await game.settings.set(ID, 'discoverRecipesThroughResearch', enabled);
      await actor.delete();
    }
  } };
}
