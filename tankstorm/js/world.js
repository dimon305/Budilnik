import * as THREE from 'three';
import { Config } from './config.js';
import {
  makeGroundTexture, makeSkyTexture, makeMetalTexture,
  makeSandbagTexture, makeWoodTexture, makeBarrelTexture, makeRustTexture,
  makeConcreteTexture, makeTentTexture, makeFlagTexture, makeCraterTexture,
} from './textures.js';

export function createWorld(scene) {
  const half = Config.arenaHalf;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(half * 2, half * 2),
    new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 1.0, metalness: 0.0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 24, 12),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);

  const wallTexture = makeMetalTexture('#5c6852', '#3c4436');
  const wallHeight = 3.4;
  const wallThickness = 1.2;
  const wallLength = half * 2 + wallThickness * 2;
  const wallGeometry = new THREE.BoxGeometry(wallLength, wallHeight, wallThickness);
  const wallGeometrySide = new THREE.BoxGeometry(wallThickness, wallHeight, wallLength);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture, roughness: 0.85, metalness: 0.3 });

  const wallN = new THREE.Mesh(wallGeometry, wallMat);
  wallN.position.set(0, wallHeight / 2, -half - wallThickness / 2);
  scene.add(wallN);
  const wallS = new THREE.Mesh(wallGeometry, wallMat);
  wallS.position.set(0, wallHeight / 2, half + wallThickness / 2);
  scene.add(wallS);
  const wallW = new THREE.Mesh(wallGeometrySide, wallMat);
  wallW.position.set(-half - wallThickness / 2, wallHeight / 2, 0);
  scene.add(wallW);
  const wallE = new THREE.Mesh(wallGeometrySide, wallMat);
  wallE.position.set(half + wallThickness / 2, wallHeight / 2, 0);
  scene.add(wallE);

  const obstacles = [];

  const rockGeometry = new THREE.DodecahedronGeometry(1, 0);
  const rockMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x8a7f6d, roughness: 0.95, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x77705f, roughness: 0.9, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x6d6252, roughness: 1.0, flatShading: true }),
  ];

  for (let i = 0; i < 12; i++) {
    const scale = 1.1 + Math.random() * 1.7;
    const rock = new THREE.Mesh(rockGeometry, rockMaterials[i % rockMaterials.length]);
    rock.scale.set(scale, scale * (0.7 + Math.random() * 0.4), scale * (0.8 + Math.random() * 0.4));
    let x = 0;
    let z = 0;
    let tries = 0;
    do {
      x = (Math.random() * 2 - 1) * (half - 6);
      z = (Math.random() * 2 - 1) * (half - 6);
      tries += 1;
    } while (Math.hypot(x, z) < 10 && tries < 20);
    rock.position.set(x, scale * 0.42, z);
    rock.rotation.y = Math.random() * Math.PI;
    scene.add(rock);
    obstacles.push({ x, z, r: scale * 0.95, kind: 'rock', mesh: rock, hp: Infinity });
  }

  const crateTexture = makeWoodTexture();
  const crateGeometry = new THREE.BoxGeometry(2.2, 2.2, 2.2);
  const crateMat = new THREE.MeshStandardMaterial({ map: crateTexture, roughness: 0.9 });

  for (let i = 0; i < 6; i++) {
    const crate = new THREE.Mesh(crateGeometry, crateMat);
    const x = (Math.random() * 2 - 1) * (half - 8);
    const z = (Math.random() * 2 - 1) * (half - 8);
    crate.position.set(x, 1.1, z);
    crate.rotation.y = Math.random() * Math.PI;
    scene.add(crate);
    obstacles.push({ x, z, r: 1.7, kind: 'crate', mesh: crate, hp: 6 });
  }

  const sandbagTexture = makeSandbagTexture();
  const sandbagMat = new THREE.MeshStandardMaterial({ map: sandbagTexture, roughness: 1.0 });

  function addSandbagWall(cx, cz, horizontal) {
    const wall = new THREE.Group();
    const bagGeo = new THREE.BoxGeometry(1.6, 0.65, 0.9);
    for (let layer = 0; layer < 3; layer++) {
      const count = 4;
      for (let i = 0; i < count; i++) {
        const bag = new THREE.Mesh(bagGeo, sandbagMat);
        bag.position.set(
          (i - (count - 1) / 2) * 1.65 + (layer % 2 === 0 ? 0 : 0.3),
          0.33 + layer * 0.62,
          layer % 2 === 0 ? 0 : 0.12,
        );
        bag.rotation.y = (Math.random() - 0.5) * 0.12;
        bag.scale.setScalar(0.98 + Math.random() * 0.06);
        wall.add(bag);
      }
    }
    if (!horizontal) wall.rotation.y = Math.PI / 2;
    wall.position.set(cx, 0, cz);
    scene.add(wall);
    const r = horizontal ? 3.4 : 1.4;
    obstacles.push({ x: cx, z: cz, r, kind: 'sandbag', mesh: wall, hp: 10 });
  }

  addSandbagWall(-14, -6, true);
  addSandbagWall(14, -6, true);
  addSandbagWall(-14, 8, true);
  addSandbagWall(14, 8, true);
  addSandbagWall(0, 18, true);
  addSandbagWall(-24, 2, false);
  addSandbagWall(24, 2, false);

  const barrelTexture = makeBarrelTexture();
  const barrelGeometry = new THREE.CylinderGeometry(0.7, 0.7, 1.7, 12);
  const barrelMat = new THREE.MeshStandardMaterial({ map: barrelTexture, roughness: 0.7, metalness: 0.35 });
  const rustMat = new THREE.MeshStandardMaterial({ map: makeRustTexture(), roughness: 0.9 });

  for (let i = 0; i < 10; i++) {
    const barrel = new THREE.Mesh(barrelGeometry, Math.random() < 0.7 ? barrelMat : rustMat);
    let x = 0;
    let z = 0;
    let tries = 0;
    do {
      x = (Math.random() * 2 - 1) * (half - 7);
      z = (Math.random() * 2 - 1) * (half - 7);
      tries += 1;
    } while (Math.hypot(x, z) < 12 && tries < 20);
    barrel.position.set(x, 0.85, z);
    barrel.rotation.y = Math.random() * Math.PI;
    scene.add(barrel);
    obstacles.push({ x, z, r: 1.0, kind: 'barrel', mesh: barrel, hp: 1 });
  }

  const towerBase = new THREE.MeshStandardMaterial({ map: makeWoodTexture(), roughness: 0.95 });
  const towerX = -half + 8;
  const towerZ = -half + 8;
  const tower = new THREE.Group();
  for (const [lx, lz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 0.4), towerBase);
    leg.position.set(lx, 3.5, lz);
    leg.rotation.z = lx > 0 ? -0.05 : 0.05;
    tower.add(leg);
  }
  const towerCab = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 4), towerBase);
  towerCab.position.y = 8;
  tower.add(towerCab);
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.6, 4), rustMat);
  towerRoof.position.y = 10;
  towerRoof.rotation.y = Math.PI / 4;
  tower.add(towerRoof);
  tower.position.set(towerX, 0, towerZ);
  scene.add(tower);
  obstacles.push({ x: towerX, z: towerZ, r: 2.6, kind: 'rock', mesh: tower, hp: Infinity });

  const concreteMat = new THREE.MeshStandardMaterial({ map: makeConcreteTexture(), roughness: 0.95 });

  function addRuinedBuilding(cx, cz, rotation) {
    const ruin = new THREE.Group();
    const wallA = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 0.6), concreteMat);
    wallA.position.set(-1.2, 1.3, -2);
    ruin.add(wallA);
    const wallB = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 5), concreteMat);
    wallB.position.set(-3.4, 1.7, 0.5);
    ruin.add(wallB);
    const wallC = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 0.6), concreteMat);
    wallC.position.set(1.8, 0.7, -2);
    ruin.add(wallC);
    const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), concreteMat);
    rubble.position.set(0.6, 0.45, 1.4);
    rubble.scale.set(1.4, 0.5, 1.1);
    ruin.add(rubble);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 2.8), concreteMat);
    slab.position.set(-1.6, 3.2, -0.8);
    slab.rotation.z = 0.14;
    ruin.add(slab);
    ruin.position.set(cx, 0, cz);
    ruin.rotation.y = rotation;
    scene.add(ruin);
    obstacles.push({ x: cx, z: cz, r: 3.6, kind: 'concrete', mesh: ruin, hp: Infinity });
  }

  addRuinedBuilding(-half + 12, half - 10, 0.4);
  addRuinedBuilding(half - 11, -half + 13, -0.8);

  const tentMat = new THREE.MeshStandardMaterial({ map: makeTentTexture(), roughness: 0.9 });

  function addTent(cx, cz, rotation) {
    const tent = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 2.2, 6, 1), tentMat);
    body.position.y = 1.1;
    tent.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.1, 6), tentMat);
    roof.position.y = 2.75;
    tent.add(roof);
    tent.position.set(cx, 0, cz);
    tent.rotation.y = rotation;
    scene.add(tent);
    obstacles.push({ x: cx, z: cz, r: 2.5, kind: 'tent', mesh: tent, hp: 14 });
  }

  addTent(half - 9, half - 9, 0.7);
  addTent(half - 14, half - 8, 1.6);

  const fenceGeoLong = new THREE.BoxGeometry(5.6, 1.3, 0.14);
  const fenceGeoPost = new THREE.BoxGeometry(0.18, 1.7, 0.18);

  function addFence(cx, cz, horizontal) {
    const fence = new THREE.Group();
    const rail = new THREE.Mesh(fenceGeoLong, rustMat);
    rail.position.y = 0.95;
    fence.add(rail);
    const rail2 = new THREE.Mesh(fenceGeoLong, rustMat);
    rail2.position.y = 0.45;
    fence.add(rail2);
    for (const px of [-2.6, 0, 2.6]) {
      const post = new THREE.Mesh(fenceGeoPost, rustMat);
      post.position.set(px, 0.85, 0);
      fence.add(post);
    }
    if (!horizontal) fence.rotation.y = Math.PI / 2;
    fence.position.set(cx, 0, cz);
    scene.add(fence);
    const r = horizontal ? 2.9 : 1.1;
    obstacles.push({ x: cx, z: cz, r, kind: 'fence', mesh: fence, hp: 4 });
  }

  addFence(6, -20, true);
  addFence(-6, 22, true);
  addFence(30, -8, false);
  addFence(-30, 14, false);

  const metalPostMat = new THREE.MeshStandardMaterial({ color: 0x6e6e68, metalness: 0.6, roughness: 0.45 });
  const flagTexture = makeFlagTexture();
  const flagGroup = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7, 8), metalPostMat);
  pole.position.y = 3.5;
  flagGroup.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.6, 8, 4),
    new THREE.MeshStandardMaterial({ map: flagTexture, side: THREE.DoubleSide, roughness: 0.85 }),
  );
  flag.position.set(1.35, 6.1, 0);
  flagGroup.add(flag);
  flagGroup.position.set(0, 0, -half + 6);
  scene.add(flagGroup);
  obstacles.push({ x: 0, z: -half + 6, r: 0.6, kind: 'pole', mesh: flagGroup, hp: Infinity });

  const craterTexture = makeCraterTexture();
  const craterGeometry = new THREE.PlaneGeometry(5.5, 5.5);
  for (let i = 0; i < 8; i++) {
    const crater = new THREE.Mesh(
      craterGeometry,
      new THREE.MeshBasicMaterial({ map: craterTexture, transparent: true, depthWrite: false }),
    );
    crater.rotation.x = -Math.PI / 2;
    crater.rotation.z = Math.random() * Math.PI;
    const cx = (Math.random() * 2 - 1) * (half - 8);
    const cz = (Math.random() * 2 - 1) * (half - 8);
    crater.position.set(cx, 0.03 + i * 0.001, cz);
    crater.scale.setScalar(0.7 + Math.random() * 0.9);
    scene.add(crater);
  }

  function addRuinedWall(cx, cz, rotation) {
    const wall = new THREE.Group();
    const segmentA = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.0, 0.55), concreteMat);
    segmentA.position.set(-1.4, 1.0, 0);
    wall.add(segmentA);
    const segmentB = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 0.55), concreteMat);
    segmentB.position.set(1.6, 0.6, 0.1);
    wall.add(segmentB);
    const stub = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.55), concreteMat);
    stub.position.set(3.1, 0.4, -0.05);
    wall.add(stub);
    const rebar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 5), metalPostMat);
    rebar.position.set(2.7, 1.5, 0);
    rebar.rotation.z = 0.3;
    wall.add(rebar);
    wall.position.set(cx, 0, cz);
    wall.rotation.y = rotation;
    scene.add(wall);
    obstacles.push({ x: cx, z: cz, r: 2.6, kind: 'concrete', mesh: wall, hp: Infinity });
  }

  addRuinedWall(-half + 10, 6, 0.2);
  addRuinedWall(half - 9, 16, Math.PI / 2 + 0.15);
  addRuinedWall(-8, -half + 11, -0.35);

  function addSupplyCache(cx, cz, rotation) {
    const cache = new THREE.Group();
    const bottom = new THREE.Mesh(crateGeometry, crateMat);
    bottom.position.y = 1.1;
    cache.add(bottom);
    const top = new THREE.Mesh(crateGeometry, crateMat);
    top.position.set(0.25, 3.3, 0.1);
    top.rotation.y = 0.4;
    top.scale.setScalar(0.82);
    cache.add(top);
    const side = new THREE.Mesh(crateGeometry, crateMat);
    side.position.set(2.3, 1.1, -0.4);
    side.rotation.y = -0.3;
    side.scale.setScalar(0.9);
    cache.add(side);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 2.4), rustMat);
    strap.position.set(0, 2.24, 0);
    cache.add(strap);
    cache.position.set(cx, 0, cz);
    cache.rotation.y = rotation;
    scene.add(cache);
    obstacles.push({ x: cx, z: cz, r: 2.3, kind: 'crate', mesh: cache, hp: 8 });
  }

  addSupplyCache(18, 6, 0.5);
  addSupplyCache(-18, -14, 1.2);

  function addBarricade(cx, cz, horizontal) {
    const barricade = new THREE.Group();
    const beamGeo = new THREE.BoxGeometry(3.6, 0.34, 0.34);
    for (let i = 0; i < 3; i++) {
      const beam = new THREE.Mesh(beamGeo, rustMat);
      beam.position.set(0, 0.5 + i * 0.62, 0);
      beam.rotation.y = (Math.random() - 0.5) * 0.06;
      barricade.add(beam);
    }
    const legGeo = new THREE.BoxGeometry(0.22, 2.0, 0.22);
    for (const lx of [-1.6, 1.6]) {
      const leg = new THREE.Mesh(legGeo, metalPostMat);
      leg.position.set(lx, 1.0, 0);
      leg.rotation.x = 0.08;
      barricade.add(leg);
    }
    if (!horizontal) barricade.rotation.y = Math.PI / 2;
    barricade.position.set(cx, 0, cz);
    scene.add(barricade);
    const r = horizontal ? 2.0 : 1.0;
    obstacles.push({ x: cx, z: cz, r, kind: 'fence', mesh: barricade, hp: 6 });
  }

  addBarricade(0, -12, true);
  addBarricade(-10, 14, false);
  addBarricade(11, -4, false);

  const antenna = new THREE.Group();
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 9, 8), metalPostMat);
  mast.position.y = 4.5;
  antenna.add(mast);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), rustMat);
  dish.position.set(0, 8.4, 0.4);
  dish.rotation.x = -Math.PI / 2.8;
  dish.material = dish.material.clone();
  antenna.add(dish);
  for (let i = 0; i < 3; i++) {
    const guy = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6.4, 4), metalPostMat);
    const angle = (i / 3) * Math.PI * 2;
    guy.position.set(Math.sin(angle) * 1.1, 3.2, Math.cos(angle) * 1.1);
    guy.rotation.z = Math.sin(angle) * 0.32;
    guy.rotation.x = -Math.cos(angle) * 0.32;
    antenna.add(guy);
  }
  const antennaX = half - 7;
  const antennaZ = half - 16;
  antenna.position.set(antennaX, 0, antennaZ);
  scene.add(antenna);
  obstacles.push({ x: antennaX, z: antennaZ, r: 1.1, kind: 'pole', mesh: antenna, hp: Infinity });

  return { obstacles, sky };
}

export function damageObstacle(obstacle, damage) {
  if (!obstacle || obstacle.hp === Infinity) return false;
  obstacle.hp -= damage;
  return obstacle.hp <= 0;
}
