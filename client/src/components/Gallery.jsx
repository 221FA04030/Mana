import { Photo } from './Photo.jsx';

/** A detail page's photos: the first one large, the rest as thumbnails. */
export function Gallery({ photos, name, type }) {
  const [first, ...rest] = photos;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Photo
        src={first?.url}
        alt={name}
        icon={type.icon}
        iconSize={56}
        tile={type.tile}
        className="aspect-4/3 w-full rounded-card"
      />
      {rest.length > 0 && (
        <ul className="no-scrollbar relative flex gap-2 overflow-x-auto">
          {rest.map(({ id, url }, i) => (
            <li key={id} className="shrink-0">
              <a href={url} target="_blank" rel="noreferrer" aria-label={`Open photo ${i + 2}`}>
                <Photo src={url} icon={type.icon} tile={type.tile} className="h-20 w-20 rounded-control" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
