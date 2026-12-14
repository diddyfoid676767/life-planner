// 2.150: the real 3D models for shop looks, and how each one sits on the character.
// Read by fit.js (in the app's page) to place and bake each model; the result is packed into web/hero/items.glb.
// src: file in the source folder (see README in this folder); node: a named part of it (else the whole file);
// cut: material names cut from a Quaternius Modular Men/Women head (fitted like the hair pieces);
// bone: Head, spine_03 (chest/back), hand_r, hand_l; w: width (rig units) along `by`; at: where its anchor goes
// (rig axes at the bone); rot: turn before fitting; col: recolour materials {name: '#hex'}; noHair: hide the hair under it.
window.ITEMS = [
  // ---------- headwear ----------
  { id: 'hat_crown', src: 'men_King.glb', cut: ['Gold'] },
  { id: 'hat_cowboy', src: 'men_Farmer.glb', cut: ['Beige', 'Red'], col: { Beige: '#8b5a2b', Red: '#3b2414' }, noHair: 1 },
  { id: 'hat_straw', src: 'men_Farmer.glb', cut: ['Beige', 'Red'], noHair: 1 },
  { id: 'hat_hard', src: 'men_Worker.glb', cut: ['Worker_Yellow'], noHair: 1 },
  { id: 'hat_wizard', src: 'women_Witch.glb', cut: ['Purple', 'Gold'], pad: .76, lift: .07, col: { Purple: '#5f3dc4' }, noHair: 1 },
  { id: 'hat_knight', src: 'Helmet1.glb', bone: 'Head', w: .29, at: [0, .0, .005], noHair: 1 },
  { id: 'hat_visor', src: 'Helmet2.glb', bone: 'Head', w: .29, at: [0, .0, .005], noHair: 1 },
  { id: 'hat_greathelm', src: 'Helmet3.glb', bone: 'Head', w: .3, at: [0, -.02, .005], noHair: 1 },
  { id: 'hat_squire', src: 'Knight.glb', node: 'Knight_Helmet', bone: 'Head', w: .31, at: [0, -.01, .01], noHair: 1 },
  { id: 'hat_mage', src: 'Mage.glb', node: 'Mage_Hat', bone: 'Head', w: .38, at: [0, .15, -.01], rot: [0, -Math.PI / 2, 0], noHair: 1 },
  { id: 'hat_pelt', src: 'Barbarian.glb', node: 'Barbarian_Hat', bone: 'Head', w: .31, at: [0, .02, -.01], noHair: 1 },
  { id: 'hat_jewel', src: 'Crown2.glb', bone: 'Head', w: .2, at: [0, .205, -.005], rot: [0, 0, 0] },
  // ---------- extras: on your back (spine_03), on your chest, in a hand ----------
  { id: 'x_backpack', src: 'Backpack.glb', bone: 'spine_03', w: .3, at: [0, -.13, -.15], rot: [0, Math.PI, 0], anchor: 'mid' },
  { id: 'x_shield', src: 'Knight.glb', node: 'Round_Shield', bone: 'spine_03', w: .42, at: [0, -.12, -.17], rot: [0, Math.PI, 0], anchor: 'mid' },
  { id: 'x_spikeshield', src: 'Knight.glb', node: 'Spike_Shield', bone: 'spine_03', w: .42, at: [0, -.12, -.17], rot: [0, Math.PI, 0], anchor: 'mid' },
  { id: 'x_sword', src: 'Knight.glb', node: '2H_Sword', bone: 'spine_03', w: .95, by: 'y', at: [0, -.08, -.18], rot: [0, 0, Math.PI - .6], anchor: 'mid' },
  { id: 'x_goldsword', src: 'Sword_big_Golden.glb', bone: 'spine_03', w: .95, by: 'y', at: [0, -.08, -.18], rot: [0, 0, Math.PI - .6], anchor: 'mid' },
  { id: 'x_axe', src: 'Axe_Double.glb', bone: 'spine_03', w: .85, by: 'y', at: [0, -.08, -.18], rot: [0, 0, .6], anchor: 'mid' },
  { id: 'x_quiver', src: 'quiver.glb', bone: 'spine_03', w: .6, by: 'y', at: [.05, -.1, -.17], rot: [0, 0, -.35], anchor: 'mid' },
  { id: 'x_staff', src: 'Mage.glb', node: '2H_Staff', bone: 'hand_l', w: 1.3, by: 'y', at: [0, .15, .03], anchor: 'mid' },
  { id: 'x_spellbook', src: 'spellbook.glb', bone: 'hand_r', w: .22, at: [0, -.02, .06], anchor: 'mid' },
  { id: 'x_books', stack: ['Book1_Closed.glb', 'Book2_Closed.glb', 'Book4_Closed.glb'], each: [0, 0, Math.PI / 2], bone: 'hand_r', w: .22, at: [0, -.02, .07], anchor: 'mid' },
  { id: 'x_trophy', src: 'Chalice.glb', bone: 'hand_l', w: .2, by: 'y', at: [0, .02, .06] },
  { id: 'x_medal', src: 'Coin_Star.glb', bone: 'spine_03', w: .12, at: [0, -.02, .16], rot: [0, 0, 0], anchor: 'mid' },
  { id: 'x_pauldrons', src: 'ShoulderPads.glb', bone: 'spine_03', w: .64, at: [0, .06, 0], anchor: 'mid' },
];
if (window.TUNE_ROT) for (const id of window.TUNE_ROT) { const b = ITEMS.find(x => x.id === id); for (const [k, r] of [['0', 0], ['p', Math.PI / 2], ['pi', Math.PI]]) ITEMS.push({ ...b, id: id + '_' + k, rot: [0, r, 0] }); }
