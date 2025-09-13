import initSqlJs from 'sql.js';

class DatabaseManager {
  constructor() {
    this.db = null;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      const SQL = await initSqlJs({
        locateFile: file => `https://sql.js.org/dist/${file}`
      });
      
      this.db = new SQL.Database();
      this.createTables();
      this.initialized = true;
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  createTables() {
    const createAlbumsTable = `
      CREATE TABLE IF NOT EXISTS albums (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        date TEXT NOT NULL,
        sort_order INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `;

    const createPhotosTable = `
      CREATE TABLE IF NOT EXISTS photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        album_id INTEGER NOT NULL,
        filename TEXT NOT NULL,
        filepath TEXT NOT NULL,
        title TEXT,
        description TEXT,
        date_taken TEXT,
        file_size INTEGER,
        width INTEGER,
        height INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (album_id) REFERENCES albums (id) ON DELETE CASCADE
      );
    `;

    this.db.run(createAlbumsTable);
    this.db.run(createPhotosTable);
  }

  createAlbum(name, date) {
    const stmt = this.db.prepare('INSERT INTO albums (name, date, sort_order) VALUES (?, ?, ?)');
    const result = stmt.run(name, date, Date.now());
    stmt.free();
    return result;
  }

  getAlbums() {
    const stmt = this.db.prepare('SELECT * FROM albums ORDER BY sort_order ASC, date DESC, name ASC');
    const result = stmt.all();
    stmt.free();
    return result;
  }

  getAlbum(id) {
    const stmt = this.db.prepare('SELECT * FROM albums WHERE id = ?');
    const result = stmt.get(id);
    stmt.free();
    return result;
  }

  updateAlbum(id, name, date) {
    const stmt = this.db.prepare('UPDATE albums SET name = ?, date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    const result = stmt.run(name, date, id);
    stmt.free();
    return result;
  }

  updateAlbumSortOrder(id, sortOrder) {
    const stmt = this.db.prepare('UPDATE albums SET sort_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    const result = stmt.run(sortOrder, id);
    stmt.free();
    return result;
  }

  updateAlbumSortOrders(updates) {
    const stmt = this.db.prepare('UPDATE albums SET sort_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    this.db.run('BEGIN TRANSACTION');
    
    try {
      updates.forEach(({ id, sortOrder }) => {
        stmt.run(sortOrder, id);
      });
      
      this.db.run('COMMIT');
      stmt.free();
      return true;
    } catch (error) {
      this.db.run('ROLLBACK');
      stmt.free();
      throw error;
    }
  }

  deleteAlbum(id) {
    const stmt = this.db.prepare('DELETE FROM albums WHERE id = ?');
    const result = stmt.run(id);
    stmt.free();
    return result;
  }

  addPhoto(albumId, filename, filepath, metadata = {}) {
    const stmt = this.db.prepare(`
      INSERT INTO photos (album_id, filename, filepath, title, description, date_taken, file_size, width, height)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      albumId,
      filename,
      filepath,
      metadata.title || null,
      metadata.description || null,
      metadata.date_taken || null,
      metadata.file_size || null,
      metadata.width || null,
      metadata.height || null
    );
    stmt.free();
    return result;
  }

  getPhotos(albumId) {
    const stmt = this.db.prepare('SELECT * FROM photos WHERE album_id = ? ORDER BY date_taken DESC, filename ASC');
    const result = stmt.all(albumId);
    stmt.free();
    return result;
  }

  getPhoto(id) {
    const stmt = this.db.prepare('SELECT * FROM photos WHERE id = ?');
    const result = stmt.get(id);
    stmt.free();
    return result;
  }

  updatePhoto(id, updates) {
    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(id);
    
    const stmt = this.db.prepare(`UPDATE photos SET ${setClause} WHERE id = ?`);
    const result = stmt.run(...values);
    stmt.free();
    return result;
  }

  deletePhoto(id) {
    const stmt = this.db.prepare('DELETE FROM photos WHERE id = ?');
    const result = stmt.run(id);
    stmt.free();
    return result;
  }

  exportData() {
    return this.db.export();
  }

  importData(data) {
    this.db = new SQL.Database(data);
  }

  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.initialized = false;
    }
  }
}

export const dbManager = new DatabaseManager();