const WHOLE_WIDTH = '(min-width: 64rem) 62rem, calc(100vw - 2rem)';
const CARD = 'auto, (min-width: 64rem) 20rem, 60vw';

/** Pictures made for Home, in client/public/images/home. All are decoration beside words that say the same. */
const PICTURES = {
  'tenali-hero': { size: [1280, 720], type: 'jpg', widths: [640, 960], avif: true, sizes: WHOLE_WIDTH },
  'sankranti-event': { size: [640, 435], type: 'jpg', widths: [320], avif: true, sizes: CARD },
  'biryani-offer': { size: [640, 434], type: 'jpg', widths: [320], avif: true, sizes: CARD },
  'theatre-news': { size: [640, 436], type: 'jpg', widths: [320], avif: true, sizes: CARD },
  'local-business': { size: [720, 366], type: 'png', widths: [360], sizes: '(min-width: 48rem) 20rem, 50vw' },
};

export function HomePicture({ name, isMain = false, className = '' }) {
  const {
    size: [width, height],
    type,
    widths,
    avif,
    sizes,
  } = PICTURES[name];
  const file = `/images/home/${name}`;
  const smaller = (format) => widths.map((w) => `${file}-${w}.${format} ${w}w`);
  return (
    <picture className="contents *:[source]:hidden">
      {avif && (
        <source
          type="image/avif"
          srcSet={[...smaller('avif'), `${file}-${width}.avif ${width}w`].join(', ')}
          sizes={sizes}
        />
      )}
      <source
        type="image/webp"
        srcSet={[...smaller('webp'), `${file}.webp ${width}w`].join(', ')}
        sizes={sizes}
      />
      <img
        src={`${file}.${type}`}
        alt=""
        width={width}
        height={height}
        loading={isMain ? 'eager' : 'lazy'}
        fetchPriority={isMain ? 'high' : undefined}
        decoding="async"
        draggable={false}
        className={className}
      />
    </picture>
  );
}
