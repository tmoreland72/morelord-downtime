import { DowntimeApplication } from "./downtime-application.mjs";
import { getCoreApi, getCoreParticipation } from "../integrations/core-api.mjs";
import { RESEARCH_ACTIVITY_ID, RECIPE_RESEARCH_ACTIVITY_ID } from "../activities/research/research-activity.mjs";

export class ResearchProjectApp extends DowntimeApplication {
  static services;
  static configure(services) { this.services = services; }
  static DEFAULT_OPTIONS = {
    id: "morelord-downtime-create-research",
    classes: ["ml-window", "ml-downtime-module"], tag: "form",
    position: { width: 680, height: "auto" },
    window: { title: "Research Drakkenheim Recipes", icon: "fa-solid fa-book-open", resizable: true },
    form: { closeOnSubmit: false },
    actions: { create: ResearchProjectApp.create }
  };
  static PARTS = { content: { template: "modules/morelord-downtime/templates/create-research.hbs" } };

  constructor(options = {}) {
    const isRecipeResearch = options.activityType === RECIPE_RESEARCH_ACTIVITY_ID;
    super({ ...options, window: { ...options.window, title: isRecipeResearch ? "Research Recipes" : "Research Drakkenheim Recipes" } });
    this.activityType = isRecipeResearch ? RECIPE_RESEARCH_ACTIVITY_ID : RESEARCH_ACTIVITY_ID;
  }

  async _prepareContext(options) {
    const owners = getCoreParticipation().listCharacterChoices({ ownedOnly: !game.user.isGM });
    this.ownerUuid ??= owners.find(owner => owner.uuid === game.user.character?.uuid)?.uuid ?? owners[0]?.uuid ?? "";
    const isRecipeResearch = this.activityType === RECIPE_RESEARCH_ACTIVITY_ID;
    let components = [], error = null, canCreate = false;
    try {
      if (this.ownerUuid) {
        const catalog = this.constructor.services.research.catalog(this.activityType);
        if (isRecipeResearch) canCreate = (await catalog.getUnknownRecipes(this.ownerUuid)).length > 0;
        else { components = await catalog.getResearchComponents(this.ownerUuid); canCreate = components.length > 0; }
      }
    } catch (cause) { error = cause.message; }
    return { ...await super._prepareContext(options),
      owners: owners.map(owner => ({ ...owner, selected: owner.uuid === this.ownerUuid })),
      components, error, canCreate, isRecipeResearch,
      title: isRecipeResearch ? "Research Recipes" : "Research Drakkenheim Recipes",
      disabledReason: canCreate ? "" : error || (isRecipeResearch ? "No unknown recipes\nThis character already knows every recipe in the enabled sources." : "No monster components\nChoose a character with a monster component in personal or party inventory.") };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const ownerSelect = this.element.querySelector('[name="ownerUuid"]');
    if (ownerSelect) getCoreApi().ui.decorateActorSelect(ownerSelect);
    getCoreApi().ui.setDisabled(this.element.querySelector('[data-action="create"]'), context.disabledReason);
    this.element.querySelector('[name="ownerUuid"]')?.addEventListener("change", event => {
      this.ownerUuid = event.target.value;
      this.render({ force: true });
    });
  }

  static async create(event, target) {
    event.preventDefault();
    getCoreApi().ui.setDisabled(target, "Starting research\nPlease wait for the GM to save the project.");
    try {
      const form = new FormData(this.element);
      const uuid = String(form.get("ownerUuid") ?? "");
      const owner = await fromUuid(uuid);
      if (!owner || (!game.user.isGM && !owner.isOwner)) throw new Error("Choose a character you control.");
      const project = await this.constructor.services.allocationAuthority.createResearch({
        owner: { uuid, name: owner.name }, componentUuid: String(form.get("componentUuid") ?? ""), activityType: this.activityType
      });
      ui.notifications.info(`${project.name} started. Allocate one hour to complete it.`);
      await this.close();
      await this.constructor.services.onCreated?.(project);
    } catch (error) {
      ui.notifications.error(`Could not start research: ${error.message}`);
      await this.render({ force: true });
    }
  }
}
