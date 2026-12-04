import * as T from "./vendor/three.module.min.js";

// Keep the original 80 triangles. Sample by direction so duplicated UV seam
// vertices always move together. Smooth radial normals soften the facets.
export function crownGeometry() {
  const geometry = new T.IcosahedronGeometry(1, 1);
  const p = geometry.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const lobe = Math.sin(7 * x + 4 * z) * Math.cos(5 * y - 3 * x);
    const radius = 0.98 + 0.14 * lobe + 0.08 * Math.sin(9 * z - 5 * y);
    p.setXYZ(i, x * radius, y * radius + 0.07 * x, z * radius);
    // Simulate light filtering through upper leaves, independent of sun angle.
    const light = 0.76 + 0.29 * y + 0.09 * lobe;
    colors.set([light * (1 + 0.09 * y), light, light * (1 - 0.15 * y)], 3 * i);
  }
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function crownLobe(seed, k) {
  const phase = seed * 31 + k * 2.4;
  return {
    angle: seed * 7 + k * 2.4 + 0.25 * Math.sin(phase),
    spread: 0.34 + 0.07 * Math.cos(phase),
    lift: 0.31 + k * 0.23 + 0.1 * Math.sin(phase * 1.7),
    width: 0.77 - k * 0.045 + 0.09 * Math.sin(phase * 2),
    height: 0.86 + 0.12 * Math.cos(phase * 1.3),
    depth: 0.74 + 0.09 * Math.sin(phase * 0.7),
  };
}
