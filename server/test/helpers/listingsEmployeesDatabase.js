import assert from 'node:assert/strict';
import { FakeDatabase } from './fakeDatabase.js';

export class ListingsEmployeesDatabase extends FakeDatabase {
  async query(originalSql, params = []) {
    const sql = originalSql.replace(/\s+/g, ' ').trim();
    const scopedListing = () => [...this.listings.values()].find((listing) =>
      listing.id === params[0] && listing.pharmacy_id === params[1]);
    const managedListing = (listing) => {
      const medicine = this.medicines.get(listing.medicine_id);
      return {
        ...listing, medicine_name: medicine.name, strength: medicine.strength,
        dosage_form: medicine.dosage_form, description: medicine.description,
      };
    };

    if (sql.startsWith('SELECT verification_status FROM pharmacies WHERE id = ? FOR UPDATE')) {
      const pharmacy = this.pharmacies.get(Number(params[0]));
      return [pharmacy ? [{ verification_status: pharmacy.verification_status }] : []];
    }
    if (sql.startsWith('SELECT id FROM pharmacies WHERE id = ? AND owner_user_id = ? FOR UPDATE')) {
      const pharmacy = this.pharmacies.get(Number(params[0]));
      return [pharmacy && pharmacy.owner_user_id === params[1] ? [{ id: pharmacy.id }] : []];
    }
    if (sql.startsWith("SELECT id, verification_status FROM pharmacies WHERE id = ? AND verification_status = 'approved'")) {
      const pharmacy = this.pharmacies.get(Number(params[0]));
      return [pharmacy?.verification_status === 'approved' ? [{ id: pharmacy.id, verification_status: 'approved' }] : []];
    }
    if (sql.startsWith('SELECT id FROM medicines WHERE id = ? AND is_active = TRUE')) {
      const medicine = this.medicines.get(Number(params[0]));
      return [medicine?.is_active ? [{ id: medicine.id }] : []];
    }
    if (sql.startsWith('INSERT INTO listings')) {
      if (!this.medicines.get(params[1])?.is_active) {
        throw Object.assign(new Error('Inactive medicine'), { code: 'ER_NO_REFERENCED_ROW_2' });
      }
      if ([...this.listings.values()].some((listing) =>
        listing.pharmacy_id === params[0] && listing.medicine_id === params[1])) {
        throw Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' });
      }
      const id = this.nextId++;
      this.listings.set(id, {
        id, pharmacy_id: params[0], medicine_id: params[1], price: params[2],
        availability_status: params[3], available_quantity: params[4],
        availability_updated_at: new Date(), is_active: true, created_at: new Date(), updated_at: new Date(),
      });
      return [{ insertId: id, affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT l.id, l.pharmacy_id, l.medicine_id')) {
      if (sql.includes('WHERE l.id = ? AND l.pharmacy_id = ?')) {
        const listing = scopedListing();
        return [listing ? [managedListing(listing)] : []];
      }
      const offset = Number(params.at(-1));
      const limit = Number(params.at(-2));
      const includeActive = sql.includes('AND l.is_active = TRUE');
      let rows = [...this.listings.values()].filter((listing) =>
        listing.pharmacy_id === params[0] && (!includeActive || listing.is_active)
        && this.medicines.get(listing.medicine_id)?.is_active);
      if (sql.includes('l.pharmacy_id = ? ORDER BY m.name')) {
        rows = rows.sort((a, b) => this.medicines.get(a.medicine_id).name.localeCompare(this.medicines.get(b.medicine_id).name));
      } else {
        rows = rows.sort((a, b) => this.medicines.get(a.medicine_id).name.localeCompare(this.medicines.get(b.medicine_id).name));
      }
      if (sql.includes('LIMIT ? OFFSET ?')) {
        rows = rows.slice(offset, offset + limit);
      }
      return [rows.map(managedListing)];
    }
    if (sql.startsWith('SELECT COUNT(*) AS total FROM listings l JOIN medicines m')) {
      const rows = [...this.listings.values()].filter((listing) =>
        listing.pharmacy_id === params[0] && listing.is_active && this.medicines.get(listing.medicine_id)?.is_active);
      return [[{ total: rows.length }]];
    }
    if (sql.startsWith('SELECT l.id, l.price')) {
      const rows = [...this.listings.values()].filter((listing) => listing.medicine_id === params[0]
        && listing.is_active && this.medicines.get(listing.medicine_id)?.is_active
        && this.pharmacies.get(listing.pharmacy_id)?.verification_status === 'approved');
      rows.sort((a, b) => Number(a.price) - Number(b.price));
      return [rows.map((listing) => {
        const pharmacy = this.pharmacies.get(listing.pharmacy_id);
        return {
          ...listing, pharmacy_id: pharmacy.id, pharmacy_name: pharmacy.name, address: pharmacy.address,
          city: pharmacy.city, phone: pharmacy.phone, operating_hours: pharmacy.operating_hours,
          verification_status: pharmacy.verification_status,
        };
      })];
    }
    if (sql.startsWith('UPDATE listings SET price = ? WHERE id = ? AND pharmacy_id = ?')) {
      const listing = this.listings.get(Number(params[1]));
      if (!listing || listing.pharmacy_id !== params[2]) return [{ affectedRows: 0, changedRows: 0 }];
      const changed = listing.price !== params[0];
      listing.price = params[0];
      listing.updated_at = new Date();
      return [{ affectedRows: changed ? 1 : 0, changedRows: changed ? 1 : 0 }];
    }
    if (sql.startsWith('UPDATE listings SET availability_status = ?')) {
      const listing = this.listings.get(Number(params[2]));
      if (!listing || listing.pharmacy_id !== params[3]) return [{ affectedRows: 0, changedRows: 0 }];
      const changed = listing.availability_status !== params[0] || listing.available_quantity !== params[1];
      listing.availability_status = params[0];
      listing.available_quantity = params[1];
      listing.availability_updated_at = new Date(Math.max(Date.now(), new Date(listing.availability_updated_at).getTime() + 1));
      listing.updated_at = listing.availability_updated_at;
      return [{ affectedRows: changed ? 1 : 0, changedRows: changed ? 1 : 0 }];
    }
    if (sql.startsWith('UPDATE listings SET is_active = FALSE WHERE id = ? AND pharmacy_id = ?')) {
      const listing = this.listings.get(Number(params[0]));
      if (!listing || listing.pharmacy_id !== params[1]) return [{ affectedRows: 0, changedRows: 0 }];
      const changed = listing.is_active;
      listing.is_active = false;
      listing.updated_at = new Date();
      return [{ affectedRows: changed ? 1 : 0, changedRows: changed ? 1 : 0 }];
    }
    if (sql.startsWith('INSERT INTO pharmacy_employees')) {
      if ([...this.employees.values()].some((employee) => employee.userId === params[0])) {
        throw Object.assign(new Error('Duplicate employee'), { code: 'ER_DUP_ENTRY' });
      }
      const id = this.nextId++;
      this.employees.set(id, {
        id, userId: params[0], pharmacyId: params[1], permissions: params[2], isActive: true,
        created_at: new Date(),
      });
      return [{ insertId: id, affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT e.id, e.user_id')) {
      if (sql.includes('AND e.user_id = ?')) {
        const employee = [...this.employees.values()].find((entry) =>
          entry.pharmacyId === params[0] && entry.userId === params[1]);
        if (!employee) return [[]];
        const user = this.users.get(employee.userId);
        return [[{
          ...employee, user_id: employee.userId, pharmacy_id: employee.pharmacyId, is_active: employee.isActive,
          email: user.email, full_name: user.full_name, phone: user.phone,
        }]];
      }
      let rows = [...this.employees.values()].filter((employee) => employee.pharmacyId === params[0]);
      if (sql.includes('AND e.id = ?')) rows = rows.filter((employee) => employee.id === params[1]);
      return [rows.map((employee) => {
        const user = this.users.get(employee.userId);
        return {
          ...employee, user_id: employee.userId, pharmacy_id: employee.pharmacyId, is_active: employee.isActive,
          email: user.email, full_name: user.full_name, phone: user.phone,
        };
      })];
    }
    if (sql.startsWith('SELECT user_id, is_active FROM pharmacy_employees')) {
      const employee = [...this.employees.values()].find((entry) =>
        entry.id === params[0] && entry.pharmacyId === params[1]);
      return [employee ? [{ user_id: employee.userId, is_active: employee.isActive }] : []];
    }
    if (sql.startsWith('UPDATE pharmacy_employees SET is_active = FALSE WHERE id = ? AND pharmacy_id = ?')) {
      const employee = [...this.employees.values()].find((entry) =>
        entry.id === params[0] && entry.pharmacyId === params[1]);
      if (!employee) return [{ affectedRows: 0 }];
      const changed = employee.isActive;
      employee.isActive = false;
      return [{ affectedRows: changed ? 1 : 0 }];
    }
    return super.query(originalSql, params);
  }
}
