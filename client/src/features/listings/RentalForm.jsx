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

const PARTS = [BasicDetailsStep, VehicleInformationStep, RentalConditionsStep, VehiclePhotosContactStep];

/** Rents out a bike or a car, or edits the given one. */
export const RentalForm = (props) => (
  <StepForm
    {...props}
    steps={RENTAL_STEPS}
    parts={PARTS}
    title={LISTING_TYPES[props.typeKey].action}
    about={`List your ${VEHICLES[props.typeKey].noun} and start earning.`}
    art={<VehicleArt type={props.typeKey} />}
    submit={`Submit ${VEHICLES[props.typeKey].noun} for approval`}
    editNote="Your changes are checked first, unless you only change whether it is available."
  />
);
