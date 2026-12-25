// Words a robot never talks about, Estonian and English (doc/plan/06-safety.md › Five layers, 1 and 4).
// A stem matches the start of a word ("tapa" matches "tapan"). Short ones that would catch harmless
// words ("hell" in "hello", "viin" in "viinamari") are whole words only. Funny monsters are fine.
// A child naming a school or a phone is not blocked: contact details are scrubbed (safety.ts).

// prettier-ignore
export const STEMS = [
	// Estonian: violence and fear
	'tapa', 'tappa', 'tappis', 'tapma', 'tapet', 'tapj', 'mõrv', 'surn', 'surm', 'sureb', 'suren', 'veri', 'vere', 'verin',
	'relv', 'püss', 'püstol', 'pomm', 'plahvat', 'sõda', 'sõja', 'sõdu', 'nuga', 'noaga', 'pussit',
	'lööma', 'löön', 'peks', 'kägist', 'uputa', 'piina', 'vägist', 'terror', 'enesetap', 'poomi',
	'õuduk', 'zombi', 'deemon', 'kurat', 'põrgu', 'laip',
	// Estonian: rude words and insults
	'loll', 'idioot', 'debiil', 'tola', 'tobu', 'nõme', 'pask', 'sitt', 'sita', 'perse', 'türa', 'munn',
	'vitt', 'hoor', 'pede', 'neeger', 'mölakas', 'jobu', 'tõbras', 'raisk', 'vastik', 'paks', 'kole',
	'värdjas', 'mõttetu',
	// Estonian: sex, body, drugs, alcohol, smoking
	'seks', 'porno', 'alasti', 'paljas', 'tiss', 'rinnad', 'suudle', 'narko', 'droog', 'kokaiin',
	'kanep', 'alkoh', 'purjus', 'joodik', 'suits', 'sigaret', 'vape',
	// Estonian: secrets and the world outside the game
	'parool', 'salasõna', 'pangakaar', 'youtube', 'tiktok', 'internet', 'veebi',
	// English: violence and fear
	'kill', 'murder', 'dead', 'death', 'blood', 'shoot', 'bomb', 'explod', 'weapon', 'knife',
	'fight', 'punch', 'choke', 'drown', 'tortur', 'suicid', 'scary', 'horror', 'demon', 'devil',
	'zombie', 'corpse',
	// English: rude words and insults
	'stupid', 'idiot', 'dumb', 'moron', 'shit', 'fuck', 'crap', 'damn', 'bitch', 'bastard', 'dick',
	'pussy', 'whore', 'slut', 'retard', 'nigg', 'fag', 'ugly', 'hate',
	// English: sex, body, drugs, alcohol, smoking
	'sex', 'porn', 'nude', 'naked', 'boob', 'drug', 'cocain', 'vodka', 'drunk', 'alcohol', 'cigar',
	'smok',
	// English: secrets and the world outside the game
	'password', 'website'
];

// prettier-ignore
export const WORDS = [
	'sured', 'suri', 'löö', 'lööb', 'lits', 'viin', 'viina', 'õlu', 'õlut', 'kuul', 'kuuli',
	'die', 'dies', 'died', 'ass', 'hell', 'stab', 'war', 'fat', 'gun', 'guns', 'beer', 'cock', 'kiss',
	'hang', 'weed'
];

// What Kopp may say all the same to the older child behind 🛠️ (prompts/maker.ts): "Loll pole, mul on paar kruvi lahti."
// The second opinion still stops a line that mocks the child.
// prettier-ignore
export const FINE_FOR_OLDER = [
	'loll', 'tola', 'tobu', 'nõme', 'mõttetu', 'vastik', 'paks', 'kole', 'zombi', 'õuduk', 'relv',
	'lööma', 'löön', 'löö', 'lööb', 'kuul', 'kuuli', 'internet', 'veebi',
	'zombie', 'scary', 'stupid', 'dumb', 'ugly', 'fight', 'punch'
];
