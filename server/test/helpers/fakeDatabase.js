function duplicateEntry() {
  return Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' });
}

export class FakeDatabase {
  users = new Map();
  pharmacies = new Map();
  employees = new Map();
  medicines = new Map();
  listings = new Map();
  verificationDocuments = new Map();
  auditLogs = new Map();
  reports = new Map();
  nextId = 1;
  nextMedicineId = 1;
  nextDocumentId = 1;

  async addUser({ email, passwordHash = 'unused-hash', role = 'customer', fullName = null, phone = null, isActive = true, tokenVersion = 0 }) {
    const id = this.nextId++;
    this.users.set(id, {
      id, email, password_hash: passwordHash, role, full_name: fullName,
      phone, is_active: isActive, token_version: tokenVersion,
    });
    return this.users.get(id);
  }

  addMedicine({ name, description = null, strength = '', dosageForm = '', isActive = true }) {
    const id = this.nextMedicineId++;
    const medicine = {
      id, name, description, strength, dosage_form: dosageForm, is_active: isActive,
      created_at: new Date(), updated_at: new Date(),
    };
    this.medicines.set(id, medicine);
    return medicine;
  }

  addListing({ pharmacyId, medicineId, price = '10.00', availabilityStatus = 'in_stock', isActive = true }) {
    const id = this.nextId++;
    const listing = {
      id, pharmacy_id: pharmacyId, medicine_id: medicineId, price,
      availability_status: availabilityStatus, available_quantity: 10,
      availability_updated_at: new Date(), is_active: isActive,
    };
    this.listings.set(id, listing);
    return listing;
  }

  async query(originalSql, params = []) {
    const sql = originalSql.replace(/\s+/g, ' ').trim();
    const userById = () => {
      const user = this.users.get(Number(params.at(-1)));
      return user ? [{ ...user }] : [];
    };

    if (sql.startsWith('SELECT id, email, role, full_name, phone, is_active, token_version FROM users WHERE email = ?')) {
      const user = [...this.users.values()].find((entry) => entry.email === params[0]);
      return user ? [[{ ...user }]] : [[]];
    }
    if (sql.startsWith('INSERT INTO users')) {
      if ([...this.users.values()].some((user) => user.email === params[0])) throw duplicateEntry();
      const user = await this.addUser({
        email: params[0], passwordHash: params[1], fullName: params[2], phone: params[3],
        role: sql.includes("'pharmacy_employee'") ? 'pharmacy_employee' : 'customer',
      });
      return [{ insertId: user.id, affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT id, email, role, full_name, phone, is_active, token_version FROM users WHERE id = ?')) {
      return [userById()];
    }
    if (sql.startsWith('SELECT id, email, role, full_name, phone, is_active, token_version, password_hash FROM users WHERE email = ?')) {
      const user = [...this.users.values()].find((entry) => entry.email === params[0]);
      return [user ? [{ ...user }] : []];
    }
    if (sql.startsWith('SELECT id FROM users WHERE email = ?')) {
      return [[...this.users.values()].filter((user) => user.email === params[0]).map(({ id }) => ({ id }))];
    }
    if (sql.startsWith('SELECT password_hash, token_version FROM users WHERE id = ?')) {
      const user = this.users.get(Number(params[0]));
      return [user ? [{ password_hash: user.password_hash, token_version: user.token_version }] : []];
    }
    if (sql.startsWith('UPDATE users SET token_version = token_version + 1 WHERE id = ?')) {
      const user = this.users.get(Number(params[0]));
      if (!user) return [{ affectedRows: 0 }];
      user.token_version += 1;
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('UPDATE users SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone) WHERE id = ?')) {
      const user = this.users.get(Number(params[2]));
      if (!user) return [{ affectedRows: 0 }];
      const changed = (params[0] !== null && params[0] !== user.full_name)
        || (params[1] !== null && params[1] !== user.phone);
      if (params[0] !== null) user.full_name = params[0];
      if (params[1] !== null) user.phone = params[1];
      return [{ affectedRows: changed ? 1 : 0 }];
    }
    if (sql.startsWith('UPDATE users SET email = ?, password_hash = ?, token_version = token_version + 1 WHERE id = ? AND token_version = ?')) {
      const user = this.users.get(Number(params[2]));
      if (!user || user.token_version !== params[3]) return [{ affectedRows: 0 }];
      user.email = params[0];
      user.password_hash = params[1];
      user.token_version += 1;
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT id FROM pharmacies WHERE id = ? AND owner_user_id = ?')) {
      const pharmacy = this.pharmacies.get(Number(params[0]));
      return [pharmacy && (pharmacy.owner_user_id ?? pharmacy.ownerUserId) === params[1] ? [{ id: pharmacy.id }] : []];
    }
    if (sql.startsWith('SELECT permissions FROM pharmacy_employees WHERE user_id = ? AND pharmacy_id = ? AND is_active = TRUE')) {
      const employee = [...this.employees.values()].find((entry) =>
        entry.userId === params[0] && entry.pharmacyId === params[1] && entry.isActive);
      return [employee ? [{ permissions: employee.permissions }] : []];
    }
    if (sql.startsWith('SELECT role FROM users WHERE id = ? FOR UPDATE')) {
      const user = this.users.get(Number(params[0]));
      return [user ? [{ role: user.role }] : []];
    }
    if (sql.startsWith('INSERT INTO pharmacies')) {
      if ([...this.pharmacies.values()].some((pharmacy) =>
        (pharmacy.owner_user_id ?? pharmacy.ownerUserId) === params[0])) throw duplicateEntry();
      const id = this.nextId++;
      this.pharmacies.set(id, {
        id, owner_user_id: params[0], name: params[1], address: params[2], city: params[3],
        phone: params[4], operating_hours: params[5], verification_status: 'pending',
        rejection_reason: null, created_at: new Date(), updated_at: new Date(),
      });
      return [{ insertId: id, affectedRows: 1 }];
    }
    if (sql.startsWith("UPDATE users SET role = 'pharmacy_owner' WHERE id = ?")) {
      this.users.get(Number(params[0])).role = 'pharmacy_owner';
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('INSERT INTO verification_documents')) {
      const id = this.nextDocumentId++;
      this.verificationDocuments.set(id, {
        id, pharmacy_id: params[0], file_path: params[1], original_name: params[2], created_at: new Date(),
      });
      return [{ insertId: id, affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT id, original_name, created_at FROM verification_documents')) {
      return [[...this.verificationDocuments.values()]
        .filter((document) => document.pharmacy_id === params[0])
        .map(({ id, original_name, created_at }) => ({ id, original_name, created_at }))];
    }
    if (sql.startsWith('SELECT id, pharmacy_id, file_path, original_name FROM verification_documents WHERE id = ?')) {
      const document = this.verificationDocuments.get(Number(params[0]));
      return [document ? [{ ...document }] : []];
    }
    if (sql.startsWith('SELECT * FROM pharmacies WHERE owner_user_id = ?')) {
      return [[...this.pharmacies.values()].filter((pharmacy) =>
        (pharmacy.owner_user_id ?? pharmacy.ownerUserId) === params[0])];
    }
    if (sql.startsWith('SELECT * FROM pharmacies WHERE id = ?')) {
      const pharmacy = this.pharmacies.get(Number(params[0]));
      return [pharmacy ? [{ ...pharmacy }] : []];
    }
    if (sql.startsWith('UPDATE pharmacies SET name = COALESCE(?, name)')) {
      const pharmacy = [...this.pharmacies.values()].find((entry) =>
        (entry.owner_user_id ?? entry.ownerUserId) === params[5]);
      if (!pharmacy) return [{ affectedRows: 0 }];
      ['name', 'address', 'city', 'phone', 'operating_hours'].forEach((key, index) => {
        if (params[index] !== null) pharmacy[key] = params[index];
      });
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT id FROM pharmacies WHERE owner_user_id = ?')) {
      return [[...this.pharmacies.values()]
        .filter((pharmacy) => (pharmacy.owner_user_id ?? pharmacy.ownerUserId) === params[0])
        .map(({ id }) => ({ id }))];
    }
    if (sql.startsWith('SELECT p.*, u.email AS owner_email')) {
      const statusIndex = sql.includes('WHERE p.verification_status = ?') ? 0 : -1;
      let rows = [...this.pharmacies.values()].filter((pharmacy) =>
        statusIndex < 0 || pharmacy.verification_status === params[statusIndex]);
      rows = rows.map((pharmacy) => {
        const owner = this.users.get(pharmacy.owner_user_id ?? pharmacy.ownerUserId);
        return { ...pharmacy, owner_email: owner.email, owner_name: owner.full_name };
      });
      if (sql.includes('WHERE p.id = ?')) rows = rows.filter((pharmacy) => pharmacy.id === params[0]);
      else rows = rows.slice(Number(params.at(-1)), Number(params.at(-1)) + Number(params.at(-2)));
      return [rows];
    }
    if (sql.startsWith('SELECT verification_status FROM pharmacies WHERE id = ? FOR UPDATE')) {
      const pharmacy = this.pharmacies.get(Number(params[0]));
      return [pharmacy ? [{ verification_status: pharmacy.verification_status }] : []];
    }
    if (sql.startsWith('UPDATE pharmacies SET verification_status = ?')) {
      const pharmacy = this.pharmacies.get(Number(params[2]));
      pharmacy.verification_status = params[0];
      pharmacy.rejection_reason = params[1];
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('INSERT INTO audit_logs')) {
      const id = this.nextId++;
      const literalEntity = sql.includes("'pharmacy'") || sql.includes("'report'");
      const entityIndex = literalEntity ? 2 : 1;
      this.auditLogs.set(id, {
        id, admin_user_id: params[0], action: literalEntity ? params[1] : 'account.updated',
        entity_type: literalEntity ? (sql.includes("'pharmacy'") ? 'pharmacy' : 'report') : 'user',
        entity_id: params[entityIndex], details: params[entityIndex + 1] == null ? null : JSON.parse(params[entityIndex + 1]), created_at: new Date(),
      });
      return [{ insertId: id, affectedRows: 1 }];
    }
    if (sql.startsWith('INSERT INTO medicines')) {
      const duplicate = [...this.medicines.values()].some((medicine) =>
        medicine.name === params[0] && medicine.strength === params[2] && medicine.dosage_form === params[3]);
      if (duplicate) throw duplicateEntry();
      const medicine = this.addMedicine({
        name: params[0], description: params[1], strength: params[2], dosageForm: params[3],
      });
      return [{ insertId: medicine.id, affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT COUNT(*) AS total FROM medicines m')) {
      const hasQuery = sql.includes('m.name LIKE ?');
      const hasCity = sql.includes('p.city = ?');
      let rows = [...this.medicines.values()].filter((medicine) => medicine.is_active);
      if (hasQuery) {
        const query = params[0].slice(1, -1).toLowerCase();
        rows = rows.filter((medicine) => [medicine.name, medicine.description, medicine.strength, medicine.dosage_form]
          .some((value) => value?.toLowerCase().includes(query)));
      }
      if (hasCity) {
        rows = rows.filter((medicine) => [...this.listings.values()].some((listing) => {
          const pharmacy = this.pharmacies.get(listing.pharmacy_id);
          return listing.medicine_id === medicine.id && listing.is_active
            && pharmacy?.verification_status === 'approved' && pharmacy.city === params[hasQuery ? 4 : 0];
        }));
      }
      return [[{ total: rows.length }]];
    }
    if (sql.startsWith('SELECT COUNT(*) AS total FROM medicines')) {
      let rows = [...this.medicines.values()];
      if (sql.includes('name LIKE ?')) {
        const query = params[0].slice(1, -1).toLowerCase();
        rows = rows.filter((medicine) => [medicine.name, medicine.strength, medicine.dosage_form]
          .some((value) => value.toLowerCase().includes(query)));
      }
      return [[{ total: rows.length }]];
    }
    if (sql.startsWith('SELECT COUNT(*) AS total FROM pharmacies p')) {
      const rows = [...this.pharmacies.values()].filter((pharmacy) =>
        !sql.includes('WHERE p.verification_status = ?') || pharmacy.verification_status === params[0]);
      return [[{ total: rows.length }]];
    }
    if (sql.includes('FROM medicines m')) {
      const hasQuery = sql.includes('m.name LIKE ?');
      const hasCity = sql.includes('p.city = ?');
      const qIndex = 0;
      const cityIndex = hasQuery ? 4 : 0;
      let rows = [...this.medicines.values()].filter((medicine) => medicine.is_active);
      if (hasQuery) {
        const query = params[qIndex].slice(1, -1).toLowerCase();
        rows = rows.filter((medicine) => [medicine.name, medicine.description, medicine.strength, medicine.dosage_form]
          .some((value) => value?.toLowerCase().includes(query)));
      }
      if (hasCity) {
        rows = rows.filter((medicine) => [...this.listings.values()].some((listing) => {
          const pharmacy = this.pharmacies.get(listing.pharmacy_id);
          return listing.medicine_id === medicine.id && listing.is_active
            && pharmacy?.verification_status === 'approved' && pharmacy.city === params[cityIndex];
        }));
      }
      const offset = Number(params.at(-1));
      const limit = Number(params.at(-2));
      return [rows.slice(offset, offset + limit)];
    }
    if (sql.startsWith('SELECT l.id, l.price')) {
      return [[...this.listings.values()].filter((listing) => {
        const pharmacy = this.pharmacies.get(listing.pharmacy_id);
        return listing.medicine_id === params[0] && listing.is_active
          && this.medicines.get(listing.medicine_id)?.is_active
          && pharmacy?.verification_status === 'approved';
      }).map((listing) => {
        const pharmacy = this.pharmacies.get(listing.pharmacy_id);
        return {
          ...listing, pharmacy_id: pharmacy.id, pharmacy_name: pharmacy.name,
          address: pharmacy.address, city: pharmacy.city, phone: pharmacy.phone,
          operating_hours: pharmacy.operating_hours, verification_status: pharmacy.verification_status,
        };
      })];
    }
    if (sql.startsWith('SELECT id, name, description, strength, dosage_form, is_active, created_at, updated_at')) {
      let rows = [...this.medicines.values()];
      if (sql.includes('WHERE id = ?')) rows = rows.filter((medicine) => medicine.id === params[0]);
      if (sql.includes('AND is_active = TRUE')) rows = rows.filter((medicine) => medicine.is_active);
      if (sql.includes('LIMIT ? OFFSET ?')) {
        if (sql.includes('name LIKE ?')) {
          const query = params[0].slice(1, -1).toLowerCase();
          rows = rows.filter((medicine) => [medicine.name, medicine.strength, medicine.dosage_form]
            .some((value) => value.toLowerCase().includes(query)));
        }
        const offset = Number(params.at(-1));
        const limit = Number(params.at(-2));
        rows = rows.slice(offset, offset + limit);
      }
      return [rows];
    }
    if (sql.startsWith('UPDATE medicines SET name = COALESCE(?, name)')) {
      const medicine = this.medicines.get(Number(params[4]));
      if (!medicine) return [{ affectedRows: 0 }];
      if ([...this.medicines.values()].some((entry) => entry.id !== medicine.id
        && entry.name === (params[0] ?? medicine.name)
        && entry.strength === (params[2] ?? medicine.strength)
        && entry.dosage_form === (params[3] ?? medicine.dosage_form))) throw duplicateEntry();
      ['name', 'description', 'strength', 'dosage_form'].forEach((key, index) => {
        if (params[index] !== null) medicine[key] = params[index];
      });
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('UPDATE medicines SET is_active = FALSE')) {
      const medicine = this.medicines.get(Number(params[0]));
      if (!medicine) return [{ affectedRows: 0 }];
      medicine.is_active = false;
      return [{ affectedRows: 1 }];
    }
    if (sql === 'SELECT 1') return [[{ 1: 1 }]];
    throw new Error(`Unexpected test database query: ${sql}`);
  }

  async getConnection() {
    let snapshot;
    return {
      query: (...args) => this.query(...args),
      beginTransaction: async () => {
        snapshot = {
          users: new Map([...this.users].map(([id, row]) => [id, { ...row }])),
          pharmacies: new Map([...this.pharmacies].map(([id, row]) => [id, { ...row }])),
          employees: new Map([...this.employees].map(([id, row]) => [id, { ...row }])),
          listings: new Map([...this.listings].map(([id, row]) => [id, { ...row }])),
          verificationDocuments: new Map([...this.verificationDocuments].map(([id, row]) => [id, { ...row }])),
          auditLogs: new Map([...this.auditLogs].map(([id, row]) => [id, { ...row }])),
          reports: new Map([...this.reports].map(([id, row]) => [id, { ...row }])),
        };
      },
      commit: async () => { snapshot = undefined; },
      rollback: async () => {
        this.users = snapshot.users;
        this.pharmacies = snapshot.pharmacies;
        this.employees = snapshot.employees;
        this.listings = snapshot.listings;
        this.verificationDocuments = snapshot.verificationDocuments;
        this.auditLogs = snapshot.auditLogs;
        this.reports = snapshot.reports;
        snapshot = undefined;
      },
      release() {},
    };
  }
}
