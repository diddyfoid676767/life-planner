// ---------- "What's new" card and walkthrough guides ----------
// Shown once, the first time Solis opens after an update: the new version number and what changed.
// TO SHIP A RELEASE: add an entry at the TOP of CHANGELOG (same number as `const version` in update.go).
//   { v: '2.65.0', notes: ['plain line', { t: 'line', k: 'new' | 'fix' | 'tweak' }], guide: 'id' }
// Each note is one short plain-English line. k tags the line: 'new' = new feature, 'fix' = bug fix,
// 'tweak' = small change (a bare string counts as a tweak). The whole entry is badged "New feature"
// when any line is new, otherwise "Patch notes" (set kind: 'feature' | 'patch' to force it).
// guide (optional, for bigger updates) names a walkthrough in GUIDES below: it plays once, straight
// after the card, and can be replayed from Settings. If someone skips versions, the card lists every
// version since the last one they saw (up to 3). D.settings.seenVersion remembers what was last shown,
// D.settings.guidesSeen which guides have played. A brand-new install never sees either.
const CHANGELOG = [
  { v: '2.163.0', notes: [{ t: 'Fixed the old Life Planner menu sometimes appearing while Solis updates. It now waits for the new version before reloading.', k: 'fix' }] },
  { v: '2.162.0', notes: [{ t: 'The watermill now turns to face the river, and its wheel spins the right way round on its axle.', k: 'fix' }] },
  { v: '2.160.0', notes: [{ t: 'The study timer is now a glowing crystal in your subject colour that grows bigger, brighter and more faceted as you study.', k: 'new' }, { t: 'The stages have new names to match: Shard, Facet, Prism, Gem and Radiant. Shards start orbiting at Prism, light rays appear at Gem, and Radiant is a huge glowing jewel.', k: 'new' }, { t: 'Reaching a stage now plays a pulse of light and a crystal chime. Stage times and Lumen bonuses (+2, +3, +5, +8, +12) are unchanged.', k: 'tweak' }] },
  { v: '2.159.0', notes: [{ t: 'The study timer is now a sun that grows and glows as you study, ending as a full star at 3 hours.', k: 'new' }, { t: 'Each stage you reach (Spark, Glow, Flare, Sun, Star) pays a small Lumen bonus on top of the normal rate: +2, +3, +5, +8, +12.', k: 'new' }, { t: 'The bonus shows when you stop and log a session, and only counts once it is saved.', k: 'tweak' }] },
  { v: '2.158.0', notes: [
    { t: 'Nine new packs in the Shop: Scene, Headwear, Pet, Outfit, Armour, Charm, Spell, Move and Mystery, so you can aim for what you want', k: 'new' },
    { t: 'A limited-time Winter pack is in the Shop until 6 January, with better odds', k: 'new' },
  ] },
  { v: '2.157.0', notes: [
    { t: 'The Shop is now one page you scroll, with Best deals and looks that change every day, and a gear rack that changes every week', k: 'new' },
    { t: 'Seven packs: Scout, Look, Gear, Mind, Body, plus a Champion or Legend pack that swaps each week. Bigger packs cost more and have better odds', k: 'new' },
    { t: 'Fortnite-style rarities: Common, Uncommon, Rare, Epic and Legendary. Rarer pulls glow brighter when you open a pack', k: 'new' },
  ] },
  { v: '2.156.0', notes: [
    { t: 'Start studying now lists each of your subjects once, with no old duplicates', k: 'fix' },
    { t: 'Pick the exact minutes to count down from: type it or use the +/- buttons, and see the Lumen you will earn', k: 'new' },
  ] },
  { v: '2.155.0', notes: [
    { t: 'New Shop: everything you can buy in one place. Packs, this week\'s deals, spells, moves, looks, gear and island things. Open it from the Market, the Menu or key 6', k: 'new' },
    { t: 'Packs: open a Look pack or a Gear pack and flip the cards one at a time. A look you already have gives some Lumen or Ember back', k: 'new' },
    { t: 'Pick-and-buy gear: choose the exact piece and rarity you want. It costs more than a pack, but there\'s no luck involved', k: 'new' },
  ] },
  { v: '2.154.1', notes: [{ t: 'Fixed the squashed Graphics settings in the Steward', k: 'fix' }] },
  { v: '2.154.0', notes: [
    { t: 'Fixed: a phone or cloud sync could move the day your Lumen and Ember start counting, so older study stopped counting while what you spent stayed. Your earlier study counts again', k: 'fix' },
  ] },
  { v: '2.153.0', notes: [
    { t: 'The boss island you see from your own island is bigger and lit up now, so the boss is easy to spot', k: 'tweak' },
  ] },
  { v: '2.152.0', notes: [
    { t: 'Gym log: save a workout as a preset from the Gym page, then start it any time. It remembers your last weights and you can change them each time', k: 'new' },
    { t: '40 new dumbbell exercises: incline, decline, fly, pullover, rows, lunges, split squats, RDLs, hip thrusts, curls, triceps and more. Search "dumbbell" to find them', k: 'new' },
  ] },
  { v: '2.151.0', notes: [
    { t: 'Spells, moves and looks in the shops are collectible cards now, with a frame in their rarity colour, their stats and the price on the bottom', k: 'new' },
    { t: 'New collection book in the Hall: every spell, move, piece of gear and look, with the ones you have lit up and how many of each rarity you have', k: 'new' },
    { t: 'Gear you get goes in the book for good, even if you scrap it later', k: 'new' },
    { t: 'New setting under Graphics: Reduce card effects, for slow or school computers', k: 'tweak' },
  ] },
  { v: '2.150.0', notes: [
    { t: 'Hats, extras and pets are real 3D models now, from free model packs, so they fit your knight properly', k: 'new' },
    { t: 'New in the shop: straw hat, hard hat, three knight helms, a mage hat, a bear pelt, a jewelled crown, a quiver, a spellbook, a battle axe, a spiked shield and a golden greatsword', k: 'new' },
    { t: 'Pets follow you as animated 3D animals, with 10 new ones: pug, husky, wolf pup, raptor, crab, slime, bee, bat, clownfish and pufferfish', k: 'new' },
    { t: 'Looks with no real model (most hats, all eyewear, wings, effects and some pets) were retired, and you got back what you paid for them', k: 'tweak' },
  ] },
  { v: '2.149.0', notes: [
    { t: 'The boss island you see when hovering from another island now shows this week\'s boss in its own hall, not the old model', k: 'fix' },
    { t: 'Boss names on the house cards now use the new names (Grothmar, Morrow and the rest)', k: 'fix' },
  ] },
  { v: '2.148.0', notes: [
    { t: 'Spells and moves are cards now: hover one for what it does and how hard it hits with your stats, or press ▶ to test it', k: 'new' },
    { t: 'Drag a spell or move onto a slot to equip it, drag slots to swap them, or click a slot and then a card', k: 'new' },
    { t: 'Gear slots sit round a knight outline that lights up in the colour of what you wear, with a hover panel and a total of your buffs', k: 'new' },
    { t: 'Drag gear from your bag onto a slot to wear it, and each piece shows how it compares with what you have on', k: 'new' },
  ] },
  { v: '2.147.0', notes: [
    { t: 'Characters look smoother: softer light and shade, and a cleaner outline that no longer breaks at corners', k: 'tweak' },
    { t: 'Your kit colour has smooth edges now, with no stray specks on armour and no pale patches on the Mage and Barbarian shirts', k: 'fix' },
    { t: 'Moving between standing, walking and running blends more gently', k: 'tweak' },
  ] },
  { v: '2.146.0', notes: [
    { t: 'Capes are gone from every character: your knight, other players and troops. Your tabard still shows your house', k: 'tweak' },
    { t: 'Your level rewards now show on your tabard instead: gold trim, a gilded crest ring, stars and a shining crest', k: 'tweak' },
    { t: 'If you bought a cape from the shop, you got its full price back', k: 'tweak' },
  ] },
  { v: '2.145.0', notes: [{ t: 'Your Mind stats now use the SAC and exam results already in Grades, including ones imported from myWestbourne, so they no longer sit near the bottom.', k: 'fix' }] },
  { v: '2.144.0', notes: [{ t: 'The study timer hourglass is smoother: the sand drains gently into a growing pile, sparkles drift up, it glows softly, and it spins when you reach a new stage.', k: 'tweak' }] },
  { v: '2.143.0', notes: [
    { t: 'Boss fights now show big floating damage numbers at the hit: they pop, drift up and fade, and your biggest hits and weak points come out larger and brighter', k: 'new' },
  ] },
  { v: '2.142.0', notes: [
    { t: 'One Build mode for your island and the house island: press 🔨 Build (or B), hover any hex and a menu shows everything you can do there, with prices', k: 'new' },
    { t: 'Click a hex to pin its menu, or press 1 to 9. "Build here…" puts the building you pick straight onto that hex', k: 'new' },
    { t: 'Roads, walls, terrain, decor and remove now sit in one dock along the bottom, with Undo and Exit', k: 'tweak' },
  ] },
  { v: '2.141.1', notes: [
    { t: 'Friendly spars are switched off for now', k: 'tweak' },
  ] },
  { v: '2.141.0', notes: [
    { t: 'Your Body move is now a second hero ability in sieges (key Q): a Power hit, Whirlwind, Charge, Brace or a quick heal, stronger with more Body', k: 'new' },
    { t: 'New house building, the 🛠️ Siege Workshop (house level 7): bring a battering ram, or a catapult from level 2, on your attacks', k: 'new' },
    { t: 'Friendly spars: visit a friend\'s or housemate\'s island and press ⚔️ to attack a copy of it. No loot, nothing gets damaged', k: 'new' },
    { t: 'Lending a hand now pays you a share of the reward, and each term the top 3 houses win medals, with the winner crowned 👑 House of the term', k: 'new' },
  ] },
  { v: '2.140.0', notes: [
    { t: 'Lend a hand: offer your character in the War room, and housemates can bring you on their attacks as a second hero. Build the new 🏯 Keep of Allies (house level 4) to bring up to 3 allies', k: 'new' },
    { t: 'Siege spells now grow with your Mind stat', k: 'tweak' },
    { t: 'Siege balance pass: level 4 and 5 defences hit harder, Ember Drakes and Armabees are a little weaker, Skybolts stronger, and Scamps and Chargers a little better', k: 'tweak' },
    { t: 'The practice fortress now has banks for your Scamps to raid. Old siege replays still play exactly as they did', k: 'tweak' },
  ] },
  { v: '2.139.0', notes: [
    { t: 'Siege spells: your equipped Mind spells now work in sieges too (keys 2 to 4, tap the island to cast). Bolt, Frost, Mend circle, War banner, Ward, Reveal and, with the Solar Crown, Sunburst', k: 'new' },
    { t: 'New troop from player level 14 with a level 3 Drill Yard: the 👻 Wisp, unseen for its first 5 seconds, slips past towers and traps to ambush the guards', k: 'new' },
    { t: 'Troop keys during a siege now follow the cards on the bar (from 5, shown on each card), and Tab picks the next one', k: 'tweak' },
    { t: 'The auto-battle casts your spells for you. Old siege replays still play exactly as they did', k: 'tweak' },
  ] },
  { v: '2.138.0', notes: [
    { t: 'Flyers! From player level 14 with a level 3 Drill Yard: 🐝 Armabees fly straight over walls, moats and cliffs to the towers, and 🐉 Ember Drakes breathe fire on everything round their target', k: 'new' },
    { t: 'New air defences for your house: the 🪁 Skybolt (house level 5) only shoots flyers and hits them hard, and the ☁️ Sky snare nets the first flyer that passes', k: 'new' },
    { t: 'Archer towers, Sunlances and guards can hit flyers. Mage towers and ground traps can\'t', k: 'tweak' },
    { t: 'The practice fortress has a Skybolt and a Sky snare from level 5. Old siege replays still play exactly as they did', k: 'tweak' },
  ] },
  { v: '2.137.0', notes: [
    { t: 'Three new troops from player level 8 with a level 2 Drill Yard: 🪨 Stonebacks soak up tower fire, 🦖 Chargers jump walls to hunt towers, 🔮 Lumen Mages hit everything round their target', k: 'new' },
    { t: 'New house defences: 🎯 the Sunlance (house level 6) holds a beam that gets 4× stronger, and the 🌀 Gust trap throws small troops back to the coast', k: 'new' },
    { t: 'Smarter towers: archer towers finish off whoever they hurt, and the mage tower can\'t hit troops standing right next to it', k: 'tweak' },
    { t: 'The practice fortress has a Sunlance and a Gust trap to try them out. Old siege replays still play exactly as they did', k: 'tweak' },
  ] },
  { v: '2.136.0', notes: [
    { t: 'Your troops have their own models now: knights, hooded archers, big-bearded brutes, mages, mushroom Scamps and spiky Boomcaps with a lit fuse', k: 'new' },
    { t: 'Troops look tougher as you level them in the Drill Yard: shields, helmets, hats, bigger weapons and capes, then gold at level 5', k: 'new' },
    { t: 'Each troop fights its own way: sword cuts, crossbow shots, axe chops, spells and bites. The Critter Pen shows them too', k: 'new' },
  ] },
  { v: '2.135.0', notes: [
    { t: 'Behind-the-scenes tidy-up: removed the old hidden sidebar and the old Today, Calendar, Study, Fitness, Friends and Leaderboard pages that the one-page buildings replaced', k: 'tweak' },
    { t: 'Nothing you use has moved: every building, the Menu ring, Q to add, Ctrl+K search and Settings work as before', k: 'tweak' },
  ] },
  { v: '2.134.0', notes: [
    { t: 'New ⛺ War Camp (level 6): room for a bigger army, from 12 up to 44 space, and a second camp from level 18', k: 'new' },
    { t: 'New 🎯 Drill Yard (level 7): level up each troop type to level 5 for more health and damage, one at a time', k: 'new' },
    { t: 'Two new troops: 🍄 Scamps run for the banks, 💣 Boomcaps blow holes in walls. Save up to 3 armies on the army picker', k: 'new' },
    { t: 'House power now counts your army too, and a war that lands exactly on 1.5 stars is decided by how much was destroyed', k: 'tweak' },
  ] },
  { v: '2.133.0', notes: [
    { t: 'Six new buildings for your island: 🌱 Study Garden (grows Lumen on days you hit your study goal), ⛲ Streak Fountain (saves your streak from a missed day), 🏆 Trophy Hall, 🛶 Sky Dock, 🐾 Critter Pen and 🎯 Practice Range', k: 'new' },
    { t: 'Four new house buildings: ⚔️ War Room (needed to call a siege, and makes the war chest cheaper), 🚪 Gatehouse, 🍲 Mess Hall and 🗿 Hall of Heroes', k: 'new' },
    { t: 'Walls now have levels on both islands: upgrade them all at once for tougher walls and a grander look', k: 'new' },
    { t: 'House decorations: banners, statues, lanterns and more in the Decor tab of the house Build tray', k: 'new' },
  ] },
  { v: '2.132.0', notes: [
    { t: 'Every building on your island and the house island now goes up to level 5, and looks grander at each level: stone, then gold trim and banners, then glowing crystals', k: 'new' },
    { t: 'New Build tray: tabs, a picture of every building, prices that turn red when you can\'t afford them, and a suggestion for what to do next. Drag a card straight onto your island', k: 'new' },
    { t: 'Tap a building to see its level stars, this level next to the next one, and a turning preview of how it will look', k: 'new' },
    { t: 'A builder bar at the top shows what your builders are working on, and finished upgrades get a sparkle', k: 'new' },
  ] },
  { v: '2.131.0', notes: [
    { t: 'The 📜 Notice Board is now one page: next up, Start studying and your countdowns on the left, and Today, To-dos, Daily list and Calendar in one scroll, with a bar at the top to jump to any of them', k: 'new' },
    { t: 'The 🍺 Tavern is one page too: your friends on the left, and Chats, Friends, House and Rankings in one scroll', k: 'new' },
    { t: 'Rankings are the same as before, now as a section of the Tavern', k: 'tweak' },
  ] },
  { v: '2.130.0', notes: [
    { t: 'Tidied the Strava and Garmin import: the intervals.icu connection and the automatic Downloads-folder import are gone. Strava, the connector extension and "Import a CSV" still work', k: 'tweak' },
    { t: 'Removed the old guided tour. The short "Show me how" guides for new features are still there', k: 'tweak' },
  ] },
  { v: '2.129.0', notes: [
    { t: 'Removed walk mode: you can no longer walk around your island (the V key and the Walk button are gone). Docks are now just scenery, click an island to fly to it', k: 'tweak' },
    { t: 'Removed the third-person playable sieges (🎮 Play it yourself) and the auto-battle: sieges are now led Clash style with 🪖 Lead an army', k: 'tweak' },
    { t: 'Replays of past army sieges still work; runs played by hand in older versions can\'t be replayed any more', k: 'tweak' },
  ] },
  { v: '2.128.0', notes: [
    { t: 'Boss fights run smoother on slow computers: Solis now spots a weak graphics card and shrinks the picture, drops shadows and extra lights, or draws every other frame if it needs to', k: 'new' },
    { t: 'New Boss fights setting under Settings > Graphics: Auto (default), Full quality, or Fast for school computers', k: 'new' },
  ] },
  { v: '2.127.0', notes: [
    { t: 'The 📚 Library is now one page: the study timer and your next SACs on the left, and This week, SACs & exams, Grades, Trends, Term goals and Subjects in one scroll, with a bar at the top to jump to any of them', k: 'new' },
    { t: 'The 💪 Training hall is one page too: Start a workout on the left, and This week, Gym, PRs, Runs, Team sports, Events and Health in one scroll', k: 'new' },
    { t: 'Grades now live only in the Library and PRs only in the Training hall. The Hall\'s Records shows a short summary with links to them', k: 'tweak' },
  ] },
  { v: '2.126.0', notes: [
    { t: 'Every boss fight now has its own music: a different track for each boss, looping softly under the fight', k: 'new' },
    { t: 'Turn it off with Boss music in Settings (Look & sound), where the music credits are too', k: 'tweak' },
  ] },
  { v: '2.125.0', notes: [
    { t: 'The search box (Ctrl+K) is now also quick add: type "Biology SAC Thursday 9am" and press Enter on the Add row', k: 'new' },
    { t: 'Settings tabs are now Account, Look & sound, Reminders & calendars and Data & updates, and Send feedback lives at the top of Settings', k: 'tweak' },
    { t: 'The Menu is shorter: Feedback moved to Settings, and the old menu-layout card for the sidebar is gone', k: 'tweak' },
  ] },
  { v: '2.124.0', notes: [
    { t: 'Tidied Solis: removed the Ask Claude chat, the posture check, the pop-out mini player and friend challenges, none of which were being used', k: 'tweak' },
    { t: 'Cleared out leftover email-checking and Brain.fm code, so Solis is smaller and starts a little quicker', k: 'tweak' },
  ] },
  { v: '2.123.0', notes: [
    { t: 'New 🏯 Test a fortified island button in Test defences: a practice island with walls, gates, towers, hidden traps and guard posts already built. Pick level 3 to 7 and attack it any way you like', k: 'new' },
    { t: 'Army troops now look different: each type has its own hair, size and colours', k: 'new' },
    { t: 'Each troop attacks its own way: swordsmen slash and stab, archers loose arrows, brutes slam the ground, healers cast glowing orbs', k: 'new' },
  ] },
  { v: '2.122.0', notes: [
    { t: 'Sieges can now be played Clash style: press 🪖 Lead an army in Test defences or when you march in a war', k: 'new' },
    { t: 'Pick your army (swordsmen, archers, brutes, healers), then tap or drag along the glowing coast to drop them. They fight on their own', k: 'new' },
    { t: 'Tap a building to send your hero at it, press 1 for your class skill, and watch health bars over everything that\'s being hit', k: 'new' },
  ] },
  { v: '2.121.0', notes: [
    { t: 'Grades import now brings in each SAC\'s weighting from myWestbourne, so your averages, study scores and ATAR estimate count big SACs more', k: 'new' },
    { t: 'New quickest way: make a "Solis grades" bookmark once (📥 Import shows how), click it on myWestbourne, press Copy, and paste. No more Load more', k: 'new' },
    { t: 'Results you imported before get their weighting added when you import again, and you can type a weighting into any row', k: 'tweak' },
    { t: 'Exams and other results with no weighting count like an average SAC in that subject, and practice SACs start unticked', k: 'tweak' },
  ] },
  { v: '2.120.0', notes: [
    { t: '21 hairstyles for your knight, each one different: spiky, mohawk, ponytail, bob, long straight and more', k: 'new' },
    { t: 'Every hairstyle and beard now has a picture of your knight wearing it, so what you pick is what you get', k: 'fix' },
    { t: 'Three new kinds of facial hair: Rugged, Long beard and Moustache', k: 'new' },
    { t: 'A few old style names that looked the same were retired. If you bought one, you got its price back', k: 'tweak' },
  ] },
  { v: '2.119.0', notes: [
    { t: 'Sieges are now playable: in Test defences or when you march in a war, press 🎮 Play it yourself to walk onto the island and fight it yourself', k: 'new' },
    { t: 'Hold left click (or F) to smash walls, towers, guards and the great hall, press 1 for your class skill, and roll to dodge arrows', k: 'new' },
    { t: 'Played runs score the same stars and rewards as the auto-battle, and anyone can watch the exact replay from the War room', k: 'new' },
  ] },
  { v: '2.118.0', notes: [
    { t: 'Grades import now only takes this year\'s results, and tells you how many older ones it skipped', k: 'fix' },
    { t: 'The Grades tile has a new picker: see your average for the whole year, either semester, any term, or dates you choose, with each subject\'s average for that time', k: 'new' },
  ] },
  { v: '2.117.0', notes: [
    { t: 'Import your grades from myWestbourne: open your profile, press Load more until it stops, copy the page (Ctrl+A, Ctrl+C), then press 📥 Import in the Grades tile and paste', k: 'new' },
    { t: 'Solis finds every result with its subject and real date, and skips ones you already have when you import again', k: 'new' },
    { t: 'Letter grades now count in your averages as the middle of their band (B is 72%), marked with ~. A real percentage always wins', k: 'new' },
  ] },
  { v: '2.116.1', notes: [
    { t: 'Fixed Solis getting stuck on a blank scene with no island after the last update', k: 'fix' },
  ] },
  { v: '2.116.0', notes: [
    { t: 'Look like me is rebuilt for your knight: every pick now changes your 3D character, and it zooms in on your face while you edit', k: 'new' },
    { t: 'Glasses, earrings and stubble now show on your knight in 3D, on either body', k: 'new' },
    { t: 'Darker skin tones keep their face detail instead of turning almost black', k: 'fix' },
    { t: 'Pick a hairstyle right in Look like me. The old cartoon-face picks moved into a folded Badge picture section', k: 'tweak' },
  ] },
  { v: '2.115.0', notes: [
    { t: 'Walk mode now follows the real ground: you stand on top of raised hexes and hills instead of sinking into them', k: 'new' },
    { t: 'Walk up one step, jump up two, and only cliffs and three-step drops stop you. Hills are a little slower to climb', k: 'new' },
    { t: 'New Stairs in Terraform (Shape): put them next to a raised hex and walk straight up. They turn to face the higher side by themselves', k: 'new' },
  ] },
  { v: '2.114.0', notes: [
    { t: 'Your house fortress now grows with the house: it starts as a Camp, then becomes a Stronghold (level 3), a Castle with walls round the island (level 6) and a Citadel (level 9)', k: 'new' },
    { t: 'New Trophy hall on the house island: every boss your house has beaten stands there as a gold statue. Tap it to see the list', k: 'new' },
    { t: 'The great hall shows your fortress size and when it grows next', k: 'new' },
  ] },
  { v: '2.113.0', notes: [
    { t: 'The Hall is now one big page: your knight on the left, and gear, stats, talents, spells, looks, class, records and account all on the right. No more hopping between windows and tabs', k: 'new' },
    { t: 'A bar along the top jumps to any section, and bright buttons tell you when something is waiting, like talent points to spend', k: 'new' },
    { t: 'Forge your gear straight from the Gear list: click a slot, then the 🔨 button', k: 'new' },
  ] },
  { v: '2.112.0', notes: [
    { t: 'The Forge: a new tab in the Hall. Spend Lumen and Ember to make any gear piece stronger, +1 at a time up to +10', k: 'new' },
    { t: 'Training: studying and working out this term raise your card stats, up to +5 each. See your progress on the Hall\'s Character tab', k: 'new' },
    { t: 'Your cape gets grander every 10 levels: gold trim, a gilded sun, stars, and a shining crest at level 50', k: 'new' },
    { t: 'Fixed the Build card breaking once you had certain talents', k: 'fix' },
  ] },
  { v: '2.111.0', notes: [
    { t: 'Talents: you get a talent point every level. Spend them in the Hall on three branches, Might, Arcana and Guard, to make your knight stronger in every fight', k: 'new' },
    { t: 'Levelling up now has its own moment, showing everything the new level unlocked', k: 'new' },
    { t: 'Finish your whole Daily list to earn XP: 10 a day, plus 2 more for each day in a row (up to 20)', k: 'new' },
    { t: 'Your level in the top corner shows your XP bar and a red dot when you have points to spend. Press C to open your talents', k: 'tweak' },
  ] },
  { v: '2.110.0', notes: [
    { t: 'A Daily list for habits that repeat: every day, on weekdays or on days you pick. Tick them off and they start fresh the next morning', k: 'new' },
    { t: 'Give a habit a time to get a reminder, and watch its 🔥 streak grow for every day in a row you do it', k: 'new' },
    { t: 'Find it on the Notice Board (its own Daily tab and at the top of Today) and in the To-do card under 🔁 Daily', k: 'tweak' },
  ] },
  { v: '2.109.0', notes: [
    { t: 'Boss fights have proper impact sounds: your hits land with a sword hit, weak points and crits crack, and blows glance off armour with a metal ping', k: 'new' },
    { t: 'You can hear when you swing and miss, when a boss attack misses you, and when you get hit: a body blow under your grunt that gets heavier with the damage', k: 'new' },
    { t: 'Guarding sounds like a shield taking the blow, with a sharper clash on a perfect guard', k: 'tweak' },
  ] },
  { v: '2.108.0', notes: [
    { t: 'Bosses use real recorded sounds and fight slower: their big attacks wind up longer and hit harder, and they get stuck after them, glowing gold while you can punish them', k: 'tweak' },
    { t: 'Melee matters now: your hits build focus that skills spend, hit extra hard in openings, can knock a boss down and are the only way to break its shell', k: 'new' },
    { t: 'Every boss has its own island and its own arena, with high ground to stand on and patches of ground that burn, slow or drain you', k: 'new' },
    { t: 'The Grey Veil and the Withering are tougher, with new attacks and better effects', k: 'tweak' },
  ] },
  { v: '2.107.0', notes: [
    { t: 'The Plaza is open: fly there from the Map, click it in the distance, or walk off the new dock on your island', k: 'new' },
    { t: 'This week\'s top three players in Solis stand on the podium as gold, silver and bronze statues, and the rankings board shows everyone\'s study and training', k: 'new' },
    { t: 'Duels: your character fights a friend\'s on the duel ring. 15 Lumen + 15 Ember to enter, win it back with 20 + 20 more, a chance of gear and a rating', k: 'new' },
    { t: 'Portals: an arch for each friend. Step through to look round their island, then come back to the Plaza', k: 'new' },
  ] },
  { v: '2.106.0', notes: [
    { t: 'Six new Souls bosses, each with its own arena, attacks and three phases that change how it fights: the Drowned Leviathan, Grothmar, the Midnight Wraith, the Hydra, the Grey Veil and the Withering', k: 'new' },
    { t: 'Each one is beaten its own way: cut the Leviathan\'s tentacles, keep moving against Grothmar, reveal the Wraith with light, chop the Hydra\'s heads, find the real Grey Veil, and break the Withering\'s heart after it drains you', k: 'new' },
    { t: 'The Test fight lets you pick any of the eight bosses, and every new boss has its own sounds', k: 'new' },
  ] },
  { v: '2.105.0', notes: [
    { t: 'Your character is now a Sun Knight: a bolder, more stylised look with an ink outline, a slightly bigger head and hands, and a cape with the Solis sun on the back in your kit colour', k: 'new' },
    { t: 'Your house shows at a glance: your tabard is in your house\'s colour with its animal on a shield, and your cape has a hem in the same colour. Hall guards wear their house too', k: 'new' },
    { t: 'The cape swings back as you run. A cape from the shop still replaces it, and Low quality turns the outline off', k: 'tweak' },
    { t: 'The Walk button is no longer hidden under the Track panel or its button', k: 'fix' },
  ] },
  { v: '2.104.0', notes: [
    { t: '📊 New Track panel on the left: Study, Workouts, PRs and Grades, each with this week\'s number and a big log button. It opens when Solis starts; close it with ✕ or press T', k: 'new' },
    { t: 'Log in two clicks: start the timer on your last subject or add a session you already did, log a workout or a gym session, add a PR or a SAC result. Set a weekly hours target per subject with 🎯', k: 'new' },
    { t: 'PRs are found from your workouts too (gym sets and runs or swims of the right distance), with a "New PR?" check, and you choose which events show. Grades show a rough study score and ATAR estimate', k: 'new' },
    { t: 'Compare on any tile shows your place among friends, your house or everyone. Grades stay private unless you share them (place only), and the eye on each tile turns sharing off. Islands, Market and Workshop are under 🌍 World in the Menu', k: 'new' },
  ] },
  { v: '2.103.0', notes: [
    { t: 'Roll is now a quick tap of Shift instead of Ctrl (hold Shift to sprint, as before). You can pick another roll key in Settings, and a mouse side button rolls too', k: 'new' },
    { t: 'Better rolls: you roll the way you\'re pressing, at full speed from the start, you can run straight out of the get-up, and a roll pressed a moment early still happens. In boss fights you glow blue while you can\'t be hit', k: 'tweak' },
    { t: 'Smoother movement: walking, jogging and sprinting blend into each other, boss fights no longer judder on fast screens, and the island isn\'t drawn behind a fight any more, so fights run faster', k: 'fix' },
    { t: 'Cliffs and the island\'s edge now stop you exactly where the hexes are, so you slide along them smoothly', k: 'fix' },
  ] },
  { v: '2.102.0', notes: [
    { t: '⌛ Morrow fights like a time mage now, not a second Somnus: it keeps its distance and throws spinning clock hands down marked lanes, plants hourglasses round you that burst when their sand runs out, and vanishes if you crowd it', k: 'new' },
    { t: 'It\'s exposed while it casts, so rush it then. Its one blade swing is only for when you get close', k: 'tweak' },
    { t: 'Each phase changes how it fights: giant pendulums and sand Echoes of itself, then two waves of clock hands that aim where you\'re going, then Deadline, where only three circles of light are safe', k: 'new' },
  ] },
  { v: '2.101.0', notes: [
    { t: 'Every house\'s great hall has its own look now, different from the Hall on your own island: a timber longhall on a stone plinth with a roof in your house\'s colour, two turrets, banners by the door and a bell tower with a floating house crystal on top', k: 'new' },
  ] },
  { v: '2.100.0', notes: [
    { t: 'The house island has one 🏰 House button now, in your house\'s colour. It opens a list like the main Menu: projects, the War room, votes, the pool and more', k: 'new' },
    { t: 'Building on the house island looks different: a house-coloured bar says 🏰 House build, and Projects shows it\'s paid from the house pool', k: 'new' },
    { t: 'The new looks work on your own island too: 🏯 Stone fortress, 🌸 Cherry blossom, ❄️ Frost keep, 🏜️ Sandstone citadel, 🌋 Obsidian forge and 🌴 Emerald jungle, with your own Lumen and Ember', k: 'new' },
  ] },
  { v: '2.99.0', notes: [{ t: 'Owner test mode: a 🧪 Bosses button on the boss island shows any boss\'s arena and lets you test-fight every boss that has a Souls fight.', k: 'new' }] },
  { v: '2.98.0', notes: [{ t: 'New buttons in Looks, "Look at the sun" and "Look at the moon", turn the view to face them.', k: 'new' }] },
  { v: '2.97.0', notes: [
    { t: '⌛ A new Souls boss: Morrow, the Ever-Waiting, a towering hooded figure with an hourglass for a face. It fights in its own arena, the Hall of Hours, a cathedral of stopped clocks lit by candles and a frozen sunset', k: 'new' },
    { t: 'It moves slowly, then very fast: clock-hand blades (roll the high sweeps, jump the low ones), Stillness freezes you in time, Rewind takes it back to where it stood, and it steps out of the sand behind you', k: 'new' },
    { t: 'Act now: everything you land in the first 20 seconds does double damage, and every 10 seconds you wait it gets faster. Its phases bring falling clock faces, Midnight (jump the floor clock\'s hands) and the Last Hour', k: 'new' },
    { t: 'Morrow waits on the boss island in its week (from Monday 23 November), with its own intro, bells and sounds', k: 'tweak' },
  ] },
  { v: '2.96.0', notes: [
    { t: 'Six new house island looks: 🌸 Cherry blossom, 🍂 Harvest, ❄️ Frost keep, 🏜️ Sandstone citadel, 🌋 Obsidian forge and 🌴 Emerald jungle. Preview any of them for free', k: 'new' },
    { t: 'The house island buttons are all on the right now, and 🎨 Island look is in the 🏰 House menu', k: 'fix' },
  ] },
  { v: '2.95.0', notes: [
    { t: 'Somnus wakes up louder: a low growl as its eyes open, a deep breath, then a huge, long roar that shakes the hall. The rising tone in the intro is gone', k: 'tweak' },
  ] },
  { v: '2.94.0', notes: [
    { t: 'The house island has far fewer buttons: 🏰 House, ⚔️ War, 🔨 Build and 🛒 Projects. Each one opens a short menu with the rest', k: 'fix' },
  ] },
  { v: '2.93.0', guide: 'sieges', notes: [
    { t: '⚔️ Sieges are here: the Champion calls a siege vote, the house votes and picks a target, and war is declared with a day\'s warning', k: 'new' },
    { t: 'When the siege window opens, volunteers march on the enemy island: pick a side and a plan, then watch your character attack. Stars earn you Lumen, Ember and sometimes gear', k: 'new' },
    { t: 'Win and the house takes loot from the other house\'s pool and damages up to 2 of its buildings. Lose and it happens to you, so stand guard and repair', k: 'new' },
    { t: 'Open the ⚔️ War room on the house island to see every house\'s strength, the war log and replays of every attack', k: 'new' },
  ] },
  { v: '2.92.0', notes: [{ t: 'The sun and moon are now fixed objects in the sky, placed where they really are. They no longer follow your camera when you turn or tilt the island.', k: 'fix' }] },
  { v: '2.91.0', notes: [
    { t: 'Somnus is far bigger and scarier: wider, spiked and horned, with glowing cracks. It is faster and has five new moves (Quake Stomp, Ruin Spin, Boulder Throw, Rampage, Earthbreaker), and its combos and timing change every time', k: 'new' },
    { t: 'Your hits barely scratch it unless it\'s open. Strike after its attacks, when its cracks blaze and the bar says EXPOSED. After a long combo it pants: your best chance', k: 'new' },
    { t: 'The arena is lit by real fire: flickering torches and braziers that cast shadows, embers, mist and a rumbling hall. The intro lights them one by one, with new sounds', k: 'new' },
    { t: 'No more yell when you get hit: you grunt harder the bigger the hit. The boss island now shows Somnus asleep in its hall', k: 'tweak' },
  ] },
  { v: '2.90.0', notes: [{ t: 'The sun and moon now stay in one spot in the sky. Turning the island moves them across the view instead of following your camera.', k: 'fix' }] },
  { v: '2.89.0', notes: [
    { t: 'Islands have proper undersides now: chunky layered rock, roots and vines that sway, glowing crystals and drifting motes in the season\'s colours', k: 'new' },
    { t: 'Waterfalls pour off the edge of your island where the river (or a pond) meets it', k: 'new' },
    { t: 'Each island has its own look underneath: trailing roots under yours, stone spikes and a lantern on a chain under the house fortress (darker and spikier with the Stone fortress look), cracks and dripping lava under the boss island', k: 'new' },
    { t: 'The islands in the distance look like the real thing: your buildings in miniature, the fortress with its walls, and housemates\' islands in their own look', k: 'new' },
  ] },
  { v: '2.88.0', guide: 'fortify', notes: [
    { t: 'Get the house island ready for sieges: the Architect and Warlord can shape the land with ⛰️ Shape. Forest slows attackers, cliffs and moats stop them, and towers on raised ground shoot further', k: 'new' },
    { t: 'Moats and cliffs cost more and are limited by house level, and there must always be one way in to the great hall', k: 'new' },
    { t: '⚔️ Test your defences: pick a side and a plan, then watch your own character try to take the house island. Nothing is damaged', k: 'new' },
    { t: 'A new 🎨 Stone fortress look for the house island: stone ground, rocky crags and a keep. Just a look, defences work the same', k: 'new' },
  ] },
  { v: '2.87.0', notes: [
    { t: 'The Golem is now Somnus, the Sleeping Colossus: a fully animated stone giant that is much faster and hits much harder. Two or three mistakes and you\'re down, and you get 2 potions', k: 'new' },
    { t: 'Rolls are short, cost more stamina and keep you safe for only a moment, so time them. Phases change as its health drops, each with a roar', k: 'new' },
    { t: 'Aim with the crosshair: hold right click to aim over the shoulder. Spells fly exactly where you point (no auto-aim) and the crystal on its back is a weak point', k: 'new' },
    { t: 'A boss intro, the clock above your head, and real fight sounds: roars, stone impacts, heavy footsteps', k: 'new' },
  ] },
  { v: '2.86.0', notes: [
    { t: 'A new, more detailed 3D character everywhere: on your island, in fights, on the You page and as villagers. Pick Body A or B under Look like me', k: 'new' },
    { t: 'Ctrl now does a real somersault roll: short, with a quick get-up you can attack out of', k: 'new' },
    { t: 'Each class fights its own way: Knight sword cuts, Barbarian big axe swings, Mage staff bolts, Rogue fast double daggers. Hits land with sparks, a swing trail and a little freeze', k: 'new' },
    { t: 'A few hairstyles and faces the new character can\'t wear were refunded in full', k: 'tweak' },
  ] },
  { v: '2.85.0', notes: [
    { t: 'A real sun crosses your island\'s sky, right where it is over Melbourne now. Turn the view to find it: it\'s in the north at midday and glows orange at sunrise and sunset', k: 'new' },
    { t: 'Shadows from every building, tree and villager move through the day, and the water reflects the sky, the sun and the buildings, with ripples that catch the light', k: 'new' },
    { t: 'At night the moon (in its real phase) and the stars come out, and the water shines in the moonlight. Island looks has a slider to see any time of day', k: 'new' },
    { t: 'Graphics in Settings is now High, Medium or Low: Medium keeps the sun but simpler and faster, Low turns it off', k: 'tweak' },
  ] },
  { v: '2.84.0', notes: [
    { t: 'A new Workshop on your island holds Build, Roads, Walls, Terraform, Looks, Perks and How it works. Press B to open it from anywhere, so the screen stays clear', k: 'new' },
    { t: 'The other islands float in the distance instead of a bar along the top: hover one to see what\'s there and click to fly over. In walk mode, walk to the end of a dock on the shore to cross', k: 'new' },
    { t: 'Building windows are the real page now, no More: tick and add to-dos, start the timer, see every friend, chat and session right there. Rankings moved into the Tavern', k: 'tweak' },
    { t: 'Buildings and counters keep their names with a small plain label, like Notice Board (Today) and Lumen (coins)', k: 'tweak' },
  ] },
  { v: '2.83.0', notes: [
    { t: 'The turn-based quick boss fights are gone. The Souls Golem fight is the only boss fight now', k: 'tweak' },
    { t: 'Settings are a small gear in the top-right corner, and Esc opens them when nothing else is open', k: 'new' },
    { t: 'Every menu now slides in from the right, so your island stays in view. Only tiny Yes/No questions stay in the middle', k: 'tweak' },
    { t: 'The old made-up sounds are back everywhere except the boss fight. Right click no longer rolls (Ctrl does), and a sprint jump clears a river', k: 'tweak' },
  ] },
  { v: '2.82.0', notes: [
    { t: 'Terraform 2.0: paths are thin roads now, in dirt, stone or boardwalk, and they join up with your roads and buildings by themselves', k: 'new' },
    { t: 'Over 25 things to place: fences, hedges and low walls on hex edges, lamp lines, banners, campfires, a gazebo, wishing well, windmill, rock arch, lily pond, footbridge, rowing boat and more', k: 'new' },
    { t: 'A see-through ghost shows each piece before you place it, with its cost or why it won\'t fit. R or the mouse wheel turns it, and you can drag to paint a whole row', k: 'new' },
    { t: 'Grass, sand, forest, paths and raising or lowering are free. Turning and moving anything you placed is free too: click it, or drag it', k: 'tweak' },
  ] },
  { v: '2.81.1', notes: [{ t: 'Owner test fight button right on the boss island', k: 'tweak' }] },
  { v: '2.81.0', notes: [
    { t: 'The Snooze Golem Souls fight is now a damage race: 3 minutes, one life, deal as much damage as you can on your house bar', k: 'new' },
    { t: 'A much harder Golem: faster, varied timing, combos, fake-outs, delayed hits and new moves each phase. Hit its glowing back and stuck fists for big damage', k: 'new' },
    { t: 'You fight as your animated hero: Shift sprint, Space jump, Ctrl or right-click roll, F block, hold click for a heavy, R for one of 3 potions', k: 'new' },
    { t: 'After each fight: your damage, personal best and your house\'s top hitters. Bonus fights (60 Lumen + 60 Ember, 2 a day) once your weekly fights are used. Practice trials and Easy timing are gone', k: 'tweak' },
  ] },
  { v: '2.80.0', notes: [
    { t: 'Walk mode is back: press Walk or V to explore your whole island as a real animated hero in your class outfit, with your own face, hair and cosmetics', k: 'new' },
    { t: 'Smooth running, Shift to sprint, Space to jump, Ctrl to roll, and you can swim in rivers and the sea. A smooth camera follows you, scroll to zoom', k: 'new' },
    { t: 'Villagers are proper characters now, walking your roads', k: 'tweak' },
    { t: 'Real recorded sounds for clicks, coins, footsteps, jumps, sword swings and hits', k: 'new' },
  ] },
  { v: '2.79.0', notes: [
    { t: 'Five main buildings: Hall, Notice Board, Library, Training hall and Tavern. The Market is now a small stall on the town square', k: 'new' },
    { t: 'The Practice yard lives in the Training hall and your settings in the Hall. Your own buildings stay exactly where you put them', k: 'tweak' },
    { t: 'New soft grass that sways, round bushes, real flowers and smooth pebbles, and no more brown dirt', k: 'new' },
    { t: 'A bright blue sky by day and a lantern dusk with stars at night. Placing a building lights up good spots for it', k: 'new' },
  ] },
  { v: '2.78.0', guide: 'game', notes: [
    { t: 'A new look: bright, rounded menus by day and a cosy lantern style at night or in dark mode', k: 'new' },
    { t: 'No top bar. Your counters sit in the top-left corner and one Menu button opens every place (keys 1 to 6, Q adds, Ctrl+K searches)', k: 'new' },
    { t: 'Buildings open simple windows that slide in from the right: one big card, a short list, up to 3 tabs and More', k: 'new' },
    { t: 'No more music on the island or while you study, and clicks are softer. Solis now opens on your island', k: 'tweak' },
  ] },
  { v: '2.77.0', notes: [
    { t: 'The Market is now the one shop: this week\'s cosmetics, island looks and decorations. Page buildings open their window with one click', k: 'new' },
    { t: 'Hover any hex, even grass, water, rocks and trees, to see what it is and what you can do there', k: 'new' },
    { t: 'Preview island looks and decorations for free, and pay only when you press Keep', k: 'new' },
    { t: 'Walk mode and building interiors are tucked away for now. They come back with better movement', k: 'tweak' },
  ] },
  { v: '2.76.0', notes: [
    { t: 'The first Souls fight: the Snooze Golem in its own arena, in real time. Move, roll through its attacks, block, and strike', k: 'new' },
    { t: 'Every spell, move and class skill you have equipped is on a hotbar (keys 1 to 9). Stamina pays for attacks, rolls and blocks', k: 'new' },
    { t: 'Try it any time as a free Trial from the Practice yard. In the Golem\'s week it counts as a weekly fight on your house\'s bar', k: 'new' },
    { t: 'The weekly boss on the boss island now breathes and looks around', k: 'tweak' },
  ] },
  { v: '2.75.0', notes: [
    { t: 'Walk mode: press V (or 🚶 Walk) and walk round your island as your own character, with the camera over your shoulder', k: 'new' },
    { t: 'WASD to move, Shift to run, click to steer with the mouse. Press V again for the builder view', k: 'new' },
    { t: 'Walk into the Hall, Library, Training hall or Tavern to go inside. The Hall has the Solis hearth. Close the page to walk back out', k: 'new' },
    { t: 'Tapping the Market or Practice yard twice now opens the right page', k: 'fix' },
  ] },
  { v: '2.74.0', notes: [
    { t: 'Six voted house roles replace the 2 leaders: Champion, Warlord, Architect, Treasurer, Vanguard and Herald', k: 'new' },
    { t: 'Vote for each role in Weeks 2 and 3 (👑 Roles on the house island). One role each; houses under 8 members fill Champion, Warlord and Architect', k: 'new' },
    { t: 'The Architect and Warlord build, the Treasurer can repair, and the Champion puts big projects to a vote and covers empty roles', k: 'tweak' },
    { t: 'This term\'s two leaders carry on as Champion and Architect until the next vote', k: 'tweak' },
  ] },
  { v: '2.73.0', notes: [
    { t: 'A medieval look: pages open on parchment in a wooden frame, with serif headings and house crests', k: 'new' },
    { t: 'A bell rings when one of your buildings is finished, and soft lute and drum music plays on your island', k: 'new' },
    { t: 'New names: Settings is the Steward and the house boss is the Warband. The old names still work in Ctrl+K', k: 'tweak' },
    { t: 'Prefer the plain look or no music? Both switch off in the Steward, under Look & sound', k: 'tweak' },
  ] },
  { v: '2.72.0', guide: 'shell', notes: [
    { t: 'Solis is one world now: the sidebar is gone and every page opens over your island from its building', k: 'new' },
    { t: 'A new bar along the top: the buildings, Map, search, Lumen, Ember and streak, Add and the Steward (settings)', k: 'new' },
    { t: 'A Today card pops up when Solis opens, and two new buildings: the Notice Board and the Steward\'s lodge', k: 'new' },
    { t: 'The Map flies you between islands. Slow computer? Turn on the 2D map in the Steward. The Library glows while you study', k: 'new' },
  ] },
  { v: '2.71.0', notes: [
    { t: 'Island looks: Spring meadow, Autumn, Snow and Desert oasis (press 🎨 Looks). With no look, your island follows the real season', k: 'new' },
    { t: 'Day and night follow the real time, with glowing lanterns and lamp posts after dark', k: 'new' },
    { t: 'Melbourne\'s real weather on your island: rain, clouds and falling autumn leaves (Low graphics turns it off)', k: 'new' },
    { t: 'Villagers now walk your roads, and 🏘️ Visit lets you look round your housemates\' islands', k: 'new' },
  ] },
  { v: '2.70.0', notes: [
    { t: 'Terraform your island: paint grass, sand, paths, forest, hills and ponds, and raise hexes up, for 2 Lumen or Ember a hex', k: 'new' },
    { t: 'Decorate with flowers, trees, rocks, benches, lamp posts, flags, barrels, carts, tents, statues and fountains', k: 'new' },
    { t: 'Ctrl+Z gives back your last stroke and its cost, and Reset terrain puts the ground back as it started', k: 'new' },
    { t: 'Painted forest and hills count for the lumber mill and mine bonuses', k: 'tweak' },
  ] },
  { v: '2.69.0', notes: [
    { t: 'Islands are about 30% bigger, with a new ring of land round the edge. Everything you built stays where it is', k: 'new' },
    { t: 'Main buildings have their own colours, and hovering shows a name tag, a glow and a little tick', k: 'new' },
    { t: 'Move the island with right-drag, and lock the view to a tidy angle (or save your own)', k: 'new' },
    { t: 'House island buildings wear your house colour with banners and stone, plus flowers, foam on the shore and softer clouds', k: 'tweak' },
  ] },
  { v: '2.68.0', notes: [
    { t: 'Countdown timer: pick 25, 45, 60 or 90 minutes (or your own) when you start studying. At zero it stops and logs by itself', k: 'new' },
    { t: '"Are you still here?" now pops up over other windows with a loud chime when Solis is in the background', k: 'new' },
  ] },
  { v: '2.67.5', notes: [
    { t: 'Ticking off a to-do works again (clicks were being undone straight away)', k: 'fix' },
    { t: 'Brain.fm is gone: no more auto-open button, and its link is removed from your Links', k: 'tweak' },
  ] },
  { v: '2.67.4', notes: [{ t: 'Signing up with your school email no longer needs an emailed link: if you are on the Westbourne list you are in straight away', k: 'fix' }] },
  { v: '2.67.3', notes: [{ t: 'Logging in before you open the email link sends a fresh link', k: 'fix' }, { t: 'The sign-up email now always sends, even if saving your profile hiccups', k: 'fix' }] },
  { v: '2.67.2', notes: [
    { t: 'Fixed the sign-up and log-in boxes clearing what you typed', k: 'fix' },
    { t: 'The invite code box now says what it does', k: 'tweak' },
  ] },
  { v: '2.67.1', notes: [
    { t: 'The Solis download page has a short address now: tinyurl.com/solis-download', k: 'tweak' },
  ] },
  { v: '2.67.0', guide: 'launch', notes: [
    { t: 'New accounts use your school email: open the link we email you and you\'re a verified Westbourne student', k: 'new' },
    { t: 'Not at Westbourne? "Just the planner" mode gives friends from other schools everything except houses', k: 'new' },
    { t: 'Invite friends with your own link: you both get 50 Lumen and 50 Ember after their first focus session', k: 'new' },
    { t: 'Find friends by name or school email, and a quicker 3-step welcome for new players', k: 'tweak' },
  ] },
  { v: '2.66.0', guide: 'hexhouse', notes: [
    { t: 'The house island is on hexagons now, and leaders place and drag buildings the same way as on your own island', k: 'new' },
    { t: 'House perks need a road to the great hall (every building got a free one), and the temple parts cover 3 and 7 hexes', k: 'new' },
    { t: 'New house buildings: Lumen and Ember Banks that earn interest, a Vault, a Treasury, towers, traps and guard posts', k: 'new' },
    { t: 'A closed ring of wall round the great hall now keeps the Friday boss raid out', k: 'tweak' },
  ] },
  { v: '2.65.1', notes: [
    { t: 'Fixed house island perks and house boss fights after the hex island update', k: 'fix' },
  ] },
  { v: '2.65.0', guide: 'hexmove', notes: [
    { t: 'Your island is rebuilt on hexagons with proper medieval buildings (what you spent on the old one is refunded)', k: 'new' },
    { t: 'Drag buildings to move them, with a green/red preview, R to turn, Ctrl+Z to undo; drag to lay roads and walls', k: 'new' },
    { t: 'Roads join buildings to your Hall, and spots matter: forest, hills, the river and fields give bonuses', k: 'new' },
    { t: 'This card now shows New feature or Patch notes, and big updates come with a step-by-step guide', k: 'tweak' },
  ] },
  { v: '2.64.0', notes: [
    { t: 'Solis now checks for updates every time it opens and installs them straight away', k: 'tweak' },
    { t: 'Important updates can be marked required, so the old version can\'t be used until it updates', k: 'new' },
  ] },
  { v: '2.63.0', notes: [
    { t: 'Term goals and weekly study targets per subject, on the Study page', k: 'new' },
    { t: 'The Chronicle: a recap of your term, saved, with an image to share', k: 'new' },
    { t: 'The house boss rests in the holidays, and the Term Boss arrives in the last week of term', k: 'new' },
    { t: 'Each term is a season with house rankings and prizes for the top 3 houses', k: 'new' },
  ] },
  { v: '2.62.0', notes: [
    { t: 'This "What\'s new" card: after each update it lists what changed', k: 'new' },
  ] },
  { v: '2.61.0', notes: [
    { t: '"Are you still here?" check while studying: the timer stops if nobody answers', k: 'new' },
  ] },
  { v: '2.60.1', notes: [
    { t: 'Built-in 2027 term dates and days off', k: 'tweak' },
  ] },
  { v: '2.60.0', notes: [
    { t: 'Today page layout fixes and Term dates', k: 'fix' },
    { t: 'Test mode and "Not present all day"', k: 'new' },
    { t: 'Nicer motion and sounds', k: 'tweak' },
  ] },
];
// ---------- walkthrough guides ----------
// A guide is a list of steps. Each step: { title, text, sel?, go?, view?, place?, wait? }
//   view  - page to show first (as in `view = ...`), go - function run before the step (open a panel...)
//   sel   - CSS selector of the real thing to point at (spotlight + arrow); left out = a centred card
//   wait  - ms to wait after go/view before looking for sel (3D and slide-ins), default 120
//   place - 'right' | 'left' | 'top' | 'bottom' to force where the card sits
// A step whose target isn't on screen shows as a centred card, so a guide never gets stuck.
const GUIDES = {};
const WN_TAG = { new: ['✨', 'New'], fix: ['🔧', 'Fix'], tweak: ['⚙️', 'Tweak'] };
const wnNote = n => typeof n === 'string' ? { t: n, k: 'tweak' } : n;
const wnKind = e => e.kind || (e.notes.some(n => wnNote(n).k === 'new') ? 'feature' : 'patch');
function verParts(v) { return String(v || '').replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0); }
function verCmp(a, b) { const x = verParts(a), y = verParts(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; }
async function whatsNewCheck() {
  if (ONLINE || !D || !D.settings) return;
  if (typeof heroRefund === 'function') try { heroRefund(); } catch (e) { console.warn('heroRefund', e); }
  let cur = ''; try { cur = (await (await fetch('/api/info', { cache: 'no-store' })).json()).version || ''; } catch { }
  if (!cur) return;
  const seen = D.settings.seenVersion;
  // brand-new install: nothing to catch up on. An older planner that predates this card
  // (no seenVersion yet) gets the card for the version it just updated to.
  if (!seen && !D.settings.setupDone) { D.settings.seenVersion = cur; D.settings.guidesSeen = CHANGELOG.filter(e => e.guide).map(e => e.guide); save(); return; }
  if (seen && verCmp(cur, seen) <= 0) return;
  if (modal.open || (typeof wiz !== 'undefined' && wiz) || document.getElementById('whatsNew') || guideOn()) { setTimeout(whatsNewCheck, 4000); return; }
  const lo = seen || '0.0.0';
  const list = CHANGELOG.filter(e => verCmp(e.v, lo) > 0 && verCmp(e.v, cur) <= 0).slice(0, 3);
  D.settings.seenVersion = cur; save();
  if (list.length) whatsNewShow(list, true);
}
// the card itself; auto = shown after an update (plays a new guide once afterwards)
function whatsNewShow(list, auto) {
  document.getElementById('whatsNew')?.remove();
  const top = list[0], kind = wnKind(top), gs = D.settings.guidesSeen || [];
  const guide = list.map(e => e.guide).find(g => g && GUIDES[g] && (!auto || !gs.includes(g)));
  const entry = (e, i) => {
    const k = wnKind(e), notes = e.notes.map(wnNote);
    return `<section class="wn-entry ${k}" style="--i:${i}">${i ? `<div class="wn-sub"><span class="wn-badge ${k}">${k === 'feature' ? '✨ New feature' : '🔧 Patch notes'}</span><b>${esc(e.v)}</b></div>` : ''}
      <ul>${notes.map((n, j) => `<li style="--j:${j}"><span class="wn-ico ${n.k}" title="${WN_TAG[n.k]?.[1] || ''}">${WN_TAG[n.k]?.[0] || '•'}</span><span class="wn-t">${esc(n.t)}</span><span class="wn-tag ${n.k}">${WN_TAG[n.k]?.[1] || ''}</span></li>`).join('')}</ul></section>`;
  };
  const dlg = document.createElement('dialog'); dlg.id = 'whatsNew'; dlg.className = kind;
  dlg.innerHTML = `<div class="wn-banner ${kind}"><div class="wn-glow"></div><div class="wn-pic">${kind === 'feature' ? '✨' : '🔧'}</div>
      <div class="wn-headtxt"><span class="wn-badge ${kind} big">${kind === 'feature' ? 'New feature' : 'Patch notes'}</span><h2>What's new in Solis ${esc(top.v)}</h2>
      <div class="wn-kicker">${kind === 'feature' ? 'Something new to try' : 'Fixes and small improvements'}${list.length > 1 ? ` · plus ${list.length - 1} earlier update${list.length > 2 ? 's' : ''}` : ''}</div></div></div>
    <div class="wn-body">${list.map(entry).join('')}</div>
    <div class="wn-actions">${guide ? `<span class="wn-guidehint">🧭 There's a quick guide for this</span><button class="btn ghost" data-wn="ok">Later</button><button class="btn primary" data-wn="guide" data-g="${guide}">Show me how →</button>` : '<button class="btn primary" data-wn="ok">Got it</button>'}</div>`;
  let go = '';
  dlg.addEventListener('click', e => { const b = e.target.closest('[data-wn]'); if (b) { if (b.dataset.wn === 'guide') go = b.dataset.g; dlg.close(); } else if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => {
    dlg.remove();
    // a new guide is offered once: "Later" counts as seen too (it stays in Settings)
    if (auto && guide) { D.settings.guidesSeen = [...new Set([...(D.settings.guidesSeen || []), guide])]; save(); }
    if (go) setTimeout(() => guideStart(go), 250);
  });
  document.body.appendChild(dlg); dlg.showModal();
  if (typeof sfx === 'function') try { sfx('notify'); } catch { }
}
// Settings: the last few updates, and every guide
function whatsNewCard() {
  const gl = CHANGELOG.filter(e => e.guide && GUIDES[e.guide]);
  return `<div class="card" data-sec="general" style="grid-column:1/-1"><div class="card-head"><h2>What's new and guides</h2><button class="btn small" data-act="wnShow">✨ What's new</button></div>
    <p class="muted small-text" style="margin:0 0 8px">See what changed in recent updates, or replay a step-by-step guide for a new feature.</p>
    ${gl.length ? `<div class="wn-guides">${gl.map(e => `<button class="btn small" data-act="guideStart" data-v="${e.guide}">🧭 ${esc(GUIDES[e.guide].name)} <span class="muted">${esc(e.v)}</span></button>`).join('')}</div>` : ''}</div>`;
}

// ---------- the walkthrough player ----------
let GD = null; // { id, steps, at }
const guideOn = () => !!GD;
function guideStart(id) {
  const g = GUIDES[id]; if (!g) return;
  if (typeof tourAt !== 'undefined' && tourAt >= 0 && typeof endTour === 'function') endTour();
  if (modal.open) modal.close();
  GD = { id, steps: g.steps, at: 0 }; guideDraw();
}
function guideEnd(done) {
  if (!GD) return;
  const g = GUIDES[GD.id]; GD = null;
  document.getElementById('guidefx')?.remove(); document.body.classList.remove('guiding');
  D.settings.guidesSeen = [...new Set([...(D.settings.guidesSeen || []), g ? Object.keys(GUIDES).find(k => GUIDES[k] === g) : ''])].filter(Boolean); save();
  try { g?.end?.(); } catch (e) { console.error(e); }
  if (done) toast('🧭 Guide finished', 'Replay it any time from Settings, under What\'s new.');
}
function guideGo(dir) { if (!GD) return; GD.at += dir; if (GD.at >= GD.steps.length) return guideEnd(true); if (GD.at < 0) GD.at = 0; guideDraw(); }
async function guideDraw() {
  if (!GD) return;
  const my = GD, st = GD.steps[GD.at];
  try {
    if (st.view && view !== st.view) { view = st.view; render(); }
    if (st.go) st.go();
  } catch (e) { console.error(e); }
  // wait for the target (pages slide in, 3D loads)
  let el = null;
  for (let t = 0; t < (st.sel ? 25 : 1); t++) {
    await new Promise(r => setTimeout(r, t ? 120 : (st.wait ?? 120)));
    if (GD !== my) return;
    el = st.sel ? [...document.querySelectorAll(st.sel)].find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) : null;
    if (el || !st.sel) break;
  }
  if (el && st.scroll !== false) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({ block: 'center' }); }
  guidePaint(el, st);
}
function guidePaint(el, st) {
  if (!GD) return;
  document.body.classList.add('guiding');
  let ov = document.getElementById('guidefx');
  if (!ov) {
    ov = document.createElement('div'); ov.id = 'guidefx'; document.body.appendChild(ov);
    ov.addEventListener('click', e => {
      const b = e.target.closest('[data-gd]'); if (!b) return;
      const a = b.dataset.gd; if (a === 'next') guideGo(1); else if (a === 'back') guideGo(-1); else guideEnd(false);
    });
  }
  const n = GD.steps.length, k = GD.at, W = Math.min(350, innerWidth - 32);
  const r = el ? el.getBoundingClientRect() : null, pad = 8;
  const sp = r && { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 };
  ov.innerHTML = `${sp ? `<div class="gd-spot" style="left:${sp.x}px;top:${sp.y}px;width:${sp.w}px;height:${sp.h}px"><i></i></div>` : '<div class="gd-dim"></div>'}
    <svg class="gd-arrow" width="100%" height="100%"></svg>
    <div class="gd-card ${sp ? '' : 'centre'}" style="width:${W}px">
      <div class="gd-top"><span class="gd-name">🧭 ${esc(GUIDES[GD.id].name)}</span><span class="gd-dots">${Array.from({ length: n }, (_, i) => `<i class="${i === k ? 'on' : i < k ? 'done' : ''}"></i>`).join('')}</span></div>
      <h3>${st.title}</h3><p>${st.text}</p>
      <div class="gd-row"><button class="btn small ghost" data-gd="skip">Skip guide</button><span style="flex:1"></span>${k ? '<button class="btn small" data-gd="back">← Back</button>' : ''}<button class="btn small primary" data-gd="next">${k === n - 1 ? 'Done ✓' : 'Next →'}</button></div></div>`;
  const card = ov.querySelector('.gd-card'), H = card.offsetHeight;
  let cx = (innerWidth - W) / 2, cy = (innerHeight - H) / 2;
  if (sp) {
    const room = { right: innerWidth - (sp.x + sp.w), left: sp.x, bottom: innerHeight - (sp.y + sp.h), top: sp.y };
    const fits = { right: room.right > W + 92, left: room.left > W + 92, bottom: room.bottom > H + 82, top: room.top > H + 82 };
    const side = st.place && fits[st.place] ? st.place : ['right', 'bottom', 'left', 'top'].find(s => fits[s]) || 'centre';
    const midY = Math.max(12, Math.min(innerHeight - H - 12, sp.y + sp.h / 2 - H / 2)), midX = Math.max(12, Math.min(innerWidth - W - 12, sp.x + sp.w / 2 - W / 2));
    if (side === 'right') { cx = sp.x + sp.w + 80; cy = midY; }
    else if (side === 'left') { cx = sp.x - W - 80; cy = midY; }
    else if (side === 'bottom') { cx = midX; cy = sp.y + sp.h + 70; }
    else if (side === 'top') { cx = midX; cy = sp.y - H - 70; }
    else { cx = innerWidth - W - 20; cy = innerHeight - H - 20; }
  }
  card.style.left = cx + 'px'; card.style.top = cy + 'px';
  // a curved arrow from the card to the thing it talks about
  if (sp) {
    const tx = Math.max(sp.x, Math.min(sp.x + sp.w, cx + W / 2)), ty = Math.max(sp.y, Math.min(sp.y + sp.h, cy + H / 2));
    const ax = Math.max(cx, Math.min(cx + W, tx)), ay = Math.max(cy, Math.min(cy + H, ty));
    // start from the card edge facing the target, end just outside the spotlight
    const sx = ax, sy = ay;
    let ex = tx, ey = ty; const dx = ex - sx, dy = ey - sy, len = Math.hypot(dx, dy) || 1;
    if (len > 30) {
      ex -= dx / len * 6; ey -= dy / len * 6;
      const mx = (sx + ex) / 2 - dy * .25, my = (sy + ey) / 2 + dx * .25;
      ov.querySelector('.gd-arrow').innerHTML = `<defs><marker id="gdhead" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--gd-c)"/></marker></defs>
        <path class="gd-path" d="M${sx},${sy} Q${mx},${my} ${ex},${ey}" marker-end="url(#gdhead)"/>`;
    }
  }
}
window.addEventListener('resize', () => { if (GD) guideDraw(); });
document.addEventListener('keydown', e => {
  if (!GD) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); guideEnd(false); }
  else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); guideGo(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); guideGo(-1); }
}, true);
