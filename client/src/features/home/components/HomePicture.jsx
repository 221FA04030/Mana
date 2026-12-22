/** Pictures made for Home, in client/public/images/home. All are decoration beside words that say the same. */
const SIZES = {
  'tenali-hero': [1280, 720, 'jpg'],
  'sankranti-event': [640, 435, 'jpg'],
  'biryani-offer': [640, 434, 'jpg'],
  'theatre-news': [640, 436, 'jpg'],
  'local-business': [720, 366, 'png'],
};

export function HomePicture({ name, isMain = false, className = '' }) {
  const [width, height, type] = SIZES[name];
  const file = `/images/home/${name}`;
  return (
    <picture className="contents *:[source]:hidden">
      <source type="image/webp" srcSet={`${file}.webp`} />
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
