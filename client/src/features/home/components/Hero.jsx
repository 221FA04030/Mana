import { SearchForm } from '../../../components/SearchForm.jsx';
import { SitePhoto } from '../../../components/SitePhoto.jsx';

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="under-header relative isolate flex min-h-[29rem] flex-col justify-end overflow-hidden bg-brand-green-deep text-surface md:min-h-[34rem]"
    >
      <SitePhoto
        name="municipality"
        sizes="100vw"
        isMain
        className="absolute inset-0 -z-20 h-full w-full object-[60%_70%]"
      />
      {/* Darkest where the words are; the street stays visible above and beside them. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-brand-green-deep/90 via-brand-green-deep/55 to-brand-green-deep/30 md:bg-linear-to-r md:via-brand-green-deep/65 md:to-brand-green-deep/20"
      />
      <div className="wrap pt-24 pb-6 md:pb-12">
        <p className="text-[14px] font-semibold">
          <span lang="te" className="font-display text-[17px]">
            తెనాలి
          </span>
          <span aria-hidden="true"> · </span>
          Tenali, Andhra Pradesh
        </p>
        <h1
          id="hero-title"
          className="mt-2 max-w-2xl font-display text-[40px] leading-[1.02] font-bold tracking-tight text-balance md:text-[64px]"
        >
          Explore the best of Tenali.
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed md:text-[17px]">
          Discover local favourites, nearby businesses, food, events and everything happening around your
          city.
        </p>
        <SearchForm look="hero" id="hero-search" className="mt-5 max-w-2xl md:mt-7" />
        <p className="mt-4 text-[12px]">Outside the Tenali Municipality building</p>
      </div>
    </section>
  );
}
