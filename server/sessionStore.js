const session = require('express-session');

class SQLiteSessionStore extends session.Store {
  constructor(db, options = {}) {
    super();
    this.db = db;
    this.ttl = options.ttl || 86400 * 7; // 7 days in seconds

    this.getStmt = db.prepare('SELECT sess FROM sessions WHERE sid = ? AND expired > ?');
    this.setStmt = db.prepare(
      'INSERT INTO sessions (sid, sess, expired) VALUES (?, ?, ?) ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = excluded.expired'
    );
    this.destroyStmt = db.prepare('DELETE FROM sessions WHERE sid = ?');
    this.cleanupStmt = db.prepare('DELETE FROM sessions WHERE expired <= ?');

    // Periodic cleanup every 15 minutes
    this.timer = setInterval(() => {
      try {
        this.cleanupStmt.run(Math.floor(Date.now() / 1000));
      } catch (_) {
        // Ignore cleanup errors on shutdown
      }
    }, 15 * 60 * 1000);
    if (this.timer.unref) this.timer.unref();
  }

  get(sid, callback) {
    try {
      const now = Math.floor(Date.now() / 1000);
      const row = this.getStmt.get(sid, now);
      if (!row) return callback(null, null);
      callback(null, JSON.parse(row.sess));
    } catch (err) {
      callback(err);
    }
  }

  set(sid, sess, callback) {
    try {
      const maxAge = sess && sess.cookie && sess.cookie.maxAge ? sess.cookie.maxAge / 1000 : this.ttl;
      const expired = Math.floor(Date.now() / 1000 + maxAge);
      this.setStmt.run(sid, JSON.stringify(sess), expired);
      callback && callback(null);
    } catch (err) {
      callback && callback(err);
    }
  }

  destroy(sid, callback) {
    try {
      this.destroyStmt.run(sid);
      callback && callback(null);
    } catch (err) {
      callback && callback(err);
    }
  }
}

module.exports = SQLiteSessionStore;
