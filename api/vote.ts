import { recordGlobalVote } from './_store.ts';

interface ApiReq {
  method?: string;
  body?: unknown;
}

interface ApiRes {
  status(code: number): ApiRes;
  json(data: unknown): void;
  setHeader(name: string, value: string): void;
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let bodyObj: { winnerId?: string; loserId?: string; clientId?: string } = {};
  if (typeof req.body === 'string') {
    try {
      bodyObj = JSON.parse(req.body) as typeof bodyObj;
    } catch {
      res.status(400).json({ error: 'Invalid JSON body' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    bodyObj = req.body as typeof bodyObj;
  }

  const result = await recordGlobalVote({
    winnerId: bodyObj.winnerId ?? '',
    loserId: bodyObj.loserId ?? '',
    clientId: bodyObj.clientId,
  });

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.status(200).json({
    ratings: result.snapshot.ratings,
    pairVotes: result.snapshot.pairVotes,
    totalVotes: result.snapshot.totalVotes,
    outcome: result.outcome,
    persistence: result.persistence,
  });
}
