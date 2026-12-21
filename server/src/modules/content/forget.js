import { Favourite } from '../favourites/favourite.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Report } from '../reports/report.model.js';

/** After something is deleted: nothing may keep pointing at it. */
export const forgetContent = (targetId) =>
  Promise.all([Favourite, Notification, Report].map((Model) => Model.deleteMany({ targetId })));
