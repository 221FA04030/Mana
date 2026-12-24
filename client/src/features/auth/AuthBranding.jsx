import { MtLogo } from '../../components/Logo.jsx';
import { say } from '../../i18n/t.js';

const Wordmark = () => (
  <svg viewBox="0 0 215 46" role="img" aria-label="ManaTenali" className="auth-wordmark">
    <text x="107.5" y="37" textAnchor="middle" fontSize="40" fontWeight="800" letterSpacing="-1.2">
      <tspan className="fill-leaf-deep">Mana</tspan>
      <tspan className="fill-leaf-fresh">Tenali</tspan>
    </text>
  </svg>
);

const WORDS = ['navigation.discover', 'auth.connect', 'auth.shop', 'common.exploreTenali'];

export const AuthBranding = () => (
  <div className="relative z-10 flex flex-col items-center px-4 pt-6 lg:pt-10">
    <MtLogo className="auth-logo" />
    <Wordmark />
    <p className="mt-1 flex items-center gap-1.5 text-small font-semibold whitespace-nowrap xs:text-body lg:text-lead">
      {say(WORDS).map((word, i) => (
        <span key={word} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-leaf" />}
          {word}
        </span>
      ))}
    </p>
  </div>
);
