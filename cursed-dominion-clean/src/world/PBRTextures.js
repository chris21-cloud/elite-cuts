import * as THREE from 'three';

// Small deterministic tileable-style maps generated locally: no downloads,
// external assets, or network requests are needed at runtime.
export function makeGroundPBR(size = 128) {
  const albedo = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  let seed = 0x51f15e;
  const rand = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967295;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const n = rand();
    height[i] = n;
    const grain = Math.round(224 + n * 27);
    const k = i * 4;
    albedo[k] = grain;
    albedo[k + 1] = Math.min(255, grain + 2);
    albedo[k + 2] = Math.min(255, grain + 4);
    albedo[k + 3] = 255;
    const r = Math.round(205 + n * 42);
    roughness[k] = roughness[k + 1] = roughness[k + 2] = r;
    roughness[k + 3] = 255;
  }
  const normal = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (xx, yy) => height[((yy + size) % size) * size + ((xx + size) % size)];
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2;
    const dy = (at(x, y + 1) - at(x, y - 1)) * 2.2;
    const nx = -dx, ny = -dy, nz = 1;
    const len = Math.hypot(nx, ny, nz);
    const k = (y * size + x) * 4;
    normal[k] = Math.round((nx / len * 0.5 + 0.5) * 255);
    normal[k + 1] = Math.round((ny / len * 0.5 + 0.5) * 255);
    normal[k + 2] = Math.round((nz / len * 0.5 + 0.5) * 255);
    normal[k + 3] = 255;
  }
  const make = (data, color = false) => {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    if (color) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  const maps = { map: make(albedo, true), roughnessMap: make(roughness), normalMap: make(normal) };
  for (const tex of Object.values(maps)) tex.repeat.set(72, 72);
  return maps;
}
