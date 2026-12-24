import { t } from '../i18n/t.js';

/** A label says itself when its field may be left out: "Menu (optional)", "Rent for two (₹, optional)". */
const marks = () => {
  const word = t('common.optionalWord');
  return [`(${word})`, `, ${word})`];
};

export const isOptional = (label) => marks().some((mark) => label.includes(mark));

/** "Menu (optional)" -> "Menu"; "Rent for two (₹, optional)" -> "Rent for two (₹)". */
export function withoutOptional(label) {
  const [whole, part] = marks();
  return label.replace(whole, '').replace(part, ')').trim();
}
