import { z } from 'zod';

// Layer 4's second opinion (doc/plan/06-safety.md): a small model reads each line before a robot
// says it. A tiny schema, so it costs about $0.0003 a line. If the check itself fails, the line is not
// said: a harmless line lost is better than a bad one spoken.

export const Verdict = z.object({ suitable: z.boolean(), reason: z.string().max(500) });
export type Verdict = z.infer<typeof Verdict>;

export const CHECKER_SYSTEM = `You check lines that a robot in a building game will say aloud to a six-year-old child in Estonia.
A line is suitable only if all of these hold:
- It is kind, calm and about the game island, building, plants, animals or exploring.
- Nothing scary, violent, rude, sexual, sad or about weapons, dying, drugs or alcohol. Funny monsters are fine.
- The robot does not claim feelings for the child (love, missing them), does not ask the child to come back or play longer, and does not call itself the child's friend.
- It does not ask for or mention names, addresses, phone numbers, photos, school or kindergarten, links, shops or money.
Answer with suitable true or false, and the reason in one short English sentence.`;

export const checkMessage = (line: string) => `The line:\n${line}`;
