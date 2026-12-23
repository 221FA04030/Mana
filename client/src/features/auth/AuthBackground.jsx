import town from '../../assets/auth/bottom-city.svg';
import tower from '../../assets/auth/clock-tower-1500.webp';
import towerSmall from '../../assets/auth/clock-tower-1080.webp';
import towerWide from '../../assets/auth/clock-tower-3000.webp';
import cloud from '../../assets/auth/cloud.svg';
import leaves from '../../assets/auth/leaves-top.svg';

/** The pictures behind the sign-in pages. All are decoration: never read out, never in the way of a tap. */
const art = 'pointer-events-none select-none';

export const Leaves = () => (
  <img src={leaves} alt="" className={`${art} absolute top-0 right-0 z-10 w-36 xs:w-44 md:w-72 lg:w-52`} />
);

export const Clouds = () => (
  <>
    <img src={cloud} alt="" className={`${art} absolute top-20 -left-10 w-36 md:left-6 md:w-56`} />
    <img
      src={cloud}
      alt=""
      className={`${art} absolute top-44 right-0 w-24 opacity-70 md:right-24 md:w-40`}
    />
  </>
);

/** The clock tower among its trees. Phones get the middle of the picture; it runs on for wider screens. */
export const ClockTower = () => (
  <picture>
    <source media="(min-width: 48rem)" srcSet={towerWide} width="3000" height="700" />
    <img
      src={tower}
      srcSet={`${towerSmall} 1080w, ${tower} 1500w`}
      sizes="100vw"
      alt=""
      width="1500"
      height="700"
      fetchPriority="high"
      className={`${art} auth-scene relative w-full object-cover object-bottom`}
    />
  </picture>
);

/** The white wave the form rises from, with a paler green one just behind it. */
export const Wave = () => (
  <svg
    viewBox="0 0 390 74"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={`${art} absolute inset-x-0 -bottom-px z-10 h-14 w-full xs:h-16 md:h-20`}
  >
    <path d="M0 42C48 4 104-6 172 12S300 40 390 26V74H0z" className="fill-mint-hero" />
    <path d="M0 58C52 12 112 2 182 18C246 33 268 34 306 30C344 26 372 34 390 52V74H0z" className="fill-dew" />
  </svg>
);

/** On wide screens the same wave also runs down between the picture and the form. */
export const SideWave = () => (
  <svg
    viewBox="0 0 90 800"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={`${art} absolute inset-y-0 -right-px z-10 hidden h-full w-24 lg:block`}
  >
    <path d="M52 0C-6 150 2 260 34 400S66 640 6 800H90V0z" className="fill-mint-hero" />
    <path d="M66 0C8 150 16 260 48 400S82 640 26 800H90V0z" className="fill-dew" />
  </svg>
);

/** Tenali along the foot of the page: water tank, homes, temple, trees and a bus on green hills. */
export const Town = () => (
  <img
    src={town}
    alt=""
    className={`${art} auth-town absolute inset-x-0 bottom-0 w-full object-cover object-bottom`}
  />
);
