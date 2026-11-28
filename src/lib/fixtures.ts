import { AIOutput } from "./schema";
const S1 = "Plants make their own food through a process called photosynthesis.";
const S2 = "Their leaves take in sunlight and carbon dioxide from the air.";
const S3 = "Their roots absorb water from the soil.";
const S4 = "The plant uses these to make glucose, which is a type of sugar.";
const S5 = "During this process, oxygen is released into the air.";
export const SAMPLE_OUTPUT: AIOutput = {
  mainIdea: { id: "m1", sourceQuote: S1, text: "Plants use sunlight, carbon dioxide and water to make their own food, and they release oxygen." },
  terms: [
    { id: "t1", sourceQuote: S1, term: "photosynthesis", meaning: "The way plants make their own food using sunlight.", example: "A leaf in the sunshine is doing photosynthesis." },
    { id: "t2", sourceQuote: S2, term: "carbon dioxide", meaning: "A gas in the air that plant leaves take in.", example: "People breathe out carbon dioxide, and plant leaves take it in." },
    { id: "t3", sourceQuote: S4, term: "glucose", meaning: "A type of sugar that the plant makes during photosynthesis.", example: "Glucose is the sugar a plant makes as its food." },
  ],
  simpleExplanation: { id: "s1", sourceQuote: S4, text: "A plant takes in light from the sun, carbon dioxide from the air and water from the soil. It uses them to make sugar for food. Oxygen goes out into the air." },
  questions: [
    { id: "q1", sourceQuote: S3, question: "What do plant roots take in?", answer: "Water from the soil." },
    { id: "q2", sourceQuote: S4, question: "What is glucose?", answer: "A type of sugar." },
    { id: "q3", sourceQuote: S5, question: "What is released into the air during photosynthesis?", answer: "Oxygen." },
    { id: "q4", sourceQuote: "Leaves are always green in every season.", question: "Test item: what colour are leaves in every season?", answer: "Green.", isTest: true },
  ],
  activity: { id: "a1", sourceQuote: S2, text: "In pairs, draw a plant. Label where sunlight, carbon dioxide and water go in, and where oxygen comes out." },
  challenge: { id: "c1", sourceQuote: S4, text: "Write a short 'recipe' for photosynthesis: list what the plant uses and what it makes." },
  greenLink: { id: "g1", sourceQuote: S3, text: "Plants need water, so using water carefully matters in a school garden.", question: "How can we avoid wasting water in a school garden?", action: "Check a garden watering routine for avoidable waste, with a teacher." },
};
