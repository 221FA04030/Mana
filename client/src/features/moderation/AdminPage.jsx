import { useQuery } from '@tanstack/react-query';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeTabs } from '../../components/TypeTabs.jsx';
import { apiGet } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';

const withCount = (label, count) => (count ? `${label} (${count})` : label);

function AdminTabs() {
  const { data } = useQuery({
    queryKey: ['moderation', 'summary'],
    queryFn: async ({ signal }) => (await apiGet('/moderation/summary', { signal })).data,
    staleTime: 0,
  });
  const tabs = {
    '/review': withCount('Approvals', data?.waiting),
    '/rentals/manage': 'Rentals',
    '/reports': withCount('Reports', data?.reported),
  };
  return <TypeTabs label="Admin" tabs={tabs} />;
}

/** A page only admins can use. The API checks this too; here it only avoids showing empty tools. */
export const AdminPage = ({ title, children }) => (
  <SignedIn title={title} icon="storefront" reason="Sign in as an admin.">
    {(user) =>
      user.role === 'admin' ? (
        <>
          <AdminTabs />
          {children}
        </>
      ) : (
        <StateCard icon="storefront" title="This page is for admins" />
      )
    }
  </SignedIn>
);
