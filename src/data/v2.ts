// Prototype content for the v2 (webOS) site. Placeholder copy — to be replaced
// with real content collections once the interaction model is settled.

export type Card = {
	id: string;
	app: string; // label in the card's title bar, like a webOS app name
	title: string;
	role: string;
	dates: string;
	blurb: string;
	cover?: string;
	locked?: boolean; // NDA work: details behind a password / in interview
	tint: string; // card title-bar tint
	points?: string[];
};

export const cards: Card[] = [
	{
		id: 'amazon-scs',
		app: 'Amazon',
		title: 'Amazon Supply Chain Services',
		role: 'UX Designer',
		dates: 'Dates TBD',
		blurb:
			'Part of the team that launched Amazon Supply Chain Services: information architecture for a brand-new product, research into how shippers think, and go-to-market features.',
		locked: true,
		tint: '#e8833a',
		points: [
			'Shaped the information architecture for a net-new product',
			'Interviewed shippers to map their mental models of freight and inventory',
			'Designed go-to-market products and features for launch',
		],
	},
	{
		id: 'new-visions',
		app: 'New Visions',
		title: 'The Portal for NYC schools',
		role: 'Lead Product Designer',
		dates: '2020 – 2025',
		blurb:
			'Led design on the school-management platform used by NYC educators. Built the design team, the career ladder, and an accessible graph library.',
		cover: '/assets/new-visions-accessible-data-viz-featured.jpg',
		tint: '#2f8f83',
	},
	{
		id: 'upstream',
		app: 'Upstream Tech',
		title: 'Lens & HydroForecast',
		role: 'Product Designer',
		dates: '2018 – 2020',
		blurb:
			'Shipped land-monitoring features for a climate company and built its first product design system.',
		cover: '/assets/upstream-customerlayer-featured.jpg',
		tint: '#3d6fb6',
	},
	{
		id: 'sage',
		app: 'SageAI',
		title: 'SageTalk live chat',
		role: 'Design Engineer',
		dates: '2017 – 2018',
		blurb:
			'Designed and built the chat interface and routing dashboard for an AI customer-support product. Early AI work, before it was cool.',
		cover: '/assets/sagelivechat-featured.jpg',
		tint: '#8a4fb5',
	},
	{
		id: 'questex',
		app: 'Questex',
		title: 'News & event platforms',
		role: 'Designer → Art Director',
		dates: '2012 – 2018',
		blurb:
			'Redesigned the CMS behind 15+ media sites and led a small design team.',
		cover: '/assets/NewsSite-featured-1481006539.jpg',
		tint: '#c24d5c',
	},
];

export type Experiment = {
	id: string;
	name: string;
	tagline: string;
	hue: number; // icon color
	glyph: string; // 1–2 char stand-in until real icons exist
	href: string;
};

// Placeholders: Will has 5–7 today, planning for 10–20+.
export const experiments: Experiment[] = [
	{ id: 'e1', name: 'Experiment one', tagline: 'Tagline goes here', hue: 18, glyph: 'Ex', href: '#' },
	{ id: 'e2', name: 'Experiment two', tagline: 'Tagline goes here', hue: 165, glyph: 'Ag', href: '#' },
	{ id: 'e3', name: 'Experiment three', tagline: 'Tagline goes here', hue: 330, glyph: 'Ñ', href: '#' },
	{ id: 'e4', name: 'Experiment four', tagline: 'Tagline goes here', hue: 48, glyph: 'Lm', href: '#' },
	{ id: 'e5', name: 'Experiment five', tagline: 'Tagline goes here', hue: 210, glyph: 'Ui', href: '#' },
	{ id: 'e6', name: 'Experiment six', tagline: 'Tagline goes here', hue: 275, glyph: 'Gx', href: '#' },
	{ id: 'e7', name: 'Experiment seven', tagline: 'Tagline goes here', hue: 95, glyph: 'Sk', href: '#' },
];

export const notifications = [
	{ id: 'n1', icon: '✦', title: 'New in the Playground', body: 'Experiment seven just shipped' },
	{ id: 'n2', icon: '✎', title: 'Currently', body: 'Sketching the ñandutí for this site' },
];
