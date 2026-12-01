/**
 * Batch rendering: many jobs from one JSON file, one bundle and one browser for all of them.
 */
import path from 'node:path';
import {z} from 'zod';
import {formats} from '../templates/common';
import {themeNames} from '../theme/themes';
import {codecNames, presetNames} from '../node/presets';

export const batchJobSchema = z.object({
  template: z.string(),
  out: z.string(),
  kind: z.enum(['video', 'still']).optional(),
  frame: z.union([z.number().int().min(0), z.string()]).optional(),
  props: z.record(z.string(), z.unknown()).optional(),
  propsFile: z.string().optional(),
  captions: z.string().optional(),
  set: z.array(z.string()).optional(),
  format: z.enum(formats).optional(),
  theme: z.enum(themeNames).optional(),
  accent: z.string().optional(),
  video: z.string().optional(),
  audio: z.string().optional(),
  preset: z.enum(presetNames).optional(),
  codec: z.enum(codecNames).optional(),
  transparent: z.boolean().optional(),
  guides: z.boolean().optional(),
});

export type BatchJob = z.infer<typeof batchJobSchema>;

export const batchFileSchema = z.union([
  z.array(batchJobSchema),
  z.object({
    defaults: batchJobSchema.partial().omit({template: true, out: true}).optional(),
    outDir: z.string().optional(),
    jobs: z.array(batchJobSchema).min(1),
  }),
]);

/** Normalise a batch file: apply defaults and resolve output paths against the batch file's folder. */
export const loadBatch = (data: unknown, batchFile: string): BatchJob[] => {
  const parsed = batchFileSchema.safeParse(data);
  if (!parsed.success)
    throw new Error(`Invalid batch file ${batchFile}:\n${z.prettifyError(parsed.error)}`);
  const baseDir = path.dirname(path.resolve(batchFile));
  const {jobs, defaults, outDir} = Array.isArray(parsed.data)
    ? {jobs: parsed.data, defaults: undefined, outDir: undefined}
    : parsed.data;
  return jobs.map((job) => {
    const merged = {...defaults, ...job, props: {...defaults?.props, ...job.props}};
    const out = path.resolve(baseDir, outDir ?? '.', merged.out);
    return {...merged, out};
  });
};
