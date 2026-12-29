// The songs of the start: one plays while the faces wait for a tap, and the next time it is the next one.
// Which one comes next is kept in the browser, so each computer has its own turn.
const SONGS = ['MusicGPT - Porisitta', 'Suno - Porisitta', 'Suno - Porisitta 2'];
const KEY = 'robi.song';

function turn() {
	try {
		return (Number(localStorage.getItem(KEY)) || 0) % SONGS.length;
	} catch {
		return 0; // the browser keeps nothing: always the first one
	}
}

/** The song whose turn it is. `heard` gives the turn to the next one. */
export function nextSong() {
	const mine = turn();
	return {
		src: encodeURI(`/${SONGS[mine]}.mp3`),
		heard() {
			try {
				localStorage.setItem(KEY, String((mine + 1) % SONGS.length));
			} catch {
				// See above.
			}
		}
	};
}
