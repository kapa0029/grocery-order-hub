const db = require('../config/database');

const stmts = {
  selectAll: db.prepare('SELECT * FROM store_members ORDER BY createdAt DESC'),
  selectByStore: db.prepare("SELECT * FROM store_members WHERE storeId = ? OR storeId = 'all' ORDER BY name ASC"),
  selectByEmail: db.prepare('SELECT * FROM store_members WHERE LOWER(email) = LOWER(?)'),
  selectById: db.prepare('SELECT * FROM store_members WHERE id = ?'),
  insert: db.prepare(`
    INSERT INTO store_members (id, clerkUserId, email, name, role, storeId, status, passwordHash, createdAt)
    VALUES (@id, @clerkUserId, @email, @name, @role, @storeId, @status, @passwordHash, @createdAt)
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
  delete: db.prepare('DELETE FROM store_members WHERE id = ?'),
  count: db.prepare('SELECT COUNT(*) as count FROM store_members')
};

const memberModel = {
  findAll() {
    return stmts.selectAll.all();
  },

  findByStore(storeId) {
    return stmts.selectByStore.all(storeId);
  },

  findByEmail(email) {
    if (!email) return null;
    return stmts.selectByEmail.get(email.trim().toLowerCase());
  },

  findById(id) {
    return stmts.selectById.get(id);
  },

  create(member) {
    stmts.insert.run(member);
    return member;
  },

  update(member) {
    stmts.update.run(member);
    return member;
  },

  updatePassword(id, passwordHash) {
    const info = stmts.updatePassword.run(passwordHash, id);
    return info.changes > 0;
  },

  delete(id) {
    const info = stmts.delete.run(id);
    return info.changes > 0;
  },

  count() {
    return stmts.count.get().count;
  }
};

module.exports = memberModel;
