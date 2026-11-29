import { z } from "zod";
// Server-side check of the AI's JSON. The AI's own "id" fields are ignored: the server assigns ids.
const s = n => z.string().max(n);
export const AIOutputSchema = z.object({
  mainIdea: z.object({ sourceQuote: s(600), text: s(1000) }),
  terms: z.array(z.object({ sourceQuote: s(600), term: s(120), meaning: s(600), example: s(600) })).max(15),
  simpleExplanation: z.object({ sourceQuote: s(600), text: s(1500) }),
  questions: z.array(z.object({ sourceQuote: s(600), question: s(500), answer: s(500) })).max(12),
  activity: z.object({ sourceQuote: s(600), text: s(1000) }),
  challenge: z.object({ sourceQuote: s(600), text: s(1000) }),
  greenLink: z.object({ sourceQuote: s(600), text: s(1000), question: s(500), action: s(500) }).nullable().optional(),
});
/** Adds unique, server-made ids so the frontend contract (every object has an id) holds. */
export function withIds(o) {
  return {
    mainIdea: { id: "mainIdea-1", ...o.mainIdea },
    terms: o.terms.map((t, i) => ({ id: `term-${i + 1}`, ...t })),
    simpleExplanation: { id: "simpleExplanation-1", ...o.simpleExplanation },
    questions: o.questions.map((q, i) => ({ id: `question-${i + 1}`, ...q })),
    activity: { id: "activity-1", ...o.activity },
    challenge: { id: "challenge-1", ...o.challenge },
    greenLink: o.greenLink ? { id: "greenLink-1", ...o.greenLink } : null,
  };
}
