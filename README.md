# FIELD ZERO v2 — Story + Multiplayer build

Files in this download

| File | What it is |
|---|---|
| `FIELD ZERO v2.html` | The whole game in one file (menu, story mission, training, multiplayer client). Rename it to `index.html` when you upload it. |
| `server.js` | Multiplayer relay server (Node.js, no dependencies). |
| `package.json` | Tells the host how to start the server. |

## 1. Play single-player only (no server needed)

Upload `index.html` to GitHub Pages like before, or just open the file. TRAINING ZONE, STORY MODE (Mission 01) and SETTINGS all work offline. Only MULTIPLAYER needs the server.

## 2. Host the multiplayer server for free (Render, phone friendly)

GitHub Pages cannot run a server, so the multiplayer server goes on Render (free).

1. On github.com make a **new repository** (any name, e.g. `fieldzero-server`).
2. Upload **three files** to the repository root: `server.js`, `package.json` and the game renamed to `index.html`.
3. On render.com sign up (free) -> **New +** -> **Web Service** -> connect that GitHub repository.
4. Settings: Runtime **Node**, Build Command **`npm install`** (or leave empty), Start Command **`node server.js`**, Instance type **Free**. Press **Deploy**.
5. When it says *Live* you get a URL like `https://fieldzero-server.onrender.com`. **Open that URL on both phones.** It serves the game *and* the multiplayer server, so nothing else to configure.

Good to know about the free plan
* The server sleeps after about 15 minutes with nobody connected. The first connection after that takes 30-60 seconds. The game shows "Waking the server up..." and keeps retrying for 70 seconds. Open the URL once before you start so it is awake.
* Room codes live in the server's memory. If the server restarts, rooms vanish (just create a new one).

If you open the game from somewhere else (e.g. GitHub Pages), type the server address into MULTIPLAYER > SERVER, for example `wss://fieldzero-server.onrender.com` (an `https://` address also works, it is converted). The address is remembered.

## 3. Play with your friend

1. Both open the game URL. Tap **MULTIPLAYER**.
2. Player 1: enter a callsign, tap **CREATE ROOM**. A 5-letter **room code** appears. Tap **COPY** and send it to your friend.
3. Player 2: enter a callsign, type the code in the box, tap **JOIN ROOM**.
4. In the lobby both of you can pick a team (BLUE/RED). Player 2 taps **READY**. Player 1 chooses the mode (and rounds) and taps **START MATCH**.
5. After a match you can **REMATCH**, go **BACK TO LOBBY** (to change the mode) or leave to the main menu.

Modes
* **OPERATION: RETRIEVAL** (2/4/6/8/10 rounds) - BLUE base = the existing industrial building, RED base = the new forward base. The attacker steals the defender's suitcase (touch it) and carries it to their own pad (blue ring inside the building's east end / red ring at the forward base): +1 point. Dying drops the suitcase; the defender touching it sends it home; it also returns on its own after 20 s. Roles swap every round (Round 1: BLUE attacks). 3:00 round limit, then the defender holds.
* **DUEL ARENA** (3/5/7/10 rounds) - 1v1 with rifle + pistol, random far-apart spawns, 2:00 limit (higher health wins), same-time kills are a draw round, early win when the lead can no longer be caught.
* **ARSENAL RUSH** - Rifle -> Shotgun -> Sniper -> Pistol -> Pan. Every kill upgrades the killer. A kill with the Pan wins. Respawn after 3 s.
* More modes: shown as COMING SOON, not playable.

Controls in a match: the pause button opens the menu (the match keeps running - it never pauses for the other player), **SCOREBOARD** is in that menu (Tab on a keyboard).

## 4. Story mode

STORY MODE -> Mission 01 "Operation Extraction" (opening cinematic with SKIP). Mission 02 and 03 show as Under Construction and are locked.

## 5. Not finished yet (honest list)

* **OPEN WORLD**: not in this build. The menu entry says UNDER CONSTRUCTION and does nothing else. It is being built separately (streaming architecture first).
* Story Missions 02/03, more multiplayer modes.

## 6. Known limitations

* Multiplayer is **not cheat-proof**: each player's phone decides when it was hit (the shooter reports hits). Fine for friends, not for strangers.
* No lag compensation: you see your friend about 0.1 s in the past. Very bad connections will feel laggy.
* If a player's phone sleeps or the browser tab goes to the background, the other player sees them freeze; if the **host** backgrounds the game, the match clock stops for both. There is no reconnect: if someone drops, the match ends and you return to the lobby.
* Your friend's character always shows a rifle in their hands (their real weapon is not drawn). Prone is shown as a deep crouch.
* Control customisation is size / opacity / fire-button size / left-handed layout (no drag-to-reposition).
* On strong phones the default graphics preset is now ULTRA (auto resolution scaling keeps FPS up). Change it in SETTINGS.

## 7. What was tested (and what was not)

Run in a desktop headless browser against the real server with two separate browser instances:
menu navigation, settings persistence, story flow (cutscene, skip, objectives, suitcase pick-up and delivery, fail/retry), enemy AI (detection, alert, combat, search, return, walls blocking sight, no stuck pathing), touch-HUD overlap at 6 screen sizes, room create/join/wrong code/full room/copy code, team switching, ready/start, all 3 modes with real shooting, suitcase pick-up/drop/return/extraction, round progression, scoreboard, rematch, disconnects, server waking up late.

**Not tested** (impossible here): real 3D rendering on a phone GPU (the headless test uses a stand-in for Three.js, so visuals - character models, base, lighting - were never actually seen), real FPS and memory on your phone, two real phones over the internet, the actual Render deployment. Please report anything that looks wrong on your phone.
