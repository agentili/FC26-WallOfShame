import { defineDb, defineTable, column } from 'astro:db';

export const Match = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    date: column.text(),
    teamA_p1: column.text(),
    teamA_p2: column.text(),
    teamB_p1: column.text(),
    teamB_p2: column.text(),
    result: column.text(),
    winner: column.text({ optional: true }),
    createdAt: column.text()
  }
});

export const db = defineDb({
  tables: { Match }
});

export type MatchRow = {
  id: string;
  date: string;
  teamA_p1: string;
  teamA_p2: string;
  teamB_p1: string;
  teamB_p2: string;
  result: string;
  winner?: string;
  createdAt: string;
};
export type MatchInsert = Omit<MatchRow, 'id' | 'createdAt'> & { id?: string; createdAt?: string };