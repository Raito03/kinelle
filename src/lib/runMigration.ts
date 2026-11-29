// Imported first in main.tsx: runs before any module reads saved data
import { migrateAllStorage } from './migrateStorage';

migrateAllStorage();
