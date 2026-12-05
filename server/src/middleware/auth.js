import { ApiError } from '../utils/ApiError.js';
import { verifySessionToken } from '../utils/session.js';

const userColumns = 'id, email, role, full_name, phone, is_active, token_version';

export async function authenticate(req, res, next) {
  try {
    const token = req.cookies.pharmalink_session;
    if (!token) throw new ApiError(401, 'Authentication required');

    const { userId, tokenVersion } = verifySessionToken(token);
    const [[user]] = await req.app.locals.pool.query(
      `SELECT ${userColumns} FROM users WHERE id = ?`,
      [userId],
    );
    if (!user || !user.is_active || user.token_version !== tokenVersion) {
      throw new ApiError(401, 'Authentication required');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function optionalAuthenticate(req, res, next) {
  if (!req.cookies.pharmalink_session) return next();
  return authenticate(req, res, next);
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    next();
  };
}

export function authorizePharmacy({ permissions = [] } = {}) {
  return async (req, res, next) => {
    try {
      if (!['pharmacy_owner', 'pharmacy_employee'].includes(req.user?.role)) {
        throw new ApiError(403, 'Pharmacy access required');
      }
      const pharmacyId = Number(req.params.pharmacyId ?? req.body?.pharmacyId);
      if (!Number.isSafeInteger(pharmacyId) || pharmacyId < 1) {
        throw new ApiError(400, 'A valid pharmacyId is required');
      }
      req.pharmacyId = pharmacyId;

      if (req.user.role === 'pharmacy_owner') {
        const [[pharmacy]] = await req.app.locals.pool.query(
          'SELECT id FROM pharmacies WHERE id = ? AND owner_user_id = ?',
          [pharmacyId, req.user.id],
        );
        if (!pharmacy) throw new ApiError(403, 'You do not have access to this pharmacy');
        return next();
      }

      const [[employee]] = await req.app.locals.pool.query(
        `SELECT permissions FROM pharmacy_employees
         WHERE user_id = ? AND pharmacy_id = ? AND is_active = TRUE`,
        [req.user.id, pharmacyId],
      );
      if (!employee) throw new ApiError(403, 'You do not have access to this pharmacy');
      const granted = typeof employee.permissions === 'string'
        ? JSON.parse(employee.permissions)
        : employee.permissions;
      if (permissions.some((permission) => granted?.[permission] !== true)) {
        throw new ApiError(403, 'You do not have permission to perform this action');
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
