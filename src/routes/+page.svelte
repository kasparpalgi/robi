<script lang="ts">
	import { view } from '#lib/game.svelte.ts';
	import { isTouchDevice } from '#lib/input/touch.ts';
	import type { Game } from '#lib/play.ts';
	import { startSession, type Pick, type Who } from '#lib/session.ts';
	import BuildBar from '#lib/ui/BuildBar.svelte';
	import Catalog from '#lib/ui/Catalog.svelte';
	import ObjectRing from '#lib/ui/ObjectRing.svelte';
	import Hud from '#lib/ui/Hud.svelte';
	import Fps from '#lib/ui/Fps.svelte';
	import Joystick from '#lib/ui/Joystick.svelte';
	import Speech from '#lib/ui/Speech.svelte';
	import Reader from '#lib/ui/Reader.svelte';
	import SaveIcon from '#lib/ui/SaveIcon.svelte';
	import Gear from '#lib/ui/Gear.svelte';
	import CommandBuilder from '#lib/ui/CommandBuilder.svelte';
	import ChallengeCard from '#lib/ui/ChallengeCard.svelte';
	import DoorCard from '#lib/ui/DoorCard.svelte';
	import FindHud from '#lib/ui/FindHud.svelte';
	import GarageCard from '#lib/ui/GarageCard.svelte';
	import FriendCard from '#lib/ui/FriendCard.svelte';
	import HandsHud from '#lib/ui/HandsHud.svelte';
	import HatCard from '#lib/ui/HatCard.svelte';
	import MatchHud from '#lib/ui/MatchHud.svelte';
	import QuestHud from '#lib/ui/QuestHud.svelte';
	import QuestPrize from '#lib/ui/QuestPrize.svelte';
	import TagHud from '#lib/ui/TagHud.svelte';
	import RideHud from '#lib/ui/RideHud.svelte';
	import VoyageHud from '#lib/ui/VoyageHud.svelte';
	import RaceHud from '#lib/ui/RaceHud.svelte';
	import PairHelp from '#lib/ui/PairHelp.svelte';
	import MakerCard from '#lib/ui/MakerCard.svelte';
	import Newer from '#lib/ui/Newer.svelte';
	import LetterCard from '#lib/ui/LetterCard.svelte';
	import IdeaCards from '#lib/ui/IdeaCards.svelte';
	import PreviewControls from '#lib/ui/PreviewControls.svelte';
	import RowCard from '#lib/ui/RowCard.svelte';
	import RowStrip from '#lib/ui/RowStrip.svelte';
	import RobotBar from '#lib/ui/RobotBar.svelte';
	import AskCard from '#lib/ui/AskCard.svelte';
	import AvatarPicker from '#lib/ui/AvatarPicker.svelte';
	import Onboarding from '#lib/ui/Onboarding.svelte';
	import TalkButton from '#lib/ui/TalkButton.svelte';
	import ThinkingBubble from '#lib/ui/ThinkingBubble.svelte';
	import WishCard from '#lib/ui/WishCard.svelte';
	import WritingCard from '#lib/ui/WritingCard.svelte';
	import SessionEnd from '#lib/ui/SessionEnd.svelte';
	import Music from '#lib/ui/Music.svelte';
	import WhoPlays from '#lib/ui/WhoPlays.svelte';

	let canvas: HTMLCanvasElement;
	let touchScreen = $state(false);
	let showFps = $state(false);
	let game = $state.raw<Game | null>(null);
	let who = $state.raw<Who | null>(null); // the faces of the children are up
	let picking = $state.raw<Pick | null>(null); // the avatar picker is up
	let photos = $state.raw<string[] | null>(null); // the end of the session: today's builds

	$effect(() => {
		touchScreen = isTouchDevice();
		const params = new URLSearchParams(location.search);
		showFps = params.has('fps');
		return startSession(canvas, params, {
			game: (g) => (game = g),
			who: (faces) => (who = faces),
			picking: (pick) => (picking = pick),
			photos: (pictures) => (photos = pictures)
		});
	});
</script>

<svelte:head>
	<title>ROBI MÄNGUD</title>
</svelte:head>

<canvas bind:this={canvas} class={{ look: view.look }}></canvas>
{#if showFps}<Fps />{/if}
{#if touchScreen}<Joystick />{/if}
<Hud undo={() => game?.undo()} stop={() => game?.stopRobots()} />
{#if game}
	<RobotBar
		open={game.orders.open}
		think={game.orders.think}
		race={game.race.open}
		pair={game.pair.toggle}
		knock={game.door.knock}
		write={game.writing.open}
		make={game.making.open}
	/>
	{#if view.pairHelp && !view.ending}<PairHelp />{/if}
	{#if view.making}<MakerCard tool={game.making} />{/if}
	<Newer save={game.save} />
	{#if view.challenge}<ChallengeCard
			choose={game.race.choose}
			start={game.race.start}
			quest={game.quest.start}
			match={game.match.start}
			tag={game.tag.start}
			voyage={game.voyage.start}
			hats={game.quest.hats}
		/>{/if}
	{#if view.garage}<GarageCard
			tool={game.race.garage}
			start={() => game?.race.start('rally')}
		/>{/if}
	{#if view.match && !view.ending}<MatchHud where={game.where} tool={game.match} />{/if}
	{#if view.tag && !view.ending}<TagHud where={game.where} tool={game.tag} />{/if}
	{#if view.voyage && !view.ending}<VoyageHud tool={game.voyage} />{/if}
	{#if view.quest && !view.ending && !view.hands}<QuestHud
			where={game.where}
			tool={game.quest}
		/>{/if}
	{#if view.riding && !view.ending && !view.hands}<RideHud out={game.ride.out} />{/if}
	{#if view.prize}<QuestPrize wear={game.quest.wear} />{/if}
	{#if view.hats}<HatCard wear={game.quest.wear} />{/if}
	{#if view.race}<RaceHud
			where={game.where}
			start={game.race.start}
			leave={game.race.leave}
			more={game.race.open}
		/>{/if}
	{#if view.find}<FindHud
			where={game.where}
			again={() => game?.race.start('find')}
			leave={game.find.leave}
		/>{/if}
	{#if view.hands}<HandsHud tool={game.hands} again={() => game?.race.start('hands')} />{/if}
	<FriendCard accept={game.race.accept} part={game.race.part} />
	<DoorCard tool={game.door} />
	<AskCard answer={(yes) => game?.answer(yes)} />
	{#if view.order}<CommandBuilder start={game.orders.start} row={game.rows.open} />{/if}
	{#if view.row}<RowCard tool={game.rows} />{/if}
	<RowStrip />
	{#if view.ideas}<IdeaCards pick={game.orders.pick} />{/if}
	{#if view.placing}<PreviewControls build={game.orders.build} turn={game.orders.turn} />{/if}
	<LetterCard choose={game.letters.choose} sound={game.letters.sound} close={game.letters.close} />
	{#if view.writing}<WritingCard tool={game.writing} />{/if}
	<TalkButton ask={game.wishes.ask} />
	{#if view.wish}<WishCard />{/if}
	{#if view.thinking}<ThinkingBubble where={game.where} />{/if}
{/if}
<SaveIcon />
<Speech />
{#if view.reading}<Reader />{/if}
{#if view.menu}<BuildBar />{/if}
{#if view.catalog}<Catalog />{/if}
<ObjectRing press={(button) => game?.press(button)} />
<Gear />
{#if game && view.intro}
	<Onboarding where={game.where} open={game.orders.open} buildNow={game.orders.buildNow} />
{/if}
{#if who || picking}<Music />{/if}
{#if who}<WhoPlays {...who} />{/if}
{#if picking}<AvatarPicker pick={picking} />{/if}
{#if photos}<SessionEnd {photos} />{/if}

<style>
	canvas {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		touch-action: none;
	}
	canvas.look {
		cursor: grab;
	}
</style>
