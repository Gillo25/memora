import { createHash } from "node:crypto";
import { z } from "zod";
import { listJson, putJson } from "./store";

/** Quiz à choix multiples. La bonne réponse ne quitte jamais le serveur avant que l'élève ait répondu. */
export const quizSchema = z.object({
  title: z.string().describe("Titre court du quiz"),
  consigne: z.string().describe("Consigne courte pour l'élève"),
  questions: z
    .array(
      z.object({
        q: z.string().describe("La question"),
        choices: z.array(z.string()).min(2).max(5).describe("Propositions de réponse, sans lettre devant"),
        answer: z.number().int().min(0).describe("Index (à partir de 0) de la seule bonne réponse dans choices"),
        explain: z.string().describe("Explication courte de la bonne réponse, pour l'élève après le quiz"),
      }),
    )
    .min(1)
    .max(20),
});
export type Quiz = z.infer<typeof quizSchema>;
export type PublicQuiz = { title: string; consigne: string; questions: { q: string; choices: string[] }[] };

/** Vérifie et nettoie un quiz envoyé par le navigateur de l'enseignant. */
export function cleanQuiz(input: unknown): Quiz | null {
  const r = quizSchema.safeParse(input);
  if (!r.success) return null;
  const q = r.data;
  const questions = q.questions
    .map((x) => ({
      q: x.q.trim().slice(0, 400),
      choices: x.choices.map((c) => c.trim().slice(0, 200)).filter(Boolean),
      answer: x.answer,
      explain: x.explain.trim().slice(0, 500),
    }))
    .filter((x) => x.q && x.choices.length >= 2 && x.answer < x.choices.length);
  if (!questions.length) return null;
  return { title: q.title.trim().slice(0, 160) || "Quiz", consigne: q.consigne.trim().slice(0, 400), questions };
}

/** Version envoyée à l'élève : sans les bonnes réponses ni les explications. */
export function publicQuiz(q: Quiz): PublicQuiz {
  return { title: q.title, consigne: q.consigne, questions: q.questions.map(({ q: text, choices }) => ({ q: text, choices })) };
}

export function gradeQuiz(q: Quiz, answers: number[]) {
  const detail = q.questions.map((x, i) => ({ given: answers[i], answer: x.answer, correct: answers[i] === x.answer, explain: x.explain }));
  return { score: detail.filter((d) => d.correct).length, total: q.questions.length, detail };
}

/** Résultat d'un élève. Pour un quiz anonyme, on ne garde ni le nom ni l'identifiant : seulement une empreinte. */
export type QuizResult = {
  shareId: string;
  who: string;
  studentId?: string;
  name?: string;
  answers: number[];
  score: number;
  total: number;
  submittedAt: string;
};

const PREFIX = "quiz-resultats/";
const secret = () => process.env.SESSION_SECRET || "memora-dev-secret-change-me";

export function whoKey(shareId: string, studentId: string, anonymous: boolean) {
  return anonymous ? createHash("sha256").update(`${secret()}|${shareId}|${studentId}`).digest("hex").slice(0, 24) : studentId;
}

export const saveResult = (r: QuizResult) => putJson(`${PREFIX}${r.shareId}/${r.who}.json`, r);
export const resultsFor = (shareId: string) => listJson<QuizResult>(`${PREFIX}${shareId}/`);
export async function resultOf(shareId: string, who: string) {
  return (await resultsFor(shareId)).find((r) => r.who === who) ?? null;
}
