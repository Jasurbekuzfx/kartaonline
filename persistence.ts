/**
 * Ma'lumotlarni saqlash joyi:
 *  - DATABASE_URL berilsa — Postgres (masalan Neon bepul bazasi): butun holat bitta qatorda JSON sifatida;
 *  - aks holda — data/users.json fayli (lokal ishlash uchun).
 * Render'ning bepul tarifida disk vaqtinchalik, shuning uchun u yerda DATABASE_URL kerak.
 */
import fs from 'fs';
import path from 'path';
import pg from 'pg';

export interface Persistence {
  readonly kind: string;
  load(): Promise<string | null>;
  save(json: string): Promise<void>;
  close(): Promise<void>;
}

class FilePersistence implements Persistence {
  readonly kind = 'fayl';
  private dir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  private file = path.join(this.dir, 'users.json');
  async load() {
    try {
      return fs.readFileSync(this.file, 'utf8');
    } catch {
      return null;
    }
  }
  async save(json: string) {
    fs.mkdirSync(this.dir, { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, json);
    fs.renameSync(tmp, this.file);
  }
  async close() {}
}

class PgPersistence implements Persistence {
  readonly kind = 'postgres';
  private pool: pg.Pool;
  private ready: Promise<void>;
  constructor(url: string) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    this.pool = new pg.Pool({
      connectionString: url,
      max: 3,
      ssl: local || /sslmode=disable/.test(url) ? undefined : { rejectUnauthorized: false },
    });
    this.pool.on('error', (e) => console.error('[db] ulanish xatosi', e.message));
    this.ready = this.pool
      .query('CREATE TABLE IF NOT EXISTS karta_store (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())')
      .then(() => undefined);
  }
  async load() {
    await this.ready;
    const r = await this.pool.query<{ data: string }>('SELECT data FROM karta_store WHERE id = $1', ['main']);
    return r.rows[0]?.data ?? null;
  }
  async save(json: string) {
    await this.ready;
    await this.pool.query(
      'INSERT INTO karta_store (id, data, updated_at) VALUES ($1, $2, now()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()',
      ['main', json]
    );
  }
  async close() {
    await this.pool.end();
  }
}

export function createPersistence(): Persistence {
  const url = process.env.DATABASE_URL;
  return url ? new PgPersistence(url) : new FilePersistence();
}
