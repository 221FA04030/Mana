import { TILE_CLASSES } from '../config/modules.js';
import { Icon } from './Icon.jsx';

/** An icon on its tinted square, the way every category is drawn. */
export const IconTile = ({ icon, tile }) => (
  <span
    className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-card ${TILE_CLASSES[tile]}`}
  >
    <Icon name={icon} />
  </span>
);
