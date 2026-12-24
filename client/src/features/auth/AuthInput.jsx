import { LabelledControl } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { t } from '../../i18n/t.js';

/** The picture at the start of a field. The control beside it leaves room (`largeClass` in Field.jsx). */
export const FieldIcon = ({ name }) => (
  <span className="pointer-events-none absolute inset-y-0 left-4 z-10 flex items-center text-leaf-deep">
    <Icon name={name} />
  </span>
);

/** A field of the sign-in pages: its icon, and its label shown inside until something is typed. */
export const AuthInput = ({ icon, label, error, hint, ...input }) => (
  <LabelledControl label={label} error={error} hint={hint} size="lg">
    {(props) => (
      <div className="relative">
        <FieldIcon name={icon} />
        <input {...props} placeholder={label} {...input} />
      </div>
    )}
  </LabelledControl>
);

export const EmailInput = (input) => (
  <AuthInput
    icon="mail"
    label={t('auth.emailAddress')}
    name="email"
    type="email"
    inputMode="email"
    autoCapitalize="none"
    spellCheck={false}
    enterKeyHint="next"
    maxLength={254}
    {...input}
  />
);
