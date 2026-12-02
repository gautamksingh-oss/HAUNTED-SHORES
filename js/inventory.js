/* ================================================================
   HAUNTED SHORES — Victorian Horror Open World (London, 1901)
   inventory.js — Complete Inventory & Economy Management System
   ================================================================ */

(function () {
    'use strict';

    // ── COMPLETE 1901 VICTORIAN ITEM CATALOG ─────────────────────────
    const ITEM_CATALOG = {
        // --- WEAPONS ---
        fists: {
            id: 'fists',
            name: 'Bare Knuckles',
            icon: '👊',
            type: 'weapon',
            price: 0,
            description: 'Hardened brawling fists seasoned in Whitechapel back alleys.',
            effect: { damage: 15, range: 2.5 },
            stackable: false,
            weight: 0
        },
        knife: {
            id: 'knife',
            name: 'Sweeney Dirk Knife',
            icon: '🗡️',
            type: 'weapon',
            price: 40,
            description: 'A wicked folding steel blade favored by Thames cutpurses and dock ruffians.',
            effect: { damage: 32, range: 3.5 },
            stackable: false,
            weight: 1.0
        },
        pistol: {
            id: 'pistol',
            name: 'Service Revolver',
            icon: '🔫',
            type: 'weapon',
            price: 200,
            description: 'Standard Metropolitan Police .455 Webley Mk IV revolver. Heavy, reliable, lethal.',
            effect: { damage: 45, range: 50, ammoType: 'pistol_ammo', maxAmmo: 6 },
            stackable: false,
            weight: 2.2
        },
        shotgun: {
            id: 'shotgun',
            name: 'Coachman Shotgun',
            icon: '💥',
            type: 'weapon',
            price: 350,
            description: 'Side-by-side 12-gauge double-barrel. Devastating buckshot spread at close quarters.',
            effect: { damage: 85, range: 22, ammoType: 'shotgun_ammo', maxAmmo: 2 },
            stackable: false,
            weight: 4.2
        },
        rifle: {
            id: 'rifle',
            name: 'Lee-Metford Service Rifle',
            icon: '🎯',
            type: 'weapon',
            price: 500,
            description: 'British Army .303 bolt-action rifle. Unmatched accuracy and stopping power at range.',
            effect: { damage: 110, range: 130, ammoType: 'rifle_ammo', maxAmmo: 10 },
            stackable: false,
            weight: 5.0
        },
        holy_water: {
            id: 'holy_water',
            name: 'Consecrated Holy Water',
            icon: '🧪',
            type: 'weapon',
            price: 120,
            description: 'Glass phial blessed by the clergy of St. Paul\'s Cathedral. Burns specters and unholy apparitions.',
            effect: { damage: 95, range: 18, ghostBonus: 3.0 },
            stackable: true,
            weight: 1.0
        },
        silver_bullets: {
            id: 'silver_bullets',
            name: 'Blessed Silver Bullets',
            icon: '⚪',
            type: 'weapon',
            price: 150,
            description: 'Pure sterling silver cartridges engraved with Solomonic protective wards against phantoms.',
            effect: { damage: 65, range: 60, ghostBonus: 2.5 },
            stackable: true,
            weight: 1.0
        },
        flare_gun: {
            id: 'flare_gun',
            name: 'Maritime Flare Gun',
            icon: '🎇',
            type: 'weapon',
            price: 180,
            description: 'Brass single-shot distress launcher. Pierces fog and terrifies shadow specters with burning phosphorus.',
            effect: { damage: 50, range: 45, ammoType: 'flare', maxAmmo: 1 },
            stackable: false,
            weight: 2.0
        },
        jackal_revolver: {
            id: 'jackal_revolver',
            name: "Jack's Jackal Revolver",
            icon: '🔫',
            type: 'weapon',
            price: 0,
            description: 'A fast, seven-shot pocket revolver earned from One-Eyed Jack.',
            effect: { damage: 42, range: 60, ammoType: 'jackal_revolver', maxAmmo: 7 },
            stackable: false,
            weight: 2.0
        },
        silver_webley: {
            id: 'silver_webley',
            name: "Vulcan's Silver-Etched Webley",
            icon: '✨',
            type: 'weapon',
            price: 0,
            description: 'A Webley hand-engraved to fire silver cartridges that can wound spectres.',
            effect: { damage: 125, range: 75, ammoType: 'silver_webley', maxAmmo: 6, ghostBonus: 1.5 },
            stackable: false,
            weight: 2.4
        },
        ironclad_coachgun: {
            id: 'ironclad_coachgun',
            name: "Vulcan's Ironclad Coach Gun",
            icon: '💥',
            type: 'weapon',
            price: 0,
            description: 'A reinforced double-barrel with a tighter, harder-hitting buckshot spread.',
            effect: { damage: 95, range: 26, ammoType: 'ironclad_coachgun', maxAmmo: 2 },
            stackable: false,
            weight: 4.5
        },
        cursed_blade: {
            id: 'cursed_blade',
            name: 'Occult Cursed Blade',
            icon: '⚔️',
            type: 'weapon',
            price: 666,
            description: 'Ancient obsidian ritual dagger pulsing with malevolent crimson luminescence. Siphons life from victims.',
            effect: { damage: 125, range: 4.0, lifesteal: 0.25 },
            stackable: false,
            weight: 2.5
        },

        // --- FOOD & CONSUMABLES ---
        bread: {
            id: 'bread',
            name: 'Baker\'s Hearth Loaf',
            icon: '🍞',
            type: 'food',
            price: 5,
            description: 'A hearty loaf of crusty sourdough baked at daybreak in Whitechapel.',
            effect: { hunger: 20 },
            stackable: true,
            weight: 0.5
        },
        meat_pie: {
            id: 'meat_pie',
            name: 'Pork & Ale Pie',
            icon: '🥧',
            type: 'food',
            price: 15,
            description: 'Steaming pastry stuffed with savory minced meat, onions, and rich dark ale gravy.',
            effect: { hunger: 40, health: 10 },
            stackable: true,
            weight: 0.8
        },
        gin: {
            id: 'gin',
            name: 'London Dry Gin',
            icon: '🍶',
            type: 'food',
            price: 20,
            description: 'Mother\'s Ruin distilled in dark Bermondsey cellars. Numb the hunger, but fuddles the sanity.',
            effect: { hunger: 30, sanity: -10, drunk: true },
            stackable: true,
            weight: 1.0
        },
        medicine: {
            id: 'medicine',
            name: 'Apothecary Salve & Tincture',
            icon: '💊',
            type: 'food',
            price: 50,
            description: 'A medicinal tincture of camphor, carbolic, and willow bark that disinfects wounds and soothes pain.',
            effect: { health: 50, hunger: 20 },
            stackable: true,
            weight: 0.5
        },
        roast_beef: {
            id: 'roast_beef',
            name: 'Tavern Roast Beef',
            icon: '🥩',
            type: 'food',
            price: 35,
            description: 'Generous cut of prime roasted English beef, dripping in rich pan au jus.',
            effect: { hunger: 60, health: 20 },
            stackable: true,
            weight: 1.2
        },
        apple: {
            id: 'apple',
            name: 'Kentish Orchard Apple',
            icon: '🍎',
            type: 'food',
            price: 3,
            description: 'Crisp, tart red apple harvested from the orchards of Kent.',
            effect: { hunger: 15, health: 5 },
            stackable: true,
            weight: 0.3
        },
        laudanum: {
            id: 'laudanum',
            name: 'Vial of Laudanum',
            icon: '🧪',
            type: 'food',
            price: 60,
            description: 'Victorian tincture of opium and alcohol. Calms raving madness and restores sanity at a severe physical cost.',
            effect: { sanity: 40, health: -5 },
            stackable: true,
            weight: 0.4
        },
        blood_tonic: {
            id: 'blood_tonic',
            name: 'Crimson Blood Tonic',
            icon: '🍷',
            type: 'food',
            price: 100,
            description: 'An esoteric dark vintage whispered to contain vampiric vital humors. Instantly mends mortal flesh.',
            effect: { health: 80 },
            stackable: true,
            weight: 0.6
        },

        // --- CLOTHES & ATTIRE ---
        civilian: {
            id: 'civilian',
            name: 'Tweed Working Clothes',
            icon: '👔',
            type: 'clothes',
            price: 25,
            description: 'Standard tweed flat cap, waistcoat, and corduroy trousers worn by ordinary Londoners.',
            effect: {},
            stackable: false,
            weight: 2.0
        },
        gentleman: {
            id: 'gentleman',
            name: 'Savile Row Tailored Suit',
            icon: '🤵',
            type: 'clothes',
            price: 150,
            description: 'Impeccable wool frock coat, embroidered silk vest, and polished spats. Civilians treat you with deference and shops give 10% discount.',
            effect: { shopDiscount: 0.10, civilianFriendly: true },
            stackable: false,
            weight: 2.5
        },
        detective: {
            id: 'detective',
            name: 'Scotland Yard Ulster Suit',
            icon: '🕵️',
            type: 'clothes',
            price: 250,
            description: 'Weathered Inverness cape, deerstalker, and tweed suit. Keen forensic discipline confers +10 to all physical and mental stats.',
            effect: { allStats: 10 },
            stackable: false,
            weight: 3.0
        },
        constable: {
            id: 'constable',
            name: 'Metropolitan Police Uniform',
            icon: '👮',
            type: 'clothes',
            price: 200,
            description: 'Navy blue tunic with silver insignia and crested custodian helmet. Disguises crimes (-2 wanted level) and commands police respect.',
            effect: { wantedReduction: 2, policeDisguise: true },
            stackable: false,
            weight: 3.5
        },
        rags: {
            id: 'rags',
            name: 'Dockside Beggar Rags',
            icon: '🧥',
            type: 'clothes',
            price: 5,
            description: 'Tattered, soot-encrusted rags. Thames gangs welcome you as kin, but constables view you with heightened suspicion.',
            effect: { gangFriendly: true, policeSuspicious: true },
            stackable: false,
            weight: 1.0
        },
        top_hat: {
            id: 'top_hat',
            name: 'Silk High Top Hat',
            icon: '🎩',
            type: 'clothes',
            price: 80,
            description: 'Lustrous black beaver-silk top hat reflecting Victorian aristocratic refinement.',
            effect: { charisma: 5 },
            stackable: false,
            weight: 0.5
        },
        trenchcoat: {
            id: 'trenchcoat',
            name: 'Heavy Oilskin Trenchcoat',
            icon: '🧥',
            type: 'clothes',
            price: 90,
            description: 'Tough waterproof canvas duster shielding against freezing Thames drizzle and spectral miasma.',
            effect: { armor: 5, coldResistance: 15 },
            stackable: false,
            weight: 3.0
        },

        // --- SPECIAL ITEMS ---
        lockpick: {
            id: 'lockpick',
            name: 'Burglar\'s Skeleton Lockpick',
            icon: '🗝️',
            type: 'special',
            price: 45,
            description: 'Fine tempered spring-steel picks capable of jimmying Victorian padlocks and gaol cell locks.',
            effect: { jailEscape: true },
            stackable: true,
            weight: 0.2
        },
        bribe_money: {
            id: 'bribe_money',
            name: 'Pouch of Gold Sovereigns',
            icon: '💰',
            type: 'special',
            price: 75,
            description: 'A velvet purse filled with jingling sovereigns to quickly loosen the morals of gaolers and sentries.',
            effect: { bribe: true },
            stackable: true,
            weight: 0.5
        },
        holy_scripture: {
            id: 'holy_scripture',
            name: 'Blessed Holy Scripture',
            icon: '📖',
            type: 'special',
            price: 85,
            description: 'Leather-bound King James Bible with gilt leafing. Reciting sacred psalms cleanses eldritch terror (+30 Sanity).',
            effect: { sanity: 30 },
            stackable: false,
            weight: 1.0
        },
        gas_mask: {
            id: 'gas_mask',
            name: 'Smog Charcoal Respirator',
            icon: '🎭',
            type: 'special',
            price: 110,
            description: 'Early industrial brass and rubber breathing apparatus impervious to toxic coal fog and spectral fumes.',
            effect: { gasImmunity: true },
            stackable: false,
            weight: 2.0
        },
        pocket_watch: {
            id: 'pocket_watch',
            name: 'Chased Gold Pocket Watch',
            icon: '⏱️',
            type: 'special',
            price: 95,
            description: 'An engraved English half-hunter watch ticking faithfully toward the ominous stroke of midnight.',
            effect: { timeAccuracy: true },
            stackable: false,
            weight: 0.3
        },
        journal: {
            id: 'journal',
            name: 'Investigator\'s Case Journal',
            icon: '📓',
            type: 'special',
            price: 30,
            description: 'Thick parchment journal brimming with sketches of apparitions, occult ciphers, and mission leads.',
            effect: { lore: true },
            stackable: false,
            weight: 0.5
        },

        // --- AMMUNITION ---
        pistol_ammo: {
            id: 'pistol_ammo',
            name: '.455 Webley Ammo Box (x6)',
            icon: '📦',
            type: 'ammo',
            price: 20,
            description: 'Heavy lead unjacketed hollow-point rounds packed in greaseproof wax paper.',
            effect: { ammoCount: 6, weaponType: 'pistol' },
            stackable: true,
            weight: 0.5
        },
        shotgun_ammo: {
            id: 'shotgun_ammo',
            name: '12-Gauge Buckshot Shells (x4)',
            icon: '📦',
            type: 'ammo',
            price: 25,
            description: 'Brass-headed red paper shotgun shells loaded with heavy lead shot.',
            effect: { ammoCount: 4, weaponType: 'shotgun' },
            stackable: true,
            weight: 0.6
        },
        rifle_ammo: {
            id: 'rifle_ammo',
            name: '.303 British Charger Clips (x5)',
            icon: '📦',
            type: 'ammo',
            price: 35,
            description: 'Military stripper clips of high-velocity cordite rifle ammunition.',
            effect: { ammoCount: 5, weaponType: 'rifle' },
            stackable: true,
            weight: 0.7
        },
        flare: {
            id: 'flare',
            name: 'Phosphorus Flares (x2)',
            icon: '🎇',
            type: 'ammo',
            price: 30,
            description: 'Waterproof magnesium flares for launching into the mist.',
            effect: { ammoCount: 2, weaponType: 'flare_gun' },
            stackable: true,
            weight: 0.4
        }
    };

    // ── SHOP CONFIGURATIONS ──────────────────────────────────────────
    const SHOPS = {
        weapon: {
            title: 'Arsenal & Sons — Royal Gunsmiths',
            subtitle: 'Finest ordnance, blades & consecrated munitions in the British Empire',
            items: ['knife', 'pistol', 'shotgun', 'rifle', 'holy_water', 'silver_bullets', 'flare_gun', 'pistol_ammo', 'shotgun_ammo', 'rifle_ammo', 'flare']
        },
        food: {
            title: 'Baker\'s Provisions & The Grimshore Arms',
            subtitle: 'Warm hearth fare, fresh bread, roasted meats, and spirituous liquors',
            items: ['bread', 'meat_pie', 'gin', 'medicine', 'roast_beef', 'apple']
        },
        clothes: {
            title: 'Griffith & Sons — Savile Row Tailors',
            subtitle: 'Dapper Victorian attire, bespoke overcoats, uniforms & disguises',
            items: ['civilian', 'gentleman', 'detective', 'constable', 'rags', 'top_hat', 'trenchcoat']
        },
        gym: {
            title: 'Grimshore Gymnasium & Pugilist Club',
            subtitle: 'Physical conditioning, bare-knuckle discipline & stamina training (£50 each)',
            customItems: [
                { id: 'gym_str', name: 'Heavy Pugilism Training', icon: '🥊', price: 50, description: 'Grueling iron conditioning. Permanently grants +1 Strength.', type: 'gym' },
                { id: 'gym_sta', name: 'Endurance Roadwork', icon: '🏃', price: 50, description: 'Marathon pacing through Thames fog. Permanently grants +1 Stamina/Endurance.', type: 'gym' },
                { id: 'gym_agi', name: 'Fencing & Footwork Drill', icon: '🤺', price: 50, description: 'Agile sparring drills. Permanently grants +1 Agility.', type: 'gym' }
            ]
        },
        hospital: {
            title: 'Grimshore Infirmary & Sanatorium',
            subtitle: 'Surgeon care, soothing tinctures, and mortal resuscitation',
            items: ['medicine', 'laudanum', 'blood_tonic'],
            customItems: [
                { id: 'hosp_full_heal', name: 'Full Medical Treatment & Surgery', icon: '🏥', price: 100, description: 'Thorough cleansing, suturing, and herbal draughts. Restores Health to 100%.', type: 'hospital' }
            ]
        },
        black_market: {
            title: 'The Black Market — Smuggler\'s Crypt',
            subtitle: 'Underground contraband, stolen relics, and dark occult artifacts',
            items: ['lockpick', 'bribe_money', 'cursed_blade', 'holy_water', 'silver_bullets', 'laudanum', 'blood_tonic', 'gas_mask']
        }
    };

    // ── INVENTORY MANAGER CLASS ──────────────────────────────────────
    class InventoryManager {
        constructor() {
            this.catalog = ITEM_CATALOG;
            this.shops = SHOPS;
            this.maxSlots = 24;

            // Internal storage: itemId -> { item: itemData, quantity: number }
            this.items = new Map();

            // Equipped slots
            this.equippedWeapon = 'fists';
            this.equippedClothes = 'civilian';

            // Active stat bonuses from gear
            this.appliedClothesBonuses = { strength: 0, agility: 0, endurance: 0 };

            // Current open shop state
            this.currentShopType = null;

            // Initial default items for Victorian protagonist
            this.initDefaultInventory();

            // Bind UI DOM events
            this.bindEvents();

            // Attach to global Game
            if (window.Game) {
                window.Game.inventoryManager = this;
            }
        }

        // Initialize default Victorian items
        initDefaultInventory() {
            this.addItem('fists', 1);
            this.addItem('civilian', 1);
            this.addItem('knife', 1);
            this.addItem('bread', 3);
            this.addItem('pocket_watch', 1);

            this.equippedWeapon = 'fists';
            this.equippedClothes = 'civilian';
        }

        // Bind DOM interactions for inventory & shop screens
        bindEvents() {
            // Close buttons
            const closeInvBtn = document.getElementById('closeInvBtn');
            if (closeInvBtn) {
                closeInvBtn.addEventListener('click', () => {
                    this.closeInventoryUI();
                });
            }

            const closeShopBtn = document.getElementById('closeShopBtn');
            if (closeShopBtn) {
                closeShopBtn.addEventListener('click', () => {
                    this.closeShopUI();
                });
            }

            // Keyboard shortcut (Tab for inventory, Esc to close)
            window.addEventListener('keydown', (e) => {
                if (e.key === 'Tab' || e.code === 'Tab') {
                    // Prevent default browser focus switching
                    e.preventDefault();
                    this.toggleInventoryUI();
                }
            });
        }

        // ── INVENTORY CORE API ───────────────────────────────────────

        // Add item to inventory
        addItem(itemId, quantity = 1) {
            const data = this.getItemData(itemId);
            if (!data) {
                console.warn(`[Inventory] Item not found in catalog: ${itemId}`);
                return false;
            }

            quantity = Math.max(1, Math.floor(quantity));

            if (this.items.has(itemId)) {
                if (data.stackable) {
                    const entry = this.items.get(itemId);
                    entry.quantity += quantity;
                    this.renderInventoryUI();
                    return true;
                } else {
                    // Check if there is room for non-stackable duplicate
                    if (this.items.size >= this.maxSlots) {
                        this.notify('Inventory is full! (24/24 slots occupied)', 'danger');
                        return false;
                    }
                    const entry = this.items.get(itemId);
                    entry.quantity += quantity;
                    this.renderInventoryUI();
                    return true;
                }
            } else {
                if (this.items.size >= this.maxSlots) {
                    this.notify('Inventory is full! Cannot carry more items.', 'danger');
                    return false;
                }
                this.items.set(itemId, {
                    item: data,
                    quantity: quantity
                });
                this.renderInventoryUI();
                return true;
            }
        }

        // Remove item from inventory
        removeItem(itemId, quantity = 1) {
            if (!this.items.has(itemId)) return false;

            quantity = Math.max(1, Math.floor(quantity));
            const entry = this.items.get(itemId);

            if (entry.quantity > quantity) {
                entry.quantity -= quantity;
            } else {
                this.items.delete(itemId);

                // If currently equipped weapon was removed completely, revert to fists
                if (this.equippedWeapon === itemId && itemId !== 'fists') {
                    this.equipWeapon('fists');
                }
                // If equipped clothes were removed, revert to rags or civilian
                if (this.equippedClothes === itemId && itemId !== 'civilian') {
                    this.equipClothes('civilian');
                }
            }

            this.renderInventoryUI();
            return true;
        }

        // Check if player has item and required quantity
        hasItem(itemId, quantity = 1) {
            if (!this.items.has(itemId)) return false;
            return this.items.get(itemId).quantity >= quantity;
        }

        // Get quantity of item
        getItemQuantity(itemId) {
            if (!this.items.has(itemId)) return 0;
            return this.items.get(itemId).quantity;
        }

        // Get static item configuration
        getItemData(itemId) {
            return this.catalog[itemId] || null;
        }

        // Consume / Equip item
        useItem(itemId) {
            const data = this.getItemData(itemId);
            if (!data || !this.hasItem(itemId)) return false;

            const player = window.Game?.player;
            const stats = player?.stats;

            // Route based on item type
            if (data.type === 'weapon') {
                return this.equipWeapon(itemId);
            }

            if (data.type === 'clothes') {
                return this.equipClothes(itemId);
            }

            if (data.type === 'ammo') {
                return this.loadAmmo(itemId);
            }

            // Food & Consumable effects
            if (data.type === 'food' || data.type === 'special') {
                if (!stats) return false;

                let used = false;
                const eff = data.effect || {};

                // Hunger
                if (eff.hunger) {
                    stats.hunger = Math.min(100, Math.max(0, (stats.hunger || 0) + eff.hunger));
                    used = true;
                }

                // Health
                if (eff.health) {
                    stats.health = Math.min(100, Math.max(0, (stats.health || 0) + eff.health));
                    used = true;
                }

                // Sanity
                if (eff.sanity) {
                    stats.sanity = Math.min(100, Math.max(0, (stats.sanity || 0) + eff.sanity));
                    used = true;
                }

                // Drunk effect (London Dry Gin)
                if (eff.drunk) {
                    if (window.Game?.uiManager?.triggerDrunkEffect) {
                        window.Game.uiManager.triggerDrunkEffect(true);
                    }
                    this.notify('The fiery gin burns your throat. The street begins to sway…', 'info');
                }

                // Special item: Lockpick
                if (itemId === 'lockpick') {
                    if (stats.isArrested) {
                        this.attemptJailEscape();
                    } else {
                        this.notify('A set of tempered steel lockpicks. Keep them ready for gaol locks or chests.', 'info');
                    }
                    return true;
                }

                // Special item: Bribe money
                if (itemId === 'bribe_money') {
                    if (stats.isArrested) {
                        this.bribeJailGuard();
                    } else {
                        this.notify('A secret purse of gold guineas to tempt greedy constables.', 'info');
                    }
                    return true;
                }

                // Special item: Pocket watch
                if (itemId === 'pocket_watch') {
                    const timeStr = window.Game?.dayNightManager?.getTimeString ? window.Game.dayNightManager.getTimeString() : '11:45 PM';
                    this.notify(`Pocket Watch: ${timeStr}. Beware the stroke of midnight!`, 'info');
                    return true;
                }

                // Special item: Journal
                if (itemId === 'journal') {
                    this.notify('Journal: "Blackwood Mansion holds the answers… and the restless dead."', 'info');
                    return true;
                }

                // Special item: Gas mask
                if (itemId === 'gas_mask') {
                    this.notify('Respirator fitted. Smog and sulfur fumes cannot choke you now.', 'success');
                    return true;
                }

                // Deduct consumable item
                if (used) {
                    this.removeItem(itemId, 1);
                    this.playAudio('eat');

                    // Victorian flavor notifications
                    if (itemId === 'bread') this.notify('You ate stale baker\'s loaf. (+20 Hunger)', 'success');
                    else if (itemId === 'meat_pie') this.notify('Steaming pork pie restored your strength! (+40 Hunger, +10 HP)', 'success');
                    else if (itemId === 'roast_beef') this.notify('Hearty roast beef satiated your appetite. (+60 Hunger, +20 HP)', 'success');
                    else if (itemId === 'apple') this.notify('Crisp apple refreshed you. (+15 Hunger, +5 HP)', 'success');
                    else if (itemId === 'medicine') this.notify('Apothecary medicine cleansed your wounds. (+50 HP, +20 Hunger)', 'success');
                    else if (itemId === 'laudanum') this.notify('Laudanum soothed your trembling nerves at a bodily cost. (+40 Sanity, -5 HP)', 'horror');
                    else if (itemId === 'blood_tonic') this.notify('Crimson elixir surged through your veins! (+80 HP)', 'horror');
                    else if (itemId === 'holy_scripture') this.notify('Reciting holy scriptures pacified your spirit. (+30 Sanity)', 'success');

                    this.renderInventoryUI();
                    return true;
                }
            }

            return false;
        }

        // Equip Weapon
        equipWeapon(itemId) {
            const data = this.getItemData(itemId);
            if (!data || data.type !== 'weapon') return false;

            // Ensure weapon is in inventory or is bare knuckles
            if (itemId !== 'fists' && !this.hasItem(itemId)) return false;

            this.equippedWeapon = itemId;

            if (window.Game?.player?.stats) {
                window.Game.player.stats.currentWeapon = itemId;

                // Sync ammo if weapon uses ammo
                const ammoType = data.effect?.ammoType;
                let currentAmmo = Infinity;
                if (ammoType) {
                    if (!window.Game.player.stats.ammo) window.Game.player.stats.ammo = {};
                    currentAmmo = window.Game.player.stats.ammo[ammoType] || 0;
                }

                // Update HUD
                if (window.Game?.uiManager?.updateWeapon) {
                    window.Game.uiManager.updateWeapon(itemId, currentAmmo);
                }
            }

            this.playAudio('equip');
            this.notify(`Equipped: ${data.name}`, 'info');
            this.renderInventoryUI();
            return true;
        }

        // Equip Clothes & Apply Outfits Effects
        equipClothes(itemId) {
            const data = this.getItemData(itemId);
            if (!data || data.type !== 'clothes') return false;
            if (!this.hasItem(itemId)) return false;

            const player = window.Game?.player;
            const stats = player?.stats;

            // Revert prior outfit stat bonuses
            if (stats) {
                const s = stats.stats || stats;
                if (s) {
                    s.strength = Math.max(1, (s.strength || 1) - this.appliedClothesBonuses.strength);
                    s.agility = Math.max(1, (s.agility || 1) - this.appliedClothesBonuses.agility);
                    s.endurance = Math.max(1, (s.endurance || 1) - this.appliedClothesBonuses.endurance);
                }
                this.appliedClothesBonuses = { strength: 0, agility: 0, endurance: 0 };
            }

            this.equippedClothes = itemId;
            if (stats) stats.currentClothes = itemId;

            // Apply new clothes effects
            if (itemId === 'detective') {
                // Detective gives +10 to all stats
                if (stats) {
                    const s = stats.stats || stats;
                    if (s) {
                        s.strength = (s.strength || 1) + 10;
                        s.agility = (s.agility || 1) + 10;
                        s.endurance = (s.endurance || 1) + 10;
                        this.appliedClothesBonuses = { strength: 10, agility: 10, endurance: 10 };
                    }
                }
                this.notify('Detective Inverness Suit: Keen deduction grants +10 to all stats!', 'success');
            } else if (itemId === 'constable') {
                // Constable reduces wanted level by 2 (disguise)
                if (stats) {
                    stats.wantedLevel = Math.max(0, (stats.wantedLevel || 0) - 2);
                    if (window.Game?.uiManager?.updateWanted) {
                        window.Game.uiManager.updateWanted(stats.wantedLevel);
                    }
                }
                this.notify('Constable Uniform: Disguise active. Wanted level reduced by 2!', 'info');
            } else if (itemId === 'gentleman') {
                this.notify('Gentleman Savile Row Suit: Civilians show deference and merchants grant 10% discount.', 'info');
            } else if (itemId === 'rags') {
                this.notify('Dock Beggar Rags: Slum gang members accept you, but the police are wary.', 'info');
            } else if (itemId === 'trenchcoat') {
                this.notify('Oilskin Heavy Duster: Shielded from Thames cold & spectral miasma (+5 Armor).', 'info');
            } else {
                this.notify(`Donned: ${data.name}`, 'info');
            }

            // Update 3D player mesh color
            this.updatePlayerMeshColors(itemId);

            this.playAudio('equip');
            this.renderInventoryUI();
            return true;
        }

        // Update 3D Player Mesh colors based on Victorian outfit
        updatePlayerMeshColors(outfitId) {
            const playerMesh = window.Game?.player?.mesh;
            if (!playerMesh || typeof THREE === 'undefined') return;

            // Palette per outfit
            const colors = {
                civilian: 0x4a3c2c,    // Tweed brown
                gentleman: 0x161a29,   // Midnight navy blue
                detective: 0x7a6548,   // Khaki / tan trench
                constable: 0x0e1b38,   // Met police dark blue
                rags: 0x2e2720,        // Sooty beggar charcoal
                top_hat: 0x111111,     // Silk black
                trenchcoat: 0x3d2715   // Dark oilskin leather
            };

            const targetColor = colors[outfitId] || 0x4a3c2c;

            playerMesh.traverse((child) => {
                if (child.isMesh && child.material) {
                    // Check if mesh represents torso or coat
                    const name = (child.name || '').toLowerCase();
                    if (name.includes('torso') || name.includes('coat') || name.includes('body') || name.includes('cloth') || !child.name) {
                        if (child.material.color) {
                            child.material.color.setHex(targetColor);
                        }
                    }
                }
            });
        }

        // Load Ammo into weapon storage
        loadAmmo(itemId) {
            const data = this.getItemData(itemId);
            if (!data || data.type !== 'ammo') return false;

            const player = window.Game?.player;
            const stats = player?.stats;
            if (!stats) return false;

            if (!stats.ammo) stats.ammo = {};
            const wType = data.effect.weaponType;
            const count = data.effect.ammoCount || 6;

            stats.ammo[wType] = (stats.ammo[wType] || 0) + count;
            this.removeItem(itemId, 1);

            this.playAudio('reload');
            this.notify(`Loaded ${count} rounds for ${wType}. (Total: ${stats.ammo[wType]})`, 'info');

            // Update HUD if weapon equipped
            if (stats.currentWeapon === wType && window.Game?.uiManager?.updateWeapon) {
                window.Game.uiManager.updateWeapon(wType, stats.ammo[wType]);
            }

            this.renderInventoryUI();
            return true;
        }

        // ── INVENTORY UI RENDERING ───────────────────────────────────

        // Render the 24-slot inventory grid (#invGrid)
        renderInventoryUI() {
            const invGrid = document.getElementById('invGrid');
            if (!invGrid) return;

            invGrid.innerHTML = '';

            const itemEntries = Array.from(this.items.entries());

            for (let i = 0; i < this.maxSlots; i++) {
                const slot = document.createElement('div');
                slot.className = 'inv-slot';
                slot.dataset.slotIndex = i;

                if (i < itemEntries.length) {
                    const [itemId, entry] = itemEntries[i];
                    const item = entry.item;
                    const qty = entry.quantity;

                    const isEquipped = (itemId === this.equippedWeapon) || (itemId === this.equippedClothes);
                    if (isEquipped) {
                        slot.classList.add('equipped');
                    }

                    // Slot HTML content
                    const iconEl = document.createElement('div');
                    iconEl.className = 'inv-slot-icon';
                    iconEl.textContent = item.icon || '📦';
                    slot.appendChild(iconEl);

                    const nameEl = document.createElement('div');
                    nameEl.className = 'inv-slot-name';
                    nameEl.textContent = item.name;
                    slot.appendChild(nameEl);

                    if (item.stackable && qty > 1) {
                        const qtyEl = document.createElement('div');
                        qtyEl.className = 'inv-slot-qty';
                        qtyEl.textContent = `x${qty}`;
                        slot.appendChild(qtyEl);
                    }

                    // Click to use or equip
                    slot.addEventListener('click', () => {
                        this.useItem(itemId);
                    });

                    // Hover tooltips
                    slot.addEventListener('mouseenter', (e) => {
                        this.showItemTooltip(e, item, qty, isEquipped);
                    });
                    slot.addEventListener('mouseleave', () => {
                        this.hideTooltip();
                    });

                } else {
                    // Empty slot placeholder
                    slot.classList.add('empty');
                    slot.innerHTML = '<span style="opacity:0.15;font-size:1.2rem;">·</span>';
                }

                invGrid.appendChild(slot);
            }

            // Update stats display in inventory panel
            this.updateStatsDisplay();
        }

        // Update stats row (#invStr, #invSta, #invAgi, #invRep)
        updateStatsDisplay() {
            const playerStats = window.Game?.player?.stats;
            const strEl = document.getElementById('invStr');
            const staEl = document.getElementById('invSta');
            const agiEl = document.getElementById('invAgi');
            const repEl = document.getElementById('invRep');

            if (playerStats) {
                const s = playerStats.stats || playerStats;
                if (strEl) strEl.textContent = s.strength || 1;
                if (staEl) staEl.textContent = s.endurance || s.stamina || 1;
                if (agiEl) agiEl.textContent = s.agility || 1;
                if (repEl) repEl.textContent = playerStats.reputation || playerStats.kills || 0;
            }
        }

        // Toggle Inventory UI screen
        toggleInventoryUI() {
            const invScreen = document.getElementById('inventoryScreen');
            if (!invScreen) return;

            const isHidden = invScreen.classList.contains('hidden');
            if (isHidden) {
                this.openInventoryUI();
            } else {
                this.closeInventoryUI();
            }
        }

        // Open Inventory UI
        openInventoryUI() {
            const invScreen = document.getElementById('inventoryScreen');
            if (!invScreen) return;

            invScreen.classList.remove('hidden');
            this.renderInventoryUI();

            if (document.exitPointerLock) {
                document.exitPointerLock();
            }
            if (window.Game) window.Game.isPointerLocked = false;
        }

        // Close Inventory UI
        closeInventoryUI() {
            const invScreen = document.getElementById('inventoryScreen');
            if (!invScreen) return;

            invScreen.classList.add('hidden');
            this.hideTooltip();

            // Resume pointer lock if playing
            const canvas = document.getElementById('gameCanvas');
            if (canvas && window.Game?.state === 'playing') {
                canvas.requestPointerLock?.();
            }
        }

        // ── SHOP SYSTEM & ECONOMY ────────────────────────────────────

        // Render Shop UI for given shop type
        renderShopUI(shopType) {
            const shopScreen = document.getElementById('shopScreen');
            const shopTitle = document.getElementById('shopTitle');
            const shopItems = document.getElementById('shopItems');
            const shopMoneyAmt = document.getElementById('shopMoneyAmt');

            if (!shopScreen || !shopItems) return;

            this.currentShopType = shopType;
            const shopConfig = this.shops[shopType] || this.shops.weapon;

            // Check if player has Gentleman outfit equipped (10% discount)
            const hasGentlemanDiscount = (this.equippedClothes === 'gentleman');
            const discountFactor = hasGentlemanDiscount ? 0.90 : 1.0;

            if (shopTitle) {
                shopTitle.textContent = shopConfig.title;
            }

            // Update balance
            const playerMoney = window.Game?.player?.stats?.money || 0;
            if (shopMoneyAmt) {
                shopMoneyAmt.textContent = playerMoney;
            }

            shopItems.innerHTML = '';

            // Handle custom shop items (Gym, Hospital)
            if (shopConfig.customItems && shopConfig.customItems.length > 0) {
                shopConfig.customItems.forEach(cItem => {
                    const price = Math.round(cItem.price * discountFactor);
                    const itemEl = this.createShopItemElement(cItem, price, () => {
                        this.buyCustomItem(cItem, price);
                    });
                    shopItems.appendChild(itemEl);
                });
            }

            // Handle standard catalog items
            if (shopConfig.items && shopConfig.items.length > 0) {
                shopConfig.items.forEach(itemId => {
                    const item = this.getItemData(itemId);
                    if (!item) return;

                    const price = Math.round(item.price * discountFactor);
                    const itemEl = this.createShopItemElement(item, price, () => {
                        this.buyItem(itemId);
                    });
                    shopItems.appendChild(itemEl);
                });
            }

            // Add Sell Items divider & list if player has items to sell
            this.appendSellSection(shopItems);

            shopScreen.classList.remove('hidden');

            if (document.exitPointerLock) {
                document.exitPointerLock();
            }
            if (window.Game) window.Game.isPointerLocked = false;
        }

        // Create DOM element for a shop item row
        createShopItemElement(item, price, onBuyCallback) {
            const row = document.createElement('div');
            row.className = 'shop-item';

            const info = document.createElement('div');
            info.className = 'shop-item-info';

            const icon = document.createElement('div');
            icon.className = 'shop-item-icon';
            icon.textContent = item.icon || '🏷️';

            const textWrap = document.createElement('div');
            const name = document.createElement('div');
            name.className = 'shop-item-name';
            name.textContent = item.name;

            const desc = document.createElement('div');
            desc.className = 'shop-item-desc';
            desc.textContent = item.description;

            textWrap.appendChild(name);
            textWrap.appendChild(desc);
            info.appendChild(icon);
            info.appendChild(textWrap);

            const buyWrap = document.createElement('div');
            buyWrap.style.display = 'flex';
            buyWrap.style.alignItems = 'center';
            buyWrap.style.gap = '12px';

            const priceEl = document.createElement('div');
            priceEl.className = 'shop-item-price';
            priceEl.textContent = `£${price}`;

            const buyBtn = document.createElement('button');
            buyBtn.className = 'shop-buy-btn';
            buyBtn.textContent = 'PURCHASE';

            const playerMoney = window.Game?.player?.stats?.money || 0;
            if (playerMoney < price) {
                buyBtn.style.opacity = '0.5';
                buyBtn.title = 'Insufficient funds';
            }

            buyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                onBuyCallback();
            });

            buyWrap.appendChild(priceEl);
            buyWrap.appendChild(buyBtn);

            row.appendChild(info);
            row.appendChild(buyWrap);
            return row;
        }

        // Append sell inventory section into shop modal
        appendSellSection(container) {
            const sellHeader = document.createElement('div');
            sellHeader.style.marginTop = '20px';
            sellHeader.style.paddingTop = '12px';
            sellHeader.style.borderTop = '1px solid rgba(201,168,76,0.3)';
            sellHeader.style.color = '#c9a84c';
            sellHeader.style.fontSize = '0.75rem';
            sellHeader.style.letterSpacing = '0.1em';
            sellHeader.textContent = 'PAWN / SELL GOODS (50% Value)';
            container.appendChild(sellHeader);

            const entries = Array.from(this.items.entries()).filter(([id]) => id !== 'fists' && id !== 'civilian');
            if (entries.length === 0) {
                const emptyMsg = document.createElement('div');
                emptyMsg.style.fontSize = '0.7rem';
                emptyMsg.style.color = '#a09070';
                emptyMsg.style.fontStyle = 'italic';
                emptyMsg.style.padding = '8px 0';
                emptyMsg.textContent = 'No pawnbroker goods in your satchel.';
                container.appendChild(emptyMsg);
                return;
            }

            entries.forEach(([itemId, entry]) => {
                const item = entry.item;
                const sellPrice = Math.max(1, Math.floor(item.price * 0.5));

                const sellRow = document.createElement('div');
                sellRow.className = 'shop-item';
                sellRow.style.opacity = '0.9';

                const info = document.createElement('div');
                info.className = 'shop-item-info';
                info.innerHTML = `<span class="shop-item-icon">${item.icon}</span> <div><div class="shop-item-name">${item.name} (${entry.quantity})</div></div>`;

                const actWrap = document.createElement('div');
                actWrap.style.display = 'flex';
                actWrap.style.alignItems = 'center';
                actWrap.style.gap = '12px';

                const priceEl = document.createElement('div');
                priceEl.className = 'shop-item-price';
                priceEl.style.color = '#4acc4a';
                priceEl.textContent = `+£${sellPrice}`;

                const sellBtn = document.createElement('button');
                sellBtn.className = 'shop-buy-btn';
                sellBtn.style.borderColor = 'rgba(74,204,74,0.5)';
                sellBtn.style.color = '#4acc4a';
                sellBtn.textContent = 'SELL (x1)';

                sellBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.sellItem(itemId);
                });

                actWrap.appendChild(priceEl);
                actWrap.appendChild(sellBtn);
                sellRow.appendChild(info);
                sellRow.appendChild(actWrap);
                container.appendChild(sellRow);
            });
        }

        // Close Shop UI
        closeShopUI() {
            const shopScreen = document.getElementById('shopScreen');
            if (!shopScreen) return;

            shopScreen.classList.add('hidden');
            this.currentShopType = null;

            const canvas = document.getElementById('gameCanvas');
            if (canvas && window.Game?.state === 'playing') {
                canvas.requestPointerLock?.();
            }
        }

        // Buy catalog item
        buyItem(itemId) {
            const item = this.getItemData(itemId);
            if (!item) return false;

            const player = window.Game?.player;
            const stats = player?.stats;
            if (!stats) return false;

            const hasGentlemanDiscount = (this.equippedClothes === 'gentleman');
            const finalPrice = Math.round(item.price * (hasGentlemanDiscount ? 0.90 : 1.0));

            const playerMoney = stats.money || 0;
            if (playerMoney < finalPrice) {
                this.notify('Insufficient funds! You require more pounds sterling (£).', 'danger');
                this.playAudio('error');
                return false;
            }

            // Check inventory capacity
            if (!this.addItem(itemId, 1)) {
                return false;
            }

            // Deduct funds
            stats.money -= finalPrice;

            // Update UI
            if (window.Game?.uiManager?.updateMoney) {
                window.Game.uiManager.updateMoney(stats.money);
            }
            const shopMoneyAmt = document.getElementById('shopMoneyAmt');
            if (shopMoneyAmt) shopMoneyAmt.textContent = stats.money;

            this.playAudio('coin');
            this.notify(`Purchased ${item.name} for £${finalPrice}.`, 'success');

            // Re-render shop list
            if (this.currentShopType) {
                this.renderShopUI(this.currentShopType);
            }
            return true;
        }

        // Buy custom non-inventory items (Gym conditioning, Hospital treatment)
        buyCustomItem(cItem, price) {
            const player = window.Game?.player;
            const stats = player?.stats;
            if (!stats) return false;

            const playerMoney = stats.money || 0;
            if (playerMoney < price) {
                this.notify('Insufficient funds for this service!', 'danger');
                this.playAudio('error');
                return false;
            }

            stats.money -= price;

            // Apply custom effects
            if (cItem.id === 'gym_str') {
                const s = stats.stats || stats;
                s.strength = (s.strength || 1) + 1;
                this.notify('Muscle conditioned! Strength permanently increased by +1.', 'success');
            } else if (cItem.id === 'gym_sta') {
                const s = stats.stats || stats;
                s.endurance = (s.endurance || 1) + 1;
                this.notify('Lungs hardened! Stamina & Endurance permanently increased by +1.', 'success');
            } else if (cItem.id === 'gym_agi') {
                const s = stats.stats || stats;
                s.agility = (s.agility || 1) + 1;
                this.notify('Reflexes sharpened! Agility permanently increased by +1.', 'success');
            } else if (cItem.id === 'hosp_full_heal') {
                stats.health = 100;
                stats.isHospitalized = false;
                if (window.Game?.uiManager?.updateHealthBar) {
                    window.Game.uiManager.updateHealthBar(100, 100);
                }
                this.notify('Dr. Grimshaw\'s surgical care restored you to peak health (100 HP).', 'success');
            }

            // Update UI
            if (window.Game?.uiManager?.updateMoney) {
                window.Game.uiManager.updateMoney(stats.money);
            }
            const shopMoneyAmt = document.getElementById('shopMoneyAmt');
            if (shopMoneyAmt) shopMoneyAmt.textContent = stats.money;

            this.playAudio('coin');

            if (this.currentShopType) {
                this.renderShopUI(this.currentShopType);
            }
            return true;
        }

        // Sell Item
        sellItem(itemId) {
            const item = this.getItemData(itemId);
            if (!item || !this.hasItem(itemId)) return false;

            const player = window.Game?.player;
            const stats = player?.stats;
            if (!stats) return false;

            const sellPrice = Math.max(1, Math.floor(item.price * 0.5));

            this.removeItem(itemId, 1);
            stats.money = (stats.money || 0) + sellPrice;

            if (window.Game?.uiManager?.updateMoney) {
                window.Game.uiManager.updateMoney(stats.money);
            }
            const shopMoneyAmt = document.getElementById('shopMoneyAmt');
            if (shopMoneyAmt) shopMoneyAmt.textContent = stats.money;

            this.playAudio('coin');
            this.notify(`Sold ${item.name} for £${sellPrice}.`, 'info');

            if (this.currentShopType) {
                this.renderShopUI(this.currentShopType);
            }
            return true;
        }

        // ── SPECIAL JAIL ESCAPE / BRIBE HELPERS ───────────────────────

        attemptJailEscape() {
            const hasLockpick = this.hasItem('lockpick');
            const resultEl = document.getElementById('jailResult');
            const stats = window.Game?.player?.stats;

            if (hasLockpick) {
                this.removeItem('lockpick', 1);
                // 75% success rate with lockpick
                if (Math.random() < 0.75) {
                    if (resultEl) resultEl.textContent = 'Success! Lock sprung with your skeleton key. You slip into the fog!';
                    this.notify('Jailbreak successful! You fled Grimshore Gaol.', 'success');
                    setTimeout(() => {
                        this.finishJailRelease(true);
                    }, 1200);
                } else {
                    if (resultEl) resultEl.textContent = 'The pick snapped in the rusted lock! The warden struck you down.';
                    if (stats) stats.health = Math.max(10, (stats.health || 100) - 25);
                    this.notify('Lockpick snapped! Guard delivered a severe truncheon blow.', 'danger');
                }
            } else {
                // Brute force escape attempt (only 25% success rate)
                if (Math.random() < 0.25) {
                    if (resultEl) resultEl.textContent = 'You overwhelmed the turn-key and bolted into Whitechapel!';
                    this.notify('Desperate brawl succeeded! Escaped gaol.', 'success');
                    setTimeout(() => {
                        this.finishJailRelease(true);
                    }, 1200);
                } else {
                    if (resultEl) resultEl.textContent = 'Guards overpowered you! Sentenced to solitary confinement.';
                    if (stats) stats.health = Math.max(10, (stats.health || 100) - 30);
                    this.notify('Escape attempt failed miserably.', 'danger');
                }
            }
        }

        bribeJailGuard() {
            const stats = window.Game?.player?.stats;
            const resultEl = document.getElementById('jailResult');
            const hasBribeItem = this.hasItem('bribe_money');
            const money = stats?.money || 0;

            if (hasBribeItem) {
                this.removeItem('bribe_money', 1);
                if (resultEl) resultEl.textContent = 'The turnkey pocketed the heavy purse and unlocked the iron gate.';
                this.notify('Guard bribed with gold sovereigns. Freedom regained!', 'success');
                setTimeout(() => {
                    this.finishJailRelease(false);
                }, 1000);
                return;
            }

            if (money >= 200) {
                stats.money -= 200;
                if (window.Game?.uiManager?.updateMoney) {
                    window.Game.uiManager.updateMoney(stats.money);
                }
                if (resultEl) resultEl.textContent = '£200 passed into the sergeant\'s palm. Cell unlocked.';
                this.notify('Bribed the gaoler (£200). You are released.', 'success');
                setTimeout(() => {
                    this.finishJailRelease(false);
                }, 1000);
            } else {
                if (resultEl) resultEl.textContent = 'The warden sneers: "£200 or rot in chains, vagrant!"';
                this.notify('Insufficient funds to bribe the turn-key (£200 needed).', 'danger');
            }
        }

        finishJailRelease(wasBreakout = false) {
            const jailScreen = document.getElementById('jailScreen');
            if (jailScreen) jailScreen.classList.add('hidden');

            const stats = window.Game?.player?.stats;
            if (stats) {
                stats.isArrested = false;
                if (wasBreakout) {
                    stats.wantedLevel = Math.max(1, (stats.wantedLevel || 0) + 1);
                } else {
                    stats.wantedLevel = 0;
                }
                if (window.Game?.uiManager?.updateWanted) {
                    window.Game.uiManager.updateWanted(stats.wantedLevel);
                }
            }

            const canvas = document.getElementById('gameCanvas');
            if (canvas && window.Game?.state === 'playing') {
                canvas.requestPointerLock?.();
            }
        }

        // ── TOOLTIP & FEEDBACK HELPERS ───────────────────────────────

        showItemTooltip(e, item, qty, isEquipped) {
            let tooltip = document.getElementById('itemTooltip');
            if (!tooltip) {
                tooltip = document.createElement('div');
                tooltip.id = 'itemTooltip';
                tooltip.style.position = 'fixed';
                tooltip.style.zIndex = '1000';
                tooltip.style.pointerEvents = 'none';
                tooltip.style.background = 'rgba(13, 10, 6, 0.95)';
                tooltip.style.border = '1px solid rgba(201, 168, 76, 0.6)';
                tooltip.style.padding = '10px 14px';
                tooltip.style.fontSize = '0.75rem';
                tooltip.style.color = '#e8e0c8';
                tooltip.style.fontFamily = "'IM Fell English', serif";
                tooltip.style.maxWidth = '240px';
                tooltip.style.boxShadow = '0 4px 16px rgba(0,0,0,0.8)';
                tooltip.style.borderRadius = '2px';
                document.body.appendChild(tooltip);
            }

            let status = '';
            if (isEquipped) status = '<span style="color:#c9a84c;font-weight:700;"> [EQUIPPED]</span>';

            let effectsText = '';
            if (item.effect) {
                const effs = [];
                if (item.effect.damage) effs.push(`Damage: ${item.effect.damage}`);
                if (item.effect.health) effs.push(`Health: ${item.effect.health > 0 ? '+' : ''}${item.effect.health}`);
                if (item.effect.hunger) effs.push(`Hunger: +${item.effect.hunger}`);
                if (item.effect.sanity) effs.push(`Sanity: ${item.effect.sanity > 0 ? '+' : ''}${item.effect.sanity}`);
                if (item.effect.allStats) effs.push(`All Stats: +${item.effect.allStats}`);
                if (item.effect.wantedReduction) effs.push(`Wanted: -${item.effect.wantedReduction}`);
                if (effs.length > 0) {
                    effectsText = `<div style="color:#c9a84c;font-size:0.7rem;margin-top:4px;">${effs.join(' | ')}</div>`;
                }
            }

            tooltip.innerHTML = `
                <div style="font-family:'Cinzel', serif; font-size:0.85rem; color:#c9a84c; font-weight:600;">
                    ${item.icon} ${item.name}${status}
                </div>
                <div style="font-size:0.7rem; color:#a09070; font-style:italic; margin-top:4px; line-height:1.4;">
                    ${item.description}
                </div>
                ${effectsText}
                <div style="font-size:0.65rem; color:#8a8070; margin-top:6px; border-top:1px solid rgba(201,168,76,0.2); padding-top:4px;">
                    Value: £${item.price} · Weight: ${item.weight} lbs
                </div>
            `;

            tooltip.style.display = 'block';
            tooltip.style.left = `${e.clientX + 16}px`;
            tooltip.style.top = `${e.clientY + 16}px`;
        }

        hideTooltip() {
            const tooltip = document.getElementById('itemTooltip');
            if (tooltip) {
                tooltip.style.display = 'none';
            }
        }

        notify(text, type = 'info') {
            if (window.Game?.uiManager?.showNotification) {
                window.Game.uiManager.showNotification(text, type);
            } else {
                console.log(`[Inventory Notif] [${type}] ${text}`);
            }
        }

        playAudio(soundId) {
            if (window.Game?.audioManager?.playSound) {
                window.Game.audioManager.playSound(soundId);
            }
        }
    }

    // Expose class globally
    window.InventoryManager = InventoryManager;

    // Auto-instantiate if window.Game is ready
    if (window.Game && !window.Game.inventoryManager) {
        window.Game.inventoryManager = new InventoryManager();
    }
})();
