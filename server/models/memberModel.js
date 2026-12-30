const db = require('../config/database');

const stmts = {
  selectAll: db.prepare('SELECT * FROM store_members ORDER BY createdAt DESC'),
  selectByWorkplace: db.prepare('SELECT * FROM store_members WHERE workplaceId = ? ORDER BY createdAt DESC'),
  selectByWorkplaceAndStore: db.prepare("SELECT * FROM store_members WHERE workplaceId = ? AND (storeId = ? OR storeId = 'all') ORDER BY name ASC"),
  selectByStore: db.prepare("SELECT * FROM store_members WHERE storeId = ? OR storeId = 'all' ORDER BY name ASC"),
  selectByEmail: db.prepare('SELECT * FROM store_members WHERE LOWER(email) = LOWER(?)'),
  selectByClerkUserId: db.prepare('SELECT * FROM store_members WHERE clerkUserId = ?'),
  selectById: db.prepare('SELECT * FROM store_members WHERE id = ?'),
  selectByIdAndWorkplace: db.prepare('SELECT * FROM store_members WHERE id = ? AND workplaceId = ?'),
  insert: db.prepare(`
    INSERT INTO store_members (id, workplaceId, clerkUserId, email, name, role, storeId, status, passwordHash, createdBy, createdAt, emailVerified)
    VALUES (@id, @workplaceId, @clerkUserId, @email, @name, @role, @storeId, @status, @passwordHash, @createdBy, @createdAt, @emailVerified)
  `),
  update: db.prepare(`
    UPDATE store_members SET
      name = @name,
      role = @role,
      storeId = @storeId,
      status = @status
    WHERE id = @id
  `),
  updatePassword: db.prepare('UPDATE store_members SET passwordHash = ? WHERE id = ?'),
  setClerkUserId: db.prepare('UPDATE store_members SET clerkUserId = ? WHERE id = ?'),
  setEmailVerified: db.prepare('UPDATE store_members SET emailVerified = ? WHERE id = ?'),
  setEmailVerifiedByEmail: db.prepare('UPDATE store_members SET emailVerified = ? WHERE LOWER(email) = LOWER(?)'),
  delete: db.prepare('DELETE FROM store_members WHERE id = ?'),
  deleteByIdAndWorkplace: db.prepare('DELETE FROM store_members WHERE id = ? AND workplaceId = ?'),
  deleteByEmail: db.prepare('DELETE FROM store_members WHERE LOWER(email) = LOWER(?)'),
  reassignStore: db.prepare('UPDATE store_members SET storeId = ? WHERE storeId = ?'),
  reassignStoreInWorkplace: db.prepare('UPDATE store_members SET storeId = ? WHERE workplaceId = ? AND storeId = ?'),
  count: db.prepare('SELECT COUNT(*) as count FROM store_members'),
  countByWorkplace: db.prepare('SELECT COUNT(*) as count FROM store_members WHERE workplaceId = ?')
};

const memberModel = {
  findAll() {
    return stmts.selectAll.all();
  },

  findByWorkplace(workplaceId) {
    if (!workplaceId) return [];
    return stmts.selectByWorkplace.all(workplaceId);
  },

  findByWorkplaceAndStore(workplaceId, storeId) {
    if (!workplaceId) return [];
    if (!storeId || storeId === 'all') {
      return stmts.selectByWorkplace.all(workplaceId);
    }
    return stmts.selectByWorkplaceAndStore.all(workplaceId, storeId);
  },

  findByStore(storeId) {
    return stmts.selectByStore.all(storeId);
  },

  findByEmail(email) {
    if (!email) return null;
    return stmts.selectByEmail.get(email.trim().toLowerCase());
  },

  findByClerkUserId(clerkUserId) {
    if (!clerkUserId) return null;
    return stmts.selectByClerkUserId.get(String(clerkUserId).trim());
  },

  findById(id) {
    if (!id) return null;
    return stmts.selectById.get(id);
  },

  findByIdAndWorkplace(id, workplaceId) {
    if (!id || !workplaceId) return null;
    return stmts.selectByIdAndWorkplace.get(id, workplaceId);
  },

  create(member) {
    const data = {
      id: member.id,
      workplaceId: member.workplaceId || '',
      clerkUserId: member.clerkUserId || '',
      email: (member.email || '').trim().toLowerCase(),
      name: (member.name || '').trim(),
      role: member.role || 'staff',
      storeId: member.storeId || 'all',
      status: member.status || 'active',
      passwordHash: member.passwordHash || '',
      createdBy: member.createdBy || '',
      createdAt: member.createdAt || new Date().toISOString(),
      emailVerified: member.emailVerified !== undefined ? (member.emailVerified ? 1 : 0) : 1
    };
    stmts.insert.run(data);
    return data;
  },

  update(member) {
    stmts.update.run(member);
    return member;
  },

  updatePassword(id, passwordHash) {
    const info = stmts.updatePassword.run(passwordHash, id);
    return info.changes > 0;
  },

  setClerkUserId(id, clerkUserId) {
    if (!id) return;
    stmts.setClerkUserId.run(clerkUserId || '', id);
  },

  setEmailVerified(id, verified = 1) {
    const info = stmts.setEmailVerified.run(verified ? 1 : 0, id);
    return info.changes > 0;
  },

  setEmailVerifiedByEmail(email, verified = 1) {
    if (!email) return false;
    const info = stmts.setEmailVerifiedByEmail.run(verified ? 1 : 0, email.trim().toLowerCase());
    return info.changes > 0;
  },

  delete(id) {
    const info = stmts.delete.run(id);
    return info.changes > 0;
  },

  deleteByIdAndWorkplace(id, workplaceId) {
    const info = stmts.deleteByIdAndWorkplace.run(id, workplaceId);
    return info.changes > 0;
  },

  deleteByEmail(email) {
    if (!email) return false;
    const info = stmts.deleteByEmail.run(email.trim().toLowerCase());
    return info.changes > 0;
  },

  reassignStore(fromStoreId, toStoreId = 'all') {
    const info = stmts.reassignStore.run(toStoreId, fromStoreId);
    return info.changes;
  },

  reassignStoreInWorkplace(workplaceId, fromStoreId, toStoreId = 'all') {
    const info = stmts.reassignStoreInWorkplace.run(toStoreId, workplaceId, fromStoreId);
    return info.changes;
  },

  count(workplaceId = null) {
    if (workplaceId) {
      return stmts.countByWorkplace.get(workplaceId)?.count || 0;
    }
    return stmts.count.get().count;
  }
};

module.exports = memberModel;
