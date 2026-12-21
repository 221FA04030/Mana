import { quietButton } from './PagedList.jsx';

/** Says a list is narrowed to some words, on pages that have no filter form. */
export const SearchedFor = ({ words, onClear }) =>
  words ? (
    <p className="flex flex-wrap items-center gap-3 text-[13px]">
      <span className="min-w-0 break-words">Showing only &quot;{words}&quot;</span>
      <button type="button" onClick={onClear} className={quietButton}>
        Show all
      </button>
    </p>
  ) : null;
