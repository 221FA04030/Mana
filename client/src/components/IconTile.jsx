import { TILE_CLASSES } from '../config/modules.js';
import { Icon } from './Icon.jsx';

const SIZES = { md: 'h-12 w-12 rounded-card', sm: 'h-10 w-10 rounded-control' };

/** An icon on its tinted square, the way every category is drawn. `sm` is for Profile's cards and rows. */
export const IconTile = ({ icon, tile, size = 'md' }) => (
  <span className={`inline-flex shrink-0 items-center justify-center ${SIZES[size]} ${TILE_CLASSES[tile]}`}>
    <Icon name={icon} />
  </span>
);
