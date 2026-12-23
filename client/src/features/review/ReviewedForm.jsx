import { useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { useFocusProblem } from '../../lib/useFocusProblem.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useReviewed } from './useReviewed.js';

/** The frame of every form whose content an admin checks: the notice, the fields and the send button. */
export function ReviewedForm({ save, isEditing, isUploading, onSubmit, children }) {
  const form = useRef(null);
  useFocusProblem(form, save.error);
  return (
    <Form ref={form} onSubmit={onSubmit} className="flex w-full max-w-form flex-col gap-4">
      <p className="flex items-center gap-3 rounded-control bg-tile-green p-3 text-body text-ink">
        <Icon name="info" size={22} className="text-brand-green" />
        <span>
          {isEditing
            ? 'Your changes are checked first. Until then this is not shown to others.'
            : 'We check everything before others can see it.'}
        </span>
      </p>
      {children}
      <FormError error={save.error} />
      <Button type="submit" isBusy={save.isPending} disabled={isUploading} size="lg">
        {save.isPending ? 'Sending…' : 'Send for approval'}
        {!save.isPending && <Icon name="check" size={18} />}
      </Button>
    </Form>
  );
}

function OwnedItem({ kind, icon, children }) {
  const { id } = useParams();
  return (
    <DetailState
      query={useReviewed(kind, id)}
      icon={icon}
      missing={`This ${kind.noun} is no longer here`}
      back={{ to: `/activity?tab=${kind.list}`, label: 'Go to Activity' }}
    >
      {(item) =>
        item.isMine ? (
          children(item)
        ) : (
          <StateCard icon={icon} title={`Only its owner can edit this ${kind.noun}`} />
        )
      }
    </DetailState>
  );
}

/** The edit page of any reviewed kind: `children(item)` shows only to its owner. */
export const EditReviewed = ({ kind, icon, children }) => (
  <SignedIn
    title={`Edit ${kind.noun}`}
    icon={icon}
    reason={`Sign in to edit your ${kind.noun}.`}
    about="Change what you need, then send it again"
  >
    {() => (
      <OwnedItem kind={kind} icon={icon}>
        {children}
      </OwnedItem>
    )}
  </SignedIn>
);
