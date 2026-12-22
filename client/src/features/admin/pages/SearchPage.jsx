import { StateCard } from '../../../components/StateCard.jsx';
import { Field, Form } from '../../../components/Field.jsx';
import { Button } from '../../../components/Button.jsx';
import { SECTION } from '../nav.js';
import { DataTable, NameCell } from '../ui/DataTable.jsx';
import { AdminHead, Loaded, StatusBadge } from '../ui/parts.jsx';
import { useAdmin, useListQuery } from '../useAdmin.jsx';

const USERS = { label: 'Users', icon: 'person_fill' };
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
      <AdminHead title={q ? `Results for “${q}”` : 'Search'} about="The newest few from each section" />
      <div className="md:hidden">
        <Form key={q} role="search" aria-label="Admin search" onSubmit={onSubmit}>
          <Field label="Search people and content" name="q" type="search" maxLength={80} defaultValue={q} />
          <Button type="submit" size="lg">
            Search
          </Button>
        </Form>
      </div>
      {q.length > 1 ? (
        <Loaded query={query} title="The search">
          {(data) =>
            data.length ? (
              <DataTable
                label="Search results"
                keyOf={(row) => `${row.module}:${row.id}`}
                rows={data}
                columns={[
                  {
                    label: 'Name',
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
                  { label: 'Section', cell: (row) => sectionOf(row).label },
                  {
                    label: 'Status',
                    cell: (row) => (row.status ? <StatusBadge status={row.status} /> : '-'),
                  },
                ]}
              />
            ) : (
              <StateCard icon="search" title="Nothing found">
                Try a shorter word, a name or an email address.
              </StateCard>
            )
          }
        </Loaded>
      ) : (
        <StateCard icon="search" title="Type at least two letters" />
      )}
    </>
  );
}
