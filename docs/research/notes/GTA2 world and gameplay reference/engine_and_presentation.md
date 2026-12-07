# GTA2 (1999, PC) — Engine, World Structure and Presentation

Research notes for a design reference. Scope: GTA2 only (DMA Design / Rockstar, 1999, PC version unless stated).

Access caveat that applies throughout: gtamp.com (which hosts the DMA "GTA2 Map Format" / "GTA2 Style Format" documents and the PDF manual), gta.fandom.com, strategywiki.org, pcgamingwiki.com, gamedev.net, manualmachine.com and web.archive.org all refused automated fetches. Facts attributed to the gtamp.com format pages below were obtained only through search-engine summaries of those pages, not by reading the pages in full; where possible they were cross-checked against a community tool's source code (Valps' GMP rotator) that implements the same format. Items I could not source are listed under Gaps rather than stated as fact.

---

## 1. Camera

### Takeaway
GTA2 uses a true 3D perspective camera looking straight down, whose height (not a 2D zoom) tracks player speed: closest on foot, higher in a vehicle, higher still as the vehicle speeds up. No source I could read gives the actual heights, FOV or zoom curve.

### Cited Findings
- The camera changes height according to how the player is moving; it sits closer on foot, rises when the player is in a vehicle, and rises further as vehicle speed increases. The wiki frames this as height change rather than zoom. — [GTA Wiki, Top-down perspective](https://gta.wiki/w/Top-down_perspective)
- The manuals of the first two games call this view "OG Cam". — [GTA Wiki, Top-down perspective](https://gta.wiki/w/Top-down_perspective)
- There is no camera rotation; combined with rotate-and-move ("tank") controls and limited look-ahead, the wiki notes fast travel and aiming are difficult because the player cannot see far ahead. — [GTA Wiki, Top-down perspective](https://gta.wiki/w/Top-down_perspective)
- Building heights were capped by the engine; long underground roads could not be shown unless partly exposed or used by trains; gradients worked, so jumps off ramps/high ground are possible. — [GTA Wiki, Top-down perspective](https://gta.wiki/w/Top-down_perspective)
- Explosions can throw characters high enough to leave the camera's view (i.e. pass above the camera) before they fall. — [GTA Wiki, Top-down perspective](https://gta.wiki/w/Top-down_perspective)
- The PC default bindings include a manual camera pan: hold Left Alt (alternate: A) plus arrow keys to move the camera, on foot and in vehicles. — [WikiGTA, Controls (GTA2)](https://en.wikigta.org/wiki/Controls_(GTA2))
- The playable volume is 1..254 in x/y and 1..6 in z of a 256x256x8 block map (a one-block unused border), so the camera never has to show beyond a guaranteed margin of map. — [GTAMP, GTA2 GMP map file format](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary)
- A third-party viewer that renders GTA2 maps exposes a configurable camera field of view (`g_fov`) and uses anisotropic filtering "at steep angles", consistent with a real perspective projection over 3D geometry. — [GitExl/GTAViewer README](https://github.com/GitExl/GTAViewer)
- Secondary descriptions credit GTA2's use of 3D hardware for smooth dynamic camera zooming and smooth sprite rotation. — [iGrandTheftAuto, GTA2 Graphics](https://www.igrandtheftauto.com/gta2/graphics/) (via search summary, not read in full)

### Inferences
- Because the world is real 3D blocks under a perspective camera, tall buildings get natural parallax: walls of buildings away from screen centre become visible and lean outward, and roofs (lids at higher z) appear larger than the street. This is a consequence of the projection, not a separate parallax system.
- With a 7-level usable height range (z 1..6 usable, 8 stored) and a camera that must stay above the tallest lid, the minimum camera height is bounded below by the map's max z; this is likely why building height is capped.
- For a clone: implement camera height as a smoothed function of speed (with on-foot as the floor), keep the camera axis-aligned with no rotation, and clamp it to the map's playable border.

### Gaps
- Exact camera heights / zoom levels on foot vs. in car, the speed-to-height curve, smoothing rate, and the field of view: not found in any readable source. The CriminalRETeam decompilation ([gta2_re](https://github.com/CriminalRETeam/gta2_re)) would contain this in its camera code, but I did not read the source tree.
- Whether roofs fade or are hidden when the player walks under them: no source found. (My recollection is that GTA2 does not fade roofs and relies on open-topped interiors/tunnel exposure, but this is unverified.)
- A script-level camera command set (fixed camera positions for cutscene-like moments) was not present in the portions of the scripting reference I could read.

---

## 2. Map structure (blocks, slopes, tiles, ground types, arrows, zones, lights)

### Takeaway
A GTA2 city is a fixed 256 x 256 x 8 grid of cubes ("blocks"), each 12 bytes: four side faces plus a lid (each a 16-bit tile reference with flags), one byte of traffic arrows and one byte combining a 2-bit ground type with a 6-bit slope type (0..63). Everything else (zones, lights, tile animations, map objects) is layered on in separate chunks of the .gmp file.

### Cited Findings

**Grid and file layout**
- The map is a 3D array of `block_info` structures fixed at 256x256x8; uncompressed this is 256x256x8x12 bytes, about 6 MB. — [GTAMP, GTA2 GMP map file format](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary)
- The player is confined to 1..254 in x and y and 1..6 in z, leaving a one-block unused buffer around the edge. — [GTAMP, GTA2 GMP map file format](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary)
- File begins with a 4-byte signature `GBMP` and a 2-byte version, followed by chunks each with a 4-byte ASCII name and 4-byte size. Chunk names handled by the tool: UMAP (uncompressed map), CMAP, DMAP (compressed maps), ZONE, MOBJ (map objects), PSXM, ANIM (tile animations), LGHT (lights), EDIT, THSR, RGEN (junction data). — [Valps/gta2-gmp-rotator, rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- Block index in the uncompressed array is `x + y*256 + z*256*256`. — [Valps/gta2-gmp-rotator, rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- Two compressed forms exist: CMAP (16-bit block references, up to 65,536 distinct blocks) and DMAP (32-bit references, up to 131,072 distinct blocks). Both use a 256x256 base grid pointing at column records (height, offset, list of block ids) and a deduplicated block list, so identical cubes are stored once. — [GTAMP, GTA2 GMP map file format](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary); [GTAMP forum, PSX modding thread](https://gtamp.com/forum/viewtopic.php?t=1395) (via search summary)
- The PlayStation .gmp layout differs from PC (extra padding, a reduced "partial block" struct holding only lid/arrows/slope), so the PC editor cannot load PSX maps. — [GTAMP forum, PSX modding thread](https://gtamp.com/forum/viewtopic.php?t=1395) (via search summary)
- Junction data lives in RGEN and is recomputed by DMA's editor when a map is saved compressed. — [Valps/gta2-gmp-rotator README](https://github.com/Valps/gta2-gmp-rotator)

**block_info (12 bytes)**
- Layout: `UInt16 left, right, top, bottom, lid; UInt8 arrows; UInt8 slope_type`. ("top"/"bottom" here are the north/south side faces, not the roof; the roof is the lid.) — [GTAMP, GTA2 GMP map file format](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary); confirmed by offsets in [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- Lid word: bits 0-9 tile number (0..1023), bits 10-11 lighting filter level (0..3), bit 12 flat, bit 13 flip, bits 14-15 rotation (0/90/180/270 degrees). — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); consistent with [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary)
- Side word: bits 0-9 tile number, bit 10 "wall" (blocks movement), bit 11 "bullet wall" (blocks bullets), bit 12 flat, bit 13 flip, bits 14-15 rotation. — [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary, which noted the page gives two bit layouts without the summary making clear which belongs to sides vs. lid); the rotator code contains the same side layout in an unused, unverified function — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- Collision and bullet-blocking are therefore per-face flags independent of whether a face has a texture; the script command to change a side face likewise takes separate wall and bullet flags. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Script-side tile changes accept tile numbers 0..999, lid filter 0 (normal) to 3 (darkest), and rotation 0/90/180/270. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Lid tile index 1023 is a special value used with slope types 49-52. — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)

**Ground types and arrows**
- `slope_type` byte: bits 0-1 are the ground type — 0 air, 1 road, 2 pavement, 3 field; bits 2-7 are the slope type 0..63. — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary)
- The editor exposes the same four block types (air, pavement, road, field). — [WikiGTA, GTA2 Editor](https://en.wikigta.org/wiki/GTA2_Editor) (via search summary)
- `arrows` byte: low nibble = green arrow directions, high nibble = red arrow directions, one bit each for left/right/up/down. Green arrows mark normal vehicle paths on roads. Arrows are also used on field blocks (e.g. for railway track). — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); [WikiGTA, GTA2 Editor](https://en.wikigta.org/wiki/GTA2_Editor) (via search summary)
- GTAViewer notes GTA2 map metadata includes routes, spawn points and drive arrows (it does not display them). — [GitExl/GTAViewer README](https://github.com/GitExl/GTAViewer)
- Roads can be switched on/off for traffic at runtime by script (coordinates must be on a road outside a junction). — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)

**Slope types (6-bit, 0..63)**
- 0 = none.
- 1-8 = "2-block" gradient (rise of one block over two blocks, about 26.6 degrees): pairs of low/high halves for each of four directions (odd ids are the lower piece, even the higher). — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- 9-40 = "8-block" gradient (rise of one block over eight, about 7.1 degrees): 9-16 up, 17-24 down, 25-32 left, 33-40 right, eight pieces each. — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- 41-44 = 1-block gradient (45 degrees), four directions. — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- 45-48 = diagonal blocks (a wall cutting corner to corner, four orientations). — [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary); [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- 49-52 = a second diagonal group (sloped diagonal/corner pieces; uses lid tile 1023). — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- 53-56 = partial blocks (half-width blocks against one edge), 57-60 = partial corner blocks, 61 = partial centre block (a 16x16 pillar in the middle), 63 = marker meaning "the block above is the slope". — [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary)
- The editor's Slope window offers seven shape families: diagonal wall, sloped inner corner, corner pillar, centred pillar, half-sized block, sloped outer corner and plain slope; only plain slopes have gradient choices of 1, 2 or 8 blocks. — [WikiGTA, Slopes (GTA2)](https://en.wikigta.org/wiki/Slopes_(GTA2))
- The gentle-gradient groups (26 and 7 degree) have many more members than the others, and each group follows a different numbering pattern. — [PC Gamer on the GMP rotator](https://www.pcgamer.com/games/grand-theft-auto/a-gta-map-modder-reinvented-the-26-year-old-classic-gta-2-with-a-seemingly-simple-but-actually-quite-complicated-trick) (via search summary)
- Collision caveats: the format page says diagonals and partial blocks lack collision support and should be kept away from the player; WikiGTA says pillars are always non-solid. — [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary); [WikiGTA, Slopes (GTA2)](https://en.wikigta.org/wiki/Slopes_(GTA2)). Flag: this conflicts with the common in-game experience of diagonal building corners being solid; treat as uncertain.

**Tiles**
- Tiles are 64x64 pixels, 8-bit paletted, stored in the district's .sty file; each tile has its own palette via a virtual-palette lookup. — [GTAMP, GTA2 Style STY format](https://gtamp.com/gta2/gta2-style-sty-graphics-file-format) (via search summary)
- The 10-bit tile field allows 1024 indices; scripts address 0..999. — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- "Flat" faces are drawn as a single transparent-capable plane instead of a solid cube face (used for fences, railings, billboards, tree canopies); "flip" mirrors the tile; rotation is in 90-degree steps. — bit definitions from [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); WikiGTA has a dedicated "Flat tiles" tutorial listed at [Modding terminology (GTA2)](https://en.wikigta.org/wiki/Modding_terminology_(GTA2)) (not read)
- Animated tiles are stored in the ANIM chunk; billboards in the stock style use tiles 825-830 and can be animated. — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); [WikiGTA, Slopes (GTA2)](https://en.wikigta.org/wiki/Slopes_(GTA2))
- Each district has its own style file (wil = Downtown, ste = Residential, bil = Industrial). — [WikiGTA, Modding terminology (GTA2)](https://en.wikigta.org/wiki/Modding_terminology_(GTA2))

**Zones**
- A zone record is: type (1 byte), x, y, width, height (1 byte each, in blocks), name length, name. Zones are axis-aligned rectangles only. — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary)
- Zone types include: general purpose, navigation, traffic light, arrow blocker, railway platform/station, bus stop, general trigger, information, restart, and gang (type id 14 = gang in the rotator code). — [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary); [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); restart zones per [Project Cerbera, Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Navigation (district-name) zones should tile the whole map to its edges, including over water, so the player is always inside a named area; names should be unique. — [Project Cerbera, Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Traffic-light zones are rectangles drawn over junctions (recommended for junctions of 4-lane roads); the engine supplies the lights and their illumination. — [Project Cerbera, Zones](https://projectcerbera.com/gta/2/tutorials/zones); [Project Cerbera, Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)
- Bus-stop zones over bus-stop models enable bus (and related public transport) behaviour. Restart zones go at police stations and hospitals, at most about 4 blocks in any direction and not 1 block. — [Project Cerbera, Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Population is zone-driven: the script binds a named map zone to ten values — car density, good-car ratio, bad-car ratio, police-car ratio, ped density, mugger ratio, car-thief ratio, Elvis ratio, gang-member ratio, police-ped ratio — each 0..1000. Car ratios sum to 1000 with "average cars" as the remainder; ped ratios sum to 1000 with ordinary "dummy" peds as the remainder. All are adjustable at runtime by script. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Gang territory is a gang-type zone plus a script `SET_GANG_INFO` record giving the gang's ped remap, three weapon tiers (basic / angry / hate), arrow colour, phone location, respect value, gang car model and gang car remap. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)

**Lights (map-level)**
- Each light is 16 bytes: ARGB colour (32-bit, alpha 0), x, y, z and radius as 16-bit fixed point, then 1 byte each for intensity, shape, on-time and off-time. Maximum radius is 8 blocks. — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py); [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary)
- Script-created lights take radius 0.0..7.999, intensity 0..255, RGB 0..255 each, on/off delays 0..255 cycles plus a random jitter value (flicker). Intensity, colour and radius can be changed at runtime. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Mapper practice: street lights about 6 blocks apart on alternating sides (about 12 apart on any one side), placed above the kerb; always light junctions; tint lights to the surface (green over grass, blue over water). — [Project Cerbera, Lighting](https://projectcerbera.com/gta/2/tutorials/lighting)

**Coordinates**
- File coordinates are fixed point so console builds can use the same data. Light and object positions are 16-bit with 7 fractional bits (1 block = 128 units; the doc writes this as 1.8.7 = 1 unused/sign bit, 8 integer bits, 7 fraction bits). — [GTAMP GMP page](https://gtamp.com/gta2/gta2-gmp-map-file-format/) (via search summary); [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- In scripts, positions are floats where 1.0 = one block; objects are conventionally placed at x.5, y.5 to sit in a block centre. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)

### Inferences
- One block face = one 64x64 tile, so the natural texel scale is 64 px per block; with 7 fractional bits (128 sub-units per block) placement precision is half a texel.
- Water is not one of the four ground types. It is evidently distinguished by tile/style data or animation rather than the 2-bit ground type (no source confirmed the mechanism — see Gaps).
- Rail is "field" ground with arrows, plus station (railway platform) zones; trains are configured per station by script.
- The data model cleanly separates (a) visual faces, (b) per-face collision flags, (c) surface semantics (ground type), (d) AI routing (arrows), and (e) rectangular gameplay regions (zones). That separation is the main reusable design idea.
- Column compression (store each x,y column only up to its height; dedupe identical blocks) is a good fit for a web engine too: most columns are short and most blocks repeat.

### Gaps
- I could not read the DMA "GTA2 Map Format" document directly (403), so: the full numbered list of zone type ids, the exact per-id meaning of slopes 49-62, the ANIM record layout (frame count, rate, repeat), and the MOBJ record layout are not captured precisely.
- How water, and electrified rail, are tagged: not found.
- What red arrows mean precisely (commonly described by modders as special/alternate routes e.g. for trains or emergency paths): not confirmed by a source I could read.
- Meaning of the light `shape` byte: not found.
- World scale in real units (metres per block): not documented in sources read.

---

## 3. Rendering style

### Takeaway
GTA2 draws a textured 3D block world under a perspective camera, with all dynamic things (cars, peds, objects, effects) as 2D paletted sprites rotated in real time, and adds coloured point lights in the "dusk" mode. Game logic is locked to roughly 30 frames per second by a frame limiter.

### Cited Findings
- The engine retained top-down play but used 3D technology for smooth camera zooming, smooth sprite rotation and lighting effects. — [iGrandTheftAuto, GTA2 Graphics](https://www.igrandtheftauto.com/gta2/graphics/) (via search summary)
- Style (.sty) files hold tiles, sprites, palettes and fonts; `fstyle.sty` holds front-end/font graphics. — [WikiGTA, Modding terminology (GTA2)](https://en.wikigta.org/wiki/Modding_terminology_(GTA2))
- Sprites are uncompressed 256-colour images packed onto 256x256-pixel pages (64 KB each), up to 32 pages; each sprite index record is 8 bytes (32-bit offset, 1-byte width, 1-byte height, 2 pad bytes), so no sprite exceeds 255 px on a side. — [GTAMP, GTA2 Style STY format](https://gtamp.com/gta2/gta2-style-sty-graphics-file-format) (via search summary)
- Palettes: the style has a table of palette bases per category — tile, sprite, car remap, ped remap, code-object remap, map-object remap, user remap, font remap — and an index (PALX) mapping "virtual palette" numbers to physical palettes stored in 64 KB pages (PPAL). A tile's virtual palette is its tile number plus the tile base; a sprite's is found after the tile range. — [GTAMP, GTA2 Style STY format](https://gtamp.com/gta2/gta2-style-sty-graphics-file-format) (via search summary)
- Colour variety is done with palette remaps, not extra art: car remaps occupy a block of roughly 36 palettes in the stock style (numbered 31 and 168-202, or 32 and 169-203 depending on the tool's base index), and scripts pick a remap number per car or ped (-1 = no remap). — [GTAMP, GTA2 Style STY format](https://gtamp.com/gta2/gta2-style-sty-graphics-file-format) and WikiGTA Creating vehicles (via search summary); [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Gangs are visually distinguished by a ped remap and a gang-car remap set in the script's gang info. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Entity rotation is continuous: script angles are 0..359 degrees. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Lighting: a global ambient level (script float 0.0 = black to 1.0 = normal, optionally faded over N cycles), a global shading level (integer 0..31, 15 normal — contrast of block-face shading), a per-lid darkness filter (0..3), and coloured point lights with radius up to about 8 blocks. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting); [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- "Dusk" is the lit mode; modders describe it as central to the game's atmosphere, and a third-party viewer treats dusk as a toggle (`g_dusk`) on top of the same map. Wikipedia's Windows screenshot is captioned as dusk. — [Project Cerbera, Lighting](https://projectcerbera.com/gta/2/tutorials/lighting); [GitExl/GTAViewer README](https://github.com/GitExl/GTAViewer); [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Sprite shadows: GTAViewer implements "faux shadows under sprites" (`r_shadows`), i.e. an offset dark copy of the sprite. — [GitExl/GTAViewer README](https://github.com/GitExl/GTAViewer)
- Original lacked/varied texture filtering by renderer; GTAViewer offers a filter toggle to emulate unfiltered output. — [GitExl/GTAViewer README](https://github.com/GitExl/GTAViewer) (the README ties the unfiltered look to GTA1 specifically)
- Frame rate: the built-in frame limiter holds the game at about 30 to 30.3 fps; with the limiter off the game simply runs faster (one user reports 256 fps and "super fast"), i.e. simulation is tied to frames. Rockstar has a support article specifically on frame limiter issues. — [speedrun.com, GTA2 frame limiter inconsistency](https://www.speedrun.com/posts/qqaop) (via search summary); [VOGONS thread](https://www.vogons.org/viewtopic.php?p=481490) (via search summary); [Rockstar Support](https://support.rockstargames.com/articles/6RncSV84MthBcJOaVP9TV4/frame-rate-limiter-issues-in-gta-ii-for-pc)
- A debug option "Show Cycle" in the GTA2 Manager displays an in-game frame/cycle counter. — [speedrun.com rules update](https://www.speedrun.com/posts/gvkvy) (via search summary)
- HUD/icon sprite sizes seen in community sprite rips: about 24x24 for gang icons and 48x48 for weapon icons. — fan sprite listings (via search summary of [StrategyWiki GTA2 files category](https://strategywiki.org/wiki/Category:Grand_Theft_Auto_2_files); low confidence)

### Inferences
- Since sprites are stored once (single top-down image per frame of animation) and angles are continuous, rotation is done at draw time by the 3D hardware as a rotated textured quad — no pre-rendered rotation frames. This matches the "smooth sprite rotation" descriptions.
- "Noon" is effectively the same scene with full ambient and no point lights; "dusk" lowers ambient and enables the LGHT/script lights. A modern equivalent is a darkened base pass plus additive/multiplicative coloured radial lights with radius in blocks.
- A clone should run a fixed 30 Hz simulation step and render at display rate with interpolation, rather than tying speed to frame rate as the original did.

### Gaps
- Resolution list, colour depth (commonly stated as 16-bit) and renderer DLL options (Direct3D / 3dfx / software, selected in GTA2 Manager): PCGamingWiki and the manual were unreachable; not confirmed here.
- Sprite dimensions for specific cars/peds, ped animation frame counts, and the "delta" system (door-open, damage and light overlays stored as sprite deltas) — known to exist in the style format but not confirmed from a source I could read.
- Particle effects (fire, smoke, skid marks, blood, tyre tracks, explosions): no technical source found. `SKID` appears as a sound type only.
- Whether noon/dusk is strictly a launcher option vs. per-level: not confirmed.

---

## 4. Simulation units and tick

### Takeaway
The simulation advances in "cycles" (one per frame, about 30 per second under the limiter); world units are blocks, stored as fixed point. Car physics is data-driven (`nyc.gci` plus wheel/collision geometry in the style file) but only partly understood by modders.

### Cited Findings
- Script timing (delays, light flicker, generator intervals, phone ring time) is expressed in cycles; generator delays range 0..65535 cycles. The reference does not state cycles per second. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- The frame limiter targets about 30 fps and the in-game cycle counter is the consistent time base used by speedrunners. — [speedrun.com](https://www.speedrun.com/posts/qqaop) (via search summary)
- Script counters are 16-bit signed integers (-32768..32767). — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Speeds in script use a fixed-point convention where 16384 = 1.0; normal cars run roughly 0..8192 (0..0.5), and the suggested range for AI max drive speed is 0.0..0.4. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Map-file positions: 16-bit, 7 fractional bits (128 units per block). — [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- Health is 0..255; car damage is a 0..100 percentage; lives and multiplier cap at 99. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Handling parameters in `nyc.gci`: thrust (engine power), turbo (extra power at high revs), per-gear multipliers for three gears (raise power and top speed together; not real gear ratios), rear stability (higher makes the car notably slower), and `max_speed` as a hard cap. Each gear has an acceleration curve that is steep at low speed and flattens; top gear is only reached if curves overlap. — [Project Cerbera, Handling](https://projectcerbera.com/gta/2/tutorials/handling)
- Handling also depends on geometry stored in the .sty: collision box size and front/rear wheel positions; moving them by even one pixel changes turning behaviour (front wheels forward = tighter low-speed turn; rear wheels back = wider high-speed turn). — [Project Cerbera, Handling](https://projectcerbera.com/gta/2/tutorials/handling)
- AI-driven cars mostly use a hard-coded simplified "very agile" driving mode that ignores most per-car handling values. — [Project Cerbera, Handling](https://projectcerbera.com/gta/2/tutorials/handling)
- The CriminalRETeam project is a function-by-function matching decompilation of GTA2 PC v10.5 in C++ built with MSVC 6 (compared with `reccmp`), so the original was a Visual C++ 6 program. — [CriminalRETeam/gta2_re](https://github.com/CriminalRETeam/gta2_re)

### Inferences
- Car physics is a wheel-based 2D rigid-body model (front/rear axle offsets, mass, thrust, per-axle grip), not a simple arcade "speed + heading" model; that explains the game's slides and handbrake turns. A convincing clone needs at least a bicycle model with separate front/rear lateral grip.
- Traffic uses a cheaper kinematic model following road arrows; only the player's (and perhaps chased) cars pay for full physics. This two-tier approach is worth copying.
- A 0.5 block/cycle top speed at 30 cycles/s would be 15 blocks/s; this arithmetic is mine and assumes the 16384 = 1.0 unit is blocks per cycle, which is not confirmed.

### Gaps
- Internal runtime number format (the decompilation uses fixed-point types, commonly called Fix16 with 14 fractional bits, which would match "16384 = 1.0") — not verified from source code I read.
- Exact tick rate constant (30 vs. 25 Hz; whether network games use a different rate): only the roughly 30 fps limiter observation is sourced.
- Mass, friction/skid, handbrake, and turn-ratio parameter names/units in `nyc.gci`: the handling tutorial's author states the rest is unknown to them.
- Ped walk/run speeds, bullet speeds, weapon ranges: not researched here.

---

## 5. Controls (PC)

### Takeaway
GTA2 uses rotate-and-move ("tank") controls for both the character and vehicles on the arrow keys, with a small fixed set of action keys; almost everything is rebindable in the external GTA2 Manager launcher. Sources disagree slightly on a couple of default bindings.

### Cited Findings
- On foot (default / alternate layout): forward Up / U; backward Down / I; turn left Left / Z; turn right Right / X; attack Left Ctrl / Space; enter vehicle Enter / W; jump Space / P; previous weapon Z / Left Shift; next weapon X / Tab; burp or fart ("special") Tab / S; move camera Left Alt + arrows / A + arrows. — [WikiGTA, Controls (GTA2)](https://en.wikigta.org/wiki/Controls_(GTA2))
- In vehicle: accelerate Up; brake/reverse Down; steer Left/Right; fire vehicle weapon Left Ctrl; exit Enter; handbrake Space; horn Tab; previous/next radio station F1 / F2; camera pan Left Alt + arrows. — [WikiGTA, Controls (GTA2)](https://en.wikigta.org/wiki/Controls_(GTA2)); radio keys also in [Project Cerbera, Radio Stations](https://projectcerbera.com/gta/2/tutorials/radio-stations)
- A "special + arrows" combination exists in vehicles (WikiGTA's translation calls it "move loop"; this is likely turret/barrel rotation for the tank or fire-truck cannon, but the page's wording is unclear). — [WikiGTA, Controls (GTA2)](https://en.wikigta.org/wiki/Controls_(GTA2))
- Function keys: F6 pause, F7 repeat last message, F8 desktop, F9 show place name, F10 send (multiplayer) message, Esc quit. — [WikiGTA, Controls (GTA2)](https://en.wikigta.org/wiki/Controls_(GTA2))
- GTA Wiki lists the same core defaults (arrows, Ctrl attack, Enter enter/exit, Space jump/handbrake, Z/X weapon switch) but labels Tab as "Special" and Alt as "Special 2". — [GTA Wiki, Controls for GTA 2](https://gta.wiki/w/Controls_for_GTA_2) (via search summary)
- Controls are changed in the GTA2 Manager's Control tab; the Windows default and "Classic" layouts differ. — [StrategyWiki, GTA2 Controls](https://strategywiki.org/wiki/Grand_Theft_Auto_2/Controls) (via search summary)
- The character turns in place and moves along its facing; there is no strafing and no camera rotation. — [GTA Wiki, Top-down perspective](https://gta.wiki/w/Top-down_perspective)

### Inferences
- The WikiGTA "Key 2" column is most plausibly the alternate/"Classic" layout mentioned by StrategyWiki; note that in that column Z/X are turn keys, which collides with Z/X weapon switch in the first column, so the two columns are separate presets, not simultaneous bindings.
- Jump and handbrake share a key, as do burp/fart and horn, and enter/exit: the design is one small context-sensitive key set (about 8 actions) across both modes. Worth preserving for feel.

### Gaps
- The official manual's Controls and Special Keys pages (manual pp. 5-6, hosted as a PDF on gtamp.com) could not be read; the exact manual wording and any gamepad/joystick defaults are unconfirmed. GTA2 Manager is commonly said to support joystick binding, but I have no readable source.
- PlayStation / Dreamcast pad mappings not captured.

---

## 6. Audio

### Takeaway
Radio is location- and faction-aware: each district has one area station and each gang has its own station broadcast from a point in its turf, plus the always-on Head Radio; emergency vehicles replace music with dispatcher chatter. Ambient sound is built from positioned looping emitters placed by script.

### Cited Findings
- Eleven stations exist in total; five are receivable in any one district. Head Radio is always available; each gang has a station limited to specific areas. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2); [Project Cerbera, Radio Stations](https://projectcerbera.com/gta/2/tutorials/radio-stations)
- Per level the script declares at most four positioned stations (one district-wide, three gang) with `RADIO_STATION name = TYPE (x,y)`; reception range around the point is preset and not editable. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting); [Project Cerbera, Radio Stations](https://projectcerbera.com/gta/2/tutorials/radio-stations)
- Station set by district (script ids): Downtown — Rockstar Radio (district), Futuro FM (Zaibatsu), Lithium FM (Loonies), Funami FM (Yakuza). Residential — KREZ (district), Futuro FM (Zaibatsu), Rebel Radio (Rednecks), Osmosis Radio (Scientists). Industrial — Lo-Fi FM (district), Heavenly Radio (Krishnas), KGBH (Russians), Futuro FM (Zaibatsu). Plus Head Radio everywhere. — [Project Cerbera, Radio Stations](https://projectcerbera.com/gta/2/tutorials/radio-stations)
- Stock station anchor points are often placed at map corners/edges (e.g. Downtown Zaibatsu at 253.5, 2.5; Loonies at 3.5, 2.5; Yakuza at 2.5, 253.5), while the district station sits near the map centre (125.5, 80.5). — [Project Cerbera, Radio Stations](https://projectcerbera.com/gta/2/tutorials/radio-stations)
- When a car can receive more than one station, F1/F2 cycle them. Music only plays in vehicles; on foot the player hears city ambience. Music volume is a separate slider in GTA2 Manager. — [Project Cerbera, Radio Stations](https://projectcerbera.com/gta/2/tutorials/radio-stations)
- In emergency vehicles the player hears emergency-service radio transmissions instead of music. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Ambient emitters: the script places `SOUND` objects at x,y,z with a type and a play mode — `PLAY_FOREVER` (loop until deleted) or `PLAY_INSTANT` (one-shot). Loudness/range is fixed per type, so covering a large area needs several emitters. — [Project Cerbera, Sound](https://projectcerbera.com/gta/2/tutorials/sound)
- Around 50 emitter types, grouped roughly as: nature (wind, waterfall, crickets), venue interiors heard from the street (jazz club, strip club, country club, night club, bars, church singing, Krishna/temple chants, bowling alley, shopping mall, crowd), industry/power (generator rumble, industrial low/high, pylon hum, fan, power plant, vat), prison (yard, riot, alarm), doors/garages, and comic voice stingers (portaloo, crying, scream, smug laugh, "let me out"). — [Project Cerbera, Sound](https://projectcerbera.com/gta/2/tutorials/sound)
- Music credits: Colin Anderson, Craig Conner, Bert Reid, Stuart Ross, Paul Scargill (DMA in-house). Menu track is "Short Change" by E-Z Rollers. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)

### Inferences
- A gang's station being audible near its turf, and in its cars, makes the radio a navigation and faction cue as well as soundtrack. The corner placement of anchor points suggests reception is a large fixed radius used to carve the map into overlapping "airspace" regions rather than a tight per-zone lookup.
- Building-as-emitter (muffled club music, church singing, factory hum leaking onto the street) is a cheap, high-value trick for giving a flat top-down city a sense of interior life.

### Gaps
- Whether a gang car forces that gang's station regardless of location (as opposed to reception being purely positional): not confirmed by the sources read.
- Announcer voice lines (e.g. kill-frenzy/"job complete" callouts), pedestrian speech system, police radio content, audio file formats (.sdt/.raw sample banks), sample rates, 3D/positional attenuation model, EAX/surround support: no readable source found.

---

## 7. HUD

### Takeaway
The HUD shows weapon and ammo, health, wanted level as cop heads, score/money, multiplier, lives, three gang respect meters, coloured mission arrows, a queued brief/pager text line and zone-name popups. I found no readable source giving exact screen positions.

### Cited Findings
- Wanted level is shown as police heads; scripts can cap the maximum at 4, 5 or 6 heads per level and set the current level 1..6. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Gang respect is displayed on the HUD as meters, one per gang (three gangs per district); respect pickups have no icon and are reflected only in the meter. — [GTA Wiki, Heads-Up Display](https://gta.wiki/w/Heads-Up_Display); grandtheftwiki Power-ups page (via search summary)
- Respect is checked in script on a -100..100 scale, while single changes are expressed in small steps (-5..5); phone missions gate on respect levels 0..5. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Mission arrows: on-screen arrows point at a character, car, object or coordinate; each gang has an arrow colour; practical maximum about 4-6 simultaneous arrows. The GTA Wiki describes these as compass pointers to key locations, used through GTA2 (no minimap). — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting); [GTA Wiki, Heads-Up Display](https://gta.wiki/w/Heads-Up_Display)
- Text: `DISPLAY_MESSAGE` shows large centred bold uppercase text; briefs are a three-priority queue (normal, soon, now — "now" overrides the queue) and can be cleared; all strings come from .gxt files by id. F7 repeats the last message. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting); [WikiGTA, Controls (GTA2)](https://en.wikigta.org/wiki/Controls_(GTA2))
- Zone names: F9 shows the current place name on demand (names come from navigation zones). — [WikiGTA, Controls (GTA2)](https://en.wikigta.org/wiki/Controls_(GTA2)); [Project Cerbera, Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Timers and counters: an on-screen clock up to 99:59 and script-driven on-screen counters (used for kill frenzies and timed jobs). — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Lives and score multiplier both cap at 99; score doubles as money and is spent to save at the church. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting); [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- The game has a health meter (unlike GTA1's one-hit deaths). — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Missions are received by answering ringing phones in gang territory (script: phone objects, answer triggers, at most 5 concurrent phone waits). — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)

### Inferences
- The HUD is deliberately minimal and peripheral so the centre of the screen stays clear for look-ahead; direction is given by edge arrows rather than a map.

### Gaps
- Exact layout (which corner holds weapon/ammo, hearts, heads, money, multiplier, lives, respect bars), number of hearts, armour display, pager styling: no readable source. From memory (unverified): respect meters top-left, wanted heads top-centre, money top-right with lives and multiplier beneath, weapon icon and ammo at the left under the respect meters, health as a row of hearts, brief text in a pager-style strip at the top. Treat as unconfirmed and check against a screenshot or the manual's "A Typical Scene" page.

---

## 8. Mission scripting (.mis / .scr)

### Takeaway
All level content beyond geometry — spawns, parked cars, pickups, gangs, zone densities, lights, sounds, phones and missions — lives in a small imperative script language compiled to bytecode. It is declare-first, counter-and-trigger based, with one main script per level plus one mission sub-script at a time.

### Cited Findings
- Source is plain-text `.mis`, compiled by DMA's `miss2.exe` into `.scr` (plus `.tmp`/`.txt` by-products). The reference advertises 298 commands. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Structure: declarations first, then `LEVELSTART ... LEVELEND`. Mission sub-scripts live in a folder named after the level (WIL, STE, BIL), start with `MISSIONSTART`, are started with `LAUNCH_MISSION`, and only one runs alongside the main script at a time. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Entities are declared then optionally created later: `PLAYER_PED name = (x,y,z) remap rotation`; `CHAR_DATA`, `CAR_DATA`, `PARKED_CAR_DATA`, `OBJ_DATA` with matching `CREATE_CHAR/CAR/OBJ ... END`; `DELETE_ITEM` removes cars, characters, lights, objects or sounds. Z may be omitted or 255.0 to let the engine drop the entity onto the ground. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Limits: 48 parked cars on PC (8 on PSX); about 30 thread triggers per script; 300 saved counters; 4 radio stations; trains of at most 4 carriages; buses carry up to 10 passengers. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Data: `COUNTER` (16-bit signed, default 0) and `SAVED_COUNTER` (persisted in saves); arithmetic `+ - * / MOD`; comparisons and `AND/OR/NOT`. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Control flow: `IF/THEN/ELSE/ENDIF`, `WHILE/ENDWHILE` (yields each cycle), `WHILE_EXEC` and `EXEC/ENDEXEC` (run to completion within one cycle), `DO/WHILE_TRUE`, labelled subroutines with `GOSUB/RETURN`, and `#ifdef PC / PSX` platform splits. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Triggers: `THREAD_TRIGGER` starts a subroutine as a new thread when a condition becomes true — character in car, in block, in area (on foot or by any means), or answering a phone; triggers can be enabled/disabled. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- World-mutation commands show the map is live data: change a block's ground type/slope, lid or side tile (with wall/bullet flags), remove a block (optionally dropping blocks above), lower a whole area by a level, switch roads on/off. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Systems driven from script: weapon/pickup generators (position, type, min/max respawn delay, ammo), kill frenzies (e.g. 10 kills in 60 s for 5000 points; rewards score, lives or multiplier), automatic/manual doors and garage doors, cranes with drop targets, conveyors, destructors (car crusher), phones, gangs and respect, wanted level, arrows, briefs, lights, sounds, radio, train stations, hidden-package totals. — [Project Cerbera, GTA2 Scripting](https://projectcerbera.com/gta/2/tutorials/scripting)
- Project Cerbera hosts further topic pages (characters, character AI, frenzies, gangs, garages, government/police, remote control, respawning, save points, timers, trains, vehicles, weapons, shops, objects, angles, multiplayer). — [Project Cerbera GTA2 index](https://projectcerbera.com/gta/2/)

### Inferences
- The scripting VM is a cooperative scheduler: each thread runs until a yielding statement each cycle, with `EXEC` blocks as atomic sections. A JS clone can model this directly with generators/coroutines stepped once per simulation tick.
- Nothing dynamic is baked into the map: even always-present things such as parked cars, weapon spawns and club sounds are script declarations. Map = static geometry + zones + lights; script = everything that lives.

### Gaps
- Character AI objectives/occupations list, camera commands, and the final roughly 30,000 characters of the scripting reference were not read.
- Bytecode (.scr) layout not researched (gtamp.com hosts decompiler threads).

---

## 9. Open-source reimplementations and tooling

### Takeaway
Several community projects confirm the engine's shape (block world plus sprites plus bytecode scripts) and are the best places to recover exact numbers this note is missing; the most authoritative is the ongoing matching decompilation of the PC executable.

### Cited Findings
- CriminalRETeam `gta2_re`: C++ re-implementation/decompilation targeting GTA2 PC v10.5, matched function-by-function against the original using MSVC 6 and `reccmp`; about 9,300 commits; coordinated on Discord with a companion "GTA2 RE Hub" documentation site by Valps. Requires an existing GTA2 install to build/run. — [CriminalRETeam/gta2_re](https://github.com/CriminalRETeam/gta2_re)
- OpenGTA2 / OpenGBH by "Black Phoenix": a clean remake on a custom top-down engine with its own file formats and converters for original maps/graphics; engine free, tools non-commercial; original site and SVN are gone and only a GitHub mirror remains; effectively dormant (the author said in 2014 he was not working on it), although one wiki still describes it as active. — [u9oqcd4p/OpenGTA2](https://github.com/u9oqcd4p/OpenGTA2) (via search summary); [GTA Wiki, OpenGTA2](https://gta.wiki/w/OpenGTA2) — sources disagree on status
- "GBH" is DMA's internal name for GTA2 (the map file is the "GBH Map File", signature `GBMP`; style doc titled GBH style). — [WikiGTA, Modding terminology](https://en.wikigta.org/wiki/Modding_terminology_(GTA2)); [rotate_gmp.py](https://raw.githubusercontent.com/Valps/gta2-gmp-rotator/main/rotate_gmp.py)
- GTAViewer (GitExl): D-language viewer/engine for GTA1, London and GTA2 using SDL2, OpenGL 3 and OpenAL; renders GTA2 maps and sprites with optional sprite shadows, FOV setting and dusk toggle; does not render GTA2 point lights or play GTA2 sound sequences correctly; not feature complete. — [GitExl/GTAViewer](https://github.com/GitExl/GTAViewer)
- Valps' GMP rotator: Python tool that rotates/flips whole maps (blocks, lids, sides, all slope types, arrows, lights, zones) plus matching script coordinates; a compact, readable implementation of the uncompressed map format. — [Valps/gta2-gmp-rotator](https://github.com/Valps/gta2-gmp-rotator)
- Official/community editors: DMA's GTA2 Map Editor (Block Info panel with sides, lid, block type, slope, arrows, lighting filter), Delfi's zone/STY editors, STYed, the "Epic GTA2 Map Editor" and an SCR decompiler from the GTAMP community; DMA's own Map Format, Style Format and Script documents are mirrored on gtamp.com. — [WikiGTA, GTA2 Editor](https://en.wikigta.org/wiki/GTA2_Editor) (via search summary); [GTAMP GMP format page](https://gtamp.com/gta2/gta2-gmp-map-file-format/); [GTAMP STY format page](https://gtamp.com/gta2/gta2-style-sty-graphics-file-format); [Project Cerbera, Zones](https://projectcerbera.com/gta/2/tutorials/zones)
- Level/list files: `.seq` lists single-player levels; `.mmp` describes a multiplayer map (its .gmp/.sty/.scr, name and player count, one per player count); `.gxt` holds text per language; `.gci` holds car physics. — [WikiGTA, Modding terminology](https://en.wikigta.org/wiki/Modding_terminology_(GTA2))
- Other names surfaced but not examined: GTA2.NET (C#; the repository URL I tried returned 404), Carnage3D (a GTA1 remake), madebr/OpenGTA (GTA1). — [GTAMP forum](https://gtamp.com/forum/viewtopic.php?t=1177) (via search summary)

### Inferences
- For exact camera, physics and tick constants, the `gta2_re` source and Valps' RE Hub are the right next stop; they document behaviour, and reading them does not require any game assets.
- For an original game, the takeaway is the pipeline shape: one map file (geometry/zones/lights), one style atlas with palette remaps, one script per level, one text table, one physics table.

### Gaps
- No web/WebGL GTA2 map viewer was positively identified and examined in this pass.
- GTA2.NET details (collision via polygonised block footprints, etc.) unverified.

---

## 10. Development history (brief)

### Takeaway
GTA2 was developed by DMA Design in Dundee and published by Rockstar in October 1999 as a hardware-accelerated evolution of the GTA1 top-down formula; it reviewed moderately (about 70%), sold around 2 million, and has been free on PC since 2004.

### Cited Findings
- Developer DMA Design (Dundee); publisher Rockstar Games; Game Boy Color port by Tarantula Studios. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Releases: Windows and PlayStation 22 October 1999; Dreamcast 1 May 2000 (NA) and 20 May 2000 (EU); Game Boy Color December 2000. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Key staff: directors Jim Woods and David Jones; lead programmer Keith R. Hamilton; designers Stephen Banks, William Mills, Billy Thomson; artist Ian McQue; writer Dan Houser; audio Colin Anderson, Craig Conner and others. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Setting "Anywhere, USA", a retro-futuristic city in three districts played as successive levels (Downtown, Residential, Industrial), each with a target score to advance; three gangs per district (Zaibatsu in all three), with respect gained from one gang costing respect with its rival; saving costs points at the church; hidden packages, taxi/truck side jobs, garages. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Level file names: wil (Downtown), ste (Residential), bil (Industrial); six multiplayer maps shipped and nine bonus stages (A-I). — [WikiGTA, Modding terminology](https://en.wikigta.org/wiki/Modding_terminology_(GTA2))
- An eight-minute live-action intro was shot in New York (written by Dan Houser, directed by Alex De Rakoff). A Scots working title was considered and dropped. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Reception: GameRankings 71.5% (PC), 70.8% (Dreamcast), 69.9% (PS1), 35% (GBC); Metacritic 70 (PS1); IGN 7.3 PC; GameSpot 6.8 PC; Edge 8/10. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Sales: over 1.2 million shipped at launch; about 2 million lifetime. — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Freeware: Rockstar released the PC version free in December 2004 under "Rockstar Classics". — [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2)
- Community-relevant PC builds include 9.6 / 9.6f (speedrunning), 10.5 (decompilation target; described as the freeware "freeloader" build). — [speedrun.com](https://www.speedrun.com/posts/gvkvy) (via search summary); [CriminalRETeam/gta2_re](https://github.com/CriminalRETeam/gta2_re)

### Inferences
- Engine lineage: same concept as GTA1 (block-column city, overhead camera, sprite actors) but rebuilt around 3D acceleration, a compressed 256x256x8 map, scripted missions in a compiled language, zone-driven population and a gang/respect layer. GTA1's map notes list a similar but different slope table, confirming continuity of the block-and-slope idea.

### Gaps
- Team size, development duration, and developer postmortems/interviews on engine decisions: not found in this pass.
- Minimum system requirements and supported renderers: not confirmed (manual and PCGamingWiki unreachable).
