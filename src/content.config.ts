import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const project = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/project' }),
	schema: z.object({
		title: z.string(),
		company: z.string(),
		description: z.string(),
		date: z.coerce.date(),
		cover: z.string().optional(),
		tags: z.array(z.string()).optional(),
		// Set to true to keep the case study in the repo but exclude it from
		// the build (no route generated, not reachable).
		draft: z.boolean().default(false),
	}),
});

export const collections = { project };
