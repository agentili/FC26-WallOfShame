import type { APIRoute } from 'astro';
import { getMatches } from '../../lib/storage';
import { computeLeaderboard } from '../../lib/stats';
import type { SortBy } from '../../types';

export const GET: APIRoute = async ({ url }: { url: URL }) => {
  try {
    const matches = await getMatches();
    const sortBy = (url.searchParams.get('sort') as SortBy) || 'points';
    const leaderboard = computeLeaderboard(matches, sortBy);
    return new Response(JSON.stringify(leaderboard), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch leaderboard' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};