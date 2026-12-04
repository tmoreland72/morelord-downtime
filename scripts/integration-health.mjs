export function createDowntimeHealth({openProject}={}){
 return Object.freeze({
   describeReference({settingKey,data,path,uuid}){
     if(settingKey!=='projectState')return {};
     const match=/^projects\.([^.]+)\.(.+)$/.exec(path),project=match&&data?.projects?.[match[1]];if(!project)return {};
     const index=/metadata\.sourceItem\.outcome\.alternatives\.(\d+)/.exec(match[2]);
     const recorded=Boolean(index)||['completed','cancelled','failed'].includes(project.status);
     const item=index?project.metadata?.sourceItem?.outcome?.alternatives?.[Number(index[1])]:null;
     return {recordLabel:`Project “${project.name??'Unnamed project'}”`,severity:recorded?'info':'warning',missingTitle:`Project “${project.name??'Unnamed project'}”: ${recorded?'recorded content unavailable':'content needs review'}`,
       detail:item?`The recorded alternative “${item.name??'Unnamed item'}” refers to unavailable content. This does not establish that the project is blocked.`:recorded?'This unavailable reference is in a closed project’s retained data.':'A reference used by this project is unavailable; review the project before changing it.',
       remedy:'Review or restore the referenced content manually. The project, invested resources, recorded outcomes, and progress are preserved.',dedupeKey:`project:${project.id??match[1]}:${index?'alternative:'+index[1]:uuid.startsWith('Compendium.')?uuid.split('.').slice(1,3).join('.'):uuid}`,
       openAction:{label:'Open Project',target:{kind:'project',recordId:project.id??match[1]}}};
   },
   open(target){if(!game.user?.isGM)throw Error('Only GMs can review project findings.');return openProject(target.recordId);}
 });
}
