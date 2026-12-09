import { z } from "zod";
const score = z.number().finite().min(0).max(100);
export const vectorSchema = z.object({
  R: score,
  I: score,
  A: score,
  S: score,
  E: score,
  C: score,
});
export const codes = ["R", "I", "A", "S", "E", "C"] as const;
export const careerIdPattern = /^(?:\d{2}-\d{4}\.\d{2}|[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$/;
export const hollandRecommendationVersion = 'aihn-riasec-2.0.0';
export const skillSchema = z.object({ id: z.string(), name: z.string() });
export const careerSourceUrl = z.url().refine(value => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password;
}).nullable();
const careerVector = vectorSchema.refine(value => Object.values(value).every(n => n <= 7));
const sourceKind = z.enum(['external', 'internal']).default('external');
export function hasOnetSource(value: { sourceKind: 'external' | 'internal'; sourceVersion: string }) {
  return value.sourceKind === 'external' && value.sourceVersion.startsWith('O*NET');
}
export function validCareerSource(value: { sourceKind: 'external' | 'internal'; sourceVersion: string; sourceUrl: string | null }) {
  if (hasOnetSource(value)) return value.sourceUrl?.startsWith('https://www.onetonline.org/link/summary/') === true;
  return value.sourceKind === 'internal' || value.sourceUrl !== null;
}
export const careerSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  riasec: careerVector,
  sourceKind,
  sourceVersion: z.string(),
  sourceUrl: careerSourceUrl,
  tasks: z.array(z.string().trim().min(1)).default([]),
  education: z.string().nullable().default(null),
  imageUrl: z.string().regex(/^\/api\/v1\/(?:careers|admin\/career-data)\/[a-z0-9.-]+\/image\?v=\d+$/i).nullable().default(null),
  imageAlt: z.string().nullable().default(null),
  active: z.boolean(),
  revision: z.number().int().positive(),
  skills: z.array(
    z.object({
      skillId: z.string(),
      importance: z.number().min(0).max(5),
      level: z.number().min(0).max(5),
      skill: skillSchema,
    }),
  ),
}).refine(validCareerSource, 'Invalid career source');
export const catalogSchema = z.object({
  items: z.array(careerSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
});
export const profileSchema = z.object({
  userId: z.number().int().positive(),
  revision: z.number().int().nonnegative(),
  skills: z.array(
    z.object({ skillId: z.string(), level: z.number().min(0).max(5) }),
  ),
  interests: vectorSchema.refine(value=>Object.values(value).every(n=>n<=5)).nullable(),
  targetCareerId: z.string().nullable(),
});
export const gapSchema = z.object({
  skillId: z.string(),
  name: z.string().optional(),
  importance: z.number(),
  level: z.number(),
  current: z.number().nullable(),
  gap: z.number().nullable(),
  priority: z.number().nullable(),
});
export const recommendationSchema = z
  .object({
    careerId: z.string(),
    title: z.string(),
    sourceVersion: z.string(),
    sourceUrl: careerSourceUrl,
    sourceKind,
    careerRiasec: careerVector.optional(),
    score: score.nullable(),
    skillCoverage: z.number().min(0).max(1),
    components: z.object({
      riasec: score.nullable(),
      skills: score.nullable(),
      interests: score.nullable(),
    }),
    contributions: z.array(
      z.object({
        key: z.enum(["riasec", "skills", "interests"]),
        value: score,
        weight: z.number().min(0).max(1),
        contribution: score,
      }),
    ),
    missing: z.array(z.string()),
    gaps: z.array(gapSchema),
  })
  .superRefine((value, ctx) => {
    if (!validCareerSource(value))
      ctx.addIssue({ code: 'custom', message: 'Invalid career source' });
    const sum = value.contributions.reduce((s, c) => s + c.contribution, 0);
    const weight = value.contributions.reduce((s, c) => s + c.weight, 0);
    if (
      value.score !== null &&
      (Math.abs(sum - value.score) > 0.001 || Math.abs(weight - 1) > 0.001)
    )
      ctx.addIssue({
        code: "custom",
        message: "Inconsistent ranking explanation",
      });
    for (const c of value.contributions)
      if (Math.abs(c.contribution - c.value * c.weight) > 0.001)
        ctx.addIssue({
          code: "custom",
          message: "Invalid component contribution",
        });
  });

export const runSchema = z.object({
  id: z.string(),
  userId: z.number().int().positive(),
  attemptId: z.number().int().positive(),
  attemptNumber: z.number().int().positive().optional(),
  algorithmVersion: z.string(),
  createdAt: z.string(),
  input: z.object({
    profileRevision: z.number().int().nonnegative(),
    normalized: vectorSchema.optional(),
  }),
  items: z.array(recommendationSchema),
}).superRefine((run, ctx) => {
  if (run.algorithmVersion !== hollandRecommendationVersion) return;
  if (run.items.length > 10 || !run.input.normalized || run.items.some(item =>
    item.score === null || item.score !== item.components.riasec ||
    !item.careerRiasec || item.contributions.length !== 1 || item.contributions[0]?.key !== 'riasec'
  )) ctx.addIssue({ code: 'custom', message: 'Invalid Holland recommendation' });
});
export const taskSchema = z.object({
  id: z.string(),
  skillId: z.string(),
  kind: z.string(),
  phase: z.number().int(),
  title: z.string(),
  done: z.boolean(),
  evidence: z.string(),
  position: z.number().int(),
});
export const goalSchema = z.object({
  id: z.string(),
  careerId: z.string(),
  title: z.string(),
  revision: z.number().int().positive(),
  createdAt: z.string(),
  evidence: z
    .object({
      profileRevision: z.number().int().nonnegative().optional(),
    })
    .passthrough()
    .optional(),
  tasks: z.array(taskSchema),
});
export const analyticsSchema = z.object({
  counts: z.object({
    assessments: z.number(),
    chats: z.number(),
    runs: z.number(),
  }),
  timeline: z.array(
    z.object({
      attemptId: z.number(),
      attemptNumber: z.number().int().positive().optional(),
      finishAt: z.string(),
      topCode: z.string(),
      scores: vectorSchema,
      normalized: vectorSchema.nullable(),
    }),
  ),
  delta: vectorSchema.nullable().or(
    z.object({
      R: z.number(),
      I: z.number(),
      A: z.number(),
      S: z.number(),
      E: z.number(),
      C: z.number(),
    }),
  ),
  goals: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      total: z.number(),
      completed: z.number(),
    }),
  ),
  timelineLimit: z.number(),
});
export type Career = z.infer<typeof careerSchema>;
export type CareerProfile = z.infer<typeof profileSchema>;
export type RecommendationRun = z.infer<typeof runSchema>;
export type Goal = z.infer<typeof goalSchema>;

export const componentLabels = {
  riasec: "Sở thích RIASEC",
  skills: "Kỹ năng tự đánh giá",
  interests: "Sở thích bổ sung",
};
