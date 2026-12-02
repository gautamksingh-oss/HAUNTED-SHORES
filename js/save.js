/* ================================================================
   HAUNTED SHORES — London, 1901
   Save Manager (SaveManager)
   Local Storage State Serialization, Slot Management & Settings Persistence
================================================================ */

(function () {
    'use strict';

    class SaveManager {
        constructor() {
            this.SAVE_KEY = 'haunted_shores_save';
            this.SETTINGS_KEY = 'haunted_shores_settings';
            this.MAX_SLOTS = 3;

            this.autoSaveIntervalMs = 5 * 60 * 1000; // 5 minutes
            this.autoSaveTimer = null;

            this.init();
        }

        /* ── INITIALIZATION ────────────────────────────────────────── */

        init() {
            // Restore settings on startup
            this.loadSettings();

            // Set up DOM button bindings and auto-save after DOM is ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.bindUI());
            } else {
                this.bindUI();
            }

            // Start auto-save periodic timer
            this.startAutoSave();
        }

        bindUI() {
            // Update Continue button on Main Menu
            this.updateMainMenuButton();

            // Bind Pause Menu Save Button
            const pauseSaveBtn = document.getElementById('pauseSaveBtn');
            if (pauseSaveBtn) {
                pauseSaveBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.saveGame(1);
                });
            }

            // Bind Settings UI controls to persist instantly
            this.bindSettingsControls();
        }

        getSlotKey(slot) {
            if (slot === 'auto') {
                return `${this.SAVE_KEY}_auto`;
            }
            return `${this.SAVE_KEY}_slot_${slot}`;
        }

        /* ── SAVE GAME STATE ───────────────────────────────────────── */

        saveGame(slot = 1) {
            try {
                const stateData = this.collectState();
                const key = this.getSlotKey(slot);
                localStorage.setItem(key, JSON.stringify(stateData));

                const slotName = slot === 'auto' ? 'Auto-Save' : `Slot ${slot}`;
                this.showNotification(`Game saved successfully (${slotName})`, 'success');

                // Sound effect
                if (window.Game && window.Game.audioManager) {
                    window.Game.audioManager.playPickup();
                }

                // Update Continue button in main menu
                this.updateMainMenuButton();
                return true;
            } catch (err) {
                console.error('Failed to save game to localStorage:', err);
                this.showNotification('Failed to save game: Storage error', 'danger');
                return false;
            }
        }

        /* ── LOAD GAME STATE ───────────────────────────────────────── */

        loadGame(slot = 1) {
            try {
                const key = this.getSlotKey(slot);
                const raw = localStorage.getItem(key);
                if (!raw) {
                    this.showNotification(`No saved game found in Slot ${slot}`, 'danger');
                    return false;
                }

                const stateData = JSON.parse(raw);
                const success = this.restoreState(stateData);

                if (success) {
                    const slotName = slot === 'auto' ? 'Auto-Save' : `Slot ${slot}`;
                    this.showNotification(`Game loaded (${slotName})`, 'success');

                    if (window.Game && window.Game.audioManager) {
                        window.Game.audioManager.playInteract();
                    }
                }
                return success;
            } catch (err) {
                console.error('Failed to load game from localStorage:', err);
                this.showNotification('Failed to load game: Corrupted data', 'danger');
                return false;
            }
        }

        /* ── SLOT QUERIES & MANAGEMENT ─────────────────────────────── */

        hasSave(slot = 1) {
            try {
                const key = this.getSlotKey(slot);
                return localStorage.getItem(key) !== null;
            } catch (e) {
                return false;
            }
        }

        deleteSave(slot = 1) {
            try {
                const key = this.getSlotKey(slot);
                if (localStorage.getItem(key) !== null) {
                    localStorage.removeItem(key);
                    const slotName = slot === 'auto' ? 'Auto-Save' : `Slot ${slot}`;
                    this.showNotification(`Deleted ${slotName}`, 'gold');
                    this.updateMainMenuButton();
                    return true;
                }
                return false;
            } catch (err) {
                console.error('Error deleting save:', err);
                return false;
            }
        }

        getSaveInfo(slot = 1) {
            const key = this.getSlotKey(slot);
            try {
                const raw = localStorage.getItem(key);
                if (!raw) {
                    return {
                        exists: false,
                        slot,
                        timestamp: 0,
                        dateStr: '',
                        missionNum: 1,
                        playTime: 0,
                        playTimeFormatted: '00:00',
                        stats: null,
                        dayCount: 1,
                        kills: 0,
                        playerName: 'Detective'
                    };
                }

                const data = JSON.parse(raw);
                const date = new Date(data.timestamp || Date.now());
                const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                const playTime = data.gameTime || 0;
                const hours = Math.floor(playTime / 3600);
                const mins = Math.floor((playTime % 3600) / 60);
                const secs = Math.floor(playTime % 60);
                const playTimeFormatted = hours > 0 
                    ? `${hours}h ${mins}m` 
                    : `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;

                return {
                    exists: true,
                    slot,
                    timestamp: data.timestamp || 0,
                    dateStr,
                    missionNum: data.currentMission !== undefined ? data.currentMission : 1,
                    playTime,
                    playTimeFormatted,
                    stats: data.stats || {},
                    dayCount: data.dayCount || 1,
                    kills: data.kills || 0,
                    playerName: data.playerName || 'Detective'
                };
            } catch (e) {
                console.error('Failed to parse save info for slot', slot, e);
                return {
                    exists: false,
                    slot,
                    timestamp: 0,
                    dateStr: '',
                    missionNum: 1,
                    playTime: 0,
                    playTimeFormatted: '00:00',
                    stats: null,
                    dayCount: 1,
                    kills: 0,
                    playerName: 'Detective'
                };
            }
        }

        autoSave() {
            // Only auto-save if game is currently in active play state
            if (window.Game && window.Game.state && window.Game.state !== 'playing') {
                return;
            }

            try {
                const stateData = this.collectState();
                const key = this.getSlotKey('auto');
                localStorage.setItem(key, JSON.stringify(stateData));

                this.showNotification('Game auto-saved', 'gold');
                this.updateMainMenuButton();
            } catch (err) {
                console.warn('Auto-save failed:', err);
            }
        }

        startAutoSave() {
            if (this.autoSaveTimer) {
                clearInterval(this.autoSaveTimer);
            }
            this.autoSaveTimer = setInterval(() => {
                this.autoSave();
            }, this.autoSaveIntervalMs);
        }

        exportSave(slot = 1) {
            const key = this.getSlotKey(slot);
            return localStorage.getItem(key) || null;
        }

        importSave(jsonString, slot = 1) {
            try {
                const data = JSON.parse(jsonString);
                if (!data || typeof data !== 'object') {
                    throw new Error('Invalid JSON format');
                }
                const key = this.getSlotKey(slot);
                localStorage.setItem(key, JSON.stringify(data));
                this.showNotification(`Save imported into Slot ${slot}`, 'success');
                this.updateMainMenuButton();
                return true;
            } catch (e) {
                console.error('Failed to import save:', e);
                this.showNotification('Invalid save file format', 'danger');
                return false;
            }
        }

        /* ── STATE COLLECTION & RESTORATION ────────────────────────── */

        collectState() {
            const G = window.Game || {};
            const P = G.player || {};
            const stats = P.stats || {};
            const MM = G.missionManager;
            const IM = G.inventoryManager;
            const DN = G.dayNightManager;

            // Gather player position safely
            let posX = 0, posY = 2, posZ = 600; // Default Victorian city start
            if (P.mesh && P.mesh.position) {
                posX = P.mesh.position.x;
                posY = P.mesh.position.y;
                posZ = P.mesh.position.z;
            } else if (P.body && P.body.position) {
                posX = P.body.position.x;
                posY = P.body.position.y;
                posZ = P.body.position.z;
            }

            // Gather inventory items
            let inventoryItems = [];
            if (IM && typeof IM.getInventoryData === 'function') {
                inventoryItems = IM.getInventoryData();
            } else if (IM && Array.isArray(IM.items)) {
                inventoryItems = IM.items.map(item => ({ id: item.id || item.name, quantity: item.quantity || 1 }));
            } else if (stats.inventory && Array.isArray(stats.inventory)) {
                inventoryItems = stats.inventory;
            } else {
                inventoryItems = [
                    { id: 'health_potion', quantity: 2 },
                    { id: 'silver_bullets', quantity: 12 },
                    { id: 'pocket_watch', quantity: 1 }
                ];
            }

            // Current mission & completed missions
            let currentMission = 1;
            let completedMissions = [];
            if (MM) {
                currentMission = MM.currentMission !== undefined ? MM.currentMission : 1;
                completedMissions = Array.isArray(MM.completedMissions) ? [...MM.completedMissions] : [];
            } else {
                currentMission = stats.currentMission !== undefined ? stats.currentMission : 1;
                completedMissions = Array.isArray(stats.completedMissions) ? [...stats.completedMissions] : [];
            }

            // Time & day
            let gameTime = 0;
            let dayCount = 1;
            if (DN) {
                gameTime = DN.gameTime !== undefined ? DN.gameTime : (DN.timeOfDay ? DN.timeOfDay * 60 : 0);
                dayCount = DN.dayCount !== undefined ? DN.dayCount : 1;
            } else {
                gameTime = stats.gameTime || 0;
                dayCount = stats.daysSurvived || 1;
            }

            return {
                version: '1.0',
                timestamp: Date.now(),
                playerName: stats.playerName || 'Detective',
                stats: {
                    health: stats.health !== undefined ? stats.health : 100,
                    stamina: stats.stamina !== undefined ? stats.stamina : 100,
                    sanity: stats.sanity !== undefined ? stats.sanity : 100,
                    hunger: stats.hunger !== undefined ? stats.hunger : 100,
                    money: stats.money !== undefined ? stats.money : 500,
                    wantedLevel: stats.wantedLevel !== undefined ? stats.wantedLevel : 0
                },
                position: { x: posX, y: posY, z: posZ },
                weapons: stats.weapons ? [...stats.weapons] : ['fists', 'pistol'],
                ammo: stats.ammo ? { ...stats.ammo } : { pistol: 24, shotgun: 8, rifle: 10 },
                equippedWeapon: stats.currentWeapon || 'pistol',
                equippedClothes: stats.equippedClothes || 'detective',
                inventory: inventoryItems,
                currentMission: currentMission,
                completedMissions: completedMissions,
                gameTime: gameTime,
                dayCount: dayCount,
                kills: stats.kills || 0,
                settings: { ...(G.settings || {}) }
            };
        }

        restoreState(data) {
            if (!data) return false;
            const G = window.Game || {};
            const P = G.player;

            // 1. Restore Player Stats & Position
            if (P) {
                if (!P.stats) P.stats = {};
                if (data.stats) {
                    Object.assign(P.stats, data.stats);
                }
                if (data.weapons) P.stats.weapons = [...data.weapons];
                if (data.ammo) P.stats.ammo = { ...data.ammo };
                if (data.equippedWeapon) P.stats.currentWeapon = data.equippedWeapon;
                if (data.equippedClothes) P.stats.equippedClothes = data.equippedClothes;
                if (data.currentMission !== undefined) P.stats.currentMission = data.currentMission;
                if (data.completedMissions) P.stats.completedMissions = [...data.completedMissions];
                if (data.dayCount !== undefined) P.stats.daysSurvived = data.dayCount;
                if (data.kills !== undefined) P.stats.kills = data.kills;

                // Teleport Player
                if (data.position) {
                    if (P.mesh && P.mesh.position) {
                        P.mesh.position.set(data.position.x, data.position.y, data.position.z);
                    }
                    if (P.body && P.body.position) {
                        P.body.position.set(data.position.x, data.position.y, data.position.z);
                        if (P.body.velocity) P.body.velocity.set(0, 0, 0);
                        if (P.body.angularVelocity) P.body.angularVelocity.set(0, 0, 0);
                    }
                    if (G.camera && P.mesh) {
                        G.camera.position.set(data.position.x, data.position.y + 3, data.position.z + 5);
                    }
                }
            }

            // 2. Restore Mission Manager
            if (G.missionManager) {
                if (typeof G.missionManager.restoreState === 'function') {
                    G.missionManager.restoreState(data);
                } else {
                    if (data.currentMission !== undefined) G.missionManager.currentMission = data.currentMission;
                    if (data.completedMissions) G.missionManager.completedMissions = [...data.completedMissions];
                    if (typeof G.missionManager.loadMission === 'function') {
                        G.missionManager.loadMission(data.currentMission);
                    }
                }
            }

            // 3. Restore Inventory Manager
            if (G.inventoryManager) {
                if (typeof G.inventoryManager.restoreInventoryData === 'function') {
                    G.inventoryManager.restoreInventoryData(data.inventory);
                } else if (data.inventory) {
                    G.inventoryManager.items = JSON.parse(JSON.stringify(data.inventory));
                    if (typeof G.inventoryManager.renderInventory === 'function') {
                        G.inventoryManager.renderInventory();
                    }
                }
            }

            // 4. Restore Day/Night Manager
            if (G.dayNightManager) {
                if (data.gameTime !== undefined) G.dayNightManager.gameTime = data.gameTime;
                if (data.dayCount !== undefined) G.dayNightManager.dayCount = data.dayCount;
                if (typeof G.dayNightManager.updateSky === 'function') {
                    G.dayNightManager.updateSky();
                }
            }

            // 5. Direct HUD Synchronization
            this.syncHUD(data);

            // 6. Restore Settings if present
            if (data.settings && G.settings) {
                Object.assign(G.settings, data.settings);
                this.applySettingsToGame();
            }

            return true;
        }

        syncHUD(data) {
            const stats = data.stats || {};

            // Health
            const healthFill = document.getElementById('healthFill');
            const healthVal = document.getElementById('healthVal');
            if (healthFill) healthFill.style.width = `${Math.max(0, Math.min(100, stats.health !== undefined ? stats.health : 100))}%`;
            if (healthVal) healthVal.textContent = Math.round(stats.health !== undefined ? stats.health : 100);

            // Stamina
            const staminaFill = document.getElementById('staminaFill');
            const staminaVal = document.getElementById('staminaVal');
            if (staminaFill) staminaFill.style.width = `${Math.max(0, Math.min(100, stats.stamina !== undefined ? stats.stamina : 100))}%`;
            if (staminaVal) staminaVal.textContent = Math.round(stats.stamina !== undefined ? stats.stamina : 100);

            // Sanity
            const sanityFill = document.getElementById('sanityFill');
            const sanityVal = document.getElementById('sanityVal');
            if (sanityFill) sanityFill.style.width = `${Math.max(0, Math.min(100, stats.sanity !== undefined ? stats.sanity : 100))}%`;
            if (sanityVal) sanityVal.textContent = Math.round(stats.sanity !== undefined ? stats.sanity : 100);

            // Hunger
            const hungerFill = document.getElementById('hungerFill');
            const hungerVal = document.getElementById('hungerVal');
            if (hungerFill) hungerFill.style.width = `${Math.max(0, Math.min(100, stats.hunger !== undefined ? stats.hunger : 100))}%`;
            if (hungerVal) hungerVal.textContent = Math.round(stats.hunger !== undefined ? stats.hunger : 100);

            // Money
            const moneyAmt = document.getElementById('moneyAmt');
            if (moneyAmt) moneyAmt.textContent = stats.money !== undefined ? stats.money : 500;

            // Day count
            const clockDay = document.getElementById('clockDay');
            if (clockDay) clockDay.textContent = `Day ${data.dayCount || 1}`;

            // Weapon & Ammo
            const weaponName = document.getElementById('weaponName');
            const ammoDisplay = document.getElementById('ammoDisplay');
            const eqWeapon = data.equippedWeapon || 'fists';
            if (weaponName) weaponName.textContent = eqWeapon.toUpperCase();
            if (ammoDisplay) {
                if (eqWeapon === 'fists') {
                    ammoDisplay.textContent = '∞';
                } else if (data.ammo && data.ammo[eqWeapon] !== undefined) {
                    ammoDisplay.textContent = data.ammo[eqWeapon];
                }
            }

            // Wanted Stars
            const wantedLevel = stats.wantedLevel || 0;
            for (let i = 1; i <= 5; i++) {
                const star = document.getElementById(`s${i}`);
                if (star) {
                    if (i <= wantedLevel) {
                        star.classList.add('active');
                        if (wantedLevel >= 4) star.classList.add('red');
                    } else {
                        star.classList.remove('active', 'red');
                    }
                }
            }
        }

        /* ── MAIN MENU LOAD GAME BUTTON ────────────────────────────── */

        updateMainMenuButton() {
            const loadBtn = document.getElementById('loadGameBtn');
            if (!loadBtn) return;

            // Check slots in order: auto, 1, 2, 3 to find most recent save
            const slots = ['auto', 1, 2, 3];
            let latestSave = null;

            for (const slot of slots) {
                const info = this.getSaveInfo(slot);
                if (info.exists) {
                    if (!latestSave || info.timestamp > latestSave.timestamp) {
                        latestSave = info;
                    }
                }
            }

            if (latestSave) {
                const slotLabel = latestSave.slot === 'auto' ? 'AUTO' : `SLOT ${latestSave.slot}`;
                loadBtn.innerHTML = `📜 CONTINUE<br><span style="font-size:0.6rem; color:var(--gold); display:block; margin-top:3px; letter-spacing:0.05em;">${slotLabel} · Mission ${latestSave.missionNum} · Day ${latestSave.dayCount} · ${latestSave.dateStr}</span>`;
                loadBtn.style.opacity = '1';
                loadBtn.style.cursor = 'pointer';

                // Assign click handler to load latest save and enter game
                loadBtn.onclick = (e) => {
                    e.preventDefault();
                    const success = this.loadGame(latestSave.slot);
                    if (success) {
                        const mainMenu = document.getElementById('mainMenu');
                        const hud = document.getElementById('hud');
                        if (mainMenu) mainMenu.classList.add('hidden');
                        if (hud) hud.classList.remove('hidden');
                        if (window.Game) window.Game.state = 'playing';
                    }
                };
            } else {
                loadBtn.innerHTML = `📜 CONTINUE<br><span style="font-size:0.6rem; color:var(--text-dim); display:block; margin-top:3px; letter-spacing:0.05em;">No saved games found</span>`;
                loadBtn.style.opacity = '0.5';
                loadBtn.style.cursor = 'default';
                loadBtn.onclick = (e) => {
                    e.preventDefault();
                    this.showNotification('No saved games found. Start a New Game!', 'danger');
                };
            }
        }

        /* ── SETTINGS PERSISTENCE ──────────────────────────────────── */

        saveSettings() {
            try {
                const G = window.Game;
                if (!G) return;
                if (!G.settings) {
                    G.settings = {
                        graphicsQuality: 'medium',
                        shadowQuality: 'high',
                        fogDensity: 'medium',
                        masterVolume: 70,
                        mouseSensitivity: 5,
                        invertY: false
                    };
                }

                // Read current values from DOM controls if present
                const gq = document.getElementById('graphicsQuality');
                const sq = document.getElementById('shadowQuality');
                const fd = document.getElementById('fogDensity');
                const mv = document.getElementById('masterVolume');
                const ms = document.getElementById('mouseSensitivity');
                const iy = document.getElementById('invertY');

                if (gq) G.settings.graphicsQuality = gq.value;
                if (sq) G.settings.shadowQuality = sq.value;
                if (fd) G.settings.fogDensity = fd.value;
                if (mv) G.settings.masterVolume = parseInt(mv.value, 10);
                if (ms) G.settings.mouseSensitivity = parseInt(ms.value, 10);
                if (iy) G.settings.invertY = iy.checked;

                localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(G.settings));

                // Sync audio master volume
                if (G.audioManager && G.settings.masterVolume !== undefined) {
                    G.audioManager.setMasterVolume(G.settings.masterVolume / 100);
                }
            } catch (err) {
                console.error('Failed to save settings:', err);
            }
        }

        loadSettings() {
            try {
                const raw = localStorage.getItem(this.SETTINGS_KEY);
                const G = window.Game || (window.Game = {});
                if (!G.settings) {
                    G.settings = {
                        graphicsQuality: 'medium',
                        shadowQuality: 'high',
                        fogDensity: 'medium',
                        masterVolume: 70,
                        mouseSensitivity: 5,
                        invertY: false
                    };
                }

                if (raw) {
                    const parsed = JSON.parse(raw);
                    Object.assign(G.settings, parsed);
                }

                // Sync audio master volume
                if (G.audioManager && G.settings.masterVolume !== undefined) {
                    G.audioManager.setMasterVolume(G.settings.masterVolume / 100);
                }

                this.applySettingsToDOM();
            } catch (err) {
                console.error('Failed to load settings:', err);
            }
        }

        applySettingsToDOM() {
            const G = window.Game;
            if (!G || !G.settings) return;

            const gq = document.getElementById('graphicsQuality');
            const sq = document.getElementById('shadowQuality');
            const fd = document.getElementById('fogDensity');
            const mv = document.getElementById('masterVolume');
            const ms = document.getElementById('mouseSensitivity');
            const iy = document.getElementById('invertY');

            if (gq && G.settings.graphicsQuality) gq.value = G.settings.graphicsQuality;
            if (sq && G.settings.shadowQuality) sq.value = G.settings.shadowQuality;
            if (fd && G.settings.fogDensity) fd.value = G.settings.fogDensity;
            if (mv && G.settings.masterVolume !== undefined) mv.value = G.settings.masterVolume;
            if (ms && G.settings.mouseSensitivity !== undefined) ms.value = G.settings.mouseSensitivity;
            if (iy && G.settings.invertY !== undefined) iy.checked = !!G.settings.invertY;
        }

        applySettingsToGame() {
            this.applySettingsToDOM();
            const G = window.Game;
            if (!G || !G.settings) return;

            // Audio volume sync
            if (G.audioManager && G.settings.masterVolume !== undefined) {
                G.audioManager.setMasterVolume(G.settings.masterVolume / 100);
            }

            // Shadow quality update on renderer if initialized
            if (G.renderer && G.renderer.shadowMap) {
                if (G.settings.shadowQuality === 'off') {
                    G.renderer.shadowMap.enabled = false;
                } else {
                    G.renderer.shadowMap.enabled = true;
                }
            }
        }

        bindSettingsControls() {
            const controls = ['graphicsQuality', 'shadowQuality', 'fogDensity', 'masterVolume', 'mouseSensitivity', 'invertY'];
            controls.forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    const eventType = el.type === 'range' ? 'input' : 'change';
                    el.addEventListener(eventType, () => {
                        this.saveSettings();
                    });
                }
            });
        }

        /* ── NOTIFICATIONS HELPER ──────────────────────────────────── */

        showNotification(message, type = 'gold') {
            const container = document.getElementById('notifications');
            if (!container) return;

            const notif = document.createElement('div');
            notif.className = `notif ${type}`;
            notif.textContent = message;

            container.appendChild(notif);

            setTimeout(() => {
                if (notif.parentNode === container) {
                    container.removeChild(notif);
                }
            }, 3000);
        }
    }

    // Attach to global window
    window.SaveManager = SaveManager;

    // Attach to window.Game if already created
    if (window.Game) {
        window.Game.saveManager = new SaveManager();
    }
})();
