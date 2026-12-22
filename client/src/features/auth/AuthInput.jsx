import { LabelledControl } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';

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

export const MobileInput = (input) => (
  <AuthInput
    icon="call"
    label="Mobile Number"
    name="phone"
    type="tel"
    inputMode="tel"
    enterKeyHint="next"
    maxLength={20}
    {...input}
  />
);

export const EmailInput = (input) => (
  <AuthInput
    icon="mail"
    label="Email Address"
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
