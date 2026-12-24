import { useState, useSyncExternalStore } from 'react';
import { Dialog } from '../../components/Dialog.jsx';
import { Icon } from '../../components/Icon.jsx';
import { getLanguage, LANGUAGES, setLanguage, t, words } from '../../i18n/t.js';
import { getTheme, setTheme, subscribeToTheme, THEMES } from '../../lib/theme.js';
import { showToast } from '../../lib/toast.js';
import { Row } from './parts.jsx';

/** A row that shows what is chosen now and opens the choices: [{ value, name, about, icon, lang }]. One tap decides. */
function ChoiceRow({ icon, title, note, choices, current, onChoose }) {
  const [isOpen, setOpen] = useState(false);
  const { name, lang } = choices.find(({ value }) => value === current);
  return (
    <>
      <Row icon={icon} title={title} about={<span lang={lang}>{name}</span>} onClick={() => setOpen(true)} />
      {isOpen && (
        <Dialog title={title} onClose={() => setOpen(false)}>
          <p className="text-small text-ink-muted">{note}</p>
          <ul className="flex flex-col gap-2">
            {choices.map((choice) => {
              const isOn = choice.value === current;
              return (
                <li key={choice.value}>
                  <button
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => {
                      setOpen(false);
                      if (!isOn) onChoose(choice.value);
                    }}
                    className={`flex min-h-13 w-full items-center gap-3 rounded-control border px-3.5 py-2 text-left transition-colors ${isOn ? 'border-brand-green bg-tile-green' : 'border-border hover:bg-surface-soft'}`}
                  >
                    {choice.icon && <Icon name={choice.icon} size={22} className="text-brand-green" />}
                    <span className="min-w-0 flex-1">
                      <span lang={choice.lang} className="block text-reading font-bold">
                        {choice.name}
                      </span>
                      {choice.about && (
                        <span className="block text-small text-ink-muted">{choice.about}</span>
                      )}
                    </span>
                    {isOn && <Icon name="check" size={20} className="text-brand-green" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </Dialog>
      )}
    </>
  );
}

/** Each language by its own name, so that people find theirs whatever the app is showing. */
const LANGUAGE_CHOICES = Object.entries(LANGUAGES).map(([value, { name }]) => ({ value, name, lang: value }));

export const LanguageRow = () => (
  <ChoiceRow
    icon="translate"
    title={t('settings.language')}
    note={t('settings.chooseLanguage')}
    choices={LANGUAGE_CHOICES}
    current={getLanguage()}
    onChoose={(language) =>
      setLanguage(language).catch(() =>
        showToast('error', t('settings.languageFailed'), t('common.pleaseTryAgain')),
      )
    }
  />
);

const THEME_NAMES = words({ light: 'settings.light', dark: 'settings.dark', system: 'settings.system' });
const THEME_ICONS = { light: 'light_mode', dark: 'dark_mode', system: 'devices' };

export function AppearanceRow() {
  const current = useSyncExternalStore(subscribeToTheme, getTheme);
  return (
    <ChoiceRow
      icon={THEME_ICONS[current]}
      title={t('settings.appearance')}
      note={t('settings.appearanceAbout')}
      choices={THEMES.map((value) => ({
        value,
        name: THEME_NAMES[value],
        icon: THEME_ICONS[value],
        about: value === 'system' && t('settings.systemAbout'),
      }))}
      current={current}
      onChoose={setTheme}
    />
  );
}
