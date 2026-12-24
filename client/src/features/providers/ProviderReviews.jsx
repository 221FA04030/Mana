import { useState } from 'react';
import { Author } from '../../components/Author.jsx';
import { Button } from '../../components/Button.jsx';
import { DeleteButton } from '../../components/DeleteButton.jsx';
import { EditButton } from '../../components/EditButton.jsx';
import { EmptyNote } from '../../components/EmptyNote.jsx';
import { FormError, TextArea } from '../../components/Field.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StarPicker, Stars } from '../../components/Stars.jsx';
import { cardClass } from '../../components/surfaces.js';
import { apiSend } from '../../lib/api.js';
import { formatDay, joinParts } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { useAction, useGuard } from '../auth/useAuth.js';
import { refreshAfterReview } from './useProvider.js';
import { counted, t } from '../../i18n/t.js';

const FIRST_SHOWN = 3;

/** The average beside how many gave each number of stars. */
const Summary = ({ rating, ratingCount, stars }) => (
  <div className={`flex items-center gap-4 p-4 ${cardClass}`}>
    <div className="flex shrink-0 flex-col items-center gap-1">
      <p className="flex items-baseline gap-1 tabular-nums">
        <span className="text-welcome leading-none font-extrabold">{rating.toFixed(1)}</span>
        <span className="text-body text-ink-muted">/ 5</span>
      </p>
      <span aria-hidden="true">
        <Stars value={rating} />
      </span>
      <p className="text-small text-ink-muted">{counted(ratingCount, 'review', 'reviews')}</p>
    </div>
    <dl aria-label={t('providers.reviewsByStars')} className="flex min-w-0 flex-1 flex-col gap-1.5">
      {stars.map(({ rating: value, count }) => (
        <div key={value} className="flex items-center gap-2 text-small tabular-nums">
          <dt className="flex w-7 shrink-0 items-center gap-0.5 font-semibold">
            {value}
            <Icon name="star_fill" size={14} className="text-warning" />
            <span className="sr-only">{t('providers.stars')}</span>
          </dt>
          <span aria-hidden="true" className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-tile-gray">
            <span
              className="block h-full rounded-full bg-brand-green"
              style={{ width: `${(count / ratingCount) * 100}%` }}
            />
          </span>
          <dd className="w-8 shrink-0 text-right text-ink-muted">{count}</dd>
        </div>
      ))}
    </dl>
  </div>
);

/** Writes a review, or changes `review`. */
function ReviewForm({ providerId, review, onDone }) {
  const path = `/places/${providerId}/reviews`;
  const save = useAction(
    (body) => (review ? apiSend('PUT', `${path}/${review.id}`, body) : apiSend('POST', path, body)),
    {
      refresh: refreshAfterReview(providerId),
      done: review ? t('providers.reviewUpdated') : t('providers.thankYouForYourReview'),
    },
  );
  const errors = save.error?.fields ?? {};

  function onSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const rating = Number(data.get('rating')) || undefined;
    save.mutate({ rating, text: data.get('text').trim() }, { onSuccess: onDone });
  }

  return (
    <form noValidate onSubmit={onSubmit} className={`flex flex-col gap-3 p-4 ${cardClass}`}>
      <StarPicker
        label={t('providers.yourRating')}
        name="rating"
        defaultValue={review?.rating}
        error={errors.rating}
      />
      <TextArea
        label={t('providers.yourReviewOptional')}
        name="text"
        maxLength={1000}
        defaultValue={review?.text ?? ''}
        placeholder={t('providers.howWasTheWorkWere')}
        error={errors.text}
      />
      <FormError error={save.error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" isBusy={save.isPending}>
          {review ? t('common.saveChanges') : t('providers.postReview')}
        </Button>
        <Button onClick={onDone} variant="quiet" size="lg">
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}

function ReviewCard({ providerId, review, title, onEdit }) {
  const remove = useAction(() => apiSend('DELETE', `/places/${providerId}/reviews/${review.id}`), {
    refresh: refreshAfterReview(providerId),
    done: t('common.deletedSuccessfully'),
  });
  const when = joinParts(
    formatDay(review.createdAt),
    review.updatedAt !== review.createdAt && t('common.edited'),
  );
  return (
    <article className={`flex flex-col gap-2 p-4 ${cardClass}`}>
      {title && <h3 className="text-small font-bold text-brand-green">{title}</h3>}
      <div className="flex items-center justify-between gap-3">
        <Author person={review.author} note={when} />
        <span className="shrink-0">
          <Stars value={review.rating} />
        </span>
      </div>
      {review.text && (
        <p className="text-reading leading-relaxed break-words whitespace-pre-line">{review.text}</p>
      )}
      {review.canDelete && (
        <div className="flex flex-wrap items-center gap-2">
          {onEdit && <EditButton onClick={onEdit} size="sm" />}
          <DeleteButton
            what={t('providers.thisReview')}
            size="sm"
            isBusy={remove.isPending}
            onConfirm={() => remove.mutate()}
          />
        </div>
      )}
      <FormError error={remove.error} />
    </article>
  );
}

/** What customers say: the numbers, one's own review or the way to write it, then everyone else's. */
export function ProviderReviews({ provider }) {
  const { id, rating, ratingCount, stars, isMine, myReview } = provider;
  const [isWriting, setWriting] = useState(false);
  const [isAll, setAll] = useState(false);
  const guard = useGuard();
  const pages = usePages(['reviews', id], `/places/${id}/reviews`);
  const others = pages.items.filter((review) => !review.isMine);
  const hasMore = !isAll && (others.length > FIRST_SHOWN || pages.hasNextPage);
  const shown = {
    ...pages,
    items: isAll ? others : others.slice(0, FIRST_SHOWN),
    hasNextPage: isAll && pages.hasNextPage,
  };

  let own = null;
  if (isWriting) {
    own = <ReviewForm providerId={id} review={myReview} onDone={() => setWriting(false)} />;
  } else if (myReview) {
    own = (
      <ReviewCard
        providerId={id}
        review={myReview}
        title={t('providers.yourReview')}
        onEdit={() => setWriting(true)}
      />
    );
  } else if (!isMine) {
    own = (
      <Button onClick={() => guard(() => setWriting(true))} variant="outline" size="lg">
        <Icon name="edit" size={18} />
        {t('providers.writeAReview')}
      </Button>
    );
  }

  return (
    <section aria-labelledby="reviews-title" className="flex flex-col gap-3">
      <SectionHeading id="reviews-title">{t('providers.customerReviews')}</SectionHeading>
      {ratingCount > 0 && <Summary rating={rating} ratingCount={ratingCount} stars={stars} />}
      {own}
      <PagedList
        pages={shown}
        className="flex flex-col gap-3"
        errorTitle={t('providers.reviewsDidntLoad')}
        empty={ratingCount > 0 ? null : <EmptyNote>{t('providers.noReviewsYet')}</EmptyNote>}
      >
        {(review) => <ReviewCard providerId={id} review={review} />}
      </PagedList>
      {hasMore && (
        <Button onClick={() => setAll(true)} variant="quiet" size="lg">
          {t('providers.seeAllReviews')}
        </Button>
      )}
    </section>
  );
}
