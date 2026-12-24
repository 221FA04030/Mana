import { PageHeading } from '../../components/Heading.jsx';
import { GoogleButton } from './GoogleButton.jsx';
import { t } from '../../i18n/t.js';

export const AuthHeading = ({ title, children }) => (
  <div className="flex flex-col items-center gap-1 text-center text-leaf-deep">
    <PageHeading size="lg">{title}</PageHeading>
    <p className="max-w-xs text-lead text-balance text-bark">{children}</p>
  </div>
);

export const Or = () => (
  <p className="flex items-center gap-4 px-6 text-reading before:h-px before:flex-1 before:bg-leaf-line after:h-px after:flex-1 after:bg-leaf-line">
    {t('auth.or')}
  </p>
);

/** Only when the server has been set up for it. */
export const WithGoogle = ({ options, onCredential }) =>
  options?.googleClientId ? (
    <GoogleButton clientId={options.googleClientId} onCredential={onCredential} />
  ) : null;
