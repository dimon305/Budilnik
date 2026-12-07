import * as THREE from 'three';
import { Config } from './game.js';
import { makeGroundTexture, makeSkyTexture, makeMetalTexture, makeCamoTexture } from './textures.js';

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
  const wallHeight = 3.2;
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
    } while (Math.abs(x) < 9 && Math.abs(z) < 9 && tries < 20);
    rock.position.set(x, scale * 0.42, z);
    rock.rotation.y = Math.random() * Math.PI;
    scene.add(rock);
    obstacles.push({ x, z, r: scale * 0.95 });
  }

  const crateTexture = makeCamoTexture('#6b6a4a', '#4d4f34', '#8a7d52');
  const crateGeometry = new THREE.BoxGeometry(2.2, 2.2, 2.2);
  const crateMat = new THREE.MeshStandardMaterial({ map: crateTexture, roughness: 0.9 });

  for (let i = 0; i < 6; i++) {
    const crate = new THREE.Mesh(crateGeometry, crateMat);
    const x = (Math.random() * 2 - 1) * (half - 8);
    const z = (Math.random() * 2 - 1) * (half - 8);
    crate.position.set(x, 1.1, z);
    crate.rotation.y = Math.random() * Math.PI;
    scene.add(crate);
    obstacles.push({ x, z, r: 1.7 });
  }

  return { obstacles, sky };
}
