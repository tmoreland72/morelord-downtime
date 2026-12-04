import test from 'node:test';
import assert from 'node:assert/strict';
import {createDowntimeHealth} from '../scripts/integration-health.mjs';
test('project alternatives are retained history, aliases combine, and current dependencies require manual review',()=>{
 const api=createDowntimeHealth(),data={projects:{p:{id:'p',name:'Research',status:'active',progress:8,metadata:{sourceItem:{outcome:{alternatives:[{name:'Recorded alternative'}]}}}}}},original=JSON.stringify(data);
 const describe=path=>api.describeReference({settingKey:'projectState',data,path,uuid:'Compendium.missing.pack.Item.id'});
 const a=describe('projects.p.metadata.sourceItem.outcome.alternatives.0.uuid'),b=describe('projects.p.metadata.sourceItem.outcome.alternatives.0.packId');
 assert.equal(a.severity,'info');assert.equal(a.dedupeKey,b.dedupeKey);assert.match(a.detail,/Recorded alternative/);assert.equal(a.repair,undefined);assert.equal(api.applyRepair,undefined);
 assert.equal(describe('projects.p.metadata.sourceItem.uuid').severity,'warning');assert.equal(JSON.stringify(data),original);
 data.projects.p.status='completed';assert.equal(describe('projects.p.metadata.sourceItem.uuid').severity,'info');
});
