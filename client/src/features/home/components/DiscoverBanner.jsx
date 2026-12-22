import { Button } from '../../../components/Button.jsx';
import { SectionHeading } from '../../../components/Heading.jsx';
import { SitePhoto } from '../../../components/SitePhoto.jsx';
import { bannerFrame, bannerWords } from './banner.js';

/** The way to every category, over a photograph of the town. */
export const DiscoverBanner = () => (
  <section aria-labelledby="discover-title" className={bannerFrame}>
    <SitePhoto
      name="municipality"
      sizes="(min-width: 64rem) 62rem, calc(100vw - 2rem)"
      className="h-full w-full"
    />
    <div className={`${bannerWords} justify-center`}>
      <SectionHeading id="discover-title" size="lg">
        Discover Tenali
      </SectionHeading>
      <p className="mt-1 max-w-48 text-reading font-medium text-mint-top md:max-w-none">
        Everything in your city, in one place.
      </p>
      <Button to="/explore" variant="lime" className="mt-3 self-start">
        Explore
      </Button>
    </div>
  </section>
);
