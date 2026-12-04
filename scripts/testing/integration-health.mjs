import {assert} from '/modules/morelord-core/scripts/testing/in-game.js';
export async function verifyDowntimeHealth(){
 assert(game.world.id==='dev1'&&game.user.isGM,'Dev1 GM required.');const ID='morelord-downtime',health=game.modules.get('morelord-core').api.health,id=foundry.utils.randomID();const state=()=>game.settings.get(ID,'projectState');
 const fixture={id,name:'Health regression project',status:'active',progress:7,metadata:{sourceItem:{outcome:{alternatives:[{name:'Recorded choice',uuid:'Compendium.healthfixture.missing.Item.unknown',packId:'healthfixture.missing'}]}}}};
 const before=foundry.utils.deepClone(state());await game.settings.set(ID,'projectState',{...before,projects:{...before.projects,[id]:fixture}});
 try{const findings=(await health.scan()).findings.filter(f=>f.openAction?.target.recordId===id);assert(findings.length===1&&findings[0].severity==='info','Recorded outcome aliases combine and are informational.');assert(!findings[0].repair,'Projects never offer destructive automatic cleanup.');assert(JSON.stringify(state().projects[id])===JSON.stringify(fixture),'Scanning preserves project progress and outcomes.');}
 finally{const latest=foundry.utils.deepClone(state());delete latest.projects[id];await game.settings.set(ID,'projectState',latest);}
}
