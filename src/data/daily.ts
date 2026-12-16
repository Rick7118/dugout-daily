import type { QotdPuzzle, Top10Puzzle } from '../types';

export const TOP10_PUZZLE: Top10Puzzle = {
  id: '2026-12-16',
  title: 'Top 10 Retired Premier League Goalscorers',
  subtitle: 'Name all 10 retired players with the most all-time Premier League goals before losing 3 referee cards.',
  category: 'goals',
  rankBy: 'Premier League goals',
  source: 'Wikipedia / Premier League official stats (retired players)',
  entries: [
    { rank: 1, name: 'Alan Shearer', value: '260', aliases: ['shearer'] },
    { rank: 2, name: 'Wayne Rooney', value: '208', aliases: ['rooney', 'wazza'] },
    { rank: 3, name: 'Andy Cole', value: '187', aliases: ['andrew cole', 'cole'] },
    { rank: 4, name: 'Sergio Agüero', value: '184', aliases: ['aguero', 'sergio aguero', 'kun aguero'] },
    { rank: 5, name: 'Frank Lampard', value: '177', aliases: ['lampard', 'lamps'] },
    { rank: 6, name: 'Thierry Henry', value: '175', aliases: ['henry', 'titi'] },
    { rank: 7, name: 'Robbie Fowler', value: '163', aliases: ['fowler'] },
    { rank: 8, name: 'Jermain Defoe', value: '162', aliases: ['defoe'] },
    { rank: 9, name: 'Michael Owen', value: '150', aliases: ['owen'] },
    { rank: 10, name: 'Les Ferdinand', value: '149', aliases: ['ferdinand', 'sir les'] },
  ],
};

export const QOTD_PUZZLE: QotdPuzzle = {
  id: '2026-12-16',
  question: 'Who is the only defender ever to win the UEFA Men’s Player of the Year award (2018–19)?',
  answer: 'Virgil van Dijk',
  aliases: ['van dijk', 'vvd', 'virgil'],
  hints: [
    { label: 'League', value: 'Premier League' },
    { label: 'Club', value: 'Liverpool' },
    { label: 'Nationality', value: 'Netherlands' },
  ],
  source: 'UEFA / Wikipedia, checked Dec 2026',
  note: 'He beat Lionel Messi and Cristiano Ronaldo to the 2018–19 award after Liverpool won the Champions League.',
};

export const MATCHDAY_TICKER_FACTS: string[] = [
  'ON THIS DAY: 2018–19 UEFA Men’s Player of the Year was won by a centre-back for the first time ever.',
  'TOP-10 STAT: Alan Shearer scored 260 Premier League goals — 52 clear of second-placed Wayne Rooney among retired players.',
  'ELO ENGINE: Every This-or-That vote shifts global player Elo in real time across the Matchday Hub.',
  'DRAFT TIP: In 4-member 11-a-side, building a balanced 4-GK / 8-CB pot makes the final reveal brutal.',
];
