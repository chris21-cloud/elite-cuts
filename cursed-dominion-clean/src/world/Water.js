import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { WATER_LEVEL, LAKE } from './Terrain.js';

// Lake-sized planar reflection with a translucent animated water layer.
// Reflection resolution is deliberately reduced on phones to protect frame rate.
export class Water {
  constructor(scene) {
    const mobile = window.matchMedia?.('(max-width: 700px)').matches ?? false;
    const resolution = mobile ? 256 : 512;
    const lakeGeo = new THREE.CircleGeometry(LAKE.radius * 0.985, 128);
    lakeGeo.rotateX(-Math.PI / 2);

    this.reflection = new Reflector(lakeGeo, {
      clipBias: 0.003,
      textureWidth: resolution,
      textureHeight: resolution,
      color: 0x7895a5,
    });
    this.reflection.position.set(LAKE.x, WATER_LEVEL, LAKE.z);
    this.reflection.name = 'Cursed Dominion planar lake reflection';
    scene.add(this.reflection);

    const overlayGeo = new THREE.CircleGeometry(LAKE.radius * 0.98, 128);
    overlayGeo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x315d70,
      roughness: 0.19,
      metalness: 0.32,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      this._shader = shader;
      shader.vertexShader = 'uniform float uTime;\nvarying vec3 vWPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          float w1 = sin(uTime * 1.1 + position.x * 0.12 + position.z * 0.09) * 0.12;
          float w2 = sin(uTime * 1.7 - position.x * 0.07 + position.z * 0.16) * 0.08;
          transformed.y += w1 + w2;
          vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        }`
      );
      shader.fragmentShader = 'varying vec3 vWPos;\nuniform float uTime;\n' + shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float ripple = sin(vWPos.x * 1.3 + vWPos.z * 0.9 + uTime * 2.0)
                     * sin(vWPos.x * -0.7 + vWPos.z * 1.7 - uTime * 1.6);
        roughnessFactor = clamp(roughnessFactor + ripple * 0.05, 0.08, 0.42);`
      );
    };
    this.mesh = new THREE.Mesh(overlayGeo, mat);
    this.mesh.position.set(LAKE.x, WATER_LEVEL + 0.025, LAKE.z);
    this.mesh.receiveShadow = true;
    this.mesh.name = 'Animated lake surface';
    scene.add(this.mesh);
  }

  update(dt, elapsed) {
    if (this._shader) this._shader.uniforms.uTime.value = elapsed;
  }
}
