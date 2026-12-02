/* ===================================================================
   HAUNTED SHORES — Victorian London 1901 Open World Horror
   CONFIG — Master Game Constants & Database
   =================================================================== */

(function () {
    'use strict';

    const CONFIG = {
        // World Map Extents & Key Locations
        MAP_SIZE: 2000,
        CITY_CENTER: { x: 0, z: 600 },
        PLAYER_START: { x: -40, z: 650 },
        JUNGLE_CENTER: { x: 0, z: -200 },
        MANSION_POS: { x: 0, y: 0, z: -400 },

        // Beach Positions & Boundaries
        BEACH_NORTH_Z: -800,
        BEACH_EAST_X: 800,
        BEACH_WEST_X: -800,
        BEACH_POSITIONS: {
            north: { x: 0, y: 0, z: -800 },
            east: { x: 800, y: 0, z: 100 },
            west: { x: -800, y: 0, z: 100 }
        },

        // Primary Infrastructure & Terminals
        AIRPORT_POS: { x: -700, y: 0, z: -600 },
        RAILWAY_STATION_POS: { x: 300, y: 0, z: 265 },
        TRAM_STATION_POS: { x: 345, y: 0, z: 580 },

        // Atmospheric & Environment Settings
        DAY_NIGHT_DURATION: 720, // 12 minutes in real seconds (720s)
        FOG: {
            day: {
                density: 0.003,
                color: '#c8c0a0'
            },
            night: {
                density: 0.008,
                color: '#1a1206'
            }
        },

        // Player Attributes & Camera Configuration
        PLAYER: {
            speed: 5,
            sprintSpeed: 10,
            jumpForce: 7,
            height: 1.8,
            radius: 0.5,
            mass: 75,
            cameraDistance: 8,
            cameraHeight: 4,
            maxHealth: 100,
            maxStamina: 100,
            maxSanity: 100,
            maxHunger: 100,
            staminaDrain: 15,
            staminaRegen: 12,
            hungerDrainRate: 0.2, // per second
            sanityNightDrain: 0.35, // per second in dark/fog
            sanityMansionDrain: 0.8, // per second near haunted mansion
            swimSpeed: 2.5
        },

        // Vehicle Archetypes & Dynamics
        VEHICLES: {
            CAR: {
                name: 'Napier Motor Carriage',
                type: 'car',
                speed: 18,
                handling: 0.85,
                health: 300,
                enterRadius: 3.5,
                acceleration: 8,
                brakeForce: 16,
                mass: 950,
                dimensions: { w: 2.2, h: 1.7, d: 4.2 },
                color: 0x2c3b28,
                icon: '🚗',
                hornSound: 'horn_car'
            },
            BIKE: {
                name: 'Penny-Farthing Bicycle',
                type: 'bike',
                speed: 11,
                handling: 1.3,
                health: 80,
                enterRadius: 2.2,
                acceleration: 6,
                brakeForce: 10,
                mass: 45,
                dimensions: { w: 0.9, h: 1.6, d: 1.9 },
                color: 0x1a1a1a,
                icon: '🚲',
                hornSound: 'bell_bike'
            },
            BUS: {
                name: 'Double-Decker Horse Omnibus',
                type: 'bus',
                speed: 10,
                handling: 0.45,
                health: 650,
                enterRadius: 4.5,
                acceleration: 4,
                brakeForce: 8,
                mass: 2400,
                dimensions: { w: 2.5, h: 3.4, d: 6.8 },
                color: 0x8b1a1a,
                icon: '🚌',
                hornSound: 'horn_bus'
            },
            TRUCK: {
                name: 'Thornycroft Steam Lorry',
                type: 'truck',
                speed: 13,
                handling: 0.55,
                health: 800,
                enterRadius: 4.5,
                acceleration: 5,
                brakeForce: 9,
                mass: 3200,
                dimensions: { w: 2.4, h: 2.6, d: 6.2 },
                color: 0x3d352b,
                icon: '🚚',
                hornSound: 'whistle_steam'
            },
            TRAM: {
                name: 'Electric Street Tramcar',
                type: 'tram',
                speed: 15,
                handling: 0.65,
                health: 1000,
                enterRadius: 5.0,
                acceleration: 6,
                brakeForce: 12,
                mass: 4800,
                dimensions: { w: 2.3, h: 3.1, d: 8.5 },
                color: 0x7c261e,
                icon: '🚋',
                hornSound: 'bell_tram'
            },
            TRAIN: {
                name: 'Iron Duke Steam Locomotive',
                type: 'train',
                speed: 26,
                handling: 0.35,
                health: 2500,
                enterRadius: 6.5,
                acceleration: 4,
                brakeForce: 7,
                mass: 14000,
                dimensions: { w: 3.0, h: 3.8, d: 14.0 },
                color: 0x111111,
                icon: '🚂',
                hornSound: 'whistle_train'
            },
            PLANE: {
                name: 'Pioneer Monoplane Prototype',
                type: 'plane',
                speed: 32,
                handling: 0.9,
                health: 200,
                enterRadius: 5.0,
                acceleration: 10,
                brakeForce: 5,
                mass: 550,
                dimensions: { w: 7.5, h: 2.1, d: 6.0 },
                color: 0xc8b080,
                icon: '✈️',
                hornSound: 'whistle_plane'
            },
            CARRIAGE: {
                name: 'Hansom Cab & Stallion',
                type: 'carriage',
                speed: 12,
                handling: 1.05,
                health: 220,
                enterRadius: 3.2,
                acceleration: 7,
                brakeForce: 11,
                mass: 700,
                dimensions: { w: 1.9, h: 2.2, d: 4.5 },
                color: 0x3b2413,
                icon: '🐎',
                hornSound: 'whinny_horse'
            }
        },

        // Non-Player Characters & AI Population
        NPC: {
            civilianCount: 80,
            policeCount: 15,
            monsterCount: 8,
            aiUpdateInterval: 0.5,
            detectionRadius: 30,
            wanderRadius: 35,
            fleeRadius: 25,
            civilianSpeed: 2.5,
            policeSpeed: 5.5,
            policeShootRadius: 22,
            policeAttackRadius: 2.5,
            monsterRoamRadius: 50,
            monsterAttackRadius: 3.0
        },

        // Wanted / Notoriety System
        WANTED: {
            1: {
                level: 1,
                stars: 1,
                timeout: 35,
                bounty: 50,
                policeDispatch: 2,
                arrestThreshold: 4,
                description: 'Petty Disturbance & Vagrancy'
            },
            2: {
                level: 2,
                stars: 2,
                timeout: 65,
                bounty: 150,
                policeDispatch: 4,
                arrestThreshold: 3,
                description: 'Assault, Battery & Theft'
            },
            3: {
                level: 3,
                stars: 3,
                timeout: 120,
                bounty: 400,
                policeDispatch: 7,
                arrestThreshold: 2,
                description: 'Armed Outlaw & Public Menace'
            },
            4: {
                level: 4,
                stars: 4,
                timeout: 180,
                bounty: 1000,
                policeDispatch: 10,
                arrestThreshold: 1,
                description: 'Scotland Yard High Priority Pursuit'
            },
            5: {
                level: 5,
                stars: 5,
                timeout: 300,
                bounty: 2500,
                policeDispatch: 15,
                arrestThreshold: 0,
                description: 'High Treason & Shoot-on-Sight Order'
            }
        },

        // Armory Weapons Catalog
        WEAPONS: {
            fists: {
                id: 'fists',
                name: 'Bare Knuckles',
                damage: 10,
                range: 2.0,
                ammoCapacity: 0,
                icon: '👊',
                price: 0,
                fireRate: 0.45,
                type: 'melee',
                description: 'Rough and ready London street brawling.'
            },
            knife: {
                id: 'knife',
                name: 'Bowie Trench Knife',
                damage: 25,
                range: 2.4,
                ammoCapacity: 0,
                icon: '🗡️',
                price: 25,
                fireRate: 0.35,
                type: 'melee',
                description: 'High-carbon Sheffield blade with brass guard.'
            },
            pistol: {
                id: 'pistol',
                name: '.455 Webley Revolver',
                damage: 40,
                range: 35.0,
                ammoCapacity: 6,
                icon: '🔫',
                price: 150,
                fireRate: 0.6,
                type: 'ranged',
                ammoType: 'pistol_ammo',
                description: 'Standard British officer top-break sidearm.'
            },
            shotgun: {
                id: 'shotgun',
                name: 'Coach Shotgun',
                damage: 90,
                range: 18.0,
                ammoCapacity: 2,
                icon: '💥',
                price: 350,
                fireRate: 1.0,
                type: 'ranged',
                ammoType: 'shotgun_shells',
                description: 'Sawed-off double-barrel weapon with punishing spread.'
            },
            rifle: {
                id: 'rifle',
                name: 'Lee-Metford Bolt Rifle',
                damage: 120,
                range: 75.0,
                ammoCapacity: 5,
                icon: '🎯',
                price: 600,
                fireRate: 1.4,
                type: 'ranged',
                ammoType: 'rifle_cartridges',
                description: 'Military bolt-action rifle delivering accurate long-range fire.'
            },
            holy_water: {
                id: 'holy_water',
                name: 'Consecrated Holy Water',
                damage: 85,
                range: 15.0,
                ammoCapacity: 5,
                icon: '🧪',
                price: 120,
                fireRate: 0.8,
                type: 'thrown',
                ammoType: 'holy_water',
                description: 'Blessed in the crypts of St. Dunstan. Scorches ghosts and demons.'
            },
            silver_bullets: {
                id: 'silver_bullets',
                name: 'Silver-Cast Slugs',
                damage: 150,
                range: 45.0,
                ammoCapacity: 6,
                icon: '✨',
                price: 300,
                fireRate: 0.7,
                type: 'special',
                ammoType: 'silver_rounds',
                description: 'Pure silver bullets engraved with Latin sigils against werewolves.'
            },
            flare_gun: {
                id: 'flare_gun',
                name: 'Brass Flare Gun',
                damage: 60,
                range: 40.0,
                ammoCapacity: 1,
                icon: '🔥',
                price: 200,
                fireRate: 1.5,
                type: 'ranged',
                ammoType: 'flare_cartridges',
                description: 'Shoots burning magnesium charges that blind vampires and ignite foes.'
            },
            jackal_revolver: {
                id: 'jackal_revolver',
                name: "Jack's Jackal Revolver",
                damage: 42,
                range: 60,
                ammoCapacity: 7,
                clipSize: 7,
                maxAmmo: 56,
                icon: '🔫',
                price: 0,
                fireRate: 0.28,
                type: 'ranged',
                ammoType: 'jackal_revolver',
                requiresUnlock: true,
                description: 'A quick, seven-shot pocket revolver smuggled through Grimshore Docks.'
            },
            silver_webley: {
                id: 'silver_webley',
                name: "Vulcan's Silver-Etched Webley",
                damage: 125,
                range: 75,
                ammoCapacity: 6,
                clipSize: 6,
                maxAmmo: 30,
                icon: '✨',
                price: 0,
                fireRate: 0.45,
                type: 'special',
                ammoType: 'silver_webley',
                requiresUnlock: true,
                description: 'A hand-engraved Webley whose silver cartridges can wound spectres.'
            },
            ironclad_coachgun: {
                id: 'ironclad_coachgun',
                name: "Vulcan's Ironclad Coach Gun",
                damage: 95,
                range: 26,
                ammoCapacity: 2,
                clipSize: 2,
                maxAmmo: 20,
                icon: '💥',
                price: 0,
                fireRate: 0.75,
                type: 'ranged',
                ammoType: 'ironclad_coachgun',
                spread: true,
                requiresUnlock: true,
                description: 'A reinforced double-barrel with a tighter, more forceful buckshot spread.'
            }
        },

        // Ghost & Supernatural Bestiary
        GHOST_TYPES: {
            Victorian_Specter: {
                id: 'Victorian_Specter',
                name: 'Victorian Specter',
                health: 120,
                damage: 15,
                speed: 4.5,
                weakness: 'holy_water',
                icon: '👻',
                description: 'Translucent apparition of Whitechapel souls clinging to earthly despair.'
            },
            Werewolf: {
                id: 'Werewolf',
                name: 'Blackwood Werewolf',
                health: 300,
                damage: 30,
                speed: 8.5,
                weakness: 'silver_bullets',
                icon: '🐺',
                description: 'Fierce cursed lycanthrope prowling the misted woods and bogs.'
            },
            Vampire: {
                id: 'Vampire',
                name: 'Aristocrat Vampire',
                health: 220,
                damage: 25,
                speed: 7.0,
                weakness: 'flare_gun',
                icon: '🧛',
                description: 'Ancient bloodline aristocrat endowed with dark speed and hypno-claws.'
            },
            Demon: {
                id: 'Demon',
                name: 'Underworld Behemoth',
                health: 450,
                damage: 40,
                speed: 5.0,
                weakness: 'holy_water',
                icon: '👹',
                description: 'Hellspawned brute summoned by the Blackwood cult rituals.'
            },
            Banshee: {
                id: 'Banshee',
                name: 'Highgate Banshee',
                health: 180,
                damage: 20,
                speed: 6.5,
                weakness: 'silver_bullets',
                icon: '🧝‍♀️',
                description: 'Wailing spirit whose ungodly screech rends flesh and drains sanity.'
            }
        },

        // Shop Inventories
        SHOPS: {
            WEAPON_SHOP: [
                {
                    id: 'shop_knife',
                    name: 'Bowie Trench Knife',
                    price: 25,
                    icon: '🗡️',
                    description: 'Sturdy steel blade with brass knuckles on the hilt.',
                    effect: { weapon: 'knife' }
                },
                {
                    id: 'shop_pistol',
                    name: '.455 Webley Revolver',
                    price: 150,
                    icon: '🔫',
                    description: 'Standard 6-shot British officer revolver.',
                    effect: { weapon: 'pistol' }
                },
                {
                    id: 'shop_shotgun',
                    name: 'Double-Barrel Coach Shotgun',
                    price: 350,
                    icon: '💥',
                    description: 'Devastating buckshot power at point-blank range.',
                    effect: { weapon: 'shotgun' }
                },
                {
                    id: 'shop_rifle',
                    name: 'Lee-Metford Bolt Rifle',
                    price: 600,
                    icon: '🎯',
                    description: '5-round magazine rifle with extreme kinetic range.',
                    effect: { weapon: 'rifle' }
                },
                {
                    id: 'shop_holy_water',
                    name: 'Holy Water Phials (x3)',
                    price: 80,
                    icon: '🧪',
                    description: 'Three flasks of consecrated water to purge unholy specters.',
                    effect: { weapon: 'holy_water', ammo: 'holy_water', count: 3 }
                },
                {
                    id: 'shop_silver_bullets',
                    name: 'Silver Bullets (Box of 12)',
                    price: 180,
                    icon: '✨',
                    description: 'Carved silver slugs that pierce lycanthrope hide.',
                    effect: { weapon: 'silver_bullets', ammo: 'silver_rounds', count: 12 }
                },
                {
                    id: 'shop_flare_gun',
                    name: 'Brass Flare Gun & Cartridges',
                    price: 200,
                    icon: '🔥',
                    description: 'Signal flare that bursts into daylight-like flame.',
                    effect: { weapon: 'flare_gun', ammo: 'flare_cartridges', count: 3 }
                },
                {
                    id: 'shop_pistol_ammo',
                    name: '.455 Revolver Cartridges (x24)',
                    price: 40,
                    icon: '📦',
                    description: 'Box of lead bullets for Webley sidearm.',
                    effect: { ammo: 'pistol_ammo', count: 24 }
                },
                {
                    id: 'shop_shotgun_shells',
                    name: 'Shotgun Shells (x16)',
                    price: 50,
                    icon: '📦',
                    description: 'Heavy paper-cased buckshot cartridges.',
                    effect: { ammo: 'shotgun_shells', count: 16 }
                },
                {
                    id: 'shop_rifle_rounds',
                    name: 'Lee-Metford Cartridges (x20)',
                    price: 70,
                    icon: '📦',
                    description: '.303 caliber full metal jacket ammunition.',
                    effect: { ammo: 'rifle_cartridges', count: 20 }
                }
            ],
            FOOD_SHOP: [
                {
                    id: 'food_pie',
                    name: 'Hot Mutton Pie',
                    price: 5,
                    icon: '🥧',
                    description: 'Warm crust filled with minced meat and gravy. Restores hunger and health.',
                    effect: { hunger: 40, health: 15 }
                },
                {
                    id: 'food_bread',
                    name: 'Loaf of Rye Bread',
                    price: 2,
                    icon: '🍞',
                    description: 'Hearty day-old rye loaf baked on cobblestone hearths.',
                    effect: { hunger: 25, health: 5 }
                },
                {
                    id: 'food_roast',
                    name: 'Roasted Leg of Lamb',
                    price: 14,
                    icon: '🍖',
                    description: 'Succulent roasted meat seasoned with salt and thyme.',
                    effect: { hunger: 75, health: 35 }
                },
                {
                    id: 'food_gin',
                    name: 'Bottle of London Dry Gin',
                    price: 8,
                    icon: '🍾',
                    description: 'Strong juniper liquor. Steels frayed nerves but drains stamina.',
                    effect: { sanity: 30, stamina: -15, hunger: -5 }
                },
                {
                    id: 'food_tea',
                    name: 'Piping Hot Black Tea',
                    price: 3,
                    icon: '☕',
                    description: 'Strong Earl Grey tea that sharpens reflexes and restores vitality.',
                    effect: { stamina: 40, sanity: 15 }
                },
                {
                    id: 'food_fish',
                    name: 'Smoked Thames Kipper',
                    price: 6,
                    icon: '🐟',
                    description: 'Smoked fish preserved in coarse rock salt.',
                    effect: { hunger: 35, health: 10 }
                },
                {
                    id: 'food_tonic',
                    name: 'Apothecary Restorative Tonic',
                    price: 25,
                    icon: '🍶',
                    description: 'Laudanum-infused herbal blend. Heals heavy wounds and restores mind.',
                    effect: { health: 65, sanity: 45 }
                },
                {
                    id: 'food_pudding',
                    name: 'Spiced Plum Pudding',
                    price: 7,
                    icon: '🍮',
                    description: 'Traditional suet pudding steeped with currants and brandy.',
                    effect: { hunger: 45, stamina: 20 }
                }
            ],
            CLOTHES_SHOP: [
                {
                    id: 'cloth_cap',
                    name: 'Tweed Flat Cap',
                    price: 15,
                    icon: '🧢',
                    description: 'Woven wool cap favored by London dockers and detectives.',
                    effect: { style: 10, armor: 2 }
                },
                {
                    id: 'cloth_tophat',
                    name: 'Silk Gentleman’s Top Hat',
                    price: 65,
                    icon: '🎩',
                    description: 'Polished silk hat commanding prestige and high society manners.',
                    effect: { style: 35, charisma: 15 }
                },
                {
                    id: 'cloth_trench',
                    name: 'Investigator\'s Waxed Trenchcoat',
                    price: 120,
                    icon: '🧥',
                    description: 'Water-repellent trenchcoat lined with deep hidden ammo pockets.',
                    effect: { armor: 15, inventoryBonus: 2 }
                },
                {
                    id: 'cloth_tailcoat',
                    name: 'Aristocrat Velvet Tailcoat',
                    price: 220,
                    icon: '👔',
                    description: 'Fine crimson velvet evening wear worn by high society elites.',
                    effect: { style: 60, sanityResist: 0.15 }
                },
                {
                    id: 'cloth_boots',
                    name: 'Reinforced Riding Boots',
                    price: 45,
                    icon: '👢',
                    description: 'Polished leather boots that soften footsteps and prolong sprints.',
                    effect: { sprintCostReduction: 0.2 }
                },
                {
                    id: 'cloth_hunter',
                    name: 'Monster Hunter\'s Greatcoat',
                    price: 280,
                    icon: '🧥',
                    description: 'Hardened leather coat reinforced with silver studs against beast claws.',
                    effect: { armor: 30, damageReduction: 0.2 }
                },
                {
                    id: 'cloth_plague_mask',
                    name: 'Herbal Plague Doctor Mask',
                    price: 175,
                    icon: '🎭',
                    description: 'Beaked leather mask stuffed with dried lavender and rosemary.',
                    effect: { sanityResist: 0.4, fogResist: 0.3 }
                }
            ],
            GYM: [
                {
                    id: 'gym_bareknuckle',
                    name: 'Queensberry Bare-Knuckle Drill',
                    price: 60,
                    icon: '🥊',
                    description: 'Rigorous sparring rounds. Permanently enhances physical striking power.',
                    effect: { stat: 'strength', value: 2, bonusDamage: 4 }
                },
                {
                    id: 'gym_roadwork',
                    name: 'Morning Fog Roadwork Sprinting',
                    price: 50,
                    icon: '🏃',
                    description: 'Endurance running across London bridges. Increases max stamina and sprint speed.',
                    effect: { stat: 'agility', value: 2, maxStamina: 15 }
                },
                {
                    id: 'gym_heavyweight',
                    name: 'Cast-Iron Dumbbell Conditioning',
                    price: 75,
                    icon: '🏋️',
                    description: 'Heavy lifting regimens that fortify bone density and maximum health.',
                    effect: { stat: 'endurance', value: 2, maxHealth: 20 }
                },
                {
                    id: 'gym_ironjaw',
                    name: 'Iron Jaw Pugilist Toughness',
                    price: 90,
                    icon: '💪',
                    description: 'Learn to absorb devastating blunt punches without flinching or stumbling.',
                    effect: { damageReduction: 0.08, maxHealth: 25 }
                },
                {
                    id: 'gym_gloves',
                    name: 'Weighted Leather Brawling Mitts',
                    price: 35,
                    icon: '🥊',
                    description: 'Reinforced leather mitts tailored for brutal alley skirmishes.',
                    effect: { unarmedBonus: 10 }
                }
            ]
        },

        // Map Landmarks & Interactive Buildings
        BUILDINGS: [
            {
                name: 'City Hall',
                type: 'city_hall',
                position: { x: 0, y: 0, z: 650 },
                size: { x: 50, y: 28, z: 40 },
                color: 0x4a4238,
                icon: '🏛️',
                description: 'The neoclassical seat of municipal governance in Grimshore.'
            },
            {
                name: 'Police Station',
                type: 'police_station',
                position: { x: 120, y: 0, z: 580 },
                size: { x: 34, y: 16, z: 28 },
                color: 0x2b3848,
                icon: '👮',
                description: 'Metropolitan Constabulary precinct and interrogation lockup.'
            },
            {
                name: 'Prison/Gaol',
                type: 'gaol',
                position: { x: 220, y: 0, z: 720 },
                size: { x: 55, y: 22, z: 50 },
                color: 0x33302c,
                icon: '⛓️',
                description: 'Grimshore Bridewell Gaol, fortified with iron bars and high stone bastions.'
            },
            {
                name: 'Hospital',
                type: 'hospital',
                position: { x: -140, y: 0, z: 540 },
                size: { x: 42, y: 20, z: 36 },
                color: 0x5a5046,
                icon: '🏥',
                description: 'Grimshore Royal Infirmary for treating ghastly ailments and wounds.'
            },
            {
                name: 'Mall',
                type: 'mall',
                position: { x: -80, y: 0, z: 680 },
                size: { x: 60, y: 18, z: 35 },
                color: 0x483a2c,
                icon: '🛍️',
                description: 'The Victorian Arcade: a grand glass-roofed avenue of merchants.'
            },
            {
                name: 'Gym',
                type: 'gym',
                position: { x: 90, y: 0, z: 660 },
                size: { x: 28, y: 14, z: 24 },
                color: 0x523f30,
                icon: '🥊',
                description: 'Pugilist Boxing Club and Gentleman’s Gymnasium.'
            },
            {
                name: 'School',
                type: 'school',
                position: { x: -160, y: 0, z: 650 },
                size: { x: 38, y: 16, z: 30 },
                color: 0x4a3c30,
                icon: '🏫',
                description: 'St. Jude’s Academy for Young Scholars.'
            },
            {
                name: 'College',
                type: 'college',
                position: { x: 160, y: 0, z: 460 },
                size: { x: 45, y: 24, z: 40 },
                color: 0x3b332c,
                icon: '🎓',
                description: 'Royal Occult College of London, preserving esoteric codices.'
            },
            {
                name: 'Weapon Shop',
                type: 'weapon_shop',
                position: { x: 50, y: 0, z: 520 },
                size: { x: 22, y: 12, z: 20 },
                color: 0x3d352b,
                icon: '🔫',
                description: 'Cogsworth Gunsmith & Munitions Armory.'
            },
            {
                name: 'Food Shop',
                type: 'food_shop',
                position: { x: -60, y: 0, z: 490 },
                size: { x: 22, y: 12, z: 20 },
                color: 0x503e2c,
                icon: '🍞',
                description: 'Mrs. Higgins’ Bakery and Colonial Provisions.'
            },
            {
                name: 'Clothes Shop',
                type: 'clothes_shop',
                position: { x: -30, y: 0, z: 530 },
                size: { x: 22, y: 12, z: 20 },
                color: 0x44362a,
                icon: '🎩',
                description: 'Savile Row Victorian Tailors and Haberdashery.'
            },
            {
                name: 'Pub 1: The Black Dog Tavern',
                type: 'pub',
                position: { x: 70, y: 0, z: 600 },
                size: { x: 26, y: 14, z: 22 },
                color: 0x38281a,
                icon: '🍺',
                description: 'Rowdy taproom frequented by dockers and private investigators.'
            },
            {
                name: 'Pub 2: The Drowned Sailor Inn',
                type: 'pub',
                position: { x: -180, y: 0, z: 460 },
                size: { x: 28, y: 14, z: 24 },
                color: 0x2d2c28,
                icon: '🍻',
                description: 'Wharfside drinking hall smelling of salt, ale, and tobacco.'
            },
            {
                name: 'Pub 3: The Hangman\'s Rest',
                type: 'pub',
                position: { x: 180, y: 0, z: 620 },
                size: { x: 24, y: 13, z: 22 },
                color: 0x30241b,
                icon: '🍷',
                description: 'Dimly lit sanctuary for bounty hunters and gravediggers.'
            },
            {
                name: 'Church 1: St. Dunstan\'s Parish',
                type: 'church',
                position: { x: -100, y: 0, z: 400 },
                size: { x: 36, y: 35, z: 55 },
                color: 0x4d4740,
                icon: '⛪',
                description: 'Ancient stone gothic church with consecrated vaults.'
            },
            {
                name: 'Church 2: All Hallows Abbey',
                type: 'church',
                position: { x: 110, y: 0, z: 380 },
                size: { x: 42, y: 40, z: 60 },
                color: 0x3f3c38,
                icon: '✝️',
                description: 'Monastic abbey renowned for its relics and cloistered gardens.'
            },
            {
                name: 'Train Station',
                type: 'train_station',
                position: { x: 300, y: 0, z: 500 },
                size: { x: 65, y: 22, z: 45 },
                color: 0x453830,
                icon: '🚂',
                description: 'Grimshore Central Railway Terminus connecting to mainland London.'
            },
            {
                name: 'Tram Station',
                type: 'tram_station',
                position: { x: -200, y: 0, z: 580 },
                size: { x: 40, y: 14, z: 32 },
                color: 0x3c3832,
                icon: '🚋',
                description: 'South Market Tramway Car Depôt and switching roundhouse.'
            },
            {
                name: 'Airport',
                type: 'airport',
                position: { x: -700, y: 0, z: -600 },
                size: { x: 70, y: 16, z: 50 },
                color: 0x3f3d36,
                icon: '✈️',
                description: 'Westfield Pioneer Aerodrome and experimental airship hangar.'
            },
            {
                name: 'Haunted Mansion',
                type: 'mansion',
                position: { x: 0, y: 0, z: -400 },
                size: { x: 80, y: 45, z: 70 },
                color: 0x1f1917,
                icon: '🏰',
                description: 'Blackwood Haunted Manor — epicenter of the dark London curse.'
            },
            {
                name: 'North Beach Pier',
                type: 'pier',
                position: { x: 0, y: 0, z: -850 },
                size: { x: 25, y: 6, z: 120 },
                color: 0x3a3024,
                icon: '⚓',
                description: 'North Pier extending into the icy, fog-shrouded coastal waves.'
            },
            {
                name: 'East Beach Pier',
                type: 'pier',
                position: { x: 850, y: 0, z: 100 },
                size: { x: 120, y: 6, z: 28 },
                color: 0x352b20,
                icon: '⚓',
                description: 'East Pier loading dock for coal ships and clandestine cargo.'
            },
            {
                name: 'West Beach Pier',
                type: 'pier',
                position: { x: -850, y: 0, z: 100 },
                size: { x: 120, y: 6, z: 28 },
                color: 0x33281c,
                icon: '⚓',
                description: 'West Boardwalk Promenade Pier weathered by Atlantic salt spray.'
            }
        ],

        // Comprehensive 100 Missions Arc (Acts I to V)
        MISSIONS: [
            // ACT I: THE AWAKENING IN WHITECHAPEL (1-20)
            {
                id: 1,
                name: 'Disembarkation at Grimshore',
                act: 1,
                description: 'Step off the paddle steamer into the icy London fog and report to Harbour Master Crowley.',
                objective: 'Meet Harbour Master Crowley at North Beach Pier',
                reward: { money: 50, xp: 50 },
                type: 'explore'
            },
            {
                id: 2,
                name: 'The Scotland Yard Briefing',
                act: 1,
                description: 'Chief Inspector Finch awaits your arrival at the Metropolitan Police precinct with your badge.',
                objective: 'Confer with Inspector Finch at the Police Station',
                reward: { money: 60, xp: 60 },
                type: 'talk'
            },
            {
                id: 3,
                name: 'A Pint at The Black Dog',
                act: 1,
                description: 'Gather rumors regarding phantom carriage sightings and missing dock workers from the patrons.',
                objective: 'Visit The Black Dog Tavern and eavesdrop on the bar regulars',
                reward: { money: 75, xp: 70 },
                type: 'talk'
            },
            {
                id: 4,
                name: 'Cloven Footprints in the Cobblestones',
                act: 1,
                description: 'Strange unearthly tracks have been stamped into the muddy cobblestone alleys near the South Market.',
                objective: 'Inspect 3 distinct sets of cloven tracks in the South Market alleyways',
                reward: { money: 80, xp: 80 },
                type: 'investigate'
            },
            {
                id: 5,
                name: 'The Ransacked Medical Cart',
                act: 1,
                description: 'Grave looters raided the infirmary wagon carrying chloroform and surgical carbolic acid.',
                objective: 'Recover 3 crates of medical supplies and deliver them to the Hospital',
                reward: { money: 100, xp: 90 },
                type: 'deliver'
            },
            {
                id: 6,
                name: 'Whitechapel Brawlers',
                act: 1,
                description: 'A gang of rough cutthroats is extorting merchants in front of the Victorian Arcade.',
                objective: 'Defeat 4 street toughs outside the Victorian Arcade',
                reward: { money: 120, xp: 110 },
                type: 'combat'
            },
            {
                id: 7,
                name: 'Hansom Cab Commandeer',
                act: 1,
                description: 'High-priority court transcripts must reach the railway terminus before the evening train departs.',
                objective: 'Drive a Hansom Carriage safely to the Railway Station',
                reward: { money: 110, xp: 100 },
                type: 'drive'
            },
            {
                id: 8,
                name: 'Curfew Enforcer',
                act: 1,
                description: 'The City Magistrate declared a strict martial curfew following nightfall murders.',
                objective: 'Patrol City Hall square for 60 seconds without being incapacitated',
                reward: { money: 125, xp: 120 },
                type: 'patrol'
            },
            {
                id: 9,
                name: 'Mrs. Higgins\' Bread Rations',
                act: 1,
                description: 'The community bakery is running dry of milled grain amid transport blockades.',
                objective: 'Deliver two sacks of rye flour to Mrs. Higgins\' Food Shop',
                reward: { money: 100, xp: 95 },
                type: 'deliver'
            },
            {
                id: 10,
                name: 'Cemetery Shrouds at St. Dunstan\'s',
                act: 1,
                description: 'Gravediggers fled the cemetery gates after witnessing floating cerements above open graves.',
                objective: 'Patrol the churchyard grounds of St. Dunstan\'s Parish Church',
                reward: { money: 130, xp: 130 },
                type: 'patrol'
            },
            {
                id: 11,
                name: 'Apothecary\'s Ward Reagents',
                act: 1,
                description: 'Apothecary needs sulfur and crushed nightshade to brew warding incense against phantoms.',
                objective: 'Collect 4 sulfur jars stored near the industrial warehouses',
                reward: { money: 140, xp: 140 },
                type: 'collect'
            },
            {
                id: 12,
                name: 'Cogsworth\'s Munitions Test',
                act: 1,
                description: 'Equip yourself with a proper service sidearm before venturing past the safety of gaslit streets.',
                objective: 'Visit the Weapon Shop and inspect the Webley Revolver',
                reward: { money: 150, xp: 150 },
                type: 'talk'
            },
            {
                id: 13,
                name: 'The First Manifestation',
                act: 1,
                description: 'A translucent Victorian specter materialized beneath the flickering streetlamp on Elm Street.',
                objective: 'Defeat 1 Victorian Specter using firearms or consecrated holy water',
                reward: { money: 175, xp: 180 },
                type: 'combat'
            },
            {
                id: 14,
                name: 'Secret Telegram from Whitehall',
                act: 1,
                description: 'A coded diplomatic wire from the Home Office has arrived at the telegraph desk.',
                objective: 'Deliver the confidential telegram to Chief Constable Vance at the Police Station',
                reward: { money: 160, xp: 160 },
                type: 'deliver'
            },
            {
                id: 15,
                name: 'Racket at the Tramway Depôt',
                act: 1,
                description: 'Drunken dockworkers armed with bludgeons are blockading the morning commuter cars.',
                objective: 'Defeat 5 dock brawlers at the South Market Tram Depôt',
                reward: { money: 190, xp: 190 },
                type: 'combat'
            },
            {
                id: 16,
                name: 'The Vicar\'s Holy Warning',
                act: 1,
                description: 'Father Thomas of St. Dunstan\'s reports the church stone font turned to dark stagnant blood.',
                objective: 'Speak with Father Thomas inside St. Dunstan\'s Parish Church',
                reward: { money: 180, xp: 180 },
                type: 'talk'
            },
            {
                id: 17,
                name: 'Midnight Chimes of the Damned',
                act: 1,
                description: 'The ancient belfry rings frantically at 3 AM despite the bell-rope being tied down.',
                objective: 'Ascend the church tower and dispel the phantom poltergeist',
                reward: { money: 210, xp: 210 },
                type: 'investigate'
            },
            {
                id: 18,
                name: 'Morgue Slabs Awakening',
                act: 1,
                description: 'Hospital nurses heard thrashing from the chilled basement vaults where cold bodies rest.',
                objective: 'Survive 60 seconds inside the Infirmary courtyard against restless ghouls',
                reward: { money: 230, xp: 230 },
                type: 'survive'
            },
            {
                id: 19,
                name: 'Blood on the Tram Rails',
                act: 1,
                description: 'An abandoned tramcar was discovered smeared with crimson gore; its driver is missing.',
                objective: 'Inspect the abandoned tramcar and collect the conductor\'s bloodied journal',
                reward: { money: 220, xp: 220 },
                type: 'investigate'
            },
            {
                id: 20,
                name: 'The Séance of Madame Zara',
                act: 1,
                description: 'A fraudulent spiritualist unleashed a raging demonic wraith in her parlour.',
                objective: 'Defeat Madame Zara\'s Unleashed Specter Boss',
                reward: { money: 300, xp: 300 },
                type: 'boss'
            },

            // ACT II: THE SHADOWED THAMES & SUNKEN RELICS (21-40)
            {
                id: 21,
                name: 'The Drowned Sailor\'s Warning',
                act: 2,
                description: 'An old whaler at the Drowned Sailor Inn claims coastal phantoms lure ships onto jagged shoals.',
                objective: 'Confer with the grizzled sea dog at The Drowned Sailor Inn',
                reward: { money: 240, xp: 240 },
                type: 'talk'
            },
            {
                id: 22,
                name: 'Contraband on East Beach Pier',
                act: 2,
                description: 'Smugglers are unloading wooden crates bearing occult sigils and Egyptian mummy dust.',
                objective: 'Confiscate 4 contraband relic crates from East Beach Pier',
                reward: { money: 260, xp: 250 },
                type: 'collect'
            },
            {
                id: 23,
                name: 'The Thornycroft Steam Haul',
                act: 2,
                description: 'Heavy iron barricades must be hauled from the railway station to fortify the municipal gaol.',
                objective: 'Drive the Thornycroft Steam Lorry to Grimshore Gaol',
                reward: { money: 270, xp: 260 },
                type: 'drive'
            },
            {
                id: 24,
                name: 'Shoal Ghouls of the Thames',
                act: 2,
                description: 'Mud-covered corpses have crawled onto the sandy flats of East Pier looking for prey.',
                objective: 'Eliminate 4 coastal ghouls on the East Pier shore',
                reward: { money: 290, xp: 280 },
                type: 'combat'
            },
            {
                id: 25,
                name: 'Secret Ledger of City Hall',
                act: 2,
                description: 'City aldermen signed secret property deeds transferring northern woodlands to Lord Blackwood.',
                objective: 'Retrieve the sealed council ledger from City Hall records room',
                reward: { money: 320, xp: 300 },
                type: 'investigate'
            },
            {
                id: 26,
                name: 'The Coroner\'s Crypt',
                act: 2,
                description: 'Dr. Watson needs you to verify that corpses from the Thames drowned naturally rather than from fang wounds.',
                objective: 'Examine the 3 examination tables in the Infirmary mortuary',
                reward: { money: 310, xp: 300 },
                type: 'investigate'
            },
            {
                id: 27,
                name: 'Runaway Iron Duke',
                act: 2,
                description: 'A driverless locomotive is racing down the track towards the Central Railway Terminus.',
                objective: 'Reach the Train Station and engage the emergency steam pressure lever',
                reward: { money: 350, xp: 340 },
                type: 'drive'
            },
            {
                id: 28,
                name: 'Dockside Ambush',
                act: 2,
                description: 'Cultist dockworkers armed with boat-hooks have set an ambush between maritime warehouses.',
                objective: 'Survive the ambush and eliminate 6 cultist dockers',
                reward: { money: 340, xp: 330 },
                type: 'combat'
            },
            {
                id: 29,
                name: 'Consecrated Tide Salt',
                act: 2,
                description: 'Church deacons require unrefined sea salt blessed in high tide to form protective barrier circles.',
                objective: 'Collect 4 jars of consecrated tide salt along the North Beach coast',
                reward: { money: 330, xp: 320 },
                type: 'collect'
            },
            {
                id: 30,
                name: 'The Hangman\'s Last Confession',
                act: 2,
                description: 'The retired executioner at The Hangman\'s Rest knows whose ghost haunts the town gallows.',
                objective: 'Interview Executioner Ketch at The Hangman\'s Rest',
                reward: { money: 320, xp: 310 },
                type: 'talk'
            },
            {
                id: 31,
                name: 'The Gaslamp Extinguisher',
                act: 2,
                description: 'A shadowy saboteur is shutting down municipal gas valves, cloaking entire city blocks in gloom.',
                objective: 'Relight 4 sabotaged gaslamps in the city center',
                reward: { money: 350, xp: 340 },
                type: 'investigate'
            },
            {
                id: 32,
                name: 'Escorting the Chief Magistrate',
                act: 2,
                description: 'Highwaymen and cultists intend to assassinate Magistrate Sterling en route to City Hall.',
                objective: 'Escort the Magistrate\'s Hansom Cab across the city',
                reward: { money: 380, xp: 360 },
                type: 'patrol'
            },
            {
                id: 33,
                name: 'Mutiny on West Beach Pier',
                act: 2,
                description: 'Crazed sailors barricaded West Pier demanding living human sacrifices to feed the deep sea spirits.',
                objective: 'Clear 6 mutinous sailors on West Beach Pier',
                reward: { money: 370, xp: 360 },
                type: 'combat'
            },
            {
                id: 34,
                name: 'The Alchemical Silver Crucible',
                act: 2,
                description: 'The Gunsmith needs an alchemical heat-resistant crucible from the Occult College.',
                objective: 'Retrieve the silver crucible from the Royal Occult College laboratory',
                reward: { money: 360, xp: 350 },
                type: 'collect'
            },
            {
                id: 35,
                name: 'Gaol Medical Manifests',
                act: 2,
                description: 'Transport psychological examination records of criminally insane cultists from the Gaol to the Hospital.',
                objective: 'Deliver the Gaol medical files to the Infirmary',
                reward: { money: 350, xp: 340 },
                type: 'deliver'
            },
            {
                id: 36,
                name: 'Warehouse of the Damned',
                act: 2,
                description: 'Textile warehouses near the canal have been taken over by vengeful Victorian specters.',
                objective: 'Purge 3 Victorian Specters in the south warehouses',
                reward: { money: 400, xp: 390 },
                type: 'combat'
            },
            {
                id: 37,
                name: 'Bounty: The Ripper\'s Disciple',
                act: 2,
                description: 'A deranged butcher carving gruesome runes into his victims stalks the alleys of Grimshore.',
                objective: 'Track down and neutralize the Ripper Disciple near the slaughterhouse',
                reward: { money: 450, xp: 420 },
                type: 'bounty'
            },
            {
                id: 38,
                name: 'Ghost Tram of the 3:15',
                act: 2,
                description: 'A phantom streetcar glowing with green spectral fire is cruising the midnight tracks.',
                objective: 'Survive 90 seconds while fighting spectral riders at the Tram Station',
                reward: { money: 440, xp: 420 },
                type: 'survive'
            },
            {
                id: 39,
                name: 'Deciphering the Cursed Glyphs',
                act: 2,
                description: 'Professor Armitage at the Occult College needs charcoal rubbings from ancient Celtic boundary stones.',
                objective: 'Collect 3 charcoal stone rubbings from monuments around the city perimeter',
                reward: { money: 420, xp: 400 },
                type: 'investigate'
            },
            {
                id: 40,
                name: 'The Thames River Abomination',
                act: 2,
                description: 'A gargantuan river banshee rises from the muddy Thames delta to drown the living.',
                objective: 'Defeat the Thames Banshee Boss on the North Beach shoreline',
                reward: { money: 550, xp: 500 },
                type: 'boss'
            },

            // ACT III: THE CURSED WILDERNESS & BLACKWOOD GROVE (41-60)
            {
                id: 41,
                name: 'Breaching the Northern Boundary',
                act: 3,
                description: 'Leave the safety of gaslit London streets and step into the fog-choked jungle north of the city.',
                objective: 'Reach the Jungle Center outpost marker',
                reward: { money: 460, xp: 450 },
                type: 'explore'
            },
            {
                id: 42,
                name: 'Whispers in the Thicket',
                act: 3,
                description: 'Unholy voices echo between the twisted roots and briars of Blackwood Grove.',
                objective: 'Locate 3 ancient sacrificial altar stones in the jungle',
                reward: { money: 480, xp: 460 },
                type: 'investigate'
            },
            {
                id: 43,
                name: 'Beast of Blackwood Grove',
                act: 3,
                description: 'A terrifying werewolf ambushed a royal mail carriage traveling through the dark pines.',
                objective: 'Track and slay 1 Werewolf using silver ammunition or melee',
                reward: { money: 520, xp: 500 },
                type: 'combat'
            },
            {
                id: 44,
                name: 'The Hermit\'s Ruined Shack',
                act: 3,
                description: 'An eccentric botanist who studied lycanthropy roots left his field notes in a forest hovel.',
                objective: 'Search the ruined hermit shack and retrieve the Lycanthrope Research Diary',
                reward: { money: 490, xp: 470 },
                type: 'collect'
            },
            {
                id: 45,
                name: 'Kerosene for the Forest Watchtower',
                act: 3,
                description: 'The searchlight watchtower keeps wolves and ghouls from creeping towards town.',
                objective: 'Deliver 3 drums of kerosene to the Forest Watchtower',
                reward: { money: 500, xp: 480 },
                type: 'deliver'
            },
            {
                id: 46,
                name: 'Trail of Torn Velvet',
                act: 3,
                description: 'A schoolmaster\'s daughter from St. Jude\'s was dragged into the dark woods.',
                objective: 'Follow the trail of torn dress ribbons into the northern pines',
                reward: { money: 510, xp: 490 },
                type: 'investigate'
            },
            {
                id: 47,
                name: 'Howling in the Chill Dark',
                act: 3,
                description: 'A pack of predatory monsters has encircled your position in the jungle clearing.',
                objective: 'Survive 90 seconds against stalking predators in the jungle',
                reward: { money: 550, xp: 530 },
                type: 'survive'
            },
            {
                id: 48,
                name: 'Silver Foundry Ore Delivery',
                act: 3,
                description: 'Deliver refined silver ingots to Cogsworth so silver-cast bullets can be cast.',
                objective: 'Deliver the silver ingots to Cogsworth Weapon Shop',
                reward: { money: 540, xp: 520 },
                type: 'deliver'
            },
            {
                id: 49,
                name: 'The Druidic Stone Circle',
                act: 3,
                description: 'Ancient monolithic stones hum with eldritch vibration beneath the moon.',
                objective: 'Locate and inspect all 4 standing stones in the ancient circle',
                reward: { money: 560, xp: 540 },
                type: 'explore'
            },
            {
                id: 50,
                name: 'Culling the Werewolf Pack',
                act: 3,
                description: 'Multiple ravenous beasts are closing in on the forest logging camp.',
                objective: 'Eliminate 3 Werewolves in Blackwood Grove',
                reward: { money: 620, xp: 600 },
                type: 'combat'
            },
            {
                id: 51,
                name: 'The Vanished Constables',
                act: 3,
                description: 'A patrol of four Metropolitan police officers never returned from their woods assignment.',
                objective: 'Locate the bodies of the fallen officers and recover their silver badges',
                reward: { money: 580, xp: 560 },
                type: 'investigate'
            },
            {
                id: 52,
                name: 'The Forester\'s Last Testament',
                act: 3,
                description: 'Deliver the dying forester\'s farewell message to his sister teaching at St. Jude\'s School.',
                objective: 'Deliver the sealed letter to St. Jude\'s Academy',
                reward: { money: 570, xp: 550 },
                type: 'deliver'
            },
            {
                id: 53,
                name: 'Blighted Briar Cleansing',
                act: 3,
                description: 'Blood-drinking brambles have choked the cart road leading towards the Aerodrome.',
                objective: 'Destroy 4 blighted bramble growths using fire or shotgun blasts',
                reward: { money: 600, xp: 580 },
                type: 'combat'
            },
            {
                id: 54,
                name: 'Westfield Aerodrome Distress Signal',
                act: 3,
                description: 'A red emergency signal flare was spotted rising above the airfield hangar.',
                objective: 'Travel to Westfield Aerodrome and investigate the aircraft hangar',
                reward: { money: 620, xp: 600 },
                type: 'explore'
            },
            {
                id: 55,
                name: 'Salvaging the Crashed Monoplane',
                act: 3,
                description: 'An experimental aircraft crashed along the runway perimeter carrying warding crystals.',
                objective: 'Retrieve the undamaged compass and ward crystals from the wreckage',
                reward: { money: 640, xp: 620 },
                type: 'collect'
            },
            {
                id: 56,
                name: 'The Pioneer Aerial Reconnaissance',
                act: 3,
                description: 'Take to the skies in the Pioneer Monoplane to chart the mansion\'s occult defensive perimeter.',
                objective: 'Fly the Monoplane across the northern forest zone',
                reward: { money: 700, xp: 680 },
                type: 'drive'
            },
            {
                id: 57,
                name: 'Mire of the Howling Dead',
                act: 3,
                description: 'Bog specters emerge from stagnant marsh pools south of the Haunted Mansion.',
                objective: 'Defeat 4 Bog Specters in the marshland',
                reward: { money: 660, xp: 640 },
                type: 'combat'
            },
            {
                id: 58,
                name: 'The Amulet of St. Columba',
                act: 3,
                description: 'An ancient relic of Irish monks is buried beneath the elder weeping willow.',
                objective: 'Unearth the sacred St. Columba Amulet from the root mound',
                reward: { money: 680, xp: 650 },
                type: 'collect'
            },
            {
                id: 59,
                name: 'Siege at the Timber Fort',
                act: 3,
                description: 'Woodcutters and scouts are trapped inside the logging outpost by snarling beasts.',
                objective: 'Defend the Timber Outpost for 2 minutes against waves of monsters',
                reward: { money: 750, xp: 720 },
                type: 'survive'
            },
            {
                id: 60,
                name: 'Fenrir, Alpha of Blackwood',
                act: 3,
                description: 'The ancient monstrous alpha werewolf emerges from his subterranean den.',
                objective: 'Slay the Alpha Werewolf Boss in Blackwood Grove',
                reward: { money: 900, xp: 850 },
                type: 'boss'
            },

            // ACT IV: THE CRIMSON BLOOD MOON (61-80)
            {
                id: 61,
                name: 'The Ominous Red Moon',
                act: 4,
                description: 'The moon turns blood-red, driving all creatures into ravenous bloodlust.',
                objective: 'Survey the town center under the blood eclipse',
                reward: { money: 750, xp: 720 },
                type: 'explore'
            },
            {
                id: 62,
                name: 'Gaol Cell Uprising',
                act: 4,
                description: 'Cultist inmates broke their cell locks and slaughtered their gaolers.',
                objective: 'Clear 5 violent escaped inmates inside Grimshore Gaol',
                reward: { money: 800, xp: 760 },
                type: 'combat'
            },
            {
                id: 63,
                name: 'Warden Blackwood\'s Dark Confession',
                act: 4,
                description: 'The wounded prison warden confesses he provided human prisoners to the mansion.',
                objective: 'Interrogate Warden Blackwood in his private gaol office',
                reward: { money: 780, xp: 740 },
                type: 'talk'
            },
            {
                id: 64,
                name: 'Smuggling the Reliquary Cross',
                act: 4,
                description: 'Transport the Golden Reliquary Cross from All Hallows Abbey to St. Dunstan\'s Church.',
                objective: 'Deliver the Golden Cross without dying to roaming beasts',
                reward: { money: 820, xp: 780 },
                type: 'deliver'
            },
            {
                id: 65,
                name: 'Vampire Coven in the Sewers',
                act: 4,
                description: 'Aristocrat blood-drinkers have taken refuge in the storm overflow conduits.',
                objective: 'Eliminate 2 Vampires nesting beneath the city streets',
                reward: { money: 880, xp: 850 },
                type: 'combat'
            },
            {
                id: 66,
                name: 'Invitation to Lord Ruthven\'s Salon',
                act: 4,
                description: 'A wax-sealed black envelope invites you to an aristocratic midnight gathering.',
                objective: 'Inspect the abandoned manor ballroom for vampire cult evidence',
                reward: { money: 850, xp: 820 },
                type: 'investigate'
            },
            {
                id: 67,
                name: 'Torchlight Crusade',
                act: 4,
                description: 'Join the surviving constables in burning out vampire nests with phosphorus flares.',
                objective: 'Defeat 5 undead fiends using fire and flare weaponry',
                reward: { money: 900, xp: 860 },
                type: 'combat'
            },
            {
                id: 68,
                name: 'The Siege of All Hallows Abbey',
                act: 4,
                description: 'Screeching banshees and vampires surround the abbey trying to smash the stained glass.',
                objective: 'Defend the entrance of All Hallows Abbey for 90 seconds',
                reward: { money: 950, xp: 900 },
                type: 'survive'
            },
            {
                id: 69,
                name: 'The Poisoned Municipal Wells',
                act: 4,
                description: 'Vampiric ichor was poured into the town water cisterns near City Hall.',
                objective: 'Inspect 3 municipal water cisterns and neutralize the poison',
                reward: { money: 920, xp: 880 },
                type: 'investigate'
            },
            {
                id: 70,
                name: 'Consecrated Cask Convoys',
                act: 4,
                description: 'Deliver barrels of blessed holy water from the church to the city filtration hub.',
                objective: 'Drive the supply cart carrying holy water casks to City Hall',
                reward: { money: 960, xp: 920 },
                type: 'deliver'
            },
            {
                id: 71,
                name: 'The Highgate Banshee\'s Scream',
                act: 4,
                description: 'A banshee floats over the rooftops, deafening constables with sanity-destroying wails.',
                objective: 'Defeat the Highgate Banshee on the rooftops near the Victorian Arcade',
                reward: { money: 1000, xp: 950 },
                type: 'combat'
            },
            {
                id: 72,
                name: 'Beeswax and Sacred Filigree',
                act: 4,
                description: 'Gather consecrated altar beeswax to protect against the banshee\'s hypnotic wail.',
                objective: 'Collect 4 pots of blessed beeswax from church altars',
                reward: { money: 940, xp: 900 },
                type: 'collect'
            },
            {
                id: 73,
                name: 'The Forbidden Vault of Occult College',
                act: 4,
                description: 'Enter the locked subterranean scriptorium where chained demonic tomes are stored.',
                objective: 'Unlock the iron door to the Occult College underground vault',
                reward: { money: 980, xp: 940 },
                type: 'explore'
            },
            {
                id: 74,
                name: 'The Keys of Solomon Grimoire',
                act: 4,
                description: 'Secure the ancient Latin manuscript detailing the summoning and banishing of demons.',
                objective: 'Retrieve the Solomon Grimoire from the occult podium',
                reward: { money: 1050, xp: 1000 },
                type: 'collect'
            },
            {
                id: 75,
                name: 'The Grand Inquisitor\'s Mandate',
                act: 4,
                description: 'An inquisitor from the Vatican Secret Archives has arrived with plenary authority.',
                objective: 'Confer with Inquisitor Malachi at St. Dunstan\'s Parish',
                reward: { money: 1020, xp: 980 },
                type: 'talk'
            },
            {
                id: 76,
                name: 'Hellfire at the Crossroads',
                act: 4,
                description: 'A fiery tear in reality opened at the central crossroad, releasing horned demons.',
                objective: 'Banish 4 Minor Demons at the central crossroads',
                reward: { money: 1100, xp: 1050 },
                type: 'combat'
            },
            {
                id: 77,
                name: 'The Abyssal Rift Crystals',
                act: 4,
                description: 'Three pulsating crimson crystals are tethering the underworld portal to Grimshore.',
                objective: 'Destroy 3 demonic rift crystals feeding the portal',
                reward: { money: 1150, xp: 1100 },
                type: 'combat'
            },
            {
                id: 78,
                name: 'Sealing the Underworld Gate',
                act: 4,
                description: 'Protect Inquisitor Malachi while he performs the Latin banishment rite at the gate.',
                objective: 'Survive the demon assault wave for 2 minutes during the ritual',
                reward: { money: 1250, xp: 1200 },
                type: 'boss'
            },
            {
                id: 79,
                name: 'Evacuating Grimshore Infirmary',
                act: 4,
                description: 'Drive the Omnibus loaded with wounded doctors and citizens to the safety of North Pier.',
                objective: 'Drive the Omnibus to North Beach Pier without losing vehicle integrity',
                reward: { money: 1200, xp: 1150 },
                type: 'deliver'
            },
            {
                id: 80,
                name: 'Lord Ruthven, the Crimson Count',
                act: 4,
                description: 'The ancient vampire lord emerges atop the Victorian Arcade cupola to feast.',
                objective: 'Slay Lord Ruthven Boss atop the Victorian Arcade',
                reward: { money: 1400, xp: 1350 },
                type: 'boss'
            },

            // ACT V: THE HARROWING OF BLACKWOOD MANOR (81-100)
            {
                id: 81,
                name: 'The Iron Gates of Damnation',
                act: 5,
                description: 'Reach the imposing wrought-iron gates of Blackwood Haunted Manor under the bleeding sky.',
                objective: 'Approach the entrance gates of Blackwood Manor',
                reward: { money: 1300, xp: 1250 },
                type: 'explore'
            },
            {
                id: 82,
                name: 'Scouting the Manor Perimeter',
                act: 5,
                description: 'Identify the positions of spectral ballistas and gargoyle sentries guarding the perimeter.',
                objective: 'Scout 3 outer watchposts on the Blackwood Manor estate',
                reward: { money: 1350, xp: 1300 },
                type: 'investigate'
            },
            {
                id: 83,
                name: 'The Living Hedge Maze',
                act: 5,
                description: 'Venture through the shifting briar maze where stone statues weep dark black tears.',
                objective: 'Find your way to the center of the Haunted Hedge Maze',
                reward: { money: 1400, xp: 1350 },
                type: 'explore'
            },
            {
                id: 84,
                name: 'Gargoyles of the Parapet',
                act: 5,
                description: 'Stone gargoyles break free from the mansion eaves and dive from the gloomy skies.',
                objective: 'Shoot down 4 Stone Gargoyles attacking from the sky',
                reward: { money: 1450, xp: 1400 },
                type: 'combat'
            },
            {
                id: 85,
                name: 'The Ancestral Blackwood Tomb',
                act: 5,
                description: 'Examine the crypt of Lord Malachi Blackwood who made the original pact in 1701.',
                objective: 'Examine the granite sarcophagus in the estate mausoleum',
                reward: { money: 1500, xp: 1450 },
                type: 'investigate'
            },
            {
                id: 86,
                name: 'Key of the Iron Maiden',
                act: 5,
                description: 'The key unlocking the catacomb passage beneath the manor is held by a skeletal torturer.',
                objective: 'Obtain the Iron Maiden Key from the skeletal guardian',
                reward: { money: 1550, xp: 1500 },
                type: 'collect'
            },
            {
                id: 87,
                name: 'The Carriage of Death',
                act: 5,
                description: 'A burning black hearse drawn by skeletal steeds charges down the manor driveway.',
                objective: 'Destroy the Phantom Carriage and its demonic driver',
                reward: { money: 1600, xp: 1550 },
                type: 'combat'
            },
            {
                id: 88,
                name: 'The Shattered Conservatory',
                act: 5,
                description: 'Glass greenhouse filled with carnivorous midnight blooms and toxic spores.',
                objective: 'Navigate through the haunted glass conservatory to the eastern wing',
                reward: { money: 1650, xp: 1600 },
                type: 'explore'
            },
            {
                id: 89,
                name: 'Orchard of the Hanging Men',
                act: 5,
                description: 'Restless hanged wraiths swing from weeping willow boughs, shrieking in agony.',
                objective: 'Sever the cursed ropes and free 4 restless hanged phantoms',
                reward: { money: 1700, xp: 1650 },
                type: 'combat'
            },
            {
                id: 90,
                name: 'Siege at the Gatehouse Bastion',
                act: 5,
                description: 'Demons and banshees make a final stand to repel you from the inner courtyards.',
                objective: 'Survive the 2-minute gatehouse counterattack wave',
                reward: { money: 1800, xp: 1750 },
                type: 'survive'
            },
            {
                id: 91,
                name: 'Breaching the Warded Portcullis',
                act: 5,
                description: 'Ram the reinforced front gates of the mansion using the Thornycroft Steam Truck.',
                objective: 'Breach the Blackwood Manor portcullis with the Steam Truck',
                reward: { money: 1850, xp: 1800 },
                type: 'boss'
            },
            {
                id: 92,
                name: 'The Grand Ballroom of Phantoms',
                act: 5,
                description: 'Aristocratic specters dance in an eternal macabre waltz; they draw daggers upon seeing you.',
                objective: 'Vanquish 6 spectral dancers attacking in unison',
                reward: { money: 1900, xp: 1850 },
                type: 'combat'
            },
            {
                id: 93,
                name: 'Danse Macabre of Fire',
                act: 5,
                description: 'The ballroom floor erupts in green hellfire as the spectral orchestra plays your doom.',
                objective: 'Survive 90 seconds avoiding flames and fighting wraiths in the ballroom',
                reward: { money: 1950, xp: 1900 },
                type: 'survive'
            },
            {
                id: 94,
                name: 'The Gallery of Cursed Ancestors',
                act: 5,
                description: 'Haunted oil paintings along the grand gallery fire bolts of necrotic malice.',
                objective: 'Destroy 4 haunted ancestral portraits along the grand corridor',
                reward: { money: 2000, xp: 1950 },
                type: 'investigate'
            },
            {
                id: 95,
                name: 'The Black Obsidian Soul Relic',
                act: 5,
                description: 'A pulsating obsidian heart on the high altar channels life force to the Ghost Overlord.',
                objective: 'Purify and shatter the Black Obsidian Soul Relic with holy water',
                reward: { money: 2100, xp: 2050 },
                type: 'collect'
            },
            {
                id: 96,
                name: 'Descent into the Void Catacombs',
                act: 5,
                description: 'Descend through the subterranean tunnels leading under the foundations of the estate.',
                objective: 'Explore the abyssal catacombs deep beneath Blackwood Manor',
                reward: { money: 2200, xp: 2150 },
                type: 'explore'
            },
            {
                id: 97,
                name: 'Arch-Demon of the Abyss',
                act: 5,
                description: 'The towering horned behemoth guarding the inner sanctum stairs steps forward.',
                objective: 'Defeat the Arch-Demon Behemoth Boss in the catacombs',
                reward: { money: 2300, xp: 2250 },
                type: 'boss'
            },
            {
                id: 98,
                name: 'The Spectral Praetorian Guard',
                act: 5,
                description: 'Elite ghost knights in full medieval plate armor rise to defend their master\'s throne room.',
                objective: 'Defeat 5 Spectral Praetorian Knights guarding the throne door',
                reward: { money: 2400, xp: 2350 },
                type: 'combat'
            },
            {
                id: 99,
                name: 'Ascent of the Cursed Clocktower',
                act: 5,
                description: 'Climb the spiraling iron staircase while the final apocalypse bell tolls for London.',
                objective: 'Survive the 2-minute climb to the summit of the mansion clocktower',
                reward: { money: 2500, xp: 2500 },
                type: 'survive'
            },
            {
                id: 100,
                name: 'The Ghost Overlord of Grimshore',
                act: 5,
                description: 'Confront Lord Malachi Blackwood in his ascended immortal form and banish the darkness forever!',
                objective: 'Defeat the Ghost Overlord and permanently liberate Grimshore from the curse!',
                reward: { money: 5000, xp: 10000 },
                type: 'boss'
            }
        ]
    };

    // Export to global scope
    if (typeof window !== 'undefined') {
        window.CONFIG = CONFIG;
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = CONFIG;
    }
})();
