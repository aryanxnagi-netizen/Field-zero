# FIELD ZERO v3 — Story + Multiplayer + Open World build

Files in this download

| File | What it is |
|---|---|
| `FIELD ZERO v3.html` | The whole game in one file (menu, story mission, training, multiplayer client, open world). Rename it to `index.html` when you upload it. |
| `server.js` | Multiplayer relay server (Node.js, no dependencies). |
| `package.json` | Tells the host how to start the server. |

## 1. Play single-player only (no server needed)

Upload `index.html` to GitHub Pages like before, or just open the file. TRAINING ZONE, STORY MODE (Mission 01), OPEN WORLD and SETTINGS all work offline. Only MULTIPLAYER needs the server.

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

## 4b. Open world (new in v3)

OPEN WORLD is the first menu entry. It is a separate environment; the original FIELD ZERO map, story mission and multiplayer are unchanged.

**World**
* 5.12 km x 5.12 km = **26.2 km²** of streamed terrain, split into 1,024 chunks of 160 m. Only the chunks around you exist at any time (terrain at 4 levels of detail, buildings/roads/trees only near you, plain skyline boxes for tall buildings further away).
* **Two cities**: HIGHMARK (north-east, modern: Highmark Tower, Meridian Plaza, Central Park, an industrial district) and PORT CALDER (south-west, a harbour city: Customs House, harbour light, container yard, a freighter at the quay). Streets on a grid, intersections with working traffic lights, sidewalks, streetlights.
* 5 villages (Greenfield, Millbrook, Verren Bay, Eastgate, Highfield), a military fort, an outpost, a silo complex, abandoned buildings, a port.
* Ironspine mountain range with a snow-capped summit, forests (instanced trees), Lake Verren, three rivers, three bridges, two highways and secondary and dirt roads.
* 30 discoverable locations (shown as `?` on the map until you walk up to them).

**Features**
* First person and **third person** (CAMERA button next to the minimap, or T on a keyboard). In third person your character is drawn; shots still come from your eye along your crosshair.
* **Day and night** (12 real minutes per day): sun, moon, stars, lit windows, streetlights with glow, and a head lamp that switches on at night (HEAD LAMP in the pause menu).
* **Weather**: clear, overcast, rain, storm with lightning and thunder, fog. It changes by itself or you pick it in the pause menu. TIME OF DAY (dawn/noon/dusk/night/freeze) is also there.
* **Sound**: rain, wind, city hum, water, traffic, crickets at night, birds by day, thunder. It is generated in the browser (no audio files).
* **Traffic and people**: cars follow lanes, stop at red lights, brake for you and for pedestrians; civilians walk the sidewalks and run when they hear shots. Civilians are not hostile and cannot be shot. Counts depend on the graphics preset.
* **Map and navigation**: minimap (north up), full map screen (MAP button / M key) with zoom, drag, discovered places, **waypoint** (tap an empty spot; a distance shows at the top), and **FAST TRAVEL** to any discovered place or city.
* Your position and the time of day are remembered; died = respawn at the nearest settlement.
* Performance tools: chunk streaming with a per-frame time budget, 4 terrain LOD levels, frustum culling (by the engine), a CPU terrain-occlusion pass that hides chunks behind hills, instanced trees and cars, shared textures, colliders only for the 3x3 chunks around you.

## 5. Not finished yet (honest list)

* Story Missions 02/03 (locked, shown as Under Construction) and more multiplayer modes (COMING SOON).
* Open world gaps: you **cannot drive vehicles**; **no swimming** (deep water pushes you back to the shore); interiors exist only on the ground floor of some buildings (no stairs / upper floors); no grass in the open world; no enemies, missions or loot in the open world (it is exploration only); civilians cannot be hurt.
* The open world is **not available in multiplayer**.

## 6. Known limitations

* Multiplayer is **not cheat-proof**: each player's phone decides when it was hit (the shooter reports hits). Fine for friends, not for strangers.
* No lag compensation: you see your friend about 0.1 s in the past. Very bad connections will feel laggy.
* If a player's phone sleeps or the browser tab goes to the background, the other player sees them freeze; if the **host** backgrounds the game, the match clock stops for both. There is no reconnect: if someone drops, the match ends and you return to the lobby.
* Your friend's character always shows a rifle in their hands (their real weapon is not drawn). Prone is shown as a deep crouch.
* Control customisation is size / opacity / fire-button size / left-handed layout (no drag-to-reposition).
* On strong phones the default graphics preset is now ULTRA (auto resolution scaling keeps FPS up). Change it in SETTINGS.

* Open world: occlusion culling is a CPU terrain-only test (hills hide chunks; buildings do not hide each other). There is one global sea level, so the lake and rivers are all at the same height. Cars drive in lanes with simple random turns in the city grids (they do not use highways in a smart way).
* The open world builds a lot at once when you enter or fast-travel (about a second on a strong phone). On weaker phones choose a lower preset in SETTINGS; LOW and MEDIUM use fewer cars, people, trees and a shorter view distance.

## 7. What was tested (and what was not)

Run in a desktop headless browser (Chrome) against the real server; a stand-in replaces Three.js in those runs, so **nothing here proves how it looks or how fast it runs on your phone**.

Earlier builds (re-run on this build, results unchanged): server unit tests 24/24, multiplayer 1 23/23, 2 38/38, 3 16/16, 4 5/6 (the 1 "failure" is the test logging the deliberate refused-connection check), story/HUD/settings suites 23, 22, 24 and 5 passed, loot test OK, story-AI suite 9/9 (one run in three showed 2 timing failures in the "return to post" check, the next two runs passed 9/9).

**Open world** (new, ran in the headless browser):
* Menu: OPEN WORLD card is unlocked, ENTER OPEN WORLD launches it, MAIN MENU frees all chunks, cars, people and DOM and the other modes still start afterwards.
* Streaming: 121 chunks resident at the start (high preset), at most 255 at any time during 90 teleports around all 30 places, 0 console errors; 4 terrain LODs; teleporting to every place gives a valid ground height and never puts the player under the terrain.
* Collision and ground: walking forward moves the player, walking into a skyscraper wall is stopped, 16 road centrelines sampled with no ground jump above 0.6 m (curbs/bridge ramps up to 0.48 m).
* Systems: day/night sweep reaches full night and full day with finite values, auto weather visited clear/cloudy/fog/rain/storm, traffic cars move and stop, pedestrians walk, landmark discovery + banner + info line, deep water guard, third person body follows the player, firing works in first and third person, weapon switching, death respawns at the nearest settlement.
* UI: map opens, tapping a city selects it, FAST TRAVEL moves the player there, tapping empty map sets a waypoint, CLOSE MAP resumes; pause-menu TIME/WEATHER/HEAD LAMP/MAP/CAMERA buttons work and highlight; HUD buttons do not overlap at 6 screen sizes (including left-handed layout).
* Custom water and rain shaders compile and link in a real WebGL2 context (headless Chrome, software renderer).
* In the stand-in numbers, the open-world scene in the city at HIGH holds about 245,000 triangles before culling (LOW 60,000, MEDIUM 143,000; ULTRA about 512,000).

**Not tested (cannot be done here):** the real 3D look of the open world, the real terrain-shading patch inside Three.js, real FPS and memory on a phone (the memory number the headless browser reports is not reliable), audio output, two real phones over the internet, the Render deployment. The open world was only ever run against a stand-in for Three.js, so **expect some visual or performance problems on the first run on your phone** and tell me what you see (LOW/MEDIUM presets exist for weaker phones).
