// Player-facing text, in Estonian. Short words, because the player is six.
export const et = {
	build: 'Ehita',
	erase: 'Kustuta',
	undo: 'Tagasi',
	walk: 'Kõnni',
	materials: ['Puit', 'Kivi', 'Klaas', 'Komm'],
	catalog: 'Asjad',
	stopPlacing: 'Valmis',
	categories: {
		loodus: 'Loodus',
		talu: 'Talu',
		mänguväljak: 'Mänguväljak',
		sõidukid: 'Sõidukid',
		maja: 'Maja',
		lõbus: 'Lõbus'
	},
	ring: {
		move: 'Liiguta',
		rotate: 'Pööra',
		copy: 'Veel üks',
		color: 'Värvi',
		size: 'Suurus',
		remove: 'Võta ära'
	},
	color: (n: number) => `Värv ${n}`
};
