import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DataTexture,
  MeshBasicMaterial,
  NearestFilter,
  Points,
  PointsMaterial,
  BackSide,
  SRGBColorSpace,
} from "three";
import { COLORS, FLOE, SKY, SNOW } from "../game/config";
import { outlined, rgb } from "./penguin";

/** Hard colour bands, top of SKY first. */
export function createSky() {
  const data = new Uint8Array([...SKY].reverse().flatMap((c) => rgb(c)));
  const texture = new DataTexture(data, 1, SKY.length);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createFloe() {
  const geometry = new CylinderGeometry(1, 1, 1, FLOE.segments);
  const ice = new MeshBasicMaterial({ color: COLORS.ice });
  const snow = new MeshBasicMaterial({ color: COLORS.snow });
  const outline = new MeshBasicMaterial({
    color: COLORS.outline,
    side: BackSide,
  });
  // CylinderGeometry groups: side, top, bottom.
  const mesh = outlined(geometry, [ice, snow, ice], outline, FLOE.radii);
  mesh.position.y = FLOE.top - FLOE.radii[1] / 2;
  return {
    mesh,
    dispose() {
      for (const item of [geometry, ice, snow, outline]) item.dispose();
    },
  };
}

export function createSnow() {
  const geometry = new BufferGeometry();
  const positions = new BufferAttribute(new Float32Array(SNOW.count * 3), 3);
  geometry.setAttribute("position", positions);
  const material = new PointsMaterial({
    color: COLORS.snow,
    size: 1,
    sizeAttenuation: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    update(timeMs: number) {
      const { width, height, fallMs, z } = SNOW;
      for (let i = 0; i < SNOW.count; i++) {
        // Irrational steps scatter the flakes without random state.
        const x = (((i * 0.618) % 1) - 0.5) * width;
        const fallen = (timeMs / fallMs + i * 0.414) % 1;
        positions.setXYZ(i, x, (0.5 - fallen) * height, z);
      }
      positions.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
