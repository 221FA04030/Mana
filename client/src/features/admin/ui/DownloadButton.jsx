import { useMutation } from '@tanstack/react-query';
import { Button } from '../../../components/Button.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { apiDownload } from '../../../lib/api.js';

export function DownloadButton({ path, query }) {
  const download = useMutation({
    mutationFn: () => apiDownload(path, query),
    meta: { done: 'Downloaded successfully!' },
  });
  return (
    <span className="flex flex-wrap items-center gap-2">
      {download.isError && (
        <span role="alert" className="text-small font-semibold text-coral-red">
          {download.error.message}
        </span>
      )}
      <Button variant="quiet" size="lg" isBusy={download.isPending} onClick={() => download.mutate()}>
        {!download.isPending && <Icon name="download" size={18} />}
        Download CSV
      </Button>
    </span>
  );
}
