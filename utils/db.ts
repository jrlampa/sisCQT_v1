// utils/db.ts
import { PrismaClient } from '@prisma/client';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

// Pré-vê o erro na declaração global
declare global {
  var prisma: PrismaClient | undefined;
}

const isDesktop = process.env.SISCQT_DESKTOP_MODE === 'true';

let prismaInstance: PrismaClient | undefined = global.prisma;

if (!prismaInstance) {
  if (isDesktop) {
    try {
      console.log('[db] Initializing Desktop SQLite Client...');
      // Em produção (Electron/ASAR), o client gerado está em uma rota relativa diferente
      // da estrutura de dev. Tentamos resolver dinamicamente.
      // Estrutura Build: root -> dist/server/utils/db.js E root -> prisma/generated/desktop
      // Estrutura Dev: root -> utils/db.ts E root -> prisma/generated/desktop

      const isProd = process.env.NODE_ENV === 'production';
      const clientPath = isProd
        ? '../../../prisma/generated/desktop' // De dist/server/utils para root/prisma
        : '../prisma/generated/desktop';      // De utils para prisma

      const { PrismaClient: DesktopClient } = require(clientPath);

      if (!process.env.DESKTOP_DATABASE_URL) {
        console.warn('[db] DESKTOP_DATABASE_URL not set, defaulting to internal');
      }

      prismaInstance = new DesktopClient({
        datasources: {
          db: {
            url: process.env.DESKTOP_DATABASE_URL
          }
        },
        log: isProd ? ['warn', 'error'] : ['query', 'info', 'warn', 'error'],
      }) as PrismaClient;

      console.log('[db] Desktop Client initialized successfully');
    } catch (err) {
      console.error('[db] Failed to load Desktop Client:', err);
      // Fallback para o client padrão (pode falhar se schema não bater)
      prismaInstance = new PrismaClient();
    }
  } else {
    prismaInstance = new PrismaClient({
      log: process.env.NODE_ENV === 'production' ? ['warn', 'error'] : ['query', 'info', 'warn', 'error'],
    });
  }
}

export const prisma = prismaInstance!;

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}
