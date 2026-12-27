import * as THREE from 'three';
import { terrainHeight, WATER_LEVEL, CASTLE_PLATEAU, LAKE, distanceToPath } from './Terrain.js';
import { makeRng } from '../util/noise.js';

// Seeded points of interest: cursed shrines and abandoned fiend camps.
// The existing valley landmarks and roads are deliberately kept clear.
export class ProceduralPOIs {
  constructor(scene, clearings = []) {
    this.group = new THREE.Group();
    this.colliders = [];
    this.shrines = [];
    this.camps = [];
    const rng = makeRng(8102026);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x55545f, roughness: 0.96, flatShading: true });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x292936, roughness: 0.88, flatShading: true });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x9c5cff, emissive: 0x6b24ff, emissiveIntensity: 1.5,
      roughness: 0.24, metalness: 0.18,
    });
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff8a42, emissive: 0xff4b12, emissiveIntensity: 1.8,
      roughness: 0.35,
    });
    const bannerMats = [0x542c79, 0x7b293c, 0x263d70].map((color) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }));
    const dummy = new THREE.Object3D();
    const shrineGeo = new THREE.CylinderGeometry(0.48, 0.72, 4.8, 5);
    const crystalGeo = new THREE.OctahedronGeometry(0.9, 0);
    const shrineShaftGeo = new THREE.CylinderGeometry(0.18, 3.8, 18, 24, 1, true);
    const shrineShaftMat = new THREE.MeshBasicMaterial({
      color: 0x9b63ff, transparent: true, opacity: 0.075,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
    const shrineInstances = new THREE.InstancedMesh(shrineGeo, stoneMat, 36);
    const campRockInstances = new THREE.InstancedMesh(rockGeo, darkStoneMat, 48);
    shrineInstances.castShadow = shrineInstances.receiveShadow = true;
    campRockInstances.castShadow = campRockInstances.receiveShadow = true;
    let si = 0, ci = 0, ri = 0;
    const occupied = [...clearings, { x: CASTLE_PLATEAU.x, z: CASTLE_PLATEAU.z, r: CASTLE_PLATEAU.radius + 32 },
      { x: LAKE.x, z: LAKE.z, r: LAKE.radius * 0.8 }, { x: 150, z: 245, r: 48 }, { x: -235, z: -70, r: 34 }];

    const valid = (x, z, radius) => {
      const h = terrainHeight(x, z);
      if (h < WATER_LEVEL + 2.5 || h > 48) return false;
      const slope = Math.abs(terrainHeight(x + 2, z) - h) + Math.abs(terrainHeight(x, z + 2) - h);
      if (slope > 1.5 || distanceToPath(x, z) < 12) return false;
      return !occupied.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + radius);
    };
    const sites = [];
    let tries = 0;
    while (sites.length < 8 && tries++ < 1800) {
      const x = (rng() - 0.5) * 760;
      const z = (rng() - 0.5) * 760;
      const kind = sites.filter((s) => s.kind === 'shrine').length < 4 ? 'shrine' : 'camp';
      const radius = kind === 'shrine' ? 13 : 11;
      if (!valid(x, z, radius)) continue;
      if (sites.some((s) => Math.hypot(x - s.x, z - s.z) < 72)) continue;
      sites.push({ x, z, kind });
      occupied.push({ x, z, r: radius + 8 });
    }

    for (const [index, site] of sites.entries()) {
      const y = terrainHeight(site.x, site.z);
      if (site.kind === 'shrine') {
        // Five weathered monoliths frame a floating cursed crystal.
        for (let j = 0; j < 5; j++) {
          const a = j / 5 * Math.PI * 2;
          const x = site.x + Math.cos(a) * 8.2;
          const z = site.z + Math.sin(a) * 8.2;
          const h = terrainHeight(x, z);
          dummy.position.set(x, h + 2.2, z);
          dummy.rotation.set((rng() - 0.5) * 0.12, a, (rng() - 0.5) * 0.12);
          const scale = 0.72 + rng() * 0.55;
          dummy.scale.set(scale, scale, scale);
          dummy.updateMatrix();
          shrineInstances.setMatrixAt(si++, dummy.matrix);
          this.colliders.push({ type: 'cylinder', x, z, r: 0.72 * scale, topY: h + 4.8 * scale, camBlock: false });
        }
        const crystal = new THREE.Mesh(crystalGeo, crystalMat);
        crystal.position.set(site.x, y + 3.3, site.z);
        crystal.scale.setScalar(1.15);
        crystal.userData.baseY = y + 3.3;
        crystal.userData.phase = rng() * Math.PI * 2;
        this.group.add(crystal);
        this.shrines.push(crystal);
        // Soft additive light column: a lightweight volumetric-style shaft
        // that makes each cursed crystal read through the forest haze.
        const shaft = new THREE.Mesh(shrineShaftGeo, shrineShaftMat);
        shaft.position.set(site.x, y + 10.2, site.z);
        shaft.userData.baseY = y + 10.2;
        shaft.userData.phase = rng() * Math.PI * 2;
        shaft.userData.isLightShaft = true;
        this.group.add(shaft);
        this.shrines.push(shaft);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.11, 6, 40),
          new THREE.MeshBasicMaterial({ color: 0x9a55ff, transparent: true, opacity: 0.7 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(site.x, y + 0.22, site.z);
        ring.userData.baseY = y + 0.22;
        ring.userData.phase = rng() * Math.PI * 2;
        this.group.add(ring);
        this.shrines.push(ring);
      } else {
        // Abandoned fiend camp: low stone barricade, torn banner and cold fire pit.
        for (let j = 0; j < 6; j++) {
          const a = j / 6 * Math.PI * 2;
          const x = site.x + Math.cos(a) * 6.5;
          const z = site.z + Math.sin(a) * 6.5;
          const h = terrainHeight(x, z);
          dummy.position.set(x, h + 0.5, z);
          dummy.rotation.set(rng() * 0.18, a, rng() * 0.18);
          const s = 0.7 + rng() * 0.65;
          dummy.scale.set(s, 0.5 + rng() * 0.5, s);
          dummy.updateMatrix();
          campRockInstances.setMatrixAt(ri++, dummy.matrix);
        }
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.2, 6),
          new THREE.MeshStandardMaterial({ color: 0x38271f, roughness: 0.9 }));
        pole.position.set(site.x + 3.8, y + 2.1, site.z - 2.8);
        pole.rotation.z = -0.08;
        this.group.add(pole);
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.2), bannerMats[index % bannerMats.length]);
        banner.position.set(site.x + 3.8, y + 2.3, site.z - 3.65);
        banner.rotation.y = -0.18;
        this.group.add(banner);
        const pit = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 0.35, 9), darkStoneMat);
        pit.position.set(site.x - 2, y + 0.18, site.z + 1.8);
        this.group.add(pit);
        const ember = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), emberMat);
        ember.position.set(site.x - 2, y + 0.65, site.z + 1.8);
        ember.userData.baseY = y + 0.65;
        ember.userData.phase = rng() * Math.PI * 2;
        this.group.add(ember);
        this.camps.push(ember);
      }
    }
    shrineInstances.count = si;
    campRockInstances.count = ri;
    this.group.add(shrineInstances, campRockInstances);
    scene.add(this.group);
    this.siteCount = sites.length;
  }

  update(dt, elapsed) {
    for (const o of [...this.shrines, ...this.camps]) {
      const phase = o.userData.phase ?? 0;
      const base = o.userData.baseY ?? o.position.y;
      o.position.y = base + Math.sin(elapsed * 1.25 + phase) * (o.geometry?.type === 'TorusGeometry' ? 0.08 : 0.22);
      if (o.material?.emissive) o.material.emissiveIntensity = 1.65 + Math.sin(elapsed * 2.1 + phase) * 0.5;
      if (o.userData.isLightShaft) o.material.opacity = 0.055 + (Math.sin(elapsed * 0.8 + phase) * 0.5 + 0.5) * 0.035;
    }
  }
}
