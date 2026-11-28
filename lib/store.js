import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { profiles } from './profiles.js';

const viewer = 0;
export function createStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS swipes (
      actor INTEGER NOT NULL, target INTEGER NOT NULL,
      choice TEXT NOT NULL CHECK(choice IN ('like','pass')),
      PRIMARY KEY(actor,target)
    );`);
  const insert = db.prepare('INSERT INTO swipes VALUES (?,?,?) ON CONFLICT(actor,target) DO NOTHING');
  for (const id of [1, 4, 9, 14, 21, 29]) insert.run(id, viewer, 'like');
  const incoming = db.prepare("SELECT 1 FROM swipes WHERE actor=? AND target=0 AND choice='like'");
  const outgoing = db.prepare('SELECT choice FROM swipes WHERE actor=0 AND target=?');
  function feed() {
    const seen = new Set(db.prepare('SELECT target FROM swipes WHERE actor=0').all().map(r => r.target));
    return profiles.filter(p => !seen.has(p.id));
  }
  function matches() {
    const mutual = db.prepare(`SELECT a.target FROM swipes a JOIN swipes b
      ON a.target=b.actor AND a.actor=b.target
      WHERE a.actor=0 AND a.choice='like' AND b.choice='like' ORDER BY a.rowid DESC`).all();
    return mutual.map(r => profiles.find(p => p.id === r.target));
  }
  function swipe(id, choice) {
    if (!Number.isInteger(id) || !['like','pass'].includes(choice)) return { status: 400, error: 'Invalid swipe.' };
    if (!profiles.some(p => p.id === id)) return { status: 404, error: 'Unknown profile.' };
    db.exec('BEGIN IMMEDIATE');
    try {
      const { changes } = insert.run(viewer, id, choice);
      const conflict = !changes && outgoing.get(id).choice !== choice;
      const createdMatch = Boolean(changes && choice === 'like' && incoming.get(id));
      db.exec('COMMIT');
      return conflict ? { status: 409, error: 'This profile has already been swiped.' } : { createdMatch };
    } catch (err) { db.exec('ROLLBACK'); throw err; }
  }
  return { feed, matches, swipe, close: () => db.close() };
}
export function store() {
  return globalThis.coyStore ??= createStore(process.env.COY_DB || resolve('data/coy.sqlite'));
}
