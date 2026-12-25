import { AskLabel } from '../../components/AskLabel.jsx';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { Field, Form, FormError } from '../../components/Field.jsx';
import { t } from '../../i18n/t.js';
import { useMe } from '../auth/useAuth.js';
import { CountedText } from '../listings/StepParts.jsx';
import { useApply } from './useJob.js';

/** Applying inside ManaTenali: what is written here goes to the person who posted the job, and nobody else. */
export function ApplyDialog({ job, onClose }) {
  const { user } = useMe();
  const apply = useApply(job.id);
  const errors = apply.error?.fields ?? {};
  const ask = (name, label, more) => (
    <Field label={<AskLabel>{label}</AskLabel>} name={name} error={errors[name]} {...more} />
  );
  return (
    <Dialog title={t('jobs.applyForTitle', { title: job.title })} onClose={onClose} isSheet>
      <p className="text-small text-ink-muted">{t('jobs.onlyCompanySeesThis', { company: job.company })}</p>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          if (apply.isPending) return;
          apply.mutate(Object.fromEntries(new FormData(event.currentTarget)), { onSuccess: onClose });
        }}
      >
        {ask('name', t('jobs.yourName'), { autoComplete: 'name', maxLength: 60, defaultValue: user?.name })}
        {ask('email', t('jobs.email'), {
          type: 'email',
          autoComplete: 'email',
          maxLength: 254,
          defaultValue: user?.email,
        })}
        {ask('phone', t('common.phoneNumber'), { type: 'tel', autoComplete: 'tel', maxLength: 20 })}
        <CountedText
          label={<AskLabel>{t('jobs.messageOptional')}</AskLabel>}
          name="message"
          maxLength={1000}
          error={errors.message}
        />
        {ask('resumeUrl', t('jobs.linkToYourResumeOptional'), {
          type: 'url',
          inputMode: 'url',
          maxLength: 500,
          hint: t('jobs.forExampleAGoogleDrive'),
        })}
        <FormError error={apply.error} />
        <Button type="submit" size="lg" isBusy={apply.isPending}>
          {t('jobs.sendApplication')}
        </Button>
      </Form>
    </Dialog>
  );
}
