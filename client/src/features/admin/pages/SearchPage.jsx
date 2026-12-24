import { StateCard } from '../../../components/StateCard.jsx';
import { Field, Form } from '../../../components/Field.jsx';
import { Button } from '../../../components/Button.jsx';
import { SECTION } from '../nav.js';
import { DataTable, NameCell } from '../ui/DataTable.jsx';
import { AdminHead, Loaded, StatusBadge } from '../ui/parts.jsx';
import { useAdmin, useListQuery } from '../useAdmin.jsx';
import { t } from '../../../i18n/t.js';

const USERS = {
  get label() {
    return t('admin.users');
  },
  icon: 'person_fill',
};
const sectionOf = ({ module }) => SECTION[module] ?? USERS;

/** People and content together, as far as this administrator may see them. */
export function AdminSearchPage() {
  const [{ q = '' }, set] = useListQuery(['q']);
  const query = useAdmin('/search', { q }, { enabled: q.length > 1 });
  function onSubmit(event) {
    event.preventDefault();
    set({ q: new FormData(event.currentTarget).get('q').trim() });
  }
  return (
    <>
      <AdminHead
        title={q ? t('admin.resultsForQ', { q }) : t('common.search')}
        about={t('admin.theNewestFewFromEach')}
      />
      <div className="md:hidden">
        <Form key={q} role="search" aria-label={t('admin.adminSearch')} onSubmit={onSubmit}>
          <Field
            label={t('admin.searchPeopleAndContent')}
            name="q"
            type="search"
            maxLength={80}
            defaultValue={q}
          />
          <Button type="submit" size="lg">
            {t('common.search')}
          </Button>
        </Form>
      </div>
      {q.length > 1 ? (
        <Loaded query={query} title={t('admin.theSearch')}>
          {(data) =>
            data.length ? (
              <DataTable
                label={t('admin.searchResults')}
                keyOf={(row) => `${row.module}:${row.id}`}
                rows={data}
                columns={[
                  {
                    label: t('common.name'),
                    isMain: true,
                    cell: (row) => (
                      <NameCell
                        to={`/admin/${row.module}/${row.id}`}
                        name={row.name}
                        about={row.about}
                        icon={sectionOf(row).icon}
                      />
                    ),
                  },
                  { label: t('admin.section'), cell: (row) => sectionOf(row).label },
                  {
                    label: t('admin.status'),
                    cell: (row) => (row.status ? <StatusBadge status={row.status} /> : '-'),
                  },
                ]}
              />
            ) : (
              <StateCard icon="search" title={t('admin.nothingFound')}>
                {t('admin.tryAShorterWordA')}
              </StateCard>
            )
          }
        </Loaded>
      ) : (
        <StateCard icon="search" title={t('admin.typeAtLeastTwoLetters')} />
      )}
    </>
  );
}
