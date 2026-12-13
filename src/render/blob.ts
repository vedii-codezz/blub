import { Mesh, MeshLambertMaterial, SphereGeometry } from "three";
import { BLOB, COLORS } from "../game/config";

export function createBlob() {
  const geometry = new SphereGeometry(
    BLOB.radius,
    BLOB.segments,
    BLOB.segments,
  );
  const material = new MeshLambertMaterial({ color: COLORS.body });
  const mesh = new Mesh(geometry, material);
  mesh.scale.y = BLOB.squash;
  return {
    mesh,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
