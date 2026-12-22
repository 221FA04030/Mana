import add from '@material-symbols/svg-400/outlined/add.svg?raw';
import apps from '@material-symbols/svg-400/outlined/apps.svg?raw';
import call from '@material-symbols/svg-400/outlined/call-fill.svg?raw';
import campaign from '@material-symbols/svg-400/outlined/campaign-fill.svg?raw';
import carRental from '@material-symbols/svg-400/outlined/car_rental-fill.svg?raw';
import celebration from '@material-symbols/svg-400/outlined/celebration-fill.svg?raw';
import chatBubble from '@material-symbols/svg-400/outlined/chat_bubble.svg?raw';
import check from '@material-symbols/svg-400/outlined/check.svg?raw';
import chevronRight from '@material-symbols/svg-400/outlined/chevron_right.svg?raw';
import close from '@material-symbols/svg-400/outlined/close.svg?raw';
import cloudOff from '@material-symbols/svg-400/outlined/cloud_off-fill.svg?raw';
import directionsCar from '@material-symbols/svg-400/outlined/directions_car-fill.svg?raw';
import explore from '@material-symbols/svg-400/outlined/explore.svg?raw';
import exploreFill from '@material-symbols/svg-400/outlined/explore-fill.svg?raw';
import favorite from '@material-symbols/svg-400/outlined/favorite.svg?raw';
import favoriteFill from '@material-symbols/svg-400/outlined/favorite-fill.svg?raw';
import forum from '@material-symbols/svg-400/outlined/forum.svg?raw';
import forumFill from '@material-symbols/svg-400/outlined/forum-fill.svg?raw';
import handyman from '@material-symbols/svg-400/outlined/handyman-fill.svg?raw';
import home from '@material-symbols/svg-400/outlined/home.svg?raw';
import homeFill from '@material-symbols/svg-400/outlined/home-fill.svg?raw';
import homeWork from '@material-symbols/svg-400/outlined/home_work-fill.svg?raw';
import hotel from '@material-symbols/svg-400/outlined/hotel-fill.svg?raw';
import key from '@material-symbols/svg-400/outlined/key.svg?raw';
import keyboardArrowDown from '@material-symbols/svg-400/outlined/keyboard_arrow_down.svg?raw';
import locationOn from '@material-symbols/svg-400/outlined/location_on-fill.svg?raw';
import lock from '@material-symbols/svg-400/outlined/lock.svg?raw';
import lockReset from '@material-symbols/svg-400/outlined/lock_reset.svg?raw';
import mail from '@material-symbols/svg-400/outlined/mail.svg?raw';
import menu from '@material-symbols/svg-400/outlined/menu.svg?raw';
import notifications from '@material-symbols/svg-400/outlined/notifications.svg?raw';
import pause from '@material-symbols/svg-400/outlined/pause-fill.svg?raw';
import person from '@material-symbols/svg-400/outlined/person.svg?raw';
import personFill from '@material-symbols/svg-400/outlined/person-fill.svg?raw';
import photoCamera from '@material-symbols/svg-400/outlined/photo_camera.svg?raw';
import playArrow from '@material-symbols/svg-400/outlined/play_arrow-fill.svg?raw';
import ramenDining from '@material-symbols/svg-400/outlined/ramen_dining-fill.svg?raw';
import receiptLong from '@material-symbols/svg-400/outlined/receipt_long.svg?raw';
import receiptLongFill from '@material-symbols/svg-400/outlined/receipt_long-fill.svg?raw';
import restaurant from '@material-symbols/svg-400/outlined/restaurant-fill.svg?raw';
import search from '@material-symbols/svg-400/outlined/search.svg?raw';
import sell from '@material-symbols/svg-400/outlined/sell-fill.svg?raw';
import starFill from '@material-symbols/svg-400/outlined/star-fill.svg?raw';
import storefront from '@material-symbols/svg-400/outlined/storefront-fill.svg?raw';
import twoWheeler from '@material-symbols/svg-400/outlined/two_wheeler-fill.svg?raw';
import visibility from '@material-symbols/svg-400/outlined/visibility.svg?raw';
import visibilityOff from '@material-symbols/svg-400/outlined/visibility_off.svg?raw';

/** Only the reference design's icons, bundled as paths: no icon font to download. */
const SOURCES = {
  add,
  apps,
  call,
  campaign,
  car_rental: carRental,
  celebration,
  chat_bubble: chatBubble,
  check,
  chevron_right: chevronRight,
  close,
  cloud_off: cloudOff,
  directions_car: directionsCar,
  explore,
  explore_fill: exploreFill,
  favorite,
  favorite_fill: favoriteFill,
  forum,
  forum_fill: forumFill,
  handyman,
  home,
  home_fill: homeFill,
  home_work: homeWork,
  hotel,
  key,
  keyboard_arrow_down: keyboardArrowDown,
  location_on: locationOn,
  lock,
  lock_reset: lockReset,
  mail,
  menu,
  notifications,
  pause,
  person,
  person_fill: personFill,
  photo_camera: photoCamera,
  play_arrow: playArrow,
  ramen_dining: ramenDining,
  receipt_long: receiptLong,
  receipt_long_fill: receiptLongFill,
  restaurant,
  search,
  sell,
  star_fill: starFill,
  storefront,
  two_wheeler: twoWheeler,
  visibility,
  visibility_off: visibilityOff,
};
const PATHS = Object.fromEntries(
  Object.entries(SOURCES).map(([name, svg]) => [name, svg.match(/ d="([^"]+)"/)[1]]),
);

/** Decorative by design: the control around it carries the accessible name. */
export function Icon({ name, size = 24, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 -960 960 960"
      width={size}
      height={size}
      fill="currentColor"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
