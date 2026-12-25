# 11 — A real robot on wheels

Research for task 043 (#43), 25 Dec 2026: a robot with wheels, an ESP32 or similar, that already avoids obstacles and talks,
that can be programmed further, and that can use the same AI as 🛠️ in the game. At most $200. Prices are what the pages said
that day (€1 = $1.07). Nothing has been bought.

## The answer: Yahboom ESP32-S3-Car

**[€159 on amazon.de](https://www.amazon.de/dp/B0HV79CPDQ)** (about $170). The maker's own shop has it for
[$189](https://yahboom.store/products/esp32-s3-car), but shipping and import VAT come on top, which takes it over $200.

| Asked for | What it has |
| --- | --- |
| Wheels, ESP32 | four motors with encoders, already on the chassis. One ESP32-S3 (16 MB flash, 8 MB RAM) |
| Avoids obstacles by default | ultrasonic sensor, with ready programs for avoiding, following and line following |
| Speech | microphone and speaker. The firmware is based on [XiaoZhi](https://github.com/78/xiaozhi-esp32) (open source), so it listens, asks an AI and answers aloud |
| "Come here" | the AI can call the car's own functions: forward, turn, a row of moves, watch the distance, stop. It also has a camera on a moving head that follows a face |
| Upload our own code | source of 42 examples in C/C++ (ESP-IDF), over USB |
| Uses our AI | XiaoZhi does not care which server answers it, and the server can be [our own](https://github.com/xinnan-tech/xiaozhi-esp32-server) |

**What is not so good.** It is new (the source appeared on 14 Dec 2026), and I found no independent review. C/C++ is a hard first
language (the shop lists the car for adults), so at 13 the fun way in is to change an example together with Claude Code. It runs about 3 hours on a charge.
Whether XiaoZhi's own cloud understands Estonian I could not find out. With our own server it does not matter.

## The others

| Robot | Price | For | Against |
| --- | --- | --- | --- |
| [Hiwonder miniAuto Pro, Standard](https://www.hiwonder.com/products/miniauto-pro) | $160 + shipping and VAT, or €282 from [openelab.io](https://openelab.io/products/hiwonder-miniauto-pro) | drives sideways too (mecanum wheels), camera, voice. **Scratch, Python and Arduino** | over budget from the EU. The $100 Starter has no microphone or speaker. The source of its factory voice program is not confirmed to be public |
| [SunFounder PiCar-X](https://www.sunfounder.com/products/picar-x) | $90 + a Raspberry Pi 4 or 5 ($75–110) | Python, and an official lesson on a talking AI assistant | a Raspberry Pi, not an ESP32. To be assembled, and right at the limit |
| [Makeblock mBot2](https://dreamingofrobots.com/robot/mbot2) | €146–169 | the easiest to program (blocks, MicroPython), ESP32 | its speech has no Estonian, and AI needs a [helper server](https://github.com/methodus/mbot2-gemini-bridge) |
| Keyestudio ESP32-S3 chatbot kit + car base | about $84 | the cheapest that talks, block programming | two kits to put together, simpler speech |

Choose the **mBot2** instead if learning to program by oneself matters more than talking.
Not chosen: Hiwonder Tankbot ($300–370), Yahboom Raspbot V2 (needs a Pi 5), Freenove ESP32 car (no microphone).

**Import.** From outside the EU, Estonian VAT is added, and since 1 July 2026 also
[€3 of duty for each kind of item](https://commission.europa.eu/news-and-media/news/ensuring-fairness-and-safety-eur3-customs-duty-low-value-parcels-2026-06-29_en)
on parcels up to €150. An amazon.de price includes VAT. Whether this seller delivers to Estonia, and for how much, shows only at the
checkout: I could not see it without signing in.

## How it joins the game's AI

```
car: microphone ─▶ server on Karel ─▶ Azure (speech → text, as 🎤) ─▶ Claude, with 🛠️'s prompt
car: speaker    ◀─ Neurokõne (text → speech) ◀─ answer ─┤
car: wheels     ◀─ forward / turn / stop ◀──────────────┘   and a task for the coding agent, as in the game
```

- The car keeps its own obstacle avoidance: the AI says where to go, never "ignore the sensor".
- "Tule siia": turn until the camera sees a face, then forward until the ultrasonic sensor says 40 cm.
- The robot's code gets a folder or repository of its own, so that 🛠️ tasks can change the robot as they change the game. A new
  program then goes to the car over USB, or over Wi-Fi once that is set up.
- The camera stays off to begin with: nothing it sees should leave the house (06).

The work is in `doc/todo/044-robotServer.md`, for when the car has come.
