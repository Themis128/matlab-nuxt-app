import { existsSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import Database from 'better-sqlite3';

/**
 * Product statistics computed from python_api/price_database.db — the same
 * SQLite source the /api/products endpoint (python_api) serves, so catalog
 * counts, brand filters and spec ranges always agree with the product list.
 *
 * The previous implementation parsed data/Mobiles Dataset (2025).csv with a
 * naive split(',') which corrupted every column after the first comma inside
 * a quoted field ("3,600mAh", "PKR 234,999") — yielding screen-size "years",
 * bogus price/ram/battery ranges and a 930-row count with duplicate brands.
 */

export interface ProductStats {
  totalRecords: number;
  totalModels: number;
  totalPhones: number;
  columns: string[];
  companies: string[];
  brands: string[];
  topBrands: Array<{ name: string; count: number; percentage: number }>;
  yearRange: { min: number; max: number };
  yearDistribution: Record<string, number>;
  priceRange: { min: number; max: number; avg: number };
  ramRange: { min: number; max: number; avg: number };
  ramOptions: number[];
  ramDistribution: Record<string, number>;
  batteryRange: { min: number; max: number; avg: number };
  screenRange: { min: number; max: number; avg: number };
  companyDistribution: Record<string, number>;
  averageSpecs: { price: number; ram: number; battery: number; screen: number };
}

interface ProductRow {
  company: string | null;
  model: string | null;
  ram: string | null;
  battery: string | null;
  screen_size: string | null;
  price_usa: number | null;
  launched_year: number | null;
}

let cachedStats: ProductStats | null = null;
let cachedRows: ProductRow[] | null = null;

function parseLeadingNumber(value: string | null | undefined): number | null {
  if (!value) return null;
  const m = String(value)
    .replace(/,/g, '')
    .match(/-?\d+(\.\d+)?/);
  if (!m) return null;
  const n = parseFloat(m[0]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseMah(value: string | null | undefined): number | null {
  if (!value) return null;
  const digits = String(value).replace(/[^0-9]/g, '');
  if (!digits) return null;
  const n = parseInt(digits, 10);
  return n > 0 ? n : null;
}

function rangeStats(values: number[]): { min: number; max: number; avg: number } {
  if (!values.length) return { min: 0, max: 0, avg: 0 };
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    avg: Math.round((sum / values.length) * 10) / 10,
  };
}

async function resolveDbPath(): Promise<string> {
  const fsPath = join(process.cwd(), 'python_api', 'price_database.db');
  if (existsSync(fsPath)) return fsPath;

  // Serverless fallback: the .db is bundled via nitro serverAssets.
  const raw = await useStorage('assets:product-db').getItemRaw('price_database.db');
  if (raw == null) {
    throw new Error('price_database.db not found on filesystem or in server assets');
  }
  const buf = typeof raw === 'string' ? Buffer.from(raw, 'binary') : Buffer.from(raw as Uint8Array);
  const tmpPath = join(tmpdir(), `price_database-${process.pid}.db`);
  writeFileSync(tmpPath, buf);
  return tmpPath;
}

async function loadRows(): Promise<ProductRow[]> {
  if (cachedRows) return cachedRows;
  const dbPath = await resolveDbPath();
  const db = new Database(dbPath, { readonly: true, fileMustExist: true });
  try {
    cachedRows = db
      .prepare(
        `SELECT company, model, ram, battery, screen_size, price_usa, launched_year
         FROM mobile_prices`
      )
      .all() as ProductRow[];
  } finally {
    db.close();
  }
  return cachedRows;
}

export async function getProductStats(): Promise<ProductStats> {
  if (cachedStats) return cachedStats;
  const rows = await loadRows();

  const companyCounts = new Map<string, number>();
  const yearDist: Record<string, number> = {};
  const ramDist: Record<string, number> = {};
  const prices: number[] = [];
  const rams: number[] = [];
  const batteries: number[] = [];
  const screens: number[] = [];
  const years: number[] = [];

  for (const row of rows) {
    if (row.company) {
      companyCounts.set(row.company, (companyCounts.get(row.company) ?? 0) + 1);
    }
    if (row.launched_year && row.launched_year > 0) {
      years.push(row.launched_year);
      const y = String(row.launched_year);
      yearDist[y] = (yearDist[y] ?? 0) + 1;
    }
    const ram = parseLeadingNumber(row.ram);
    if (ram != null) {
      rams.push(ram);
      const key = Number.isInteger(ram) ? String(ram) : ram.toFixed(1);
      ramDist[key] = (ramDist[key] ?? 0) + 1;
    }
    if (row.price_usa && row.price_usa > 0) prices.push(row.price_usa);
    const mah = parseMah(row.battery);
    if (mah != null) batteries.push(mah);
    const screen = parseLeadingNumber(row.screen_size);
    if (screen != null) screens.push(screen);
  }

  const total = rows.length;
  const companyDistribution: Record<string, number> = {};
  for (const [name, count] of companyCounts) companyDistribution[name] = count;

  const topBrands = [...companyCounts.entries()]
    .map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / total) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count);

  const price = rangeStats(prices);
  const ram = rangeStats(rams);
  const battery = rangeStats(batteries);
  const screen = rangeStats(screens);

  cachedStats = {
    totalRecords: total,
    totalModels: total,
    totalPhones: total,
    columns: [
      'Company Name',
      'Model Name',
      'RAM',
      'Battery Capacity',
      'Screen Size',
      'Launched Price (USA)',
      'Launched Year',
    ],
    companies: [...companyCounts.keys()].sort(),
    brands: [...companyCounts.keys()].sort(),
    topBrands,
    yearRange: { min: Math.min(...years), max: Math.max(...years) },
    yearDistribution: yearDist,
    priceRange: price,
    ramRange: ram,
    ramOptions: [...new Set(rams)].sort((a, b) => a - b),
    ramDistribution: ramDist,
    batteryRange: battery,
    screenRange: screen,
    companyDistribution,
    averageSpecs: {
      price: price.avg,
      ram: ram.avg,
      battery: battery.avg,
      screen: screen.avg,
    },
  };
  return cachedStats;
}
