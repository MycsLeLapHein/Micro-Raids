import { BASE_POS } from '../data/maps';
import type { Camera } from '../render/mapRenderer';

/** La caméra survit au passage carte ↔ combat et peut être pilotée depuis les panneaux. */
export const camera: Camera & { follow: number | null; selected: [number, number] | null } =
  { x: BASE_POS[0], y: BASE_POS[1], zoom: 0, follow: null, selected: null };

export function focusOn(x: number, y: number) {
  camera.follow = null;
  camera.x = x;
  camera.y = y;
  camera.zoom = Math.max(camera.zoom, 0.45);
}
