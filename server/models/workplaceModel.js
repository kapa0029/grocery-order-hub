const db = require('../config/database');

const stmts = {
  selectById: db.prepare('SELECT * FROM workplaces WHERE id = ?'),
  selectByCreatedBy: db.prepare('SELECT * FROM workplaces WHERE createdBy = ?'),
  insert: db.prepare(`
    INSERT INTO workplaces (id, name, createdBy, createdAt)
    VALUES (@id, @name, @createdBy, @createdAt)
  `),
  update: db.prepare(`
    UPDATE workplaces SET name = @name WHERE id = @id
  `),
  delete: db.prepare('DELETE FROM workplaces WHERE id = ?'),
  count: db.prepare('SELECT COUNT(*) as count FROM workplaces')
};

const workplaceModel = {
  findById(id) {
    if (!id) return null;
    return stmts.selectById.get(id);
  },

  findByCreatedBy(memberId) {
    if (!memberId) return null;
    return stmts.selectByCreatedBy.get(memberId);
  },

  create(workplace) {
    stmts.insert.run(workplace);
    return workplace;
  },

  update(workplace) {
    stmts.update.run(workplace);
    return workplace;
  },

  delete(id) {
    const info = stmts.delete.run(id);
    return info.changes > 0;
  },

  count() {
    return stmts.count.get().count;
  }
};

module.exports = workplaceModel;

