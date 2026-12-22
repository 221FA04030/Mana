import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { SignedIn } from '../account/SignedIn.jsx';
import { useReviewed } from './useReviewed.js';

/** The frame of every form whose content an admin checks: the notice, the fields and the send button. */
export function ReviewedForm({ save, isEditing, isUploading, onSubmit, children }) {
  return (
    <Form onSubmit={onSubmit}>
      <p className="text-body text-ink-muted">
        {isEditing
          ? 'Your changes are checked first. Until then this is not shown to others.'
          : 'We check everything before others can see it.'}
      </p>
      {children}
      <FormError error={save.error} />
      <Button type="submit" disabled={save.isPending || isUploading} size="lg">
        {save.isPending ? 'Sending…' : 'Send for approval'}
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
  <SignedIn title={`Edit ${kind.noun}`} icon={icon} reason={`Sign in to edit your ${kind.noun}.`}>
    {() => (
      <OwnedItem kind={kind} icon={icon}>
        {children}
      </OwnedItem>
    )}
  </SignedIn>
);
