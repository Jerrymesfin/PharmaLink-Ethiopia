import { ListingsEmployeesDatabase } from './listingsEmployeesDatabase.js';

export class AdminReportsDatabase extends ListingsEmployeesDatabase {
  addReport({ reporterUserId = null, description = 'Incorrect information reported', targetType = 'medicine', targetId = 1, status = 'open', actionTaken = null } = {}) {
    const id = this.nextId++;
    this.reports.set(id, {
      id, reporter_user_id: reporterUserId, description, target_type: targetType, target_id: targetId,
      status, action_taken: actionTaken, created_at: new Date(), updated_at: new Date(),
    });
    return this.reports.get(id);
  }

  async query(originalSql, params = []) {
    const sql = originalSql.replace(/\s+/g, ' ').trim();
    const reportRow = (report) => {
      const reporter = this.users.get(report.reporter_user_id);
      return {
        ...report, reporter_email: reporter?.email ?? null, reporter_name: reporter?.full_name ?? null,
      };
    };

    if (sql === 'SELECT id FROM medicines WHERE id = ?'
      || sql === 'SELECT id FROM pharmacies WHERE id = ?'
      || sql === 'SELECT id FROM listings WHERE id = ?') {
      const collection = sql.includes('medicines') ? this.medicines : sql.includes('pharmacies') ? this.pharmacies : this.listings;
      return [collection.has(Number(params[0])) ? [{ id: Number(params[0]) }] : []];
    }
    if (sql.startsWith('INSERT INTO reports')) {
      const id = this.nextId++;
      this.reports.set(id, {
        id, reporter_user_id: params[0], description: params[1], target_type: params[2], target_id: params[3],
        status: 'open', action_taken: null, created_at: new Date(), updated_at: new Date(),
      });
      return [{ insertId: id, affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT r.id, r.reporter_user_id')) {
      if (sql.includes('WHERE r.id = ?')) {
        const report = this.reports.get(Number(params[0]));
        return [report ? [reportRow(report)] : []];
      }
      let rows = [...this.reports.values()];
      let filterIndex = 0;
      const hasStatus = sql.includes('r.status = ?');
      const hasTarget = sql.includes('r.target_type = ?');
      if (hasStatus) rows = rows.filter((report) => report.status === params[filterIndex]);
      if (hasStatus) filterIndex += 1;
      if (hasTarget) rows = rows.filter((report) => report.target_type === params[filterIndex]);
      const offset = Number(params.at(-1));
      const limit = Number(params.at(-2));
      return [rows.reverse().slice(offset, offset + limit).map(reportRow)];
    }
    if (sql.startsWith('SELECT COUNT(*) AS total FROM reports r')) {
      let rows = [...this.reports.values()];
      let filterIndex = 0;
      if (sql.includes('r.status = ?')) {
        rows = rows.filter((report) => report.status === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('r.target_type = ?')) rows = rows.filter((report) => report.target_type === params[filterIndex]);
      return [[{ total: rows.length }]];
    }
    if (sql.startsWith('SELECT status, action_taken FROM reports WHERE id = ? FOR UPDATE')) {
      const report = this.reports.get(Number(params[0]));
      return [report ? [{ status: report.status, action_taken: report.action_taken }] : []];
    }
    if (sql.startsWith('UPDATE reports SET status = ?, action_taken = ? WHERE id = ?')) {
      const report = this.reports.get(Number(params[2]));
      if (!report) return [{ affectedRows: 0 }];
      report.status = params[0];
      report.action_taken = params[1];
      report.updated_at = new Date();
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT role, full_name, phone, is_active FROM users WHERE id = ? FOR UPDATE')) {
      const user = this.users.get(Number(params[0]));
      return [user ? [{ role: user.role, full_name: user.full_name, phone: user.phone, is_active: user.is_active }] : []];
    }
    if (sql.startsWith('UPDATE users SET full_name = ?, phone = ?, is_active = ?, token_version = token_version + ? WHERE id = ?')) {
      const user = this.users.get(Number(params[4]));
      if (!user) return [{ affectedRows: 0 }];
      user.full_name = params[0];
      user.phone = params[1];
      user.is_active = params[2];
      user.token_version += params[3];
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('SELECT u.id, u.email, u.role')) {
      let rows = [...this.users.values()];
      if (sql.includes('WHERE u.id = ?')) rows = rows.filter((user) => user.id === params[0]);
      let filterIndex = 0;
      if (sql.includes('u.role = ?')) {
        rows = rows.filter((user) => user.role === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('u.is_active = ?')) {
        rows = rows.filter((user) => user.is_active === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('u.email LIKE ?')) {
        const query = params[filterIndex].slice(1, -1).toLowerCase();
        rows = rows.filter((user) => [user.email, user.full_name, user.phone]
          .some((value) => value?.toLowerCase().includes(query)));
      }
      return [rows.map((user) => {
        const pharmacy = [...this.pharmacies.values()].find((entry) => entry.owner_user_id === user.id);
        return {
          ...user, pharmacy_id: pharmacy?.id ?? null, pharmacy_name: pharmacy?.name ?? null,
          verification_status: pharmacy?.verification_status ?? null,
        };
      })];
    }
    if (sql.startsWith('SELECT COUNT(*) AS total FROM users u')) {
      let rows = [...this.users.values()];
      let filterIndex = 0;
      if (sql.includes('u.role = ?')) {
        rows = rows.filter((user) => user.role === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('u.is_active = ?')) {
        rows = rows.filter((user) => user.is_active === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('u.email LIKE ?')) {
        const query = params[filterIndex].slice(1, -1).toLowerCase();
        rows = rows.filter((user) => [user.email, user.full_name, user.phone]
          .some((value) => value?.toLowerCase().includes(query)));
      }
      return [[{ total: rows.length }]];
    }
    if (sql.startsWith('SELECT a.id, a.admin_user_id')) {
      let rows = [...this.auditLogs.values()];
      let filterIndex = 0;
      if (sql.includes('a.action = ?')) {
        rows = rows.filter((log) => log.action === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('a.entity_type = ?')) {
        rows = rows.filter((log) => log.entity_type === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('a.entity_id = ?')) rows = rows.filter((log) => log.entity_id === params[filterIndex]);
      const offset = Number(params.at(-1));
      const limit = Number(params.at(-2));
      return [rows.reverse().slice(offset, offset + limit).map((log) => ({
        ...log, admin_email: this.users.get(log.admin_user_id)?.email,
      }))];
    }
    if (sql.startsWith('SELECT COUNT(*) AS total FROM audit_logs a')) {
      let rows = [...this.auditLogs.values()];
      let filterIndex = 0;
      if (sql.includes('a.action = ?')) {
        rows = rows.filter((log) => log.action === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('a.entity_type = ?')) {
        rows = rows.filter((log) => log.entity_type === params[filterIndex]);
        filterIndex += 1;
      }
      if (sql.includes('a.entity_id = ?')) rows = rows.filter((log) => log.entity_id === params[filterIndex]);
      return [[{ total: rows.length }]];
    }
    return super.query(originalSql, params);
  }
}
