import { labWellOpening } from "../places/teaching/lab-courtyard.js";
import { fiveMarketGroundHole, fiveMarketTileCuts } from "../places/student-five/student-five-market-plan.js";
import * as T from "three";
import { northPlazaHoles } from "../places/north/north-plaza.js";

// The atlas texture and every ground-level ribbon share the same cutouts.
const groundHoles = [...northPlazaHoles, fiveMarketGroundHole, labWellOpening];
const ribbonCuts = [...northPlazaHoles, ...fiveMarketTileCuts, labWellOpening];
export function groundGeometry(extent) {
  const { x, y: z, w, h } = extent;
  const outer = [
    [x, z],
    [x + w, z],
    [x + w, z + h],
    [x, z + h],
  ];
  const rings = [outer, ...groundHoles].map((r) =>
    r.map(([a, b]) => new T.Vector2(a, b)),
  );
  const triangles = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
  const vertices = rings.flat(),
    pos = [],
    uv = [];
  for (const tri of triangles) {
    for (const index of [tri[2], tri[1], tri[0]]) {
      const point = vertices[index];
      pos.push(point.x, -0.06, point.y);
      uv.push((point.x - x) / w, 1 - (point.y - z) / h);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}
export function trimGroundRibbons(material) {
  const cuts = ribbonCuts
    .map(([a, b, , d]) => {
      const project = (end) => {
        const dx = end[0] - a[0],
          dz = end[1] - a[1],
          length = Math.hypot(dx, dz);
        return (
          "abs(dot(plazaPoint - vec2(" +
          ((b[0] + d[0]) / 2).toFixed(5) +
          "," +
          ((b[1] + d[1]) / 2).toFixed(5) +
          "),vec2(" +
          (dx / length).toFixed(7) +
          "," +
          (dz / length).toFixed(7) +
          "))) < " +
          (length / 2).toFixed(5)
        );
      };
      return "if (" + project(b) + " && " + project(d) + ") discard;";
    })
    .join("\n");
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 plazaPoint;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nplazaPoint=position.xz;",
      );
    s.fragmentShader =
      "varying vec2 plazaPoint;\n" +
      s.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\n" + cuts,
      );
  };
}
