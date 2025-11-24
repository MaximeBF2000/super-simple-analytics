import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import config from '../config/config.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Résoudre le chemin de la DB (relatif au dossier backend)
const dbPath = config.databaseFile.startsWith('./') || config.databaseFile.startsWith('../')
  ? join(__dirname, '../../', config.databaseFile)
  : config.databaseFile;

// Créer la DB si elle n'existe pas
if (!existsSync(dbPath)) {
  console.log(`Creating database at ${dbPath}`);
}

// Ouvrir la connexion SQLite
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  }
  console.log(`Connected to SQLite database at ${dbPath}`);
  
  // Activer les foreign keys une fois la connexion établie
  db.run('PRAGMA foreign_keys = ON');
});

// Promisifier les méthodes courantes
db.getAsync = promisify(db.get.bind(db))
db.allAsync = promisify(db.all.bind(db))

// Wrapper spécial pour run qui retourne lastID et changes
db.runAsync = function(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) {
        reject(err)
      } else {
        resolve({
          lastID: this.lastID,
          changes: this.changes
        })
      }
    })
  })
}

export default db;

