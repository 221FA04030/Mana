import { getLanguage, LANGUAGES } from '../i18n/t.js';

/** Numbers and dates in the chosen language. `english` is the locale whose way of writing English uses. */
export function inLanguage(Format, english, options) {
  const made = {};
  return (value) => {
    const language = getLanguage();
    made[language] ??= new Format(language === 'en' ? english : LANGUAGES[language].locale, options);
    return made[language].format(value);
  };
}
