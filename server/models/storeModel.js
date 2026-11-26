const db = require('../config/database');

const stmts = {
  selectAll: db.prepare('SELECT * FROM stores ORDER BY name ASC'),
  selectByWorkplace: db.prepare('SELECT * FROM stores WHERE workplaceId = ? ORDER BY name ASC'),
  selectById: db.prepare('SELECT * FROM stores WHERE id = ?'),
  selectByIdAndWorkplace: db.prepare('SELECT * FROM stores WHERE id = ? AND workplaceId = ?'),
  insert: db.prepare(`
    INSERT INTO stores (id, workplaceId, name, locationCode, address, phone, createdBy, createdAt)
    VALUES (@id, @workplaceId, @name, @locationCode, @address, @phone, @createdBy, @createdAt)
  `),
  delete: db.prepare('DELETE FROM stores WHERE id = ?'),
  deleteByIdAndWorkplace: db.prepare('DELETE FROM stores WHERE id = ? AND workplaceId = ?'),
  findByLocationCode: db.prepare('SELECT * FROM stores WHERE UPPER(locationCode) = UPPER(?)'),
  findByLocationCodeAndWorkplace: db.prepare('SELECT * FROM stores WHERE workplaceId = ? AND UPPER(locationCode) = UPPER(?)'),
  count: db.prepare('SELECT COUNT(*) as count FROM stores'),
  countByWorkplace: db.prepare('SELECT COUNT(*) as count FROM stores WHERE workplaceId = ?')
};

const storeModel = {
  findAll() {
    return stmts.selectAll.all();
  },

  findByWorkplace(workplaceId) {
    if (!workplaceId) return [];
    return stmts.selectByWorkplace.all(workplaceId);
  },

  findById(id) {
    if (!id) return null;
    return stmts.selectById.get(id);
  },

  findByIdAndWorkplace(id, workplaceId) {
    if (!id || !workplaceId) return null;
    return stmts.selectByIdAndWorkplace.get(id, workplaceId);
  },

  findByLocationCode(code) {
    if (!code) return null;
    return stmts.findByLocationCode.get(code.trim().toUpperCase());
  },

  findByLocationCodeAndWorkplace(code, workplaceId) {
    if (!code || !workplaceId) return null;
    return stmts.findByLocationCodeAndWorkplace.get(workplaceId, code.trim().toUpperCase());
  },

  create(store) {
    const data = {
      id: store.id,
      workplaceId: store.workplaceId || '',
      name: store.name,
      locationCode: store.locationCode,
      address: store.address || '',
      phone: store.phone || '',
      createdBy: store.createdBy || '',
      createdAt: store.createdAt || new Date().toISOString()
    };
    stmts.insert.run(data);
    return data;
  },

  delete(id) {
    const info = stmts.delete.run(id);
    return info.changes > 0;
  },

  deleteByIdAndWorkplace(id, workplaceId) {
    const info = stmts.deleteByIdAndWorkplace.run(id, workplaceId);
    return info.changes > 0;
  },

  count(workplaceId = null) {
    if (workplaceId) {
      return stmts.countByWorkplace.get(workplaceId)?.count || 0;
    }
    return stmts.count.get().count;
  }
};

module.exports = storeModel;
