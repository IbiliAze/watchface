export const FOV = 30;
/** What must fit in view: the case with its crown side to side, and the case with a little strap top to bottom. */
const HALF_WIDTH = 1.62;
const HALF_HEIGHT = 1.98;

/** How far back the camera stands so the watch fits a stage of this shape. `aspect` is its width over its height. */
export function fitDistance(aspect: number) {
  const reach = Math.tan((FOV * Math.PI) / 360);
  return Math.max(HALF_HEIGHT / reach, HALF_WIDTH / (reach * aspect));
}
