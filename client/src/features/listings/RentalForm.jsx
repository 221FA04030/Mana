import { LISTING_TYPES } from '../../config/listingTypes.js';
import { RENTAL_STEPS } from './listingSteps.js';
import {
  BasicDetailsStep,
  RentalConditionsStep,
  VehicleInformationStep,
  VehiclePhotosContactStep,
  VEHICLES,
} from './RentalSteps.jsx';
import { StepForm } from './StepForm.jsx';
import { VehicleArt } from './VehicleArt.jsx';
import { t } from '../../i18n/t.js';

const PARTS = [BasicDetailsStep, VehicleInformationStep, RentalConditionsStep, VehiclePhotosContactStep];

/** Rents out a bike or a car, or edits the given one. */
export const RentalForm = (props) => (
  <StepForm
    {...props}
    steps={RENTAL_STEPS}
    parts={PARTS}
    title={LISTING_TYPES[props.typeKey].action}
    about={t('listings.listYourNounAndStart', { noun: VEHICLES[props.typeKey].noun })}
    art={<VehicleArt type={props.typeKey} />}
    submit={t('listings.submitNounForApproval', { noun: VEHICLES[props.typeKey].noun })}
    editNote={t('listings.yourChangesAreCheckedFirst')}
  />
);
