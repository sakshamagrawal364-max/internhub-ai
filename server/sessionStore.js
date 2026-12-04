const session = require('express-session');

class SQLiteSessionStore extends session.Store {
  constructor(db, options = {}) {
    super();
    this.db = db;
    this.ttl = options.ttl || 86400 * 7;

    this.timer = setInterval(() => {
      this.db
        .prepare('DELETE FROM sessions WHERE expired <= ?')
        .run(Math.floor(Date.now() / 1000))
        .catch(() => {});
    }, 15 * 60 * 1000);
    if (this.timer.unref) this.timer.unref();
  }

  async get(sid, callback) {
    try {
      const now = Math.floor(Date.now() / 1000);
      const row = await this.db.prepare('SELECT sess FROM sessions WHERE sid = ? AND expired > ?').get(sid, now);
      if (!row) return callback(null, null);
      callback(null, JSON.parse(row.sess));
    } catch (err) {
      callback(err);
    }
  }

  async set(sid, sess, callback) {
    try {
      const maxAge = sess && sess.cookie && sess.cookie.maxAge ? sess.cookie.maxAge / 1000 : this.ttl;
      const expired = Math.floor(Date.now() / 1000 + maxAge);
      await this.db
        .prepare(
          'INSERT INTO sessions (sid, sess, expired) VALUES (?, ?, ?) ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = excluded.expired'
        )
        .run(sid, JSON.stringify(sess), expired);
      callback && callback(null);
    } catch (err) {
      callback && callback(err);
    }
  }

  async destroy(sid, callback) {
    try {
      await this.db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      callback && callback(null);
    } catch (err) {
      callback && callback(err);
    }
  }
}

module.exports = SQLiteSessionStore;
