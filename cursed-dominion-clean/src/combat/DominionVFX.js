import * as THREE from 'three';

/**
 * Cursed Dominion signature VFX layer.
 * Lightweight reusable geometry: no per-frame allocations and no external assets.
 */
export class DominionVFX {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.clock = 0;
    this.energy = 0;
    this.group = new THREE.Group();
    this.group.visible = true;
    scene.add(this.group);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x9d65ff, transparent: true, opacity: 0.34,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x54dfff, transparent: true, opacity: 0.22,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.018, 8, 72), ringMat);
    this.ring.rotation.x = Math.PI / 2;
    this.group.add(this.ring);
    this.inner = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.012, 8, 64), innerMat);
    this.inner.rotation.x = Math.PI / 2;
    this.group.add(this.inner);

    this.shards = [];
    const shardGeo = new THREE.OctahedronGeometry(0.055, 0);
    for (let i = 0; i < 9; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0x7ceaff : 0xb68aff,
        transparent: true, opacity: 0.72,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const mesh = new THREE.Mesh(shardGeo, mat);
      this.group.add(mesh);
      this.shards.push({ mesh, angle: (i / 9) * Math.PI * 2, height: 0.35 + (i % 3) * 0.2 });
    }

    this.flash = new THREE.PointLight(0x9b62ff, 0, 8, 2);
    this.group.add(this.flash);
  }

  pulse(power = 1) {
    this.energy = Math.min(2.5, this.energy + Math.max(0, power));
    this.flash.intensity = Math.max(this.flash.intensity, 3.5 * power);
  }

  update(dt, elapsed) {
    this.clock += dt;
    this.energy = Math.max(0, this.energy - dt * 0.8);
    const p = this.player.position;
    const flying = !!this.player.flying;
    this.group.position.set(p.x, p.y + (flying ? -0.55 : 0.08), p.z);
    const beat = 1 + Math.sin(this.clock * 2.4) * 0.045;
    const boost = 1 + this.energy * 0.28;
    this.ring.scale.setScalar(beat * boost);
    this.inner.scale.setScalar((1.08 - Math.sin(this.clock * 1.7) * 0.06) * boost);
    this.ring.rotation.z += dt * (0.55 + this.energy);
    this.inner.rotation.z -= dt * (0.8 + this.energy * 1.2);
    this.ring.material.opacity = 0.2 + this.energy * 0.12;
    this.inner.material.opacity = 0.12 + this.energy * 0.1;
    this.shards.forEach(({ mesh, angle, height }, i) => {
      const a = angle + this.clock * (i % 2 ? 0.7 : -0.55);
      const radius = 1.05 + Math.sin(this.clock * 1.8 + i) * 0.12;
      mesh.position.set(Math.cos(a) * radius, height + Math.sin(this.clock * 2 + i) * 0.13, Math.sin(a) * radius);
      mesh.rotation.set(this.clock * 0.8 + i, this.clock * 1.1, this.clock * 0.6);
      mesh.scale.setScalar(0.7 + this.energy * 0.35);
    });
    this.flash.position.y = 0.65;
    this.flash.intensity = Math.max(0, this.flash.intensity - dt * 9);
    this.flash.distance = 5 + this.energy * 4;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      o.geometry?.dispose?.();
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
      else o.material?.dispose?.();
    });
  }
}
