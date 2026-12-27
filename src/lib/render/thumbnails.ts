import {
	DirectionalLight,
	Group,
	HemisphereLight,
	PerspectiveCamera,
	type Object3D,
	Scene,
	Vector3,
	WebGLRenderer
} from 'three';
import { catalog } from '#lib/sim/catalog/index.ts';
import { blueprints, expand, type Plan } from '#lib/sim/blueprints/index.ts';
import { ROBOT_IDS } from '#lib/sim/robots/walk.ts';
import { HATS } from '#lib/sim/quest/hats.ts';
import { CarKind } from '#lib/shared/garage.ts';
import { FriendKind } from '#lib/shared/save.ts';
import { avatarBody } from './avatarBody.ts';
import { foundBody } from './findPicture.ts';
import { buildBody } from './parts.ts';
import { planBody } from './preview.ts';
import { KINDS } from '#lib/sim/races/index.ts';
import { friendBody } from './quest/friends.ts';
import { jamCoat, kingBody } from './quest/jam.ts';
import { questBody } from './quest/picture.ts';
import { matchBody } from './match/picture.ts';
import { tagBody } from './tag/picture.ts';
import { voyageBody } from './voyage/picture.ts';
import { raceBody } from './racePicture.ts';
import { carBody } from './rally/bodies.ts';
import { robotBody } from './robots.ts';
import { palette } from './palette.ts';

const SIZE = 192;
// What each object looks like in its picture: carrots grown, and the things with a light on.
const LIT = new Set(['flower', 'lamp', 'window', 'sandbox', 'coop']);

/** An offscreen canvas that takes pictures of single bodies, front-left and from above. */
function createStudio() {
	const canvas = document.createElement('canvas');
	const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
	const scene = new Scene();
	const sun = new DirectionalLight(palette.sun, 3);
	sun.position.set(-3, 6, 4);
	scene.add(sun, new HemisphereLight(palette.hemiSky, palette.hemiGround, 1.2));
	const camera = new PerspectiveCamera(30, 1, 0.1, 100);
	return {
		/** Looks at the middle of a body, far enough to see all of it. */
		shoot(body: Object3D, size: readonly number[], pixels = SIZE): string {
			renderer.setSize(pixels, pixels, false);
			scene.add(body);
			const middle = new Vector3(0, size[1] / 2, 0);
			const radius = Math.hypot(...size) / 2;
			camera.position
				.copy(middle)
				.add(new Vector3(0.8, 0.7, 1.1).normalize().multiplyScalar(radius * 3.6));
			camera.lookAt(middle);
			renderer.render(scene, camera);
			scene.remove(body);
			return canvas.toDataURL('image/png'); // right after the render, while the pixels are there
		},
		dispose() {
			renderer.dispose();
			renderer.forceContextLoss();
		}
	};
}

/**
 * One picture of every object in 🎠, every blueprint (`build.<id>`), every robot (`robot.<id>`), the
 * child's avatar (`me`, and `hat.<n>` with a hat on) and every race (`race.<kind>`), of football (`match`), of tag (`tag`), of the second island (`voyage`), and of the adventure (`quest`): its
 * animals (`friend.<kind>`), jam (`jam`) and the king (`king`). As data URLs: each is drawn once on an offscreen canvas.
 */
export function renderThumbnails(me: { look: number; color: number }): Record<string, string> {
	const studio = createStudio();
	const pictures: Record<string, string> = {};
	const shoot = (id: string, body: Object3D, size: readonly number[]) =>
		(pictures[id] = studio.shoot(body, size));
	for (const def of Object.values(catalog).filter((d) => !d.hidden)) {
		const body = buildBody(def, [], { stage: 3, on: LIT.has(def.id) });
		shoot(def.id, new Group().add(body), def.footprint);
	}
	for (const id of Object.keys(blueprints)) {
		const plan = expand(id, {}, [0, 0, 0]) as Plan;
		const [w, h, d] = plan.box.max;
		const body = planBody(plan);
		body.position.set(-w / 2, 0, -d / 2);
		shoot(`build.${id}`, new Group().add(body), [w, h, d]);
	}
	for (const id of ROBOT_IDS) shoot(`robot.${id}`, robotBody(id), [1, 1.6, 1]);
	const facing = (body: Object3D) => ((body.rotation.y = 0.6), body); // the camera
	shoot('me', facing(avatarBody(me.look, me.color).group), [0.8, 1.7, 0.8]);
	for (const hat of HATS.keys())
		shoot(`hat.${hat}`, facing(avatarBody(me.look, me.color, hat).group), [0.8, 2, 0.8]);
	for (const kind of FriendKind.options)
		shoot(
			`friend.${kind}`,
			facing(friendBody(kind)),
			kind === 'bear' ? [1, 1.5, 1] : [0.7, 1.1, 0.7]
		);
	shoot('jam', facing(jamCoat().coat), [0.8, 1.1, 0.8]);
	shoot('king', facing(kingBody()), [1.8, 2.5, 1.8]);
	pictures.quest = studio.shoot(...questBody(me), 512);
	pictures.match = studio.shoot(...matchBody(me), 512);
	pictures.tag = studio.shoot(...tagBody(me), 512);
	pictures.voyage = studio.shoot(...voyageBody(me), 512);
	for (const kind of KINDS) pictures[`race.${kind}`] = studio.shoot(...raceBody(kind, me), 512);
	studio.dispose();
	return pictures;
}

const drawn = new Map<string, string>();
/** One avatar, drawn once. */
export function renderAvatar(look: number, color: number): string {
	const key = `${look}.${color}`;
	let picture = drawn.get(key);
	if (!picture) {
		const studio = createStudio();
		const { group } = avatarBody(look, color);
		group.rotation.y = 0.6; // facing the camera
		drawn.set(key, (picture = studio.shoot(group, [0.8, 1.7, 0.8])));
		studio.dispose();
	}
	return picture;
}

/** The end of "Loe ja leia": the two with what they have found. */
export function renderFound(...what: Parameters<typeof foundBody>): string {
	const studio = createStudio();
	const picture = studio.shoot(...foundBody(...what), 640);
	studio.dispose();
	return picture;
}

/** The 6 looks of the avatar in each of its 8 colours: [color][look]. */
export function renderAvatars(): string[][] {
	const studio = createStudio();
	const pictures = palette.avatar.map((_, color) =>
		[0, 1, 2, 3, 4, 5].map((look) => {
			const { group } = avatarBody(look, color);
			group.rotation.y = 0.6; // facing the camera
			return studio.shoot(group, [0.8, 1.7, 0.8]);
		})
	);
	studio.dispose();
	return pictures;
}

const cars = new Map<number, Record<CarKind, string>>();
/** Every rally car in one of the colours, drawn once. */
export function renderCars(color: number): Record<CarKind, string> {
	let pictures = cars.get(color);
	if (!pictures) {
		const studio = createStudio();
		const shot = (kind: CarKind) => {
			const { car } = carBody({ kind, color });
			return studio.shoot(new Group().add(car), [1.8, 1.5, 2.4]);
		};
		pictures = Object.fromEntries(CarKind.options.map((kind) => [kind, shot(kind)])) as Record<
			CarKind,
			string
		>;
		cars.set(color, pictures);
		studio.dispose();
	}
	return pictures;
}
