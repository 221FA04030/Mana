import { Button } from './Button.jsx';

/** Says a list is narrowed to some words, on pages that have no filter form. */
export const SearchedFor = ({ words, onClear }) =>
  words ? (
    <p className="flex flex-wrap items-center gap-3 text-body">
      <span className="min-w-0 break-words">Showing only &quot;{words}&quot;</span>
      <Button onClick={onClear} variant="quiet">
        Show all
      </Button>
    </p>
  ) : null;
