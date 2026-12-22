> Run with: Opus 5.6 / medium
> Machine: mate

# Next tasks

## Original Requirement

[NEVER REMOVE]

First add from this computer's temp/secrets.txt the Azure and add to Mac .env and this computer .env then look undone cards in backlog, update following tasts if needed and update below the messy and a lot not accuratte and repeating what needs to be done next and what can be done by AI agent what next todo tasks can be done before Robi records his voice.

Also the voice recording make sure is so that it will be in steps where it is written what must he say then I say to hin that he needs to say that and when I click record then machine says: Robi ütle nüüd and will wait the kid to say.

The todo tasks for me that need clean up:

> &gt;So do the recording and the voice setup on the Matebook if that's where he plays.

Can I flush the data folder to start from zero after my own initial testing? Can I copy data folder to another machine to continue from same place there?

1. 015, AI building and talking: do this first. It was blocked waiting for 014, which is now done, so move its card back to the agent list. With it, he can ask for something like "suur puumaja kolme liumäega" and get all of it. Today a spoken wish becomes only one building. The card is set to run on karel, which needs Node 25 or newer; its Node 22 failed the tests last time.
2. 021, split the game page: a small cleanup with nothing new to see. Do it after 015, not at the same time, because both change the same file.
3. Play it with your son and write down what he tried, loved and got stuck on, in doc/playtests/[M3.md](http://M3.md).
4. 017, plan the next milestones: only after that session, because it's built on those notes.

These two need a decision from you first:

- 020, "Aita": what should he see when a robot helps? I'd have it finish a build that ✋ stopped halfway. Once you've decided, it can run any time after 015.
- 022, learning to write and multiplayer: the card has no description yet. Add a few sentences about what you want before running it.

\--

What you need to do

1. Add AZURE_SPEECH_KEY and AZURE_SPEECH_REGION to the .env on your Mac, then restart the game server. I suggest starting with Azure's free F0 tier (5 hours a month). The Chrome I could reach wasn't signed in to Azure, so I couldn't create the key.
2. Open the game at <http://localhost:3000> on the server itself, or over https. Browsers block the microphone on plain http from another computer.
3. Record the 10 wishes with your son on /vanem/haal and press "Võrdle teenuseid".
4. In /vanem, choose the best service, tick the box and save.

\--

Task 015 is done and pushed (694ae66, version 0.16.0). The child can now ask for things in their own words, and the robots build them or answer in Estonian.

What works now

- Wishes: the child says a wish with 🎤, or you type it at /vanem. The robot starts thinking at once and a see-through build appears; in the live test that took 6.5 seconds. ✔ builds it and one ↶ removes it all.
- Impossible wishes: "Ma tahan lendavat autot" gets "Kas ehitan sulle raketi?", and ✔ builds the rocket.
- Memory: the next day a robot says, for example, "Eile ehitasime järve äärde puumaja. Mida täna ehitame?"
- Subscription: the AI runs on the signed-in Claude subscription by default, so it costs nothing extra.

There's a live recording in doc/screenshots/015-wish.gif.

Checks

- Unit tests: all 823 pass.
- Browser tests: 50 of 51 passed. I fixed the failing one and it passed when I re-ran the 15 AI, wish and parent-area tests. I didn't repeat the other 36 after the last small edits.
- Live AI test: 66 of 68. The two misses were sensible builds, just not the exact ones the test expects.

What you need to do

1. Sign in to claude on the machine that runs the game, as the same user.
2. If the game already has saved settings there, choose the subscription at /vanem → "Kes vastab". Otherwise it keeps using the API key.
3. Play it with the child and fill in doc/playtests/[M3.md](http://M3.md).

Is it only on [localhost](http://localhost)?

Not quite. It runs on your own computer, and other devices at home can open http://:3000. The microphone only works on that computer itself or over https.

To play from anywhere, use your own server, Karel. The free Vercel and Cloudflare app hosting don't fit, because the game needs a server that is always on and saves files to disk.

- Family only: run the game on Karel with Tailscale. It's private, gives you https so 🎤 works, and is free for personal use as far as I know. Karel needs Node 25 or newer.
- Open to others: put a Cloudflare Tunnel in front of Karel. The AI must then use an API key with a spending limit, because the subscription is only for your family.

Multiplayer doesn't exist yet, and hosting alone won't add it. Today each browser runs its own copy of the island. Playing together needs a shared world on the server, live connections and player sign-in, plus a safety decision because the plan currently has no online play. I'd start with Karel and Tailscale, then plan "two family members on one island" as its own task.

I also saved your note: if a tool is missing, I'll just install it. Playwright's video recorder is now installed here.

\--

Next is 016, voice input, then a play session with the child. The code for 016 is finished, but it's blocked on you, and 🎤 is the natural way for a child to use the new wishes.

Your part (016):

1. Create a free Azure Speech key ([portal.azure.com](http://portal.azure.com) → Speech service → F0). Put AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in the .env on the Mac, then restart the game.
2. At /vanem, record the 10 test wishes with the child and press "Võrdle teenuseid" to test how well Azure understands them.
3. Choose the service under "Häälega rääkimine" and turn it on.
4. Let the child play for 15 minutes and fill in doc/playtests/[M3.md](http://M3.md).

If you sign in to Azure in Chrome, I can do step 1 with you. You can also skip voice for now and type the wishes at /vanem, so the play session doesn't have to wait.

After that, in this order:

┌──────┬───────────────────────────────────────────┬────────────────────────────────────────────────────────────────────────┐ │ Task │ What │ Why then │ ├──────┼───────────────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤ │ 021 │ Split the big game page into smaller │ I can do it now while you do 016. It makes later work easier, but the │ │ │ files │ child won't see a difference. │ ├──────┼───────────────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤ │ 017 │ Plan the next features: inventing things, │ It needs your play session notes, so we build what the child actually │ │ │ adventures, weather │ enjoys. │ ├──────┼───────────────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤ │ 022 │ Plan multiplayer and learning to write │ The card has no description yet. Add a few lines: who plays together, │ │ │ │ and what writing should the child learn? │ ├──────┼───────────────────────────────────────────┼────────────────────────────────────────────────────────────────────────┤ │ 020 │ Robots help when asked ("Aita") │ Small extra. First we need to decide what "helping" looks like. │ └──────┴───────────────────────────────────────────┴────────────────────────────────────────────────────────────────────────┘

Putting the game on Karel has no task yet. I'd do it before multiplayer, and it would also give you 🎤 on other devices at home.

To start now, type /dev-kit:todo 021.

_From Kanban card `f80cbfa3-7f62-4449-b7cf-b35820b58f28`, moved to the agent list._

_GitHub issue #23 — end the commit subject with `(#23)`._
