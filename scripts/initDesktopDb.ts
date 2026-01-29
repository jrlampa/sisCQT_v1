/**
 * Database initialization script for Desktop mode
 * Applies migrations and creates default user
 */

import { PrismaClient } from '../prisma/generated/desktop/index.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDesktopDatabase() {
  const dbUrl = process.env.DESKTOP_DATABASE_URL;

  if (!dbUrl) {
    console.error('DESKTOP_DATABASE_URL not set');
    process.exit(1);
  }

  console.log('[Desktop DB] Initializing database:', dbUrl);

  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: dbUrl,
      },
    },
  });

  try {
    // Apply migrations
    const migrationsDir = path.join(__dirname, '..', 'prisma', 'migrations-desktop');
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    for (const file of migrationFiles) {
      console.log('[Desktop DB] Applying migration:', file);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');

      // SQLite não suporta múltiplas statements em uma query
      const statements = sql.split(';').filter(s => s.trim());

      for (const statement of statements) {
        if (statement.trim()) {
          await prisma.$executeRawUnsafe(statement + ';');
        }
      }
    }

    // Create default local user
    console.log('[Desktop DB] Creating default user...');
    await prisma.user.upsert({
      where: { email: 'local@desktop.siscqt' },
      update: {},
      create: {
        email: 'local@desktop.siscqt',
        name: 'Usuário Local (Desktop)',
        plan: 'Enterprise',
        authProvider: 'ENTRA',
      },
    });

    console.log('[Desktop DB] Database initialized successfully!');
  } catch (error) {
    console.error('[Desktop DB] Error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  initDesktopDatabase();
}

export { initDesktopDatabase };
