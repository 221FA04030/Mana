import { AppError } from '../../utils/AppError.js';
import { isStaff } from '../access/access.js';
import { moduleOf } from '../access/permissions.js';
import { Setting } from './settings.model.js';

const KEEP_MS = 5000;

export const readSettings = async () =>
  ((await Setting.findById('platform')) ?? new Setting()).toObject({ versionKey: false });

/** The settings, asked for at most every few seconds because every request needs them. */
export function createSettings({ settingsKeepMs = KEEP_MS }) {
  let known;
  let until = 0;
  return {
    async get() {
      if (Date.now() >= until) {
        known = await readSettings();
        until = Date.now() + settingsKeepMs;
      }
      return known;
    },
    forget() {
      until = 0;
    },
  };
}

/** Puts the settings on the request. In maintenance only staff get past it; signing in stays possible. */
export const withSettings = (settings) => async (req, _res, next) => {
  req.settings = await settings.get();
  next();
};

export function refuseInMaintenance(req, _res, next) {
  const { maintenance, maintenanceMessage } = req.settings;
  if (maintenance && !isStaff(req.user)) {
    const message = maintenanceMessage || 'Mana Tenali is being looked after. Please come back soon.';
    throw new AppError(503, 'maintenance', message);
  }
  next();
}

export const isOn = (settings, module) => settings.features[module] !== false;

/** For the routes of one kind of content: a feature that is switched off neither lists nor accepts anything. */
export const requireFeature = (kind, typeOf) => (req, _res, next) => {
  const module = moduleOf(kind, typeOf(req));
  if (module && !isOn(req.settings, module))
    throw AppError.forbidden('This part of Mana Tenali is switched off.');
  next();
};
