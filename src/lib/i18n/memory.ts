// The words of the memory lines in an AI prompt (sim/robots/memory.ts › memoryLines). They are
// read by the language model, never spoken, so they have no recording. What was built is the
// object of the sentence ("ehitasime puumaja", "ehitasime torni"), and a place says where to.

export const BUILT: Record<string, string> = {
	house: 'maja',
	treehouse: 'puumaja',
	tower: 'torni',
	bridge: 'silla',
	pool: 'basseini',
	slideTower: 'liumäe',
	fenceRing: 'aia',
	animalPen: 'loomaaia',
	castle: 'lossi',
	path: 'raja',
	ramp: 'rambi',
	cones: 'koonuste rea',
	puddle: 'lombi'
};
export const PLANTED: Record<string, string> = {
	carrot: 'porgandeid',
	flower: 'lilli',
	tree: 'puu'
};
export const NEAR: Record<string, string> = {
	beach: 'randa',
	cave: 'koopa juurde',
	forest: 'metsa äärde',
	lake: 'järve äärde',
	hill: 'mäe otsa',
	home: 'kodu juurde'
};
