import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorizePharmacy } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './controller.js';
import {
  createListingSchema, listingParamsSchema, medicineParamsSchema, pharmacyParamsSchema,
  publicListingQuerySchema, updateAvailabilitySchema, updatePriceSchema,
} from './validation.js';

export const listingsRouter = Router();

listingsRouter.get('/medicine/:medicineId', validate(medicineParamsSchema, 'params'), controller.listPublicByMedicine);
listingsRouter.get('/pharmacy/:pharmacyId', validate(pharmacyParamsSchema, 'params'),
  validate(publicListingQuerySchema, 'query'), controller.listPublicByPharmacy);

listingsRouter.get('/pharmacy/:pharmacyId/manage', authenticate,
  authorizePharmacy({ permissions: ['view_listings'] }), controller.listManaged);
listingsRouter.post('/pharmacy/:pharmacyId', authenticate,
  authorizePharmacy({ permissions: ['manage_listings'] }), validate(createListingSchema), controller.create);
listingsRouter.patch('/pharmacy/:pharmacyId/:listingId/price', authenticate,
  authorizePharmacy({ permissions: ['manage_listings'] }), validate(listingParamsSchema, 'params'),
  validate(updatePriceSchema), controller.updatePrice);
listingsRouter.patch('/pharmacy/:pharmacyId/:listingId/availability', authenticate,
  authorizePharmacy({ permissions: ['manage_listings'] }), validate(listingParamsSchema, 'params'),
  validate(updateAvailabilitySchema), controller.updateAvailability);
listingsRouter.post('/pharmacy/:pharmacyId/:listingId/deactivate', authenticate,
  authorizePharmacy({ permissions: ['manage_listings'] }), validate(listingParamsSchema, 'params'), controller.deactivate);
