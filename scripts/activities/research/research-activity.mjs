import { createProject } from "../../domain/project.mjs";
import { getModuleApi } from "../../integrations/core-api.mjs";

export const RESEARCH_ACTIVITY_ID = "research-drakkenheim-recipes";
export const RECIPE_RESEARCH_ACTIVITY_ID = "research-recipes";

export class RecipeResearchService {
  constructor({ integration = () => getModuleApi("morelord-craftworks", "MorelordCraftworks")?.downtimeIntegration, random = Math.random } = {}) {
    this.integration = integration;
    this.random = random;
  }

  catalog(activityType = RESEARCH_ACTIVITY_ID) {
    const api = this.integration();
    if (activityType === RECIPE_RESEARCH_ACTIVITY_ID) {
      if (!api?.getUnknownRecipes || !api?.researchOneRecipe) throw new Error("Recipe research requires updated Morelord Craftworks.");
      if (!this.isAvailable(activityType)) throw new Error("Enable Discover Recipes Through Research in Craftworks.");
      return api;
    }
    if (!api?.getResearchComponents || !api?.getResearchRecipes) {
      throw new Error("Recipe research requires Morelord Craftworks with recipe research support.");
    }
    if (!this.isAvailable()) throw new Error("Research requires the enabled Drakkenheim content pack and access to it.");
    return api;
  }

  isAvailable(activityType = RESEARCH_ACTIVITY_ID) {
    return activityType === RECIPE_RESEARCH_ACTIVITY_ID
      ? this.integration()?.isRecipeResearchAvailable?.() === true
      : this.integration()?.isResearchAvailable?.() === true;
  }

  async createProject({ owner, componentUuid, activityType = RESEARCH_ACTIVITY_ID } = {}, options = {}) {
    if (activityType === RECIPE_RESEARCH_ACTIVITY_ID) {
      if (!(await this.catalog(activityType).getUnknownRecipes(owner?.uuid)).length) throw new Error("This character has no unknown recipes in the enabled sources.");
      return createProject({
        name: "Research Recipes", activityType, owner, status: "active",
        participants: [{ actorUuid: owner.uuid, role: "researcher", approved: true }],
        progress: { mode: "effort", effort: { requiredHours: 1 } },
        metadata: { research: { outcome: null } }
      }, options);
    }
    if (activityType !== RESEARCH_ACTIVITY_ID) throw new Error("Unknown research activity.");
    const component = (await this.catalog().getResearchComponents(owner?.uuid))
      .find(item => item.uuid === componentUuid);
    if (!component) throw new Error("Choose a monster component from the character's or party's inventory.");
    return createProject({
      name: `Research Drakkenheim Recipes: ${component.name}`,
      activityType: RESEARCH_ACTIVITY_ID,
      owner,
      status: "active",
      participants: [{ actorUuid: owner.uuid, role: "researcher", approved: true }],
      progress: { mode: "effort", effort: { requiredHours: 1 } },
      metadata: { research: { component, outcome: null } }
    }, options);
  }

  async canProgress(project, { participantActorUuids = [], hours } = {}) {
    if (!participantActorUuids.includes(project.owner.uuid)) {
      return { passed: false, reasons: ["The researcher must allocate their own time."] };
    }
    if (Number(hours) > 1 - project.progress.effort.completedHours) {
      return { passed: false, reasons: ["Allocate only the remaining research time (one hour total)."] };
    }
    try {
      if (project.activityType === RECIPE_RESEARCH_ACTIVITY_ID) {
        const recipes = await this.catalog(project.activityType).getUnknownRecipes(project.owner.uuid);
        if (!recipes.length) throw new Error("This character has no unknown recipes in the enabled sources.");
        return { passed: true, reasons: [] };
      }
      const components = await this.catalog().getResearchComponents(project.owner.uuid);
      if (!components.some(item => item.uuid === project.metadata.research.component.uuid)) {
        throw new Error("The selected monster component is no longer available in character or party inventory.");
      }
      return { passed: true, reasons: [] };
    } catch (error) { return { passed: false, reasons: [error.message] }; }
  }

  async complete(project) {
    if (project.metadata.research.outcome) return project;
    if (project.activityType === RECIPE_RESEARCH_ACTIVITY_ID) {
      const recipe = await this.catalog(project.activityType).researchOneRecipe(project.owner.uuid, project.id);
      const result = structuredClone(project);
      result.metadata.research.outcome = { recipes: [recipe] };
      return result;
    }
    const recipes = await this.catalog().getResearchRecipes(project.owner.uuid, project.metadata.research.component.uuid);
    const pool = [...new Map(recipes.map(recipe => [recipe.id, recipe])).values()];
    const selected = [];
    while (pool.length && selected.length < 5) {
      const [recipe] = pool.splice(Math.floor(this.random() * pool.length), 1);
      selected.push({ id: recipe.id, name: recipe.name, img: recipe.img || recipe.output?.img || "icons/sundries/books/book-open-brown.webp" });
    }
    const result = structuredClone(project);
    result.metadata.research.outcome = { recipes: selected };
    await this.catalog().learnResearchRecipes(selected.map(recipe => recipe.id));
    return result;
  }
}
