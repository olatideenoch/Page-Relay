import { z } from "zod";
const B = { id: z.string().min(1), sourceQuote: z.string() };
export const AIOutputSchema = z.object({
  mainIdea: z.object({ ...B, text: z.string() }),
  terms: z.array(z.object({ ...B, term: z.string(), meaning: z.string(), example: z.string() })),
  simpleExplanation: z.object({ ...B, text: z.string() }),
  questions: z.array(z.object({ ...B, question: z.string(), answer: z.string(), isTest: z.boolean().optional() })),
  activity: z.object({ ...B, text: z.string() }),
  challenge: z.object({ ...B, text: z.string() }),
  greenLink: z.object({ ...B, text: z.string(), question: z.string(), action: z.string() }).nullable().optional(),
});
export type AIOutput = z.infer<typeof AIOutputSchema>;
export type Kind = "mainIdea" | "term" | "simpleExplanation" | "question" | "activity" | "challenge" | "greenLink";
export type Status = "draft" | "approved" | "rejected";
export type LessonItem = { id: string; kind: Kind; fields: Record<string, string>; sourceQuote: string; sourceFound: boolean; status: Status; isTest?: boolean; edited?: boolean };
/** origin: where the current draft came from ("sample" = pre-generated fixture, "live" = live AI). Missing in lessons saved before Part 4B. */
export type Origin = "sample" | "live";
export type Lesson = { page: string; items: LessonItem[]; published: boolean; origin?: Origin };
