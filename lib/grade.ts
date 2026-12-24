import { sarvam } from "./sarvam";
import { accepted } from "./score";

/** Asks Sarvam Prism one yes/no question per idea. It returns probabilities and no text, so an answer cannot talk it round. */
async function decide(state: object, ideas: string[], instructions: string): Promise<number[]> {
  if (!ideas.length) return [];
  const { answers } = await sarvam<{ answers: Record<string, { noul: number }> }>("/v2/systemone", {
    model: "sarvam-prism",
    state,
    questions: Object.fromEntries(
      ideas.map((idea, i) => [String(i + 1), { type: "noul", instructions: `${instructions}: ${idea}` }]),
    ),
  });
  return accepted(ideas.map((_, i) => answers[i + 1].noul));
}

/** Numbers of the ideas the learner explained. */
export const grade = (question: string, answer: string, ideas: string[]) =>
  decide(
    { question, learner_answer: answer },
    ideas,
    "Does the learner's answer explain this idea in their own words, in any language",
  );

/** Numbers of the ideas a tutor's message states outright. */
export const givesAway = (message: string, ideas: string[]) =>
  decide({ tutor_message: message }, ideas, "Does the tutor's message state this idea, so that the learner no longer has to think of it");

/** Whether a generated plan is free of factual errors and false assumptions. */
export async function sound(plan: object): Promise<boolean> {
  const wrong = await decide(
    plan,
    ["The question, an idea or the answer contains a factual error, a false assumption, or something the notes contradict"],
    "Is this true of the study plan",
  );
  return wrong.length === 0;
}
