import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import svelte from '@astrojs/svelte';

// The blog was retired with the 2026 redesign. Old links land on the home page.
const retiredBlog = [
	'building-components-from-svg-files',
	'creating-complete-favicons',
	'deploying-a-gdpr-bar-gtm',
	'design-docs-and-comms',
	'high-res-social-brand-images',
];

// https://astro.build/config
export default defineConfig({
	site: 'https://willmerchan.com',
	integrations: [sitemap(), svelte()],
	devToolbar: { enabled: false },
	redirects: {
		'/work': '/#work',
		'/blog': '/',
		...Object.fromEntries(retiredBlog.map((slug) => [`/blog/${slug}`, '/'])),
	},
});
