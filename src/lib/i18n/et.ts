// Player-facing words, in Estonian. Short words, because the player is six. Every string here has
// a recording: its voice id is its path, such as `categories.talu` (bank.ts). After a change, run
// `npm run voices`. What the robots say is in `lines/`.
export const et = {
	ui: {
		build: 'Ehita',
		erase: 'Kustuta',
		undo: 'Tagasi',
		catalog: 'Asjad',
		stopPlacing: 'Valmis',
		jump: 'Hüppa',
		stop: 'Stopp',
		look: 'Vaata ringi',
		idea: 'Idee',
		talk: 'Räägi',
		write: 'Kirjuta',
		row: 'Kaardirida',
		start: 'Alusta',
		sayNow: 'Robi, ütle nüüd!', // the recording page, when the microphone starts to listen
		yes: 'Jah',
		no: 'Ei',
		mayI: 'Kas võin selle ära võtta?', // said to the one whose thing it is
		close: 'Kinni',
		other: 'Midagi muud',
		listen: 'Kuula',
		race: 'Võistlus',
		pair: 'Mängime kahekesi', // at one computer (lib/pair.ts)
		find: 'Loe ja leia',
		hands: 'Kivi, paber, käärid',
		again: 'Uuesti',
		maker: 'Muuda mängu',
		typeIt: 'Kirjuta siia',
		robot: 'Roboti vastu',
		friend: 'Sõbra vastu',
		quest: 'Moosiseiklus',
		wash: 'Pese',
		match: 'Jalgpall',
		kick: 'Löö palli',
		tag: 'Kull',
		chase: 'Püüa kinni',
		hats: 'Mütsid',
		voyage: 'Saladuste saar',
		sailHome: 'Sõidame koju',
		sled: 'Kelguta',
		getOut: 'Tule välja', // of a car or a boat
		visit: 'Lähme sõbra saarele', // a guest's button
		horn: 'Anna signaali',
		ghost: 'Minu parim sõit' // it drives along in the rally
	},
	// Rock, paper, scissors: the buttons, and the count of three.
	hands: { rock: 'Kivi', paper: 'Paber', scissors: 'Käärid', tie: 'Viik!' },
	stars: ['Kerge', 'Raskem', 'Väga raske'], // how hard a race against a friend is for this player
	// The races against the robots, and their countdown (0 is the start).
	races: { tower: 'Torn', carrots: 'Porgandid', chest: 'Kuld', boat: 'Kiirpaat', rally: 'Ralli' },
	// The garage of the rally (shared/garage.ts): its cars and roads.
	cars: {
		buggy: 'Krossiauto',
		truck: 'Suurte ratastega auto',
		racer: 'Võidusõiduauto',
		fire: 'Tuletõrjeauto',
		jam: 'Moosiauto'
	},
	roads: { forest: 'Sügismets', snow: 'Lumine tee', desert: 'Öine kõrb' },
	// The adventure (sim/quest/): its animals, and the hats in the order of HATS.
	friends: {
		cat: 'Kass',
		pig: 'Siga',
		bunny: 'Jänes',
		fox: 'Rebane',
		hedgehog: 'Siil',
		penguin: 'Pingviin',
		bear: 'Karu',
		owl: 'Öökull' // from the second island (sim/voyage/)
	},
	hats: [
		'Ilma mütsita',
		'Peomüts',
		'Propellermüts',
		'Piraadimüts',
		'Kokamüts',
		'Võlurimüts',
		'Kuninga kroon'
	],
	count: ['Läks!', 'Üks', 'Kaks', 'Kolm'],
	materials: ['Puit', 'Kivi', 'Klaas', 'Komm'],
	// In the order of palette.blocks.
	colors: [
		'Punane',
		'Oranž',
		'Kollane',
		'Heleroheline',
		'Roheline',
		'Türkiissinine',
		'Helesinine',
		'Sinine',
		'Lilla',
		'Roosa',
		'Valge',
		'Hall'
	],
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
	robots: { kopp: 'Kopp', tilk: 'Tilk', piilu: 'Piilu' },
	// The words of the command builder: [robot] + [job] + [thing].
	jobs: {
		build: 'Ehita',
		transport: 'Too',
		help: 'Aita',
		come: 'Tule siia',
		plant: 'Istuta',
		water: 'Kasta',
		harvest: 'Korja',
		explore: 'Uuri'
	},
	things: {
		house: 'Maja',
		treehouse: 'Puumaja',
		tower: 'Torn',
		bridge: 'Sild',
		pool: 'Bassein',
		slideTower: 'Liumäega torn',
		fenceRing: 'Aed',
		animalPen: 'Loomaaedik',
		castle: 'Loss',
		path: 'Tee',
		ramp: 'Ramp',
		cones: 'Koonused',
		puddle: 'Lomp',
		blocks: 'Klotsid',
		carrot: 'Porgand',
		flower: 'Lill',
		tree: 'Puu'
	},
	// The card "kui … siis …" in a row of cards.
	conditions: {
		night: 'Kui on öö',
		thirsty: 'Kui porgandil on janu',
		hen: 'Kui kana on lähedal'
	},
	places: {
		beach: 'Rand',
		cave: 'Koobas',
		forest: 'Mets',
		lake: 'Järv',
		hill: 'Mägi',
		home: 'Robotite kodu'
	},
	// ✨ Midagi muud: how to tell a robot a wish of one's own.
	wish: {
		speak: 'Hoia mikrofoni all ja ütle, mida sa soovid!',
		adult: 'Ütle suurele inimesele, mida sa soovid. Tema kirjutab selle robotile.'
	},
	// The finished command, read back before ✔.
	sentences: {
		kopp: {
			house: 'Kopp ehitab maja.',
			treehouse: 'Kopp ehitab puumaja.',
			tower: 'Kopp ehitab torni.',
			bridge: 'Kopp ehitab silla.',
			pool: 'Kopp ehitab basseini.',
			slideTower: 'Kopp ehitab liumäega torni.',
			fenceRing: 'Kopp ehitab aia.',
			animalPen: 'Kopp ehitab loomaaediku.',
			castle: 'Kopp ehitab lossi.',
			path: 'Kopp ehitab tee.',
			ramp: 'Kopp ehitab autole rambi.',
			cones: 'Kopp paneb koonused ritta.',
			puddle: 'Kopp teeb lombi.',
			blocks: 'Kopp toob klotse.',
			help: 'Kopp tuleb appi.',
			come: 'Kopp tuleb siia.'
		},
		tilk: {
			carrot: 'Tilk istutab porgandeid.',
			flower: 'Tilk istutab lilli.',
			tree: 'Tilk istutab puu.',
			water: 'Tilk kastab peenart.',
			harvest: 'Tilk korjab porgandeid.',
			help: 'Tilk tuleb appi.',
			come: 'Tilk tuleb siia.'
		},
		piilu: {
			beach: 'Piilu uurib randa.',
			cave: 'Piilu uurib koobast.',
			forest: 'Piilu uurib metsa.',
			lake: 'Piilu uurib järve.',
			hill: 'Piilu uurib mäge.',
			blocks: 'Piilu toob klotse.',
			help: 'Piilu tuleb appi.',
			come: 'Piilu tuleb siia.'
		}
	},
	// The recording page (/vanem/haal): the child repeats these, and they show which speech recognition works.
	wishes: {
		tower: 'Kopp, ehita torn!',
		castle: 'Kopp, ehita suur loss!',
		treehouse: 'Kopp, tee mulle puumaja!',
		bridge: 'Kopp, ehita sild!',
		blocks: 'Kopp, too mulle klotse!',
		flower: 'Tilk, istuta lilli!',
		water: 'Tilk, kasta peenart!',
		harvest: 'Tilk, korja porgandid!',
		cave: 'Piilu, uuri koobast!',
		come: 'Piilu, tule siia!'
	},
	// The picture cards behind 💡.
	ideas: {
		fenceForChickens: 'Tee kanadele aed.',
		bridgeOverLake: 'Ehita järvele sild.',
		houseForBed: 'Ehita voodile maja.',
		roofForHouse: 'Pane majale katus.',
		doorForHouse: 'Pane majale uks.',
		windowForHouse: 'Pane majale aken.',
		lampForNight: 'Pane maja ette lamp.',
		flagOnTower: 'Pane torni otsa lipp.',
		flowersByHouse: 'Istuta maja ette lilli.',
		waterCarrots: 'Kasta porgandeid.',
		plantCarrots: 'Tee porgandipeenar.',
		coopForFarm: 'Ehita tallu kanakuut.',
		swingInForest: 'Pane metsa kiik.',
		slideFromHill: 'Pane mäele liumägi.',
		boatOnLake: 'Pane järvele paat.',
		sandboxOnBeach: 'Pane randa liivakast.',
		roadForCar: 'Ehita autole tee.',
		garageForCar: 'Ehita autole garaaž.',
		launchPad: 'Ehita raketile plats.',
		tallTower: 'Ehita kõrge torn.',
		exploreCave: 'Uuri koobast.',
		treehouse: 'Ehita puumaja.'
	}
};
