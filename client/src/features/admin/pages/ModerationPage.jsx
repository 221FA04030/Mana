import { useState } from 'react';
import { TextLink, Button } from '../../../components/Button.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { timeAgo } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { mayOpen, SECTIONS } from '../nav.js';
import { DataTable } from '../ui/DataTable.jsx';
import { AdminHead, ConfirmDialog, FilterBar, Loaded, Pager, Panel } from '../ui/parts.jsx';
import { useAdmin, useAdminAction, useListQuery } from '../useAdmin.jsx';
import { t } from '../../../i18n/t.js';

function DeleteComment({ comment, onClose }) {
  const remove = useAdminAction(
    () => apiSend('DELETE', `/admin/comments/${comment.post.id}/${comment.id}`),
    t('common.commentDeletedSuccessfully'),
  );
  return (
    <ConfirmDialog
      title={t('admin.deleteThisCommentForGood')}
      confirm={t('common.delete')}
      isDanger
      action={remove}
      onClose={onClose}
      onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })}
    >
      <p className="break-words text-ink">“{comment.text}”</p>
      <p>{t('admin.byNameThisCannotBe', { name: comment.author.name })}</p>
    </ConfirmDialog>
  );
}

/** Comments, which have no list of their own elsewhere, and the way to everything reported or hidden. */
export function ModerationPage() {
  const { user } = useMe();
  const [values, set] = useListQuery(['q', 'post']);
  const query = useAdmin('/comments', values);
  const [deleting, setDeleting] = useState(null);
  const columns = [
    {
      label: t('admin.comment'),
      isMain: true,
      cell: (row) => <span className="font-semibold break-words">{row.text}</span>,
    },
    {
      label: t('admin.by'),
      cell: (row) =>
        can(user, 'users.view') ? (
          <TextLink to={`/admin/users/${row.author.id}`}>{row.author.name}</TextLink>
        ) : (
          row.author.name
        ),
    },
    {
      label: t('admin.onThePost'),
      cell: (row) => (
        <TextLink to={`/admin/community/${row.post.id}`}>
          <span className="line-clamp-2">{row.post.text}</span>
        </TextLink>
      ),
    },
    { label: t('admin.written'), cell: (row) => timeAgo(row.createdAt) },
  ];
  return (
    <>
      <AdminHead title={t('admin.contentModeration')} about={t('admin.moderationAbout')} />
      <Panel title={t('admin.reportedAndHidden')}>
        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
          {SECTIONS.filter((section) => mayOpen(user, section)).map(({ key, label, to }) => (
            <li key={key} className="flex min-h-10 items-center justify-between gap-3 text-body">
              <span className="font-semibold">{label}</span>
              <span className="flex gap-3">
                <TextLink to={`${to}?status=reported`} aria-label={t('admin.labelReported', { label })}>
                  {t('admin.reported')}
                </TextLink>
                <TextLink to={`${to}?status=hidden`} aria-label={t('admin.labelHidden', { label })}>
                  {t('common.hidden')}
                </TextLink>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
      <FilterBar values={values} onChange={set} searchLabel={t('admin.searchComments')} />
      <Loaded query={query} title={t('admin.theComments')}>
        {(data, { meta }) => (
          <>
            {data.length ? (
              <DataTable
                label={t('common.comments2')}
                columns={columns}
                rows={data}
                actions={
                  can(user, 'community.delete')
                    ? (row) => (
                        <Button
                          size="sm"
                          variant="quiet"
                          aria-label={t('admin.deleteTheCommentByName', { name: row.author.name })}
                          onClick={() => setDeleting(row)}
                        >
                          {t('common.delete')}
                        </Button>
                      )
                    : undefined
                }
              />
            ) : (
              <StateCard icon="comment" title={t('admin.noCommentsMatchThis')} />
            )}
            <Pager meta={meta} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
      {deleting && <DeleteComment comment={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
