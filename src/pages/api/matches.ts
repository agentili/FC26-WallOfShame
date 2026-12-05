import type { APIRoute } from 'astro';
import { getMatches, addMatch, deleteMatch } from '../../lib/storage';
import type { Match, MatchResult, PlayerName } from '../../types';

export const GET: APIRoute = async () => {
  try {
    const matches = await getMatches();
    return new Response(JSON.stringify(matches), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error fetching matches:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch matches' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { date, teamA, teamB, result } = body as {
      date: string;
      teamA: [string, string];
      teamB: [string, string];
      result: MatchResult;
    };

    // Validazione base
    if (!date || !teamA || !teamB || !result) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const winner = result === 'teamA_win' ? 'teamA' : result === 'teamB_win' ? 'teamB' : 'draw';

    const newMatch: Match = {
      id,
      date,
      teamA: [teamA[0] as PlayerName, teamA[1] as PlayerName],
      teamB: [teamB[0] as PlayerName, teamB[1] as PlayerName],
      result,
      winner,
      createdAt
    };

    await addMatch(newMatch);

    return new Response(JSON.stringify(newMatch), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error creating match:', error);
    return new Response(JSON.stringify({ error: 'Failed to create match' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return new Response(JSON.stringify({ error: 'Missing match ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await deleteMatch(id);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error deleting match:', error);
    return new Response(JSON.stringify({ error: 'Failed to delete match' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};