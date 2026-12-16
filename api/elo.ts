import { readGlobalSnapshot } from './_store.ts';

interface ApiReq {
  method?: string;
}

interface ApiRes {
  status(code: number): ApiRes;
  json(data: unknown): void;
  setHeader(name: string, value: string): void;
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { snapshot, persistence } = await readGlobalSnapshot();
  res.status(200).json({ ...snapshot, persistence });
}
