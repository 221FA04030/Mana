import { SignedIn } from '../account/SignedIn.jsx';
import { PostForm } from './PostForm.jsx';

/** A photo on its way up, beside the page's first words. */
const Illustration = () => (
  <svg viewBox="0 0 120 96" aria-hidden="true" className="h-20 w-24 shrink-0">
    <ellipse cx="62" cy="86" rx="46" ry="6" className="fill-tile-green" />
    <rect
      x="34"
      y="12"
      width="70"
      height="54"
      rx="9"
      transform="rotate(7 69 39)"
      className="fill-leaf-lime"
    />
    <rect
      x="22"
      y="20"
      width="74"
      height="58"
      rx="10"
      className="fill-surface stroke-brand-green"
      strokeWidth="3"
    />
    <rect x="29" y="27" width="60" height="44" rx="5" className="fill-tile-green" />
    <circle cx="43" cy="39" r="5.5" className="fill-warning" />
    <path d="M29 66L48 49L59 59L70 45L89 63V66Q89 71 84 71H34Q29 71 29 66z" className="fill-leaf-fresh" />
    <circle cx="96" cy="72" r="15" className="fill-brand-green stroke-surface" strokeWidth="3" />
    <path
      d="M96 79V65M90 71L96 65L102 71"
      fill="none"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="stroke-surface"
    />
    <path d="M14 34C6 32 4 26 5 20C12 20 16 26 14 34z" className="fill-leaf" />
  </svg>
);

export function NewPostPage() {
  return (
    <SignedIn title="Create Post" icon="forum" reason="Sign in to post in the community.">
      {(user) => (
        <>
          <div className="-mt-2 flex items-center justify-between gap-3 sm:max-w-form">
            <p className="text-body leading-snug text-ink-muted">
              Share updates, news, events or anything with the ManaTenali community.
            </p>
            <Illustration />
          </div>
          <PostForm user={user} />
        </>
      )}
    </SignedIn>
  );
}
