import {
  computeAsymmetricElo,
  createInitialSnapshot,
  type AsymmetricDuelResult,
  type GlobalEloSnapshot,
} from '../shared/elo.ts';
import { PLAYERS } from '../shared/players.ts';

const REDIS_KEY = 'mh:global_elo:v2';

declare global {
  var __mhGlobalStore: GlobalEloSnapshot | undefined;
  var __mhClientSpam: Record<string, number> | undefined;
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return { url: url.replace(/\/$/, ''), token };
  return null;
}

function hydrateSnapshot(raw?: Partial<GlobalEloSnapshot> | null): GlobalEloSnapshot {
  const base = createInitialSnapshot();
  if (!raw) return base;
  return {
    ratings: { ...base.ratings, ...(raw.ratings ?? {}) },
    pairVotes: raw.pairVotes ?? {},
    totalVotes: raw.totalVotes ?? 0,
  };
}

export async function readGlobalSnapshot(): Promise<{
  snapshot: GlobalEloSnapshot;
  persistence: 'redis' | 'memory';
}> {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const resp = await fetch(`${redis.url}/get/${encodeURIComponent(REDIS_KEY)}`, {
        headers: { Authorization: `Bearer ${redis.token}` },
      });
      if (resp.ok) {
        const body = (await resp.json()) as { result?: string | null };
        const parsed = body.result ? (JSON.parse(body.result) as Partial<GlobalEloSnapshot>) : null;
        return { snapshot: hydrateSnapshot(parsed), persistence: 'redis' };
      }
    } catch {
      // Fall through to memory fallback if transient network error
    }
  }

  if (!globalThis.__mhGlobalStore) {
    globalThis.__mhGlobalStore = createInitialSnapshot();
  }
  return { snapshot: globalThis.__mhGlobalStore, persistence: 'memory' };
}

async function writeGlobalSnapshot(snapshot: GlobalEloSnapshot): Promise<'redis' | 'memory'> {
  globalThis.__mhGlobalStore = snapshot;
  const redis = getRedisConfig();
  if (redis) {
    try {
      const resp = await fetch(`${redis.url}/set/${encodeURIComponent(REDIS_KEY)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redis.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(JSON.stringify(snapshot)),
      });
      if (resp.ok) return 'redis';
    } catch {
      // Fallback to memory
    }
  }
  return 'memory';
}

async function getAndIncrementSpamCount(clientKey: string): Promise<number> {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const key = `mh:spam:${clientKey}`;
      const resp = await fetch(`${redis.url}/incr/${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${redis.token}` },
      });
      if (resp.ok) {
        const body = (await resp.json()) as { result?: number };
        const count = Number(body.result ?? 1);
        if (count === 1) {
          // Expire spam window after 6 hours
          await fetch(`${redis.url}/expire/${encodeURIComponent(key)}/21600`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${redis.token}` },
          });
        }
        return Math.max(0, count - 1);
      }
    } catch {
      // Fallback to memory
    }
  }

  if (!globalThis.__mhClientSpam) globalThis.__mhClientSpam = {};
  const prior = globalThis.__mhClientSpam[clientKey] ?? 0;
  globalThis.__mhClientSpam[clientKey] = prior + 1;
  return prior;
}

export async function recordGlobalVote(params: {
  winnerId: string;
  loserId: string;
  clientId?: string;
}): Promise<
  | {
      ok: true;
      snapshot: GlobalEloSnapshot;
      outcome: AsymmetricDuelResult;
      persistence: 'redis' | 'memory';
    }
  | { ok: false; status: number; error: string }
> {
  const { winnerId, loserId, clientId = 'anon' } = params;
  if (!winnerId || !loserId || winnerId === loserId) {
    return { ok: false, status: 400, error: 'Valid distinct winnerId and loserId are required.' };
  }

  const winner = PLAYERS.find((p) => p.id === winnerId);
  const loser = PLAYERS.find((p) => p.id === loserId);
  if (!winner || !loser) {
    return { ok: false, status: 404, error: 'Player not found.' };
  }

  const { snapshot } = await readGlobalSnapshot();
  const pairKey = [winner.id, loser.id].sort().join('__');
  const safeClient = String(clientId).slice(0, 48).replace(/[^a-zA-Z0-9_-]/g, '');
  const spamCount = await getAndIncrementSpamCount(`${safeClient}:${pairKey}`);

  const winnerRec = snapshot.ratings[winner.id] ?? {
    elo: winner.baseElo,
    votes: 0,
    wins: 0,
    losses: 0,
  };
  const loserRec = snapshot.ratings[loser.id] ?? {
    elo: loser.baseElo,
    votes: 0,
    wins: 0,
    losses: 0,
  };
  const priorPair = snapshot.pairVotes[pairKey] ?? [0, 0];

  const outcome = computeAsymmetricElo(
    winner,
    loser,
    winnerRec,
    loserRec,
    priorPair,
    spamCount
  );

  const winnerIsFirst = winner.id < loser.id;
  const nextSnapshot: GlobalEloSnapshot = {
    ratings: {
      ...snapshot.ratings,
      [winner.id]: {
        elo: outcome.winnerNewElo,
        votes: winnerRec.votes + 1,
        wins: winnerRec.wins + 1,
        losses: winnerRec.losses,
      },
      [loser.id]: {
        elo: outcome.loserNewElo,
        votes: loserRec.votes + 1,
        wins: loserRec.wins,
        losses: loserRec.losses + 1,
      },
    },
    pairVotes: {
      ...snapshot.pairVotes,
      [pairKey]: [
        priorPair[0] + (winnerIsFirst ? 1 : 0),
        priorPair[1] + (winnerIsFirst ? 0 : 1),
      ],
    },
    totalVotes: snapshot.totalVotes + 1,
  };

  const persistence = await writeGlobalSnapshot(nextSnapshot);
  return { ok: true, snapshot: nextSnapshot, outcome, persistence };
}
