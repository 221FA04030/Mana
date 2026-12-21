import { inputClass } from './Field.jsx';

export const TextArea = ({ label, ...input }) => (
  <label className="flex flex-col gap-1 text-[13px] font-bold">
    {label}
    <textarea rows={4} className={`${inputClass} h-auto py-2.5 font-normal`} {...input} />
  </label>
);
