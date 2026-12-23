const LEFT = '/images/providers/leaves-left.webp';
const RIGHT = '/images/providers/leaves-right.webp';

/**
 * The leafy top of a provider's page, from Docs/service_refrence_image.png: green that ends in a soft wave, leaves
 * growing in from both edges of the screen, and a glow behind the photo. Decoration only, behind everything.
 * It has no `top`, so it starts where the page does while still reaching both edges of the screen.
 * The left branch is drawn to pass under the Back button. From lg the button is not beside the edge of the
 * screen, so the other branch takes its place.
 */
export const ProviderBackdrop = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -z-1 overflow-hidden select-none">
    <div className="bg-linear-to-b from-meadow to-meadow-soft pt-[env(safe-area-inset-top)]">
      <div className="relative h-44">
        <span className="absolute -bottom-10 left-1/2 h-40 w-72 -translate-x-1/2 rounded-full bg-mint-hero/50 blur-2xl" />
        <svg
          viewBox="0 0 390 64"
          preserveAspectRatio="none"
          className="absolute inset-x-0 -bottom-px h-16 w-full fill-mint-top"
        >
          <path d="M0 24C20 38 36 46 52 45S82 39 96 40S150 56 200 56S270 42 300 26S340 2 390 6V64H0Z" />
        </svg>
        <img
          src={LEFT}
          alt=""
          width={176}
          height={316}
          className="absolute -top-6 left-0 h-auto w-20.5 lg:hidden"
        />
        <img
          src={RIGHT}
          alt=""
          width={133}
          height={366}
          className="absolute -top-6 left-0 hidden h-auto w-15.5 -scale-x-100 lg:block"
        />
        <img src={RIGHT} alt="" width={133} height={366} className="absolute -top-6 right-0 h-auto w-15.5" />
      </div>
    </div>
    <div className="h-56 bg-linear-to-b from-mint-top to-page" />
  </div>
);

/** The top of the pages of single homes, places, events and offers: the same leaves in its corners, on a green that fades into the page. */
export const LeafyTop = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 -z-1 -mt-3 h-72 overflow-hidden bg-linear-to-b from-mint-top to-page select-none"
  >
    <img
      src={LEFT}
      alt=""
      width={176}
      height={316}
      className="absolute -top-14 left-0 h-auto w-14 lg:hidden"
    />
    <img src={RIGHT} alt="" width={133} height={366} className="absolute -top-14 right-0 h-auto w-10" />
  </div>
);
