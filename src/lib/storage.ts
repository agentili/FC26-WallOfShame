// Simple JSON file storage for matches
// This replaces Astro DB for simpler deployment

import fs from 'node:fs/promises';
import path from 'node:path';
import type { Match } from '../types';

const DATA_FILE = path.join(process.cwd(), 'data', 'matches.json');

async function ensureDataDir(): Promise<void> {
  const dir = path.dirname(DATA_FILE);
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch {
    // Directory may already exist
  }
}

async function readMatches(): Promise<Match[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function writeMatches(matches: Match[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(DATA_FILE, JSON.stringify(matches, null, 2));
}

export async function getMatches(): Promise<Match[]> {
  return readMatches();
}

export async function addMatch(match: Match): Promise<Match> {
  const matches = await readMatches();
  matches.unshift(match); // Add to beginning (newest first)
  await writeMatches(matches);
  return match;
}

export async function deleteMatch(id: string): Promise<{ success: boolean }> {
  const matches = await readMatches();
  const filtered = matches.filter((m) => m.id !== id);
  await writeMatches(filtered);
  return { success: true };
}