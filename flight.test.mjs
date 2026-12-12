import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Flight} from './flight.mjs';

for (const mission of ['signal', undefined]) {
 for (const mode of ['first', 'third']) {
  test(`${mission || 'district'}: E enters once and only V changes ${mode} view`, () => {
   let captures=0,stops=0;
   const player={root:{position:new Vector3(0,0,5)}};
   const stage={nodes:new Map(),player,target:player,keys:new Set(),mode,
    capturePointer(){captures++}};
   const drone={spawn:new Vector3(),root:{position:new Vector3()},a:{},
    body:{setTranslation(){},setLinvel(){stops++}}};
   const flight=new Flight(stage,drone,mission);
   flight.key('KeyE');
   assert.equal(flight.active,false);
   player.root.position.z=2;
   flight.key('KeyE');
   assert.equal(flight.active,true);
   assert.equal(stage.mode,mode);
   const before=stops;
   stage.keys.add('KeyW');
   stage.yaw=1.2;
   stage.pitch=-.4;
   for (const distance of [2,35]) {
    drone.root.position.x=distance;
    flight.key('KeyE');
    assert.equal(stage.target,drone);
    assert.equal(flight.active,true);
    assert.equal(stage.mode,mode);
    assert.equal(stage.yaw,1.2);
    assert.equal(stage.pitch,-.4);
    assert.ok(stage.keys.has('KeyW'));
    assert.equal(captures,1);
    assert.equal(stops,before);
   }
   flight.key('KeyV');
   flight.key('KeyE');
   assert.equal(stage.mode,mode==='first'?'third':'first');
   flight.key('KeyV');
   assert.equal(stage.mode,mode);
  });
 }
}
