import { layerVersion, NEEDS, type Layer } from '@watchface/face';
import { Note } from '../common/Panel';

/** Says so when a layer leaves out older watches, where it is chosen and not only at the export. */
export function VersionNote({ layer }: { layer: Layer }) {
  const version = layerVersion(layer);
  if (version === 1) return null;
  return <Note>With this layer, the face needs a watch with Wear OS {NEEDS[version].wearOs} or newer.</Note>;
}
