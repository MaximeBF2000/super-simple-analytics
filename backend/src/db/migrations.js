import db from './db.js'
import bcrypt from 'bcrypt'
import config from '../config/config.js'

/**
 * Exécute toutes les migrations pour créer les tables et index
 */
export async function runMigrations() {
  try {
    console.log('Running migrations...')

    // Table users
    await db.runAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `)
    console.log('✓ Table users created')

    // Table sites
    await db.runAsync(`
      CREATE TABLE IF NOT EXISTS sites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        domain TEXT NOT NULL,
        tracking_id TEXT UNIQUE NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `)
    console.log('✓ Table sites created')

    // Index sur user_id pour sites
    await db.runAsync(`
      CREATE INDEX IF NOT EXISTS idx_sites_user_id ON sites(user_id)
    `)
    console.log('✓ Index idx_sites_user_id created')

    // Table pageviews
    await db.runAsync(`
      CREATE TABLE IF NOT EXISTS pageviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site_id INTEGER NOT NULL,
        occurred_at DATETIME NOT NULL,
        url_path TEXT NOT NULL,
        referrer TEXT,
        referrer_domain TEXT,
        user_agent TEXT,
        device_type TEXT,
        os TEXT,
        browser TEXT,
        country TEXT,
        session_id TEXT,
        visitor_id TEXT,
        session_started_at DATETIME,
        language TEXT,
        timezone TEXT,
        timezone_offset INTEGER,
        screen_width INTEGER,
        screen_height INTEGER,
        is_unique_session INTEGER NOT NULL DEFAULT 0,
        ip_hash TEXT,
        ip_country TEXT,
        ip_region TEXT,
        ip_city TEXT,
        latitude REAL,
        longitude REAL,
        FOREIGN KEY (site_id) REFERENCES sites(id)
      )
    `)
    console.log('✓ Table pageviews created')

    // Migration : ajouter les colonnes os et browser si elles n'existent pas
    try {
      await db.runAsync('ALTER TABLE pageviews ADD COLUMN os TEXT')
      console.log('✓ Column os added')
    } catch (e) {
      // Colonne existe déjà, ignorer
    }

    try {
      await db.runAsync('ALTER TABLE pageviews ADD COLUMN browser TEXT')
      console.log('✓ Column browser added')
    } catch (e) {
      // Colonne existe déjà, ignorer
    }

    // Columns added over time
    await addColumnIfMissing('pageviews', 'visitor_id', 'TEXT')
    await addColumnIfMissing('pageviews', 'session_started_at', 'DATETIME')
    await addColumnIfMissing('pageviews', 'language', 'TEXT')
    await addColumnIfMissing('pageviews', 'timezone', 'TEXT')
    await addColumnIfMissing('pageviews', 'timezone_offset', 'INTEGER')
    await addColumnIfMissing('pageviews', 'screen_width', 'INTEGER')
    await addColumnIfMissing('pageviews', 'screen_height', 'INTEGER')
    await addColumnIfMissing('pageviews', 'ip_country', 'TEXT')
    await addColumnIfMissing('pageviews', 'ip_region', 'TEXT')
    await addColumnIfMissing('pageviews', 'ip_city', 'TEXT')
    await addColumnIfMissing('pageviews', 'latitude', 'REAL')
    await addColumnIfMissing('pageviews', 'longitude', 'REAL')

    // Index sur (site_id, occurred_at)
    await db.runAsync(`
      CREATE INDEX IF NOT EXISTS idx_pageviews_site_occurred 
      ON pageviews(site_id, occurred_at)
    `)
    console.log('✓ Index idx_pageviews_site_occurred created')

    // Index sur (site_id, url_path)
    await db.runAsync(`
      CREATE INDEX IF NOT EXISTS idx_pageviews_site_url 
      ON pageviews(site_id, url_path)
    `)
    console.log('✓ Index idx_pageviews_site_url created')

    // Index sur (site_id, referrer_domain)
    await db.runAsync(`
      CREATE INDEX IF NOT EXISTS idx_pageviews_site_referrer 
      ON pageviews(site_id, referrer_domain)
    `)
    console.log('✓ Index idx_pageviews_site_referrer created')

    await db.runAsync(`
      CREATE INDEX IF NOT EXISTS idx_pageviews_site_session
      ON pageviews(site_id, session_id)
    `)
    console.log('✓ Index idx_pageviews_site_session created')

    await db.runAsync(`
      CREATE INDEX IF NOT EXISTS idx_pageviews_site_visitor
      ON pageviews(site_id, visitor_id)
    `)
    console.log('✓ Index idx_pageviews_site_visitor created')

    console.log('All migrations completed successfully')

    // Seed utilisateur admin si la table users est vide
    await seedAdminUser()
  } catch (error) {
    console.error('Error running migrations:', error)
    throw error
  }
}

async function addColumnIfMissing(table, column, type) {
  try {
    await db.runAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
    console.log(`✓ Column ${column} added to ${table}`)
  } catch (err) {
    if (!String(err?.message || '').includes('duplicate column name')) {
      throw err
    }
  }
}

/**
 * Crée un utilisateur admin si la table users est vide
 */
async function seedAdminUser() {
  try {
    const result = await db.getAsync('SELECT COUNT(*) as count FROM users')

    if (result.count === 0) {
      const passwordHash = await bcrypt.hash(config.adminPassword, 10)

      await db.runAsync(
        'INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, datetime("now"))',
        [config.adminEmail, passwordHash]
      )

      console.log(`✓ Admin user created: ${config.adminEmail}`)
    } else {
      console.log('✓ Admin user already exists, skipping seed')
    }
  } catch (error) {
    console.error('Error seeding admin user:', error)
    throw error
  }
}
