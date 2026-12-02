/**
 * ================================================================
 * HAUNTED SHORES — Victorian Horror Open World (London, 1901)
 * js/missions.js — 100-Story-Mission and Optional Contract System
 * ================================================================
 */

(function () {
    'use strict';

    // ── 100-STORY-MISSION DATABASE + OPTIONAL CONTRACTS ──────────────
    const MISSIONS_DATA = [
        // ============================================================
        // ACT I: THE CITY (Missions 1 - 25)
        // Victorian Street Crime, Smugglers, Constabulary & Heists
        // ============================================================
        {
            id: 1,
            name: "A Copper's Welcome",
            act: 'I',
            actName: 'The City',
            description: 'You stepped off the cutter into Grimshore, and the Metropolitan Constabulary is already on your heels.',
            objective: 'Evade the constables and reach the hidden cellar in Whitechapel Alley.',
            reward: { money: 100, xp: 50, items: ['lockpick'] },
            triggerZone: { x: 0, z: 600, radius: 30 },
            targetZone: { x: 80, z: 650, radius: 10 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 2,
            name: 'Black Market Bargain',
            act: 'I',
            actName: 'The City',
            description: 'A gentleman without a firearm in Grimshore is a dead man by twilight. Find the arms smuggler.',
            objective: 'Meet "One-Eyed" Jack beneath the loading crane at Grimshore Docks.',
            reward: { money: 150, xp: 60, items: [], weapons: ['pistol'], ammo: { pistol: 24 } },
            triggerZone: { x: 80, z: 650, radius: 20 },
            targetZone: { x: -260, z: 720, radius: 12 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'One-Eyed Jack', itemsNeeded: [], collectibles: []
        },
        {
            id: 3,
            name: 'The Debt Collector',
            act: 'I',
            actName: 'The City',
            description: 'Three dock merchants owe heavy arrears to the Cobblestone Syndicate. Collect what is due.',
            objective: 'Visit the debtors around the eastern wharf and extract £500 in dues.',
            reward: { money: 300, xp: 80, items: [] },
            triggerZone: { x: -260, z: 720, radius: 20 },
            targetZone: { x: -180, z: 680, radius: 14 },
            type: 'combat',
            npcToKill: 3, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 4,
            name: 'Pub Brawl',
            act: 'I',
            actName: 'The City',
            description: 'The dockers at The Grimshore Arms have insulted your lineage and your bowler hat. Teach them manners.',
            objective: 'Knock out 4 unruly brawlers inside The Grimshore Arms tavern.',
            reward: { money: 200, xp: 90, items: ['brass_knuckles'] },
            triggerZone: { x: -180, z: 680, radius: 25 },
            targetZone: { x: -40, z: 620, radius: 10 },
            type: 'combat',
            npcToKill: 4, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 5,
            name: 'The Great Train Robbery',
            act: 'I',
            actName: 'The City',
            description: 'The midnight bullion train from London Bridge carries royal treasury bonds into Grimshore Station.',
            objective: 'Raid the armored mail coach at the railway platform before the whistle blows.',
            reward: { money: 800, xp: 150, items: ['silver_pocket_watch'] },
            triggerZone: { x: -40, z: 620, radius: 25 },
            targetZone: { x: 300, z: 500, radius: 15 },
            type: 'combat',
            npcToKill: 5, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 6,
            name: "Smuggler's Run",
            act: 'I',
            actName: 'The City',
            description: 'Contraband tobacco and French absinthe must reach the Limehouse speakeasy undetected.',
            objective: 'Drive a cargo carriage through foggy back-alleys to the warehouse.',
            reward: { money: 250, xp: 75, items: [] },
            triggerZone: { x: 300, z: 500, radius: 20 },
            targetZone: { x: -150, z: 640, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 7,
            name: 'The Corrupt Constable',
            act: 'I',
            actName: 'The City',
            description: 'Inspector Blackwood turns a blind eye to syndicate business—for a modest cut of the ledger.',
            objective: 'Deliver the marked sovereign pouch to Blackwood behind the precinct.',
            reward: { money: 200, xp: 70, items: ['police_whistle'] },
            triggerZone: { x: -150, z: 640, radius: 20 },
            targetZone: { x: -160, z: 520, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'Inspector Blackwood', itemsNeeded: [], collectibles: []
        },
        {
            id: 8,
            name: 'Opium & Shadows',
            act: 'I',
            actName: 'The City',
            description: 'A rival gang has stolen the syndicate ledger. It lies in the haze of the Limehouse Den.',
            objective: 'Sneak into the subterranean parlor and reclaim the leatherbound ledger.',
            reward: { money: 350, xp: 100, items: ['laudanum_vial'] },
            triggerZone: { x: -160, z: 520, radius: 20 },
            targetZone: { x: 220, z: 680, radius: 12 },
            type: 'stealth',
            npcToKill: 0, npcToTalk: null, itemsNeeded: ['syndicate_ledger'], collectibles: []
        },
        {
            id: 9,
            name: 'Safehouse Setup',
            act: 'I',
            actName: 'The City',
            description: 'You need a fortified hideout with bolted iron doors to stash loot and recuperate.',
            objective: 'Clear out squatters and secure the abandoned brick townhouse in Shoreditch.',
            reward: { money: 250, xp: 85, items: ['safehouse_key'] },
            triggerZone: { x: 220, z: 680, radius: 25 },
            targetZone: { x: 140, z: 610, radius: 10 },
            type: 'combat',
            npcToKill: 3, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 10,
            name: 'The Pawnshop Heist',
            act: 'I',
            actName: 'The City',
            description: 'Mortimer’s Pawnshop holds diamond rings and pawned gold from London aristocrats.',
            objective: 'Crack the iron vault safe before the city night patrol passes.',
            reward: { money: 400, xp: 110, items: ['ruby_ring'] },
            triggerZone: { x: 140, z: 610, radius: 20 },
            targetZone: { x: 20, z: 570, radius: 10 },
            type: 'stealth',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 11,
            name: 'Horse Carriage Theft',
            act: 'I',
            actName: 'The City',
            description: 'Lord Harrington’s custom black Brougham carriage is fast and reinforced with steel plating.',
            objective: 'Steal the carriage from Harrington Square and deliver it to the chop shop.',
            reward: { money: 300, xp: 95, items: [] },
            triggerZone: { x: 20, z: 570, radius: 20 },
            targetZone: { x: -80, z: 690, radius: 14 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 12,
            name: 'Silent Assassination',
            act: 'I',
            actName: 'The City',
            description: 'An informant is preparing to swear an oath before the Magistrate at dawn. Silence him.',
            objective: 'Eliminate the snitch on the foggy Thames pier without alerting police.',
            reward: { money: 450, xp: 120, items: ['stiletto_knife'] },
            triggerZone: { x: -80, z: 690, radius: 20 },
            targetZone: { x: -310, z: 740, radius: 10 },
            type: 'stealth',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 13,
            name: 'Blood in the Alley',
            act: 'I',
            actName: 'The City',
            description: 'The River Rats gang has cornered your associates in a blind alleyway.',
            objective: 'Defeat 6 River Rat thugs and rescue your battered crew members.',
            reward: { money: 350, xp: 110, items: [] },
            triggerZone: { x: -310, z: 740, radius: 20 },
            targetZone: { x: 90, z: 670, radius: 12 },
            type: 'combat',
            npcToKill: 6, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 14,
            name: 'The Counterfeit Press',
            act: 'I',
            actName: 'The City',
            description: 'Forged five-pound banknotes are ruining the local black market economy.',
            objective: 'Raid the print shop basement on Fleet Street and smash the lithograph plates.',
            reward: { money: 500, xp: 130, items: [] },
            triggerZone: { x: 90, z: 670, radius: 20 },
            targetZone: { x: -30, z: 540, radius: 10 },
            type: 'combat',
            npcToKill: 4, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 15,
            name: 'Prisoner Transport',
            act: 'I',
            actName: 'The City',
            description: 'Mad Jack, the syndicate’s master lockpicker, is inside a horse-drawn Black Maria paddy wagon.',
            objective: 'Ambush the police transport at the crossroads and break Jack free.',
            reward: { money: 600, xp: 140, items: ['skeleton_key'] },
            triggerZone: { x: -30, z: 540, radius: 20 },
            targetZone: { x: 50, z: 510, radius: 15 },
            type: 'combat',
            npcToKill: 5, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 16,
            name: 'The Bank Vault Blueprint',
            act: 'I',
            actName: 'The City',
            description: 'The Bank of Grimshore holds millions in sovereign coin. The plans are in Town Hall archives.',
            objective: 'Infiltrate the records office and photograph the subterranean vault blueprints.',
            reward: { money: 400, xp: 115, items: ['bank_blueprints'] },
            triggerZone: { x: 50, z: 510, radius: 20 },
            targetZone: { x: -120, z: 580, radius: 12 },
            type: 'stealth',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 17,
            name: "St. Jude's Desecration",
            act: 'I',
            actName: 'The City',
            description: 'Graves have been dug up overnight at St. Jude’s cemetery. Whispers speak of ghouls or grave robbers.',
            objective: 'Inspect 3 disturbed graves in St. Jude’s and recover stolen heirlooms.',
            reward: { money: 350, xp: 105, items: ['silver_cross'] },
            triggerZone: { x: -120, z: 580, radius: 20 },
            targetZone: { x: 180, z: 560, radius: 14 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 18,
            name: 'Night Watch Vigil',
            act: 'I',
            actName: 'The City',
            description: 'A shipment of nitroglycerin sits at the coal yard. Hostile arsonists plan to ignite it.',
            objective: 'Survive the night watch and eliminate all prowlers attempting to set charges.',
            reward: { money: 300, xp: 100, items: ['dynamite_stick'] },
            triggerZone: { x: 180, z: 560, radius: 20 },
            targetZone: { x: 260, z: 620, radius: 15 },
            type: 'combat',
            npcToKill: 5, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 19,
            name: 'The Warehouse Raid',
            act: 'I',
            actName: 'The City',
            description: 'A major cache of Winchester rifles and ammo has arrived at Pier 4.',
            objective: 'Raid warehouse 9 and secure the weapons cache before the militia arrives.',
            reward: { money: 550, xp: 140, items: ['shotgun', 'shotgun_shells'] },
            triggerZone: { x: 260, z: 620, radius: 20 },
            targetZone: { x: -220, z: 760, radius: 14 },
            type: 'combat',
            npcToKill: 6, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 20,
            name: "Gentleman's Club Heist",
            act: 'I',
            actName: 'The City',
            description: 'The high-society Carlton Club holds an occult ruby said to bring cursed fortune to its owner.',
            objective: 'Slip through the scullery kitchen, bypass the guards, and take the Blood Diamond.',
            reward: { money: 700, xp: 160, items: ['blood_ruby'] },
            triggerZone: { x: -220, z: 760, radius: 20 },
            targetZone: { x: -70, z: 490, radius: 12 },
            type: 'stealth',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 21,
            name: 'A Scotland Yard Trap',
            act: 'I',
            actName: 'The City',
            description: 'Detectives have cordoned off the entire Haymarket district. A massive dragnet is closing.',
            objective: 'Sprint through rooftops and alleys to escape the police perimeter.',
            reward: { money: 500, xp: 130, items: [] },
            triggerZone: { x: -70, z: 490, radius: 20 },
            targetZone: { x: 70, z: 590, radius: 15 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 22,
            name: "The Blacksmith's Secret",
            act: 'I',
            actName: 'The City',
            description: 'The city blacksmith speaks of celestial meteoric iron necessary to forge supernatural arms.',
            objective: 'Retrieve fallen star ore from the old canal basin and bring it to Vulcan Smithy.',
            reward: { money: 450, xp: 125, items: ['meteoric_iron'] },
            triggerZone: { x: 70, z: 590, radius: 20 },
            targetZone: { x: 60, z: 590, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'Vulcan Blacksmith', itemsNeeded: ['meteor_ore'], collectibles: []
        },
        {
            id: 23,
            name: 'Thames River Escape',
            act: 'I',
            actName: 'The City',
            description: 'Police motor cutters have blocked the road bridges. The only path is across the dark river.',
            objective: 'Pilot a steam launch past armed searchlights to the southern salt marshes.',
            reward: { money: 600, xp: 150, items: [] },
            triggerZone: { x: 60, z: 590, radius: 20 },
            targetZone: { x: -320, z: 660, radius: 18 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 24,
            name: 'Syndicate Showdown',
            act: 'I',
            actName: 'The City',
            description: 'Boss Higgins has called all gang capos for a final bloody reckoning at the Iron Foundry.',
            objective: 'Defeat Boss Higgins and his 8 heavily armed bodyguards.',
            reward: { money: 800, xp: 200, items: ['heavy_revolver'] },
            triggerZone: { x: -320, z: 660, radius: 25 },
            targetZone: { x: -100, z: 560, radius: 14 },
            type: 'combat',
            npcToKill: 9, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 25,
            name: 'The Road to the Mist',
            act: 'I',
            actName: 'The City',
            description: 'With the city underworld conquered, unnatural screams echo from the northern jungle.',
            objective: 'Procure travel provisions and cross the boundary checkpoint into the untamed jungle.',
            reward: { money: 1000, xp: 250, items: ['machete', 'lantern'] },
            triggerZone: { x: -100, z: 560, radius: 25 },
            targetZone: { x: 0, z: 300, radius: 16 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },

        // ============================================================
        // ACT II: THE JUNGLE (Missions 26 - 50)
        // Untamed Wilderness, Werewolves, Banshees & Ancient Ruins
        // ============================================================
        {
            id: 26,
            name: 'Into the Green',
            act: 'II',
            actName: 'The Jungle',
            description: 'The cobblestones give way to dense tangled jungle vines and impenetrable supernatural mist.',
            objective: 'Push through the dense forest and locate the ancient Celtic stone marker.',
            reward: { money: 300, xp: 100, items: [] },
            triggerZone: { x: 0, z: 300, radius: 30 },
            targetZone: { x: 60, z: -140, radius: 14 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 27,
            name: 'Missing Persons',
            act: 'II',
            actName: 'The Jungle',
            description: 'Five surveyors sent by the Crown vanished three nights ago. Blood marks stain the ferns.',
            objective: 'Find 5 discarded belongings of the missing survey team across the ravine.',
            reward: { money: 400, xp: 120, items: [] },
            triggerZone: { x: 60, z: -140, radius: 20 },
            targetZone: { x: -80, z: -80, radius: 18 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: ['journal', 'compass', 'hat', 'boot', 'canteen']
        },
        {
            id: 28,
            name: 'The Beast Stirs',
            act: 'II',
            actName: 'The Jungle',
            description: 'A terrifying bestial howl shatters the night. Yellow eyes glare from the twisted branches.',
            objective: 'Survive an ambush by a cursed Werewolf and drive it into the shadows.',
            reward: { money: 500, xp: 160, items: ['silver_bullet'] },
            triggerZone: { x: -80, z: -80, radius: 20 },
            targetZone: { x: 0, z: -180, radius: 15 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 29,
            name: "The Botanist's Journal",
            act: 'II',
            actName: 'The Jungle',
            description: 'Dr. Sterling studied rare flora here before he fled screaming. His field research remains.',
            objective: 'Recover Dr. Sterling’s leather research notes from his shredded tent.',
            reward: { money: 350, xp: 110, items: ['botanical_notes'] },
            triggerZone: { x: 0, z: -180, radius: 20 },
            targetZone: { x: -150, z: -220, radius: 12 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 30,
            name: 'Blood Moon Howl',
            act: 'II',
            actName: 'The Jungle',
            description: 'The moon turns crimson red. Multiple werewolves are gathering at the limestone gorge.',
            objective: 'Track the werewolf pack to their feeding gorge and eliminate 2 beasts.',
            reward: { money: 450, xp: 140, items: ['werewolf_pelt'] },
            triggerZone: { x: -150, z: -220, radius: 20 },
            targetZone: { x: 140, z: -260, radius: 16 },
            type: 'combat',
            npcToKill: 2, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 31,
            name: 'Wailing Waters',
            act: 'II',
            actName: 'The Jungle',
            description: 'Heart-wrenching sobs echo across the stagnant waters of Willow Swamp. A banshee wanders.',
            objective: 'Navigate the swamp without drowning and investigate the source of the screams.',
            reward: { money: 400, xp: 130, items: [] },
            triggerZone: { x: 140, z: -260, radius: 20 },
            targetZone: { x: -90, z: -300, radius: 14 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 32,
            name: 'The Witch of the Grove',
            act: 'II',
            actName: 'The Jungle',
            description: 'An old hermit witch lives secluded in the banyan roots, brewing banishment balms.',
            objective: 'Locate Mother Margaret’s cabin and trade silver for a healing elixir.',
            reward: { money: 500, xp: 140, items: ['healing_elixir'] },
            triggerZone: { x: -90, z: -300, radius: 20 },
            targetZone: { x: -180, z: -150, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'Mother Margaret', itemsNeeded: [], collectibles: []
        },
        {
            id: 33,
            name: 'Silver Ingot Cache',
            act: 'II',
            actName: 'The Jungle',
            description: 'Centuries ago, a Spanish galleon crashed on the reef and sailors buried silver near the falls.',
            objective: 'Dig up the rusted iron chest buried under the waterfall ledge.',
            reward: { money: 600, xp: 150, items: ['silver_ingot'] },
            triggerZone: { x: -180, z: -150, radius: 20 },
            targetZone: { x: 110, z: -190, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 34,
            name: "The Banshee's Shroud",
            act: 'II',
            actName: 'The Jungle',
            description: 'To forge protections against psychic despair, you require spectral weave from a banshee shroud.',
            objective: 'Confront the wailing Banshee and sever a fragment of her floating spectral shroud.',
            reward: { money: 550, xp: 170, items: ['spectral_cloth'] },
            triggerZone: { x: 110, z: -190, radius: 20 },
            targetZone: { x: -100, z: -260, radius: 14 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 35,
            name: 'Overgrown Monoliths',
            act: 'II',
            actName: 'The Jungle',
            description: 'Druidic standing stones hold warding runes that keep the deeper monstrosities asleep.',
            objective: 'Inspect and clean the moss from 4 ancient monoliths around the stone circle.',
            reward: { money: 450, xp: 135, items: [] },
            triggerZone: { x: -100, z: -260, radius: 20 },
            targetZone: { x: 20, z: -180, radius: 15 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 36,
            name: "The Trapper's Last Stand",
            act: 'II',
            actName: 'The Jungle',
            description: 'A professional big-game hunter died defending his cabin from beasts. His rifle remains.',
            objective: 'Recover the heavy hunting rifle and ammo from the bloodied cabin rafters.',
            reward: { money: 400, xp: 125, items: ['hunting_rifle', 'rifle_ammo'] },
            triggerZone: { x: 20, z: -180, radius: 20 },
            targetZone: { x: 160, z: -110, radius: 10 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 37,
            name: 'Lethal Spores',
            act: 'II',
            actName: 'The Jungle',
            description: 'Luminescent purple nightshade fungi grow on rotting bark, useful for paralyzing venoms.',
            objective: 'Harvest 6 glowing fungal caps while keeping your gas mask secure.',
            reward: { money: 350, xp: 120, items: ['nightshade_toxin'] },
            triggerZone: { x: 160, z: -110, radius: 20 },
            targetZone: { x: -60, z: -230, radius: 15 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 38,
            name: 'Ambush in the Canopy',
            act: 'II',
            actName: 'The Jungle',
            description: 'Lethal feral creatures stalk the high tree branches and leap upon unwary travelers.',
            objective: 'Repel a sudden aerial assault of 4 arboreal jungle stalkers.',
            reward: { money: 500, xp: 150, items: [] },
            triggerZone: { x: -60, z: -230, radius: 20 },
            targetZone: { x: 40, z: -270, radius: 14 },
            type: 'combat',
            npcToKill: 4, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 39,
            name: 'The Lost Expedition',
            act: 'II',
            actName: 'The Jungle',
            description: 'Captain Graves led 30 redcoats into the interior in 1888. None returned. Find their encampment.',
            objective: 'Discover the overgrown palisade fort and the Captain’s gold pocket dispatch.',
            reward: { money: 600, xp: 160, items: ['military_dispatch'] },
            triggerZone: { x: 40, z: -270, radius: 20 },
            targetZone: { x: -210, z: -280, radius: 14 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 40,
            name: 'Feral Pack Hunt',
            act: 'II',
            actName: 'The Jungle',
            description: 'Three rogue werewolves have crossed the southern creek, endangering the city borders.',
            objective: 'Hunt down and execute all 3 werewolves using silver munitions.',
            reward: { money: 650, xp: 180, items: ['silver_bullets'] },
            triggerZone: { x: -210, z: -280, radius: 20 },
            targetZone: { x: 80, z: -100, radius: 16 },
            type: 'combat',
            npcToKill: 3, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 41,
            name: 'Ruins of Eldritch',
            act: 'II',
            actName: 'The Jungle',
            description: 'Sunken stone tombs beneath the tangled roots pulse with a sickening violet light.',
            objective: 'Clear the ancient entrance passage of crawling tomb horrors.',
            reward: { money: 700, xp: 190, items: ['eldritch_fragment'] },
            triggerZone: { x: 80, z: -100, radius: 20 },
            targetZone: { x: -30, z: -320, radius: 14 },
            type: 'combat',
            npcToKill: 5, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 42,
            name: 'The Cursed Totem',
            act: 'II',
            actName: 'The Jungle',
            description: 'A towering wooden idol bound with animal skulls continually emits corrupting mist.',
            objective: 'Plant dynamite at the base of the unholy totem and detonate it.',
            reward: { money: 550, xp: 160, items: [] },
            triggerZone: { x: -30, z: -320, radius: 20 },
            targetZone: { x: 170, z: -300, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 43,
            name: 'Night of the Bloodstalkers',
            act: 'II',
            actName: 'The Jungle',
            description: 'Midnight falls, and the jungle predators coordinate their hunt against you.',
            objective: 'Hold your ground at the ruined stone altar for 3 minutes against waves of beasts.',
            reward: { money: 750, xp: 200, items: [] },
            triggerZone: { x: 170, z: -300, radius: 20 },
            targetZone: { x: 10, z: -240, radius: 16 },
            type: 'combat',
            npcToKill: 6, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 44,
            name: 'Echoes of the Screaming Girl',
            act: 'II',
            actName: 'The Jungle',
            description: 'A young girl drowned in the black bog a century ago. Her wailing drives all men mad.',
            objective: 'Consecrate her submerged locket in holy spring water to grant her peace.',
            reward: { money: 600, xp: 170, items: ['blessed_amulet'] },
            triggerZone: { x: 10, z: -240, radius: 20 },
            targetZone: { x: -140, z: -340, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 45,
            name: "The Alchemist's Crucible",
            act: 'II',
            actName: 'The Jungle',
            description: 'Mother Margaret requires rare ingredients to distill pure wolfsbane oil for your weapons.',
            objective: 'Collect wild wolfsbane roots and brew the distillation over the forest crucible.',
            reward: { money: 500, xp: 150, items: ['wolfsbane_oil'] },
            triggerZone: { x: -140, z: -340, radius: 20 },
            targetZone: { x: -180, z: -150, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'Mother Margaret', itemsNeeded: ['wolfsbane_root'], collectibles: []
        },
        {
            id: 46,
            name: 'The Airfield Wreck',
            act: 'II',
            actName: 'The Jungle',
            description: 'To the far west lies the crashed remains of an experimental 1890s monoplane.',
            objective: 'Explore the rusted runway and recover flare charges from the aircraft locker.',
            reward: { money: 700, xp: 180, items: ['flare_charges'] },
            triggerZone: { x: -180, z: -150, radius: 20 },
            targetZone: { x: -700, z: -600, radius: 25 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 47,
            name: 'Beast Alpha Takedown',
            act: 'II',
            actName: 'The Jungle',
            description: 'The ancient Dire Werewolf Alpha—twice the size of normal beasts—rules the northern ridge.',
            objective: 'Confront and defeat the towering Dire Werewolf Alpha.',
            reward: { money: 850, xp: 240, items: ['alpha_fangs', 'silver_bullets'] },
            triggerZone: { x: -700, z: -600, radius: 30 },
            targetZone: { x: 60, z: -320, radius: 15 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 48,
            name: 'Map of the Forgotten Path',
            act: 'II',
            actName: 'The Jungle',
            description: 'The brambles guarding the Haunted Mansion are impassable without the secret stone pathway.',
            objective: 'Assemble 3 torn parchment fragments buried inside hollow oak trunks.',
            reward: { money: 600, xp: 160, items: ['mansion_path_map'] },
            triggerZone: { x: 60, z: -320, radius: 20 },
            targetZone: { x: -40, z: -280, radius: 16 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 49,
            name: 'The Fog Thickens',
            act: 'II',
            actName: 'The Jungle',
            description: 'A terrifying freezing fog rolls in from the Mansion grounds, dropping temperatures below zero.',
            objective: 'Escort the wounded guide to the edge of the perimeter fence.',
            reward: { money: 800, xp: 210, items: [] },
            triggerZone: { x: -40, z: -280, radius: 20 },
            targetZone: { x: 0, z: -340, radius: 14 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 50,
            name: 'Breaching the Iron Gates',
            act: 'II',
            actName: 'The Jungle',
            description: 'The colossal rusted iron gates of the Haunted Mansion estate loom ahead in the dark.',
            objective: 'Shatter the cursed padlock chains and step onto the Haunted Mansion grounds.',
            reward: { money: 1000, xp: 300, items: ['gate_crest'] },
            triggerZone: { x: 0, z: -340, radius: 25 },
            targetZone: { x: 0, z: -360, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },

        // ============================================================
        // ACT III: THE AWAKENING (Missions 51 - 75)
        // Mansion Grounds, Vampires, Demons & Holy Consecrations
        // ============================================================
        {
            id: 51,
            name: 'First Contact',
            act: 'III',
            actName: 'The Awakening',
            description: 'You have entered the cursed estate. Translucent specters float silently among dead willows.',
            objective: 'Reach the central carriage turnaround while avoiding spectral gaze.',
            reward: { money: 600, xp: 180, items: [] },
            triggerZone: { x: 0, z: -360, radius: 25 },
            targetZone: { x: 0, z: -390, radius: 14 },
            type: 'stealth',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 52,
            name: 'Gather the Holy Water',
            act: 'III',
            actName: 'The Awakening',
            description: 'Normal bullets pass through specters like mist. Holy water burns them to cinders.',
            objective: 'Find 3 consecrated vials inside the abandoned chapel on the western estate grounds.',
            reward: { money: 400, xp: 150, items: ['holy_water', 'holy_water', 'holy_water'] },
            triggerZone: { x: 0, z: -390, radius: 20 },
            targetZone: { x: -80, z: -400, radius: 12 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 53,
            name: "The Vampire's Lair",
            act: 'III',
            actName: 'The Awakening',
            description: 'A London vampire lord has set his coven in the eastern mausoleum. He hunts at night.',
            objective: 'Infiltrate the east crypt and illuminate the vampire with flare gun fire.',
            reward: { money: 700, xp: 220, items: ['flare_gun', 'flare_ammo'] },
            triggerZone: { x: -80, z: -400, radius: 20 },
            targetZone: { x: 110, z: -390, radius: 12 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 54,
            name: 'Tomb of the Blackwoods',
            act: 'III',
            actName: 'The Awakening',
            description: 'The founders of Grimshore were buried with consecrated rosaries of pure gold.',
            objective: 'Enter the Blackwood family crypt and retrieve the golden blessed rosary.',
            reward: { money: 500, xp: 170, items: ['golden_rosary'] },
            triggerZone: { x: 110, z: -390, radius: 20 },
            targetZone: { x: -60, z: -430, radius: 10 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 55,
            name: 'Candlelit Vigil',
            act: 'III',
            actName: 'The Awakening',
            description: 'To suppress spectral manifestation, blessed beeswax candles must burn at the cemetery borders.',
            objective: 'Light 4 floating ritual candles around the perimeter of the mansion graveyard.',
            reward: { money: 450, xp: 160, items: [] },
            triggerZone: { x: -60, z: -430, radius: 20 },
            targetZone: { x: -70, z: -380, radius: 16 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 56,
            name: 'The Blood Fountain',
            act: 'III',
            actName: 'The Awakening',
            description: 'The marble courtyard fountain flows with dark viscous blood instead of water.',
            objective: 'Pour 3 vials of holy water into the fountain basin to cleanse the corruption.',
            reward: { money: 650, xp: 200, items: [] },
            triggerZone: { x: -70, z: -380, radius: 20 },
            targetZone: { x: 0, z: -410, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: null, itemsNeeded: ['holy_water'], collectibles: []
        },
        {
            id: 57,
            name: 'Specter in the Rose Garden',
            act: 'III',
            actName: 'The Awakening',
            description: 'The ghost of Lady Eleanor wails amidst dead black roses, draining sanity from all nearby.',
            objective: 'Vanquish the Victorian Specter using consecrated holy water.',
            reward: { money: 600, xp: 190, items: ['spectral_essence'] },
            triggerZone: { x: 0, z: -410, radius: 20 },
            targetZone: { x: 60, z: -430, radius: 12 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 58,
            name: "The Demon's Herald",
            act: 'III',
            actName: 'The Awakening',
            description: 'A horned Abyssal Demon has materialized before the grand mansion portico, hurling fire.',
            objective: 'Defeat the Abyssal Demon using holy water and silver bullets in combination.',
            reward: { money: 750, xp: 230, items: ['demon_horn'] },
            triggerZone: { x: 60, z: -430, radius: 20 },
            targetZone: { x: 0, z: -425, radius: 14 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 59,
            name: 'Crypt of Shadows',
            act: 'III',
            actName: 'The Awakening',
            description: 'A network of subterranean catacombs runs beneath the estate. Whispers call your name.',
            objective: 'Descend into the dark crypt and retrieve the Iron Key to the mansion conservatory.',
            reward: { money: 700, xp: 210, items: ['conservatory_key'] },
            triggerZone: { x: 0, z: -425, radius: 20 },
            targetZone: { x: -40, z: -450, radius: 10 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 60,
            name: 'The Flare Gun Trial',
            act: 'III',
            actName: 'The Awakening',
            description: 'Three swift vampires prowl the rooftops and tree lines. Daylight flares are their only bane.',
            objective: 'Eliminate 3 stalking vampires using well-placed magnesium flare shots.',
            reward: { money: 650, xp: 200, items: ['flare_ammo'] },
            triggerZone: { x: -40, z: -450, radius: 20 },
            targetZone: { x: 40, z: -410, radius: 16 },
            type: 'combat',
            npcToKill: 3, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 61,
            name: 'Cursed Reliquary',
            act: 'III',
            actName: 'The Awakening',
            description: 'An ancient chalice filled with dark blood sits atop an obsidian altar, radiating madness.',
            objective: 'Smash the unholy chalice before your sanity drops to zero.',
            reward: { money: 800, xp: 240, items: [] },
            triggerZone: { x: 40, z: -410, radius: 20 },
            targetZone: { x: -90, z: -440, radius: 10 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 62,
            name: "Sanity's Edge",
            act: 'III',
            actName: 'The Awakening',
            description: 'The halls of the ruined conservatory induce severe hallucinations of shadows and screaming faces.',
            objective: 'Survive in the high-madness zone for 2 minutes while maintaining composure.',
            reward: { money: 600, xp: 190, items: ['laudanum', 'laudanum'] },
            triggerZone: { x: -90, z: -440, radius: 20 },
            targetZone: { x: 90, z: -450, radius: 14 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 63,
            name: 'The Gargoyle Sentinels',
            act: 'III',
            actName: 'The Awakening',
            description: 'Two demonic stone gargoyles perched on the roof corners come to life at the stroke of midnight.',
            objective: 'Destroy both animate demonic gargoyles using heavy rifle rounds.',
            reward: { money: 700, xp: 220, items: [] },
            triggerZone: { x: 90, z: -450, radius: 20 },
            targetZone: { x: 0, z: -440, radius: 12 },
            type: 'combat',
            npcToKill: 2, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 64,
            name: 'Blood Pact Broken',
            act: 'III',
            actName: 'The Awakening',
            description: 'A cult of Victorian occultists has signed their souls away to the demon lords.',
            objective: 'Interrupt the blood sacrifice in the lower cellars and eliminate 4 cultists.',
            reward: { money: 850, xp: 250, items: ['cultist_dagger'] },
            triggerZone: { x: 0, z: -440, radius: 20 },
            targetZone: { x: -30, z: -470, radius: 12 },
            type: 'combat',
            npcToKill: 4, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 65,
            name: 'The Seance Room',
            act: 'III',
            actName: 'The Awakening',
            description: 'In the abandoned parlor, a spirit medium table is carved with the alphabet.',
            objective: 'Contact the benevolent spirit of Lord Archibald to discover the Overlord’s vulnerability.',
            reward: { money: 600, xp: 200, items: ['archibald_parchment'] },
            triggerZone: { x: -30, z: -470, radius: 20 },
            targetZone: { x: 30, z: -460, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'Spirit of Archibald', itemsNeeded: [], collectibles: []
        },
        {
            id: 66,
            name: 'Consecrated Silver',
            act: 'III',
            actName: 'The Awakening',
            description: 'We need massive stockpiles of consecrated silver munitions to prepare for the final war.',
            objective: 'Collect silver candelabras and melt them in the courtyard furnace.',
            reward: { money: 700, xp: 210, items: ['silver_bullets', 'silver_bullets'] },
            triggerZone: { x: 30, z: -460, radius: 20 },
            targetZone: { x: -20, z: -400, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 67,
            name: 'Infernal Flames',
            act: 'III',
            actName: 'The Awakening',
            description: 'Two greater Abyssal Demons are conjuring a hellfire vortex on the estate terrace.',
            objective: 'Dodge incoming fireballs and eliminate both Abyssal Demons.',
            reward: { money: 900, xp: 270, items: ['demon_core'] },
            triggerZone: { x: -20, z: -400, radius: 20 },
            targetZone: { x: 20, z: -440, radius: 15 },
            type: 'combat',
            npcToKill: 2, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 68,
            name: 'The Whispering Gallery',
            act: 'III',
            actName: 'The Awakening',
            description: 'Three pages of the mansion architect’s original journal flutter along the upper gallery.',
            objective: 'Collect all 3 architect pages while battling ethereal specters.',
            reward: { money: 650, xp: 210, items: ['architect_journal'] },
            triggerZone: { x: 20, z: -440, radius: 20 },
            targetZone: { x: 0, z: -450, radius: 14 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 69,
            name: 'Bat Swarm Exorcism',
            act: 'III',
            actName: 'The Awakening',
            description: 'Vampire bats in their hundreds cloud the skies above the roof, blinding all sight.',
            objective: 'Fire high-altitude flare shells to scatter and burn the roosting vampire bats.',
            reward: { money: 700, xp: 220, items: [] },
            triggerZone: { x: 0, z: -450, radius: 20 },
            targetZone: { x: 50, z: -410, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 70,
            name: 'The Mirror Maze of Souls',
            act: 'III',
            actName: 'The Awakening',
            description: 'Full-length Victorian mirrors in the dressing room reflect distorted shrieking ghosts.',
            objective: 'Smash 5 haunted cursed mirrors before they pull you into the mirror realm.',
            reward: { money: 750, xp: 230, items: [] },
            triggerZone: { x: 50, z: -410, radius: 20 },
            targetZone: { x: -50, z: -470, radius: 12 },
            type: 'combat',
            npcToKill: 5, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 71,
            name: "Grave Robber's Retribution",
            act: 'III',
            actName: 'The Awakening',
            description: 'Undead crypt ghouls have risen from open sarcophagi, hungering for warm flesh.',
            objective: 'Clear the lower crypt gallery of 6 shambling ghouls.',
            reward: { money: 800, xp: 240, items: [] },
            triggerZone: { x: -50, z: -470, radius: 20 },
            targetZone: { x: -80, z: -420, radius: 14 },
            type: 'combat',
            npcToKill: 6, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 72,
            name: "The Priest's Final Blessing",
            act: 'III',
            actName: 'The Awakening',
            description: 'Father O’Malley has arrived with holy oil to consecrate the inner mansion threshold.',
            objective: 'Escort Father O’Malley from the iron gates to the grand front doors safely.',
            reward: { money: 850, xp: 260, items: ['holy_chrism'] },
            triggerZone: { x: -80, z: -420, radius: 20 },
            targetZone: { x: 0, z: -420, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: "Father O'Malley", itemsNeeded: [], collectibles: []
        },
        {
            id: 73,
            name: 'Unholy Alchemy',
            act: 'III',
            actName: 'The Awakening',
            description: 'Vats of demonic ichor are bubbling in the carriage stables, ready to spawn abominations.',
            objective: 'Throw sulfur incendiary flasks into all 3 boiling ichor cauldrons.',
            reward: { money: 800, xp: 250, items: [] },
            triggerZone: { x: 0, z: -420, radius: 20 },
            targetZone: { x: 80, z: -380, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 74,
            name: 'The Banshee Choir',
            act: 'III',
            actName: 'The Awakening',
            description: 'Three wailing banshees have united their voices on the western terrace, paralyzing the grounds.',
            objective: 'Vanquish all 3 Banshees simultaneously using holy water vials.',
            reward: { money: 900, xp: 280, items: ['banshee_veil'] },
            triggerZone: { x: 80, z: -380, radius: 20 },
            targetZone: { x: -70, z: -450, radius: 16 },
            type: 'combat',
            npcToKill: 3, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 75,
            name: 'The Threshold of Madness',
            act: 'III',
            actName: 'The Awakening',
            description: 'The front entrance to the Grand Mansion Foyer is unsealed. The Lord of Damnation awaits.',
            objective: 'Unbar the massive oak double doors and step into the inner mansion hall.',
            reward: { money: 1200, xp: 350, items: ['foyer_key'] },
            triggerZone: { x: -70, z: -450, radius: 25 },
            targetZone: { x: 0, z: -430, radius: 10 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },

        // ============================================================
        // ACT IV: THE RECKONING (Missions 76 - 99)
        // Preparation, Armies, The Cursed Blade & Cataclysm
        // ============================================================
        {
            id: 76,
            name: 'Raise an Army',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'To fight an army of the damned, you cannot stand alone. Rally the survivors of Grimshore.',
            objective: 'Travel back to the city pub and recruit 10 hardened syndicate fighters and constables.',
            reward: { money: 1000, xp: 300, items: [] },
            triggerZone: { x: 0, z: -430, radius: 30 },
            targetZone: { x: -40, z: 620, radius: 15 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'Allied Captain', itemsNeeded: [], collectibles: []
        },
        {
            id: 77,
            name: 'The Final Weapon',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The blacksmith needs your meteor ore, silver ingots, and demon horn to forge the Cursed Blade.',
            objective: 'Ignite the forge furnace and strike the blade on the master anvil.',
            reward: { money: 1200, xp: 350, items: ['cursed_blade'] },
            triggerZone: { x: -40, z: 620, radius: 20 },
            targetZone: { x: 60, z: 590, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'Vulcan Blacksmith', itemsNeeded: ['meteoric_iron', 'silver_ingot'], collectibles: []
        },
        {
            id: 78,
            name: 'Ammunition Stockpile',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'We need crates of dynamite, shotgun shells, and flare cartridges for the final assault.',
            objective: 'Raid the military rail depot and load 5 ordnance crates into the transport carriage.',
            reward: { money: 800, xp: 260, items: ['ammo_cache'] },
            triggerZone: { x: 60, z: 590, radius: 20 },
            targetZone: { x: 300, z: 500, radius: 16 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 79,
            name: 'The Clock Tower Bell',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The ancient cathedral clock tower bell reverberates on a frequency that disrupts spectral cohesion.',
            objective: 'Climb the spire in the old square and ring the bell at midnight.',
            reward: { money: 900, xp: 280, items: [] },
            triggerZone: { x: 300, z: 500, radius: 20 },
            targetZone: { x: -10, z: 550, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 80,
            name: 'Grand Ballroom Defense',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'A legion of Victorian specters descends upon your forward command post in the ballroom.',
            objective: 'Stand with your allies and defend the ballroom against 8 spectral waves.',
            reward: { money: 1000, xp: 320, items: [] },
            triggerZone: { x: -10, z: 550, radius: 25 },
            targetZone: { x: -20, z: -440, radius: 16 },
            type: 'combat',
            npcToKill: 8, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 81,
            name: 'The Vampire Patriarch',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Count Vladislaus, father of the island vampires, awakens in his subterranean master crypt.',
            objective: 'Slay Count Vladislaus using flare fire and drive a silver stake through his heart.',
            reward: { money: 1200, xp: 360, items: ['vampire_ring'] },
            triggerZone: { x: -20, z: -440, radius: 20 },
            targetZone: { x: 120, z: -410, radius: 12 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 82,
            name: 'Severing the Ley Lines',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Three glowing eldritch crystals buried in the grounds feed continuous power to the mansion core.',
            objective: 'Shatter all 3 pulsing purple crystals across the estate grounds.',
            reward: { money: 950, xp: 300, items: [] },
            triggerZone: { x: 120, z: -410, radius: 20 },
            targetZone: { x: -60, z: -370, radius: 16 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 83,
            name: 'The Corrupted Constabulary',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'A patrol squad sent into the fog has been possessed by parasitic shadow demons.',
            objective: 'Purify or defeat 5 possessed constables at the docks barricade.',
            reward: { money: 850, xp: 270, items: [] },
            triggerZone: { x: -60, z: -370, radius: 20 },
            targetZone: { x: -240, z: 700, radius: 14 },
            type: 'combat',
            npcToKill: 5, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 84,
            name: 'Tear Open the Gates',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The entrance to the lower catacomb ossuary is blocked by tons of fallen granite.',
            objective: 'Place black powder barrels against the granite collapse and ignite the fuse.',
            reward: { money: 1000, xp: 310, items: [] },
            triggerZone: { x: -240, z: 700, radius: 25 },
            targetZone: { x: 0, z: -460, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 85,
            name: 'The Soul Furnace',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'In the deep basement, an iron furnace burns captured human souls to power the Overlord’s shield.',
            objective: 'Extinguish the soul furnace using consecrated water and defeat its demonic stoker.',
            reward: { money: 1100, xp: 340, items: [] },
            triggerZone: { x: 0, z: -460, radius: 20 },
            targetZone: { x: -30, z: -480, radius: 12 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 86,
            name: 'Trial of Pure Will',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The ancient curse manifests a shadowy clone of yourself, mimicking your weapons and movements.',
            objective: 'Defeat your hallucinatory shadow doppleganger in the Hall of Mirrors.',
            reward: { money: 1000, xp: 330, items: ['shadow_essence'] },
            triggerZone: { x: -30, z: -480, radius: 20 },
            targetZone: { x: 30, z: -480, radius: 12 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 87,
            name: 'Consecrating the Arsenal',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Father O’Malley performs the final mass to bless all silver bullets and edged weapons.',
            objective: 'Gather your militia squad at the chapel altar for the divine benediction.',
            reward: { money: 900, xp: 290, items: ['blessed_armaments'] },
            triggerZone: { x: 30, z: -480, radius: 20 },
            targetZone: { x: -80, z: -400, radius: 14 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: "Father O'Malley", itemsNeeded: [], collectibles: []
        },
        {
            id: 88,
            name: "The Overlord's Lieutenant",
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Lord Malakor, the armored demon knight, guards the grand staircase to the Overlord’s throne.',
            objective: 'Slay Lord Malakor with your Cursed Blade and take his Nether Key.',
            reward: { money: 1300, xp: 400, items: ['nether_key'] },
            triggerZone: { x: -80, z: -400, radius: 20 },
            targetZone: { x: 0, z: -445, radius: 12 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 89,
            name: 'The Library of Forbidden Lore',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Four demonic grimoires bound in human skin continually summon minor demons into the halls.',
            objective: 'Incinerate all 4 cursed grimoires in the grand mansion library.',
            reward: { money: 950, xp: 300, items: [] },
            triggerZone: { x: 0, z: -445, radius: 20 },
            targetZone: { x: 40, z: -450, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 90,
            name: 'Catacomb Cleanse',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'A horde of hungry ghouls and reanimated skeletons blocks the underground supply tunnels.',
            objective: 'Clear the entire western catacomb corridor of 8 undead abominations.',
            reward: { money: 1100, xp: 350, items: [] },
            triggerZone: { x: 40, z: -450, radius: 20 },
            targetZone: { x: -60, z: -470, radius: 14 },
            type: 'combat',
            npcToKill: 8, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 91,
            name: 'The Last Train out of Hell',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Remaining innocent island civilians are trapped at the railway depot as monsters encircle the town.',
            objective: 'Defend the steam locomotive from werewolf attacks until it reaches top speed.',
            reward: { money: 1200, xp: 370, items: [] },
            triggerZone: { x: -60, z: -470, radius: 25 },
            targetZone: { x: 300, z: 500, radius: 18 },
            type: 'combat',
            npcToKill: 6, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 92,
            name: 'Raining Fire',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The sky turns pitch black and flaming demonic meteors rain down across the estate grounds.',
            objective: 'Navigate through the meteor barrage to reach the inner sanctum courtyard.',
            reward: { money: 1000, xp: 320, items: [] },
            triggerZone: { x: 300, z: 500, radius: 25 },
            targetZone: { x: 0, z: -410, radius: 15 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 93,
            name: "The Arch-Demon's Heart",
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The Greater Fire Demon of the Catacombs emerges, spitting rivers of molten brimstone.',
            objective: 'Vanquish the Greater Fire Demon and carve out its smoldering heart.',
            reward: { money: 1400, xp: 420, items: ['arch_demon_heart'] },
            triggerZone: { x: 0, z: -410, radius: 20 },
            targetZone: { x: -10, z: -435, radius: 14 },
            type: 'combat',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 94,
            name: "Sanity's Bastion",
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The Relic of St. Dunstan can protect the human mind from total collapse in the Overlord’s presence.',
            objective: 'Anoint the Relic with Arch-Demon blood and activate its divine mental aura.',
            reward: { money: 1200, xp: 380, items: ['relic_st_dunstan'] },
            triggerZone: { x: -10, z: -435, radius: 20 },
            targetZone: { x: 0, z: -420, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: null, itemsNeeded: ['arch_demon_heart'], collectibles: []
        },
        {
            id: 95,
            name: 'The Four Soul Pylons',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Four towering obsidian obelisks channel invincible protective barriers around the Ghost Overlord.',
            objective: 'Detonate explosive charges at all 4 Soul Pylons in the grand courtyard.',
            reward: { money: 1500, xp: 450, items: [] },
            triggerZone: { x: 0, z: -420, radius: 20 },
            targetZone: { x: 0, z: -410, radius: 18 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 96,
            name: 'The Blood Moon Rises',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The blood moon reaches its cosmic zenith. Werewolves, vampires, and specters unleash a total assault.',
            objective: 'Survive the horde assault and slay 10 elite monstrosities in the courtyard.',
            reward: { money: 1600, xp: 480, items: [] },
            triggerZone: { x: 0, z: -410, radius: 20 },
            targetZone: { x: 0, z: -410, radius: 18 },
            type: 'combat',
            npcToKill: 10, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 97,
            name: 'Breaching the Throne Room',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'The inner sanctum doors stand before you, guarded by four reanimated Death Knights.',
            objective: 'Slay the 4 Death Knights and shatter the Nether Seal on the doors.',
            reward: { money: 1500, xp: 460, items: ['throne_key'] },
            triggerZone: { x: 0, z: -410, radius: 20 },
            targetZone: { x: 0, z: -435, radius: 12 },
            type: 'combat',
            npcToKill: 4, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 98,
            name: 'The Final Sacrament',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Mother Margaret and Father O’Malley blend science and faith into the Elixir of Immortality.',
            objective: 'Consume the Elixir of Immortality to maximize your health, stamina, and sanity.',
            reward: { money: 1500, xp: 470, items: ['immortality_elixir'] },
            triggerZone: { x: 0, z: -435, radius: 20 },
            targetZone: { x: -20, z: -420, radius: 10 },
            type: 'delivery',
            npcToKill: 0, npcToTalk: 'Mother Margaret', itemsNeeded: [], collectibles: []
        },
        {
            id: 99,
            name: 'At the Gates of Damnation',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Every trial has been conquered, every relic assembled. The Lord of Damnation awaits your blade.',
            objective: 'Stand before the inner sanctum of the Haunted Mansion and initiate the final battle.',
            reward: { money: 2000, xp: 600, items: [] },
            triggerZone: { x: -20, z: -420, radius: 25 },
            targetZone: { x: 0, z: -420, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },

        // ============================================================
        // MISSION 100: CLIMAX & BOSS BATTLE
        // ============================================================
        {
            id: 100,
            name: 'The Final Confrontation',
            act: 'IV',
            actName: 'The Reckoning',
            description: 'Enter the heart of the Haunted Mansion. Defeat the 3 phases of the colossal Ghost Overlord and liberate Grimshore forever!',
            objective: 'Defeat Phase 1 (Specters & Beams), Phase 2 (Werewolves & Rage), and Phase 3 (Ascended Overlord)!',
            reward: { money: 5000, xp: 2000, items: ['crown_of_grimshore', 'victory_trophy'] },
            triggerZone: { x: 0, z: -420, radius: 25 },
            targetZone: { x: 0, z: -400, radius: 30 },
            type: 'boss',
            npcToKill: 1, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 101,
            name: "One-Eyed Jack's Last Favor",
            act: 'SIDE',
            actName: 'City Contracts',
            sideMission: true,
            description: 'Jack hid a custom pocket revolver in a riverside customs office before the constables closed in.',
            objective: 'Reach the abandoned customs office and recover Jack’s seven-shot revolver.',
            reward: { money: 180, xp: 90, items: [], weapons: ['jackal_revolver'], ammo: { jackal_revolver: 28 } },
            targetZone: { x: -300, z: 730, radius: 12 },
            type: 'travel',
            npcToKill: 0, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 102,
            name: 'Silver for the Restless',
            act: 'SIDE',
            actName: 'City Contracts',
            sideMission: true,
            description: 'A gang has stolen Vulcan’s silver-etched Webley and is hiding near the old chapel.',
            objective: 'Defeat the four gang members guarding the stolen Webley.',
            reward: { money: 300, xp: 140, items: [], weapons: ['silver_webley'], ammo: { silver_webley: 18 } },
            targetZone: { x: 250, z: 560, radius: 20 },
            type: 'combat',
            npcToKill: 4, spawnEnemies: 4, npcToTalk: null, itemsNeeded: [], collectibles: []
        },
        {
            id: 103,
            name: 'The Foundry Test',
            act: 'SIDE',
            actName: 'City Contracts',
            sideMission: true,
            description: 'Vulcan needs his reinforced coach gun field-tested against the ruffians raiding his foundry.',
            objective: 'Drive five raiders out of the foundry yard to claim the Ironclad Coach Gun.',
            reward: { money: 350, xp: 170, items: [], weapons: ['ironclad_coachgun'], ammo: { ironclad_coachgun: 12 } },
            targetZone: { x: -280, z: 470, radius: 20 },
            type: 'combat',
            npcToKill: 5, spawnEnemies: 5, npcToTalk: null, itemsNeeded: [], collectibles: []
        }
    ];

    // ── MISSION MANAGER CLASS ───────────────────────────────────────
    class MissionManager {
        constructor() {
            this.missions = MISSIONS_DATA;
            this.currentMission = null;
            this.suspendedMission = null;
            this.suspendedKills = 0;
            this.suspendedEnemiesSpawned = false;
            this.activeMissions = [];
            const completed = window.Game && window.Game.player && window.Game.player.stats
                ? window.Game.player.stats.completedMissions
                : [];
            this.completedMissions = new Set(Array.isArray(completed) ? completed : []);
            this.missionMarkers = [];

            this.markerGroup = new THREE.Group();
            this.markerGroup.name = 'MissionMarkers';
            if (window.Game && window.Game.scene) {
                window.Game.scene.add(this.markerGroup);
            }

            this.pulseTime = 0;
            this.killsThisMission = 0;
            this.missionEnemiesSpawned = false;

            // Connect to window.Game
            if (window.Game) {
                window.Game.missionManager = this;
            }

            this.bindUI();
        }

        bindUI() {
            // Bind Mission Complete button
            const completeBtn = document.getElementById('completeContinueBtn');
            if (completeBtn) {
                completeBtn.onclick = () => {
                    const screen = document.getElementById('missionComplete');
                    if (screen) screen.classList.add('hidden');
                };
            }

            // Bind Missions Pause screen buttons
            const pauseMissBtn = document.getElementById('pauseMissBtn');
            const closeMissBtn = document.getElementById('closeMissBtn');
            if (pauseMissBtn) {
                pauseMissBtn.onclick = () => {
                    this.openMissionsScreen();
                };
            }
            if (closeMissBtn) {
                closeMissBtn.onclick = () => {
                    const scr = document.getElementById('missionsScreen');
                    if (scr) scr.classList.add('hidden');
                };
            }
        }

        getMission(id) {
            return this.missions.find(m => m.id === id) || null;
        }

        startMission(id) {
            const mission = this.getMission(id);
            if (!mission) {
                console.warn('Mission ' + id + ' not found in database.');
                return false;
            }

            if (this.completedMissions.has(id)) return false;

            if (this.currentMission && this.currentMission.id === id) {
                return false;
            }
            if (this.currentMission) {
                if (!mission.sideMission || this.currentMission.sideMission) return false;
                this.suspendedMission = this.currentMission;
                this.suspendedKills = this.killsThisMission;
                this.suspendedEnemiesSpawned = this.missionEnemiesSpawned;
            } else {
                this.suspendedMission = null;
                this.suspendedKills = 0;
                this.suspendedEnemiesSpawned = false;
            }

            this.currentMission = mission;
            this.killsThisMission = 0;
            this.missionEnemiesSpawned = false;

            if (window.Game && window.Game.player && window.Game.player.stats) {
                window.Game.player.stats.currentMission = id;
            }

            // Remove existing markers and place new target marker
            this.removeAllMarkers();
            if (mission.targetZone) {
                const color = mission.type === 'boss' ? 0xaa00ff : 0xc9a84c;
                this.placeMarker(mission.targetZone.x, mission.targetZone.z, color);
            }

            // Update Mission HUD
            this.updateMissionHUD(mission, 0);

            // Audio & Notification
            if (window.Game && window.Game.audioManager && window.Game.audioManager.playSound) {
                window.Game.audioManager.playSound('mission_start', 0.6);
            }
            if (window.Game && window.Game.uiManager && window.Game.uiManager.showNotification) {
                window.Game.uiManager.showNotification('MISSION STARTED: ' + mission.name, 'success');
            }

            // Special trigger for Mission 100 Boss Battle
            if (mission.id === 100 && window.Game && window.Game.ghostManager) {
                window.Game.ghostManager.initBossFight();
            }
            return true;
        }

        updateMission(deltaTime) {
            this.pulseTime += deltaTime;

            // Animate 3D markers (spin, pulse up and down)
            for (const marker of this.missionMarkers) {
                marker.rotation.y += deltaTime * 1.5;
                if (marker.userData && marker.userData.baseY !== undefined) {
                    marker.position.y = marker.userData.baseY + Math.sin(this.pulseTime * 3) * 0.4;
                }
            }

            if (!window.Game || !window.Game.player) return;

            const player = window.Game.player;
            const playerPos = player.mesh ? player.mesh.position :
                (player.body ? new THREE.Vector3(player.body.position.x, player.body.position.y, player.body.position.z) : new THREE.Vector3());
            if (!this.currentMission) this.checkTriggerZones(playerPos);
            if (!this.currentMission) return;

            const mission = this.currentMission;
            const target = mission.targetZone;
            if (!target) return;

            const dist = new THREE.Vector2(playerPos.x - target.x, playerPos.z - target.z).length();

            // Progress tracking based on mission type
            if (mission.type === 'travel' || mission.type === 'delivery' || mission.type === 'stealth') {
                const maxDist = 300;
                const progressPct = Math.max(0, Math.min(100, Math.round((1.0 - (dist / maxDist)) * 100)));
                this.updateProgressBar(progressPct);

                // Objective completion by reaching target zone
                if (dist <= target.radius) {
                    this.completeMission(mission.id);
                }
            } else if (mission.type === 'combat') {
                const needed = mission.npcToKill || 1;
                if (mission.spawnEnemies && !this.missionEnemiesSpawned && dist <= target.radius) {
                    const npcManager = window.Game.npcManager;
                    if (npcManager && typeof npcManager.spawnGang === 'function') {
                        const count = mission.spawnEnemies;
                        for (let i = 0; i < count; i++) {
                            const angle = (Math.PI * 2 * i) / count;
                            npcManager.spawnGang(
                                target.x + Math.cos(angle) * 8,
                                target.z + Math.sin(angle) * 8,
                                { initialState: 'CHASE_PLAYER' }
                            );
                        }
                        this.missionEnemiesSpawned = true;
                    }
                }
                // If in zone or kills met
                if (this.killsThisMission >= needed) {
                    this.completeMission(mission.id);
                } else {
                    const progressPct = Math.round((this.killsThisMission / needed) * 100);
                    this.updateProgressBar(progressPct);
                    // Also check if player reached zone to spawn/engage combatants
                    if (dist <= target.radius && this.killsThisMission === 0) {
                        // Combat zone entered
                    }
                }
            } else if (mission.type === 'boss') {
                // Handled in GhostManager when Ghost Overlord dies
                if (window.Game.ghostManager && window.Game.ghostManager.bossFight && window.Game.ghostManager.bossFight.overlord) {
                    const boss = window.Game.ghostManager.bossFight.overlord;
                    const pct = Math.max(0, Math.min(100, Math.round((1.0 - (boss.health / boss.maxHealth)) * 100)));
                    this.updateProgressBar(pct);
                }
            }
        }

        onKilledEnemy() {
            if (this.currentMission && this.currentMission.type === 'combat') {
                this.killsThisMission++;
                const needed = this.currentMission.npcToKill || 1;
                if (this.killsThisMission >= needed) {
                    this.completeMission(this.currentMission.id);
                }
            }
        }

        getNextStoryMissionId() {
            let nextId = 1;
            while (nextId <= 100 && this.completedMissions.has(nextId)) {
                nextId++;
            }
            return nextId <= 100 ? nextId : null;
        }

        completeMission(id) {
            const mission = this.getMission(id);
            if (!mission || this.completedMissions.has(id)) return;

            this.completedMissions.add(id);

            // Award Rewards to Player
            if (window.Game && window.Game.player && window.Game.player.stats) {
                const p = window.Game.player.stats;
                if (!p.completedMissions) p.completedMissions = [];
                if (!p.completedMissions.includes(id)) {
                    p.completedMissions.push(id);
                }

                if (mission.reward) {
                    if (mission.reward.money) {
                        p.money = (p.money || 0) + mission.reward.money;
                        const mEl = document.getElementById('moneyAmt');
                        if (mEl) mEl.innerText = p.money;
                    }
                    if (mission.reward.items && mission.reward.items.length > 0) {
                        if (!p.weapons) p.weapons = [];
                        for (const item of mission.reward.items) {
                            if (!p.weapons.includes(item)) {
                                p.weapons.push(item);
                            }
                        }
                    }
                    if (mission.reward.weapons && mission.reward.weapons.length > 0) {
                        if (!p.weapons) p.weapons = [];
                        for (const weaponId of mission.reward.weapons) {
                            if (!window.CONFIG || !window.CONFIG.WEAPONS || !window.CONFIG.WEAPONS[weaponId]) {
                                console.warn('Mission ' + id + ' reward weapon not found: ' + weaponId);
                                continue;
                            }
                            if (!p.weapons.includes(weaponId)) p.weapons.push(weaponId);
                            if (window.Game.inventoryManager) {
                                window.Game.inventoryManager.addItem(weaponId);
                            }
                        }
                    }
                    if (mission.reward.ammo) {
                        if (!p.ammo) p.ammo = {};
                        if (!p.clip) p.clip = {};
                        for (const weaponId of Object.keys(mission.reward.ammo)) {
                            const weapon = window.CONFIG && window.CONFIG.WEAPONS && window.CONFIG.WEAPONS[weaponId];
                            if (!weapon) {
                                console.warn('Mission ' + id + ' reward ammo has no matching weapon: ' + weaponId);
                                continue;
                            }
                            p.ammo[weaponId] = (p.ammo[weaponId] || 0) + mission.reward.ammo[weaponId];
                            if (p.clip[weaponId] === undefined || p.clip[weaponId] === 0) {
                                p.clip[weaponId] = weapon.clipSize || 0;
                            }
                        }
                    }
                }
            }

            // Remove 3D markers
            this.removeAllMarkers();

            // Show Mission Complete Screen
            this.showCompleteScreen(mission);

            // Act Progression Messages
            if (id === 25) {
                this.announceActUnlock('ACT II UNLOCKED: The mist parts... the dark Jungle wilderness is now accessible!');
            } else if (id === 50) {
                this.announceActUnlock('ACT III UNLOCKED: The Awakening... the gates of the Haunted Mansion creak open!');
            } else if (id === 75) {
                this.announceActUnlock('ACT IV UNLOCKED: The Reckoning... ancient cataclysmic forces stir in the deep catacombs!');
            } else if (id === 99) {
                this.announceActUnlock('FINAL MISSION UNLOCKED: The Final Confrontation against the Ghost Overlord awaits!');
            } else if (id === 100) {
                // Game Complete / Victory
                if (window.Game && window.Game.ghostManager && window.Game.ghostManager.triggerVictory) {
                    window.Game.ghostManager.triggerVictory();
                }
            }

            this.currentMission = null;
            if (mission.sideMission && this.suspendedMission) {
                this.currentMission = this.suspendedMission;
                this.killsThisMission = this.suspendedKills;
                this.missionEnemiesSpawned = this.suspendedEnemiesSpawned;
                this.suspendedMission = null;
                this.suspendedKills = 0;
                this.suspendedEnemiesSpawned = false;
                if (window.Game && window.Game.player && window.Game.player.stats) {
                    window.Game.player.stats.currentMission = this.currentMission.id;
                }
                this.updateMissionHUD(this.currentMission, 0);
                if (this.currentMission.targetZone) {
                    this.placeMarker(this.currentMission.targetZone.x, this.currentMission.targetZone.z);
                }
            } else {
                this.suspendedMission = null;
                this.suspendedKills = 0;
                this.suspendedEnemiesSpawned = false;
            }

            // Restore or place a marker for the next story mission.
            const nextId = mission.sideMission ? this.getNextStoryMissionId() : id + 1;
            const nextMission = this.currentMission ? this.currentMission : this.getMission(nextId);
            if (nextMission && nextMission.triggerZone) {
                if (!this.currentMission) {
                    this.placeMarker(nextMission.triggerZone.x, nextMission.triggerZone.z, 0x88ccff);
                }
            }
        }

        failMission(id, reason = 'Objective Failed') {
            if (window.Game && window.Game.uiManager && window.Game.uiManager.showNotification) {
                window.Game.uiManager.showNotification('MISSION FAILED: ' + reason, 'danger');
            }
            this.removeAllMarkers();
            if (this.currentMission && this.currentMission.sideMission && this.suspendedMission) {
                this.currentMission = this.suspendedMission;
                this.killsThisMission = this.suspendedKills;
                this.missionEnemiesSpawned = this.suspendedEnemiesSpawned;
                this.suspendedMission = null;
                this.suspendedKills = 0;
                this.suspendedEnemiesSpawned = false;
                if (window.Game && window.Game.player && window.Game.player.stats) {
                    window.Game.player.stats.currentMission = this.currentMission.id;
                }
                this.updateMissionHUD(this.currentMission, 0);
                if (this.currentMission.targetZone) {
                    this.placeMarker(this.currentMission.targetZone.x, this.currentMission.targetZone.z);
                }
            } else {
                this.currentMission = null;
                this.suspendedMission = null;
                this.suspendedKills = 0;
                this.suspendedEnemiesSpawned = false;
                const hud = document.getElementById('missionHUD');
                if (hud) hud.classList.add('hidden');
                const nextId = this.getNextStoryMissionId();
                const nextMission = nextId === null ? null : this.getMission(nextId);
                if (nextMission && nextMission.triggerZone) {
                    this.placeMarker(nextMission.triggerZone.x, nextMission.triggerZone.z, 0x88ccff);
                }
            }
        }

        announceActUnlock(message) {
            if (window.Game && window.Game.uiManager && window.Game.uiManager.showNotification) {
                window.Game.uiManager.showNotification(message, 'horror');
            }
            const banner = document.getElementById('locationBanner');
            const locName = document.getElementById('locName');
            const locSub = document.getElementById('locSub');
            if (banner && locName && locSub) {
                locName.innerText = 'CHAPTER PROGRESSION';
                locSub.innerText = message;
                banner.classList.remove('hidden');
                setTimeout(() => banner.classList.add('hidden'), 4000);
            }
        }

        getRewardSummary(mission) {
            const reward = mission.reward || {};
            const rewards = [`£${reward.money || 0}`];
            if (reward.items && reward.items.length > 0) rewards.push(reward.items.join(', '));
            if (reward.weapons && reward.weapons.length > 0) {
                rewards.push(reward.weapons.map(id =>
                    window.CONFIG && window.CONFIG.WEAPONS && window.CONFIG.WEAPONS[id]
                        ? window.CONFIG.WEAPONS[id].name
                        : id
                ).join(', '));
            }
            if (reward.ammo) {
                const ammoCount = Object.values(reward.ammo).reduce((total, count) => total + count, 0);
                if (ammoCount > 0) rewards.push(`${ammoCount} rounds`);
            }
            return rewards.join(' + ');
        }

        showCompleteScreen(mission) {
            const screen = document.getElementById('missionComplete');
            const nameEl = document.getElementById('completeName');
            const rewardEl = document.getElementById('completeReward');

            if (screen) screen.classList.remove('hidden');
            if (nameEl) nameEl.innerText = mission.name;
            if (rewardEl) rewardEl.innerText = `Reward: ${this.getRewardSummary(mission)}`;

            // Audio fanfare
            if (window.Game && window.Game.audioManager && window.Game.audioManager.playSound) {
                window.Game.audioManager.playSound('mission_complete', 0.8);
            }
        }

        checkTriggerZones(playerPos) {
            if (this.currentMission) return; // Already on a mission

            // Find next uncompleted mission
            const nextId = this.getNextStoryMissionId();
            if (nextId === null) return;

            const mission = this.getMission(nextId);
            if (!mission || !mission.triggerZone) return;

            const dist = new THREE.Vector2(playerPos.x - mission.triggerZone.x, playerPos.z - mission.triggerZone.z).length();
            if (dist <= mission.triggerZone.radius) {
                this.startMission(nextId);
            }
        }

        // ── 3D WORLD GTA-STYLE GLOWING MARKERS ──────────────────────
        placeMarker(x, z, color = 0xc9a84c) {
            if (!window.Game || !window.Game.scene) return null;
            const scene = window.Game.scene;

            const markerGroup = new THREE.Group();
            markerGroup.position.set(x, 0, z);

            // Tall luminous outer cylinder (GTA style)
            const cylGeo = new THREE.CylinderGeometry(1.4, 1.4, 14, 16, 1, true);
            const cylMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.45,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            const cylinder = new THREE.Mesh(cylGeo, cylMat);
            cylinder.position.y = 7;
            markerGroup.add(cylinder);

            // Bright core beam
            const coreGeo = new THREE.CylinderGeometry(0.3, 0.3, 14, 8, 1, true);
            const coreMat = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.75,
                side: THREE.DoubleSide
            });
            const core = new THREE.Mesh(coreGeo, coreMat);
            core.position.y = 7;
            markerGroup.add(core);

            // Ground pulse ring
            const ringGeo = new THREE.RingGeometry(0.4, 2.2, 16);
            const ringMat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 0.8,
                side: THREE.DoubleSide
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI * 0.5;
            ring.position.y = 0.08;
            markerGroup.add(ring);

            // PointLight
            const light = new THREE.PointLight(color, 1.5, 15);
            light.position.y = 2.0;
            markerGroup.add(light);

            markerGroup.userData = { baseY: 0 };
            scene.add(markerGroup);
            this.missionMarkers.push(markerGroup);
            return markerGroup;
        }

        removeAllMarkers() {
            if (!window.Game || !window.Game.scene) return;
            const scene = window.Game.scene;
            for (const marker of this.missionMarkers) {
                if (marker.parent) marker.parent.remove(marker);
            }
            this.missionMarkers = [];
        }

        // ── HUD & SCREEN INTEGRATION ────────────────────────────────
        updateMissionHUD(mission, progressPct = 0) {
            const hud = document.getElementById('missionHUD');
            const actEl = document.getElementById('missionAct');
            const nameEl = document.getElementById('missionNameHUD');
            const objEl = document.getElementById('missionObjHUD');
            const fillEl = document.getElementById('missionProgFill');

            if (hud) hud.classList.remove('hidden');
            if (actEl) actEl.innerText = `ACT ${mission.act} — ${mission.actName.toUpperCase()}`;
            if (nameEl) nameEl.innerText = `${mission.id}. ${mission.name}`;
            if (objEl) objEl.innerText = mission.objective;
            if (fillEl) fillEl.style.width = progressPct + '%';
        }

        updateProgressBar(pct) {
            const fill = document.getElementById('missionProgFill');
            if (fill) fill.style.width = pct + '%';
        }

        getActiveMissionDisplay() {
            if (!this.currentMission) return null;
            return {
                id: this.currentMission.id,
                act: this.currentMission.act,
                actName: this.currentMission.actName,
                name: this.currentMission.name,
                objective: this.currentMission.objective,
                progress: 0
            };
        }

        openMissionsScreen() {
            const screen = document.getElementById('missionsScreen');
            const list = document.getElementById('missionActList');
            const detail = document.getElementById('missionDetail');
            if (!screen || !list) return;

            screen.classList.remove('hidden');
            list.innerHTML = '';

            const acts = [
                { act: 'I', name: 'The City', range: [1, 25] },
                { act: 'II', name: 'The Jungle', range: [26, 50] },
                { act: 'III', name: 'The Awakening', range: [51, 75] },
                { act: 'IV', name: 'The Reckoning', range: [76, 100] }
            ];

            for (const a of acts) {
                const header = document.createElement('div');
                header.className = 'mission-act-header';
                header.innerText = `ACT ${a.act}: ${a.name.toUpperCase()} (Missions ${a.range[0]} - ${a.range[1]})`;
                list.appendChild(header);

                for (let i = a.range[0]; i <= a.range[1]; i++) {
                    const m = this.getMission(i);
                    if (!m) continue;

                    const item = document.createElement('div');
                    item.className = 'mission-list-item';
                    const isDone = this.completedMissions.has(m.id);
                    const isActive = this.currentMission && this.currentMission.id === m.id;

                    if (isDone) item.classList.add('completed');
                    if (isActive) item.classList.add('active');

                    item.innerHTML = `
                        <span>${m.id}. ${m.name}</span>
                        <span>${isDone ? '✓ COMPLETED' : (isActive ? '★ ACTIVE' : `£${m.reward.money}`)}</span>
                    `;

                    item.onclick = () => {
                        if (detail) {
                            detail.innerHTML = `
                                <h3 style="color:#c9a84c; margin-bottom:6px;">${m.id}. ${m.name}</h3>
                                <p style="font-style:italic; margin-bottom:6px;">${m.description}</p>
                                <p><b>Objective:</b> ${m.objective}</p>
                                <p style="margin-top:6px; color:#e8cc7a;"><b>Reward:</b> ${this.getRewardSummary(m)}</p>
                            `;
                        }
                    };

                    list.appendChild(item);
                }
            }

            const sideMissions = this.missions.filter(m => m.sideMission);
            const sideHeader = document.createElement('div');
            sideHeader.className = 'mission-act-header';
            sideHeader.innerText = 'OPTIONAL GUN CONTRACTS';
            list.appendChild(sideHeader);

            for (const mission of sideMissions) {
                const item = document.createElement('div');
                item.className = 'mission-list-item';
                const isDone = this.completedMissions.has(mission.id);
                const isActive = this.currentMission && this.currentMission.id === mission.id;
                if (isDone) item.classList.add('completed');
                if (isActive) item.classList.add('active');
                item.innerHTML = `
                    <span>${mission.name}</span>
                    <span>${isDone ? '✓ COMPLETED' : (isActive ? '★ ACTIVE' : 'OPTIONAL')}</span>
                `;
                item.onclick = () => {
                    if (!detail) return;
                    detail.innerHTML = `
                        <h3 style="color:#c9a84c; margin-bottom:6px;">${mission.name}</h3>
                        <p style="font-style:italic; margin-bottom:6px;">${mission.description}</p>
                        <p><b>Objective:</b> ${mission.objective}</p>
                        <p style="margin-top:6px; color:#e8cc7a;"><b>Reward:</b> ${this.getRewardSummary(mission)}</p>
                    `;
                    const startButton = document.createElement('button');
                    startButton.className = 'menu-btn';
                    startButton.textContent = isDone ? 'CONTRACT COMPLETED' : (isActive ? 'CONTRACT ACTIVE' : 'START CONTRACT');
                    startButton.disabled = isDone || isActive || !!(this.currentMission && this.currentMission.sideMission);
                    startButton.addEventListener('click', () => {
                        if (!this.startMission(mission.id)) return;
                        screen.classList.add('hidden');
                        const pauseMenu = document.getElementById('pauseMenu');
                        if (pauseMenu) pauseMenu.classList.add('hidden');
                        if (window.GameHelpers && window.GameHelpers.resumePlay) {
                            window.GameHelpers.resumePlay();
                        }
                    });
                    detail.appendChild(startButton);
                };
                list.appendChild(item);
            }
        }

        renderMissionsUI() {
            this.openMissionsScreen();
        }
    }

    // Expose to window global
    window.MissionManager = MissionManager;

})();
