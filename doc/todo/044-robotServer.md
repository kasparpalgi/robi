> Run with: Opus 5.6 / high

# The real robot talks with our AI

Follow-up of #43. **Only when the robot has been bought and has come** (`doc/plan/11-robot.md`: Yahboom ESP32-S3-Car).

## Original Requirement

[NEVER REMOVE]

From #43: "robot with wheels that is programmable with esp32 or similar so that you can upload code that are by default maybe it
already can avoid obstacles and the text speech and should be also possible to program more already is doing that it will use Ai
and the same way like in stage 1 and you could tell to come and you could speak to it"

## To do

1. Try the car as it comes: driving, obstacle avoidance, and its own voice assistant (in English). Write down the firmware version, and keep a copy of it.
2. A XiaoZhi server on Karel (`xinnan-tech/xiaozhi-esp32-server`, or a small one of our own that speaks its protocol), reached only
   from the home network or Tailscale. Speech → text with Azure, the answer from Claude, text → speech with Neurokõne: reuse
   `src/lib/server/speech/` and `src/lib/server/ai/`, with 🛠️'s prompt (`prompts/maker.ts`) made fit for a robot that is really there.
3. Point the car at it. The AI gets the car's functions (forward, turn, stop, watch the distance) with limits on speed and time.
4. "Tule siia": face tracking to turn, ultrasonic to stop at 40 cm. Avoiding obstacles always wins.
5. A place for the robot's own code, so that a 🛠️ wish about the robot becomes a task there.
6. Camera off until the parent has decided about it.

_GitHub issue #44 — end the commit subject with `(#44)`._
