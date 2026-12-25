import { useState } from 'react';
import { AskLabel } from '../../components/AskLabel.jsx';
import { HeadPhoto } from '../../components/FeatureHead.jsx';
import { ChoiceCards, Field, Select } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { APPLY_BY, EMPLOYMENT_TYPES, EXPERIENCE, JOB_CATEGORIES, SALARY_PER } from '../../config/jobs.js';
import { toDateBox } from '../../lib/tenaliTime.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { CountedText, StepCard } from '../listings/StepParts.jsx';
import { checkBy, JOB_RULES } from '../review/formRules.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, PhotosStep, ReviewedForm } from '../review/ReviewedForm.jsx';
import { t } from '../../i18n/t.js';

const toNumber = (value) => (value ? Number(value) : undefined);

function toBody(form, photos) {
  const raw = Object.fromEntries(new FormData(form));
  return {
    ...raw,
    salaryFrom: toNumber(raw.salaryFrom),
    salaryTo: toNumber(raw.salaryTo),
    photoIds: photos.map((photo) => photo.id),
  };
}

/** Where people apply, and the address of the page when it is not here. */
function ApplyBy({ job, errors }) {
  const [by, setBy] = useState(job?.applyBy ?? 'mana');
  return (
    <>
      <div onChange={(event) => event.target.name === 'applyBy' && setBy(event.target.value)}>
        <ChoiceCards
          label={<AskLabel>{t('jobs.whereDoPeopleApply')}</AskLabel>}
          name="applyBy"
          options={APPLY_BY}
          defaultValue={job?.applyBy ?? 'mana'}
          error={errors.applyBy}
        />
      </div>
      {by === 'mana' ? (
        <p className="text-small text-ink-muted">{t('jobs.applicationsComeToYourActivity')}</p>
      ) : (
        <Field
          label={<AskLabel>{t('jobs.pageWherePeopleApply')}</AskLabel>}
          name="applyUrl"
          type="url"
          inputMode="url"
          maxLength={500}
          hint={t('jobs.itMustStartWithHttps')}
          defaultValue={job?.applyUrl ?? undefined}
          error={errors.applyUrl}
        />
      )}
    </>
  );
}

function stepsOf(job) {
  const bound = (errors, name) => ({
    name,
    defaultValue: job?.[name] ?? undefined,
    error: errors[name],
  });
  const choice = (errors, name, label, mark, options) => (
    <Select
      mark={mark}
      label={<AskLabel>{label}</AskLabel>}
      options={{ '': t('common.choose'), ...options }}
      {...bound(errors, name)}
      defaultValue={job?.[name] ?? ''}
    />
  );
  const pay = (errors, name, label) => (
    <Field
      label={<AskLabel>{label}</AskLabel>}
      mark="currency_rupee"
      type="number"
      inputMode="numeric"
      min={1}
      {...bound(errors, name)}
    />
  );
  const points = (errors, name, label) => (
    <CountedText
      label={<AskLabel>{label}</AskLabel>}
      maxLength={2000}
      hint={t('jobs.oneToALine')}
      {...bound(errors, name)}
    />
  );
  return [
    {
      label: t('jobs.theJob'),
      next: t('jobs.nextDescription'),
      fields: ['title', 'company', 'category', 'employmentType', 'experience'],
      draw: ({ errors }) => (
        <StepCard icon="work" title={t('jobs.theJob')}>
          <Field
            label={<AskLabel>{t('jobs.jobTitle')}</AskLabel>}
            maxLength={100}
            hint={t('jobs.forExampleShopAssistant')}
            {...bound(errors, 'title')}
          />
          <Field
            label={<AskLabel>{t('jobs.companyName')}</AskLabel>}
            mark="storefront"
            maxLength={100}
            {...bound(errors, 'company')}
          />
          {choice(errors, 'category', t('common.category'), 'category', JOB_CATEGORIES)}
          {choice(errors, 'employmentType', t('jobs.employmentType'), 'work', EMPLOYMENT_TYPES)}
          {choice(errors, 'experience', t('jobs.experienceNeeded'), 'star', EXPERIENCE)}
        </StepCard>
      ),
    },
    {
      label: t('jobs.description'),
      next: t('jobs.nextSalaryAndPlace'),
      fields: ['description', 'responsibilities', 'qualifications'],
      draw: ({ errors }) => (
        <StepCard icon="description" title={t('jobs.aboutTheJob')}>
          <CountedText
            label={<AskLabel>{t('jobs.jobDescription')}</AskLabel>}
            maxLength={3000}
            {...bound(errors, 'description')}
          />
          {points(errors, 'responsibilities', t('jobs.responsibilitiesOptional'))}
          {points(errors, 'qualifications', t('jobs.qualificationsOptional'))}
        </StepCard>
      ),
    },
    {
      label: t('jobs.salaryAndPlace'),
      next: t('jobs.nextApplying'),
      fields: ['salaryFrom', 'salaryTo', 'salaryPer', 'workingHours', 'locality', 'address'],
      draw: ({ errors }) => (
        <>
          <StepCard icon="currency_rupee" title={t('jobs.salaryAndHours')}>
            <div className="grid grid-cols-2 gap-3">
              {pay(errors, 'salaryFrom', t('jobs.salaryFromOptional'))}
              {pay(errors, 'salaryTo', t('jobs.upToOptional'))}
            </div>
            <Select
              label={t('jobs.salaryIsFor')}
              mark="calendar_month"
              name="salaryPer"
              options={SALARY_PER}
              defaultValue={job?.salaryPer ?? 'month'}
              error={errors.salaryPer}
            />
            <Field
              label={<AskLabel>{t('jobs.workingHoursOptional')}</AskLabel>}
              mark="schedule"
              maxLength={120}
              hint={t('jobs.forExample10AmTo')}
              {...bound(errors, 'workingHours')}
            />
          </StepCard>
          <StepCard icon="location_on" title={t('common.location')}>
            <LocalitySelect
              label={<AskLabel>{t('common.locality')}</AskLabel>}
              mark="location_on"
              defaultValue={job?.locality}
              emptyLabel={t('common.chooseALocality')}
              error={errors.locality}
            />
            <Field
              label={<AskLabel>{t('common.addressOptional')}</AskLabel>}
              mark="location_on"
              maxLength={160}
              {...bound(errors, 'address')}
            />
          </StepCard>
        </>
      ),
    },
    {
      label: t('jobs.applying'),
      fields: ['applyBy', 'applyUrl', 'deadline', 'photoIds', 'phone', 'email'],
      draw: (shared) => (
        <>
          <StepCard icon="send" title={t('jobs.howPeopleApply')}>
            <ApplyBy job={job} errors={shared.errors} />
            <Field
              label={<AskLabel>{t('jobs.lastDayToApplyOptional')}</AskLabel>}
              type="date"
              {...bound(shared.errors, 'deadline')}
              defaultValue={toDateBox(job?.deadline)}
            />
          </StepCard>
          <PhotosStep
            {...shared}
            purpose="job"
            max={1}
            title={t('jobs.companyLogo')}
            hint={t('jobs.optionalASquarePictureLooks')}
            phone={job?.phone}
            phoneLabel={t('common.phoneNumberOptional')}
          >
            <Field
              label={<AskLabel>{t('jobs.emailOptional')}</AskLabel>}
              mark="mail"
              type="email"
              maxLength={254}
              hint={t('jobs.giveAPhoneNumberOr')}
              {...bound(shared.errors, 'email')}
            />
          </PhotosStep>
        </>
      ),
    },
  ];
}

const JobForm = ({ job }) => (
  <ReviewedForm
    kind={KINDS.job}
    item={job}
    toBody={toBody}
    check={checkBy(JOB_RULES)}
    steps={stepsOf(job)}
    title={t('jobs.postAJob')}
    about={t('jobs.findPeopleInTenaliTo')}
    art={<HeadPhoto name="bose-road" />}
  />
);

export const NewJobPage = () => (
  <SignedIn title={t('jobs.postAJob')} icon="work" reason={t('jobs.signInToPostA')} hasOwnTop>
    {() => <JobForm />}
  </SignedIn>
);

export const EditJobPage = () => (
  <EditReviewed kind={KINDS.job} icon="work">
    {(job) => <JobForm key={job.id} job={job} />}
  </EditReviewed>
);
