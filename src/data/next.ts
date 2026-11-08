// Content for the /next prototype.

// Guaraní used on the site, kept in one place so Will (and family) can check it.
// TODO(Will): verify every word here before launch.
export const gn = {
	hello: "Mba'éichapa", // hello / how are you
	work: 'Tembiapo', // work
	play: 'Ñembosarái', // play, game
	me: 'Che', // I, me
	thanks: 'Aguyje', // thank you
	nanduti: 'Ñandutí', // spider web — the Paraguayan lace
};

export const contact = {
	email: 'willmerchan@gmail.com',
	linkedin: 'https://www.linkedin.com/in/willmerchan/',
};

export type Work = {
	id: string;
	company: string;
	title: string;
	summary: string;
	years: string;
	href: string;
	image?: string; // omitted = NDA work, shown with a lace instead
	locked?: boolean;
};

export const work: Work[] = [
	{
		id: 'amazon',
		company: 'Amazon',
		title: 'Supply Chain Services',
		summary: 'Launching a new logistics product: information architecture, research into how customers picture their supply chain, and go-to-market features.',
		years: 'Now',
		href: '/next/work/amazon', // ongoing work: described in words, no screens
	},
	{
		id: 'new-visions',
		company: 'New Visions',
		title: 'An accessible graph library',
		summary: 'Built into the Portal, a school-management platform used across New York City.',
		years: '2020–25', // TODO(Will): confirm end year
		href: '/work/new-visions-accessible-data-viz',
		image: '/assets/new-visions-accessible-data-viz-featured.jpg',
	},
	{
		id: 'upstream',
		company: 'Upstream Tech',
		title: 'Custom layers for Lens',
		summary: 'Letting land managers bring their own map data into a satellite-monitoring tool.',
		years: '2018–20',
		href: '/work/upstream-tech-custom-layers',
		image: '/assets/upstream-customerlayer-featured.jpg',
	},
	{
		id: 'sage',
		company: 'SageAI',
		title: 'SageTalk live chat',
		summary: 'An agent dashboard and chat widget for AI-assisted customer support, designed and built in React.',
		years: '2017–18',
		href: '/work/sage-ai-live-chat',
		image: '/assets/sagelivechat-featured.jpg',
	},
	{
		id: 'questex',
		company: 'Questex',
		title: 'A CMS for 15 news sites',
		summary: 'One publishing system behind a network of B2B media sites.',
		years: '2012–18',
		href: '/work/questex-media-site-cms',
		image: '/assets/NewsSite-featured-1481006539.jpg',
	},
];

export type Experiment = {
	name: string;
	tagline: string;
	href: string;
	image?: string; // a screenshot; without one the tile shows the project's generated lace
	placeholder?: boolean;
};

// Expect 20+ over time. Placeholders show in dev only (see the Playground section).
export const experiments: Experiment[] = [
	{
		name: 'LoopLab',
		tagline: 'A multiplayer step sequencer in your browser',
		href: 'https://looplab.wmerch.com/',
		image: '/playground/looplab.jpg',
	},
	{ name: 'Experiment two', tagline: 'One-line description of what it does', href: '#', placeholder: true },
	{ name: 'Experiment three', tagline: 'One-line description of what it does', href: '#', placeholder: true },
	{ name: 'Experiment four', tagline: 'One-line description of what it does', href: '#', placeholder: true },
	{ name: 'Experiment five', tagline: 'One-line description of what it does', href: '#', placeholder: true },
	{ name: 'Experiment six', tagline: 'One-line description of what it does', href: '#', placeholder: true },
	{ name: 'Experiment seven', tagline: 'One-line description of what it does', href: '#', placeholder: true },
];
