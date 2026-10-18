const db = require('../config/database');

const stmts = {
  selectAll: db.prepare('SELECT * FROM stores ORDER BY name ASC'),
  selectById: db.prepare('SELECT * FROM stores WHERE id = ?'),
  insert: db.prepare(`
    INSERT INTO stores (id, name, locationCode, address, phone, createdAt)
    VALUES (@id, @name, @locationCode, @address, @phone, @createdAt)
  `),
  delete: db.prepare('DELETE FROM stores WHERE id = ?'),
  count: db.prepare('SELECT COUNT(*) as count FROM stores')
};

const storeModel = {
  findAll() {
    return stmts.selectAll.all();
  },

  findById(id) {
    return stmts.selectById.get(id);
  },

  create(store) {
    stmts.insert.run(store);
    return store;
  },

  delete(id) {
    const info = stmts.delete.run(id);
    return info.changes > 0;
  },

  count() {
    return stmts.count.get().count;
  }
};

module.exports = storeModel;
