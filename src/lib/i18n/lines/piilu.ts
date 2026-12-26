import type { Lines } from '../bank.ts';

// Piilu, the explorer: curious and quick, sees everything first.
export const piilu: Lines = {
	// The first five minutes.
	hello: ['👋🔭', 'Tere! Mina olen Piilu. Ma otsin põnevaid asju.'],
	found: ['👀✨', 'Vaata, mida ma leidsin!'],
	comeSee: ['👣👀', 'Tule vaatama!'],
	trampoline: ['🎁', 'Aare! Sa leidsid batuudi!'],
	// Greetings.
	greet1: ['👋🔭❓', 'Tere! Kuhu me täna läheme?'],
	greet2: ['👋👀', 'Tere! Ma nägin sind juba kaugelt.'],
	morning: ['☀️🔭', 'Tere hommikust! Rannas on midagi uut.'],
	// Work.
	ok1: ['👍', 'Lähen vaatan!'],
	ok2: ['👍👣', 'Selge! Ma olen kiire.'],
	onMyWay: ['👣', 'Juba jooksen!'],
	followMe: ['👣✨', 'Tule minu järel!'],
	thisWay: ['👉', 'Siitpoolt!'],
	almost: ['👣📍', 'Oleme peaaegu kohal.'],
	hereItIs: ['📍', 'Siin see on!'],
	carrying: ['🧱👣', 'Klotsid tulevad! Ettevaatust, tee vabaks!'],
	delivered: ['🧱✅', 'Siin on klotsid. Kopp, hakka ehitama!'],
	done1: ['✅👀', 'Vaatasin kõik üle!'],
	nothing: ['🔍', 'Siin ei ole midagi. Otsime mujalt!'],
	where: ['📍❓', 'Kuhu ma lähen? Näita mulle!'],
	stopped: ['✋', 'Stopp! Seisan paigal.'],
	busy: ['🔭⏳', 'Üks hetk! Ma vaatan midagi.'],
	thinking: ['💭', 'Hmm, ma piilun oma mõtteid.'],
	stillThinking: ['💭⏳', 'Mõte peitis end ära. Kohe leian!'],
	// Treasures and places.
	sparkles: ['✨❓', 'Seal midagi sädeleb. Mis see on?'],
	openChest: ['🎁👇', 'Aardekirst! Vajuta, siis läheb lahti.'],
	newThing: ['🎁🎠', 'Uus asi! Leiad selle asjade alt.'],
	newColor: ['🎨✨', 'Sa leidsid uue värvi!'],
	footprints: ['👣🔍', 'Liivas on jäljed. Kelle omad need on?'],
	shell: ['🐚', 'Leidsin teokarbi! Kuula, see kohiseb.'],
	bottle: ['✉️🗺️', 'Pudel, ja sees on kaart!'],
	cave: ['🕳️🔦', 'Koobas! Võtan lambi kaasa.'],
	echo: ['🕳️🔊', 'Hõissa! Kuuled, koobas vastab.'],
	hilltop: ['⛰️👀', 'Mäe otsast paistab terve saar!'],
	bird: ['🐦', 'Lind lendas põõsast välja!'],
	fish: ['🐟', 'Järves ujub kala. Näed?'],
	rainbow: ['🌈', 'Vikerkaar! Loeme värvid üle.'],
	stars: ['⭐', 'Nii palju tähti! Ma lugesin kümneni.'],
	// Help.
	helpLook: ['🔍❓', 'Kas aitad mul otsida?'],
	helpHigh: ['🪜❓', 'Ma ei ulatu. Kas ehitad mulle trepi?'],
	helpBridge: ['🌉❓', 'Teisel pool on midagi. Kas teeme silla?'],
	helpDark: ['🕳️💡❓', 'Siin on hämar. Kas paned siia lambi?'],
	helpLost: ['🗺️❓', 'Mu kaart lendas ära. Kas aitad otsida?'],
	mapFound: ['🗺️🎉', 'Mu kaart! Aitäh, et otsisid.'],
	thanks: ['🙏', 'Aitäh! Koos leiame kiiremini.'],
	// Reactions.
	seeBoat: ['⛵❓', 'Paat! Kas sõidame üle järve?'],
	seeCar: ['🚗', 'Auto! Põõn-põõn!'],
	seeBalloon: ['🎈', 'Õhupall! Ülevalt näeb kaugele.'],
	seeTrain: ['🚂', 'Rongivagun! Tšuhh-tšuhh!'],
	seeSlide: ['🛝', 'Liumägi! Kes enne all on?'],
	seeFlag: ['🚩', 'Lipp! Nüüd leian ma tee koju.'],
	seeSomething: ['👀❓', 'Oo, midagi uut! Mis see on?'],
	// The race (sim/races/chest.ts).
	raceGoal: ['🚦🏃🪙', 'Kes toob enne kulla koju? Oota, kuni värav avaneb, ja jookse!'],
	raceCheer: ['🎉👏', 'Vahva võistlus! Te mõlemad olite väga osavad!'],
	raceWon: ['🏆🪙', 'Sina võitsid! Sa tabasid õige hetke!'],
	raceLost: ['🤗🔁', 'Tubli, seekord jõudsin ma enne. Proovime uuesti!'],
	// The speedboats (sim/races/boat.ts). Jassu is the family's dog, a Rottweiler.
	boatGoal: [
		'🚤📦🐕',
		'Kes toob enne kastid üle mere? Sõida ümber kivide, palgi ja koera nimega Jassu!'
	],
	boatCheer: ['🎉🚤', 'Vahva sõit! Te mõlemad olete osavad kaptenid!'],
	boatWon: ['🏆🚤', 'Sina võitsid! Sa oled tõeline kapten!'],
	boatLost: ['🤗🔁', 'Tubli sõit, seekord jõudsin ma enne. Proovime uuesti!'],
	// Rock, paper, scissors (input/handsTool.ts).
	handsHow: [
		'✊✋✌️',
		'Kivi teeb käärid nüriks, käärid lõikavad paberit ja paber katab kivi. Kes võidab kolm korda?'
	],
	handsChance: ['🙈🎲', 'Mina ei piilu! Ma valin alati huupi.'],
	handsWon: ['🏆✊', 'Sina võitsid! Sul on väga kavalad käed!'],
	handsLost: ['🤗🔁', 'Vahva mäng, seekord vedas mul. Proovime uuesti!'],
	// The second island (sim/voyage/).
	voyageHow: ['⛵❄️🔍', 'Sõidame laevaga saladuste saarele! Seal on kolm salakohta.'],
	voyageStart: ['⛵❄️', 'Kõik laevale! Sõidame lumisele saarele.'],
	voyageHere: ['🏔️🔍', 'Kohal! Siin on kolm salakohta ja kelgumägi. Ehitada võid ka!'],
	voyageStill: ['🏔️🧱', 'Kohal! Kõik, mis me siia ehitasime, on alles.'],
	voyageKeep: ['🚧🥾', 'Siia me ei ehita, siin on tee. Proovi natuke kaugemal!'],
	sledGo: ['🛷💨', 'Kelguga mäest alla! Hoia kõvasti kinni!'],
	voyageFall: ['💧⛄', 'Kose taga on koobas! Lumememme leiad nüüd kodus asjade alt.'],
	voyageTree: ['🌳🦉', 'Õõnsas puus elab öökull! Ta tuleb meiega koju kaasa.'],
	voyageBridge: ['🌉⭐', 'Silla all olid tähed peidus! Nende eest saad uusi mütse.'],
	voyageAll: ['🎉⛵', 'Hurraa, kõik salakohad on leitud! Vajuta laevale, kui tahad koju.'],
	voyageBack: ['🏝️👋', 'Jälle kodus! Siin on kõik nii, nagu jäi.'],
	// A row of cards (sim/robots/row.ts).
	rowStart: ['🃏👍', 'Kaardid käes! Lähen täpselt selles järjekorras.'],
	rowDone: ['🃏✅', 'Kõik kaardid on läbi! Mis me järgmiseks teeme?'],
	skip: ['🤔🃏', 'Ei, praegu ei ole nii. Võtan järgmise kaardi!'],
	// It has got a letter of a word wrong, and the child puts it right. The letter's sound comes after the first line.
	thisLetter: ['🔤❓', 'Kas ma kirjutasin õigesti? See täht on…'],
	thanksLetter: ['🙏🔤', 'Aitäh! Nüüd on sõna õige.'],
	// When it does not work.
	cannot: ['🤷🔭❓', 'Seda ma veel ei oska. Kas otsime hoopis aaret?'],
	cannotBuild: ['🧱🤖', 'Ehitada ma ei oska. Aga klotse toon küll!'],
	noWay: ['🚧', 'Siit ma läbi ei pääse. Proovin ringi minna.'],
	failed: ['🔁', 'Oih, vale tee! Proovin uuesti.'],
	notUnderstood: ['❓', 'Ma ei saanud aru. Kas näitad mulle?'],
	aiOff: ['😴🔭', 'Mu mõttemootor puhkab täna. Aardeid otsime ikka!'],
	notThat: ['🔭', 'Sellest ma rääkida ei oska. Lähme uurime saart!'],
	tellAdult: ['🧑💬', 'See on tähtis. Räägi sellest kodus täiskasvanule.'],
	iAmRobot: ['🤖', 'Ma olen robot. Mu silm on kaamera ja mu pea on arvuti.'],
	// What it remembers, and the evening.
	memTreasure: ['🎁💭', 'Eile leidsime koos aarde!'],
	memCave: ['🕳️💭', 'Eile käisime koos koopas!'],
	evening: ['🌅', 'Hakkab pimedaks minema. Lähen koju laadima.'],
	goodnight: ['🌙⭐', 'Tähed on väljas. Head ööd!'],
	charging: ['🔋', 'Mu aku vilgub. Lähen laadima.']
};
