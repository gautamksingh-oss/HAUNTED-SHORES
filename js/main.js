/**
 * HAUNTED SHORES — London, 1901
 * main.js — Game Initialization & Main Loop
 * The master orchestrator that boots all systems and runs the game.
 */

'use strict';

(function () {

    // ── GAME GLOBAL ──────────────────────────────────────────────────
    window.Game = {
        scene: null,
        camera: null,
        renderer: null,
        composer: null,
        physicsWorld: null,
        physicsMaterials: null,
        clock: null,
        deltaTime: 0,
        state: 'loading', // 'loading' | 'menu' | 'playing' | 'paused' | 'cutscene' | 'gameover'

        // Input
        keys: {},
        mouse: { x: 0, y: 0, dx: 0, dy: 0, buttons: {} },
        isPointerLocked: false,

        // Managers
        worldManager: null,
        playerManager: null,
        vehicleManager: null,
        npcManager: null,
        combatManager: null,
        inventoryManager: null,
        ghostManager: null,
        missionManager: null,
        uiManager: null,
        audioManager: null,
        dayNightManager: null,
        saveManager: null,

        // World objects
        vehicles: [],
        npcs: [],
        ghosts: [],
        projectiles: [],

        // Interaction state
        nearbyVehicle: null,
        nearbyShop: null,
        nearbyBuilding: null,

        // Player stats (single source of truth)
        player: {
            mesh: null,
            body: null,
            velocity: null,
            stats: {
                health: 100, maxHealth: 100,
                stamina: 100, maxStamina: 100,
                sanity: 100, maxSanity: 100,
                hunger: 100, maxHunger: 100,
                money: 500,
                wantedLevel: 0,
                isInVehicle: false,
                currentVehicle: null,
                currentWeapon: 'fists',
                weapons: ['fists'],
                ammo: { pistol: 0, shotgun: 0, rifle: 0, flare: 0 },
                isArrested: false,
                isHospitalized: false,
                completedMissions: [],
                currentMission: 1,
                daysSurvived: 1,
                kills: 0,
                attributes: { strength: 1, agility: 1, endurance: 1 }
            }
        },

        // Settings
        settings: {
            graphicsQuality: 'medium',
            shadowQuality: 'medium',
            fogDensity: 'medium',
            masterVolume: 70,
            mouseSensitivity: 5,
            invertY: false
        }
    };

    // ── LOADING PROGRESS ─────────────────────────────────────────────
    const LOAD_STEPS = [
        'Conjuring the Three.js renderer…',
        'Raising the physics world…',
        'Generating Grimshore Island terrain…',
        'Erecting the Victorian city…',
        'Planting the dark jungle…',
        'Consecrating the haunted mansion…',
        'Spawning NPCs and monsters…',
        'Hitching the horse carriages…',
        'Loading all 100 missions…',
        'Calibrating the gas lamps…',
        'Setting the 12-minute clock…',
        'Awakening the Ghost Overlord…',
        'London, 1901. The darkness awaits…'
    ];

    let loadStep = 0;
    function advanceLoading(text) {
        loadStep++;
        const pct = Math.min((loadStep / LOAD_STEPS.length) * 100, 100);
        const bar = document.getElementById('loadingBar');
        const txt = document.getElementById('loadingText');
        if (bar) bar.style.width = pct + '%';
        if (txt) txt.textContent = text || LOAD_STEPS[loadStep - 1] || 'Ready.';
    }

    // ── THREE.JS INIT ────────────────────────────────────────────────
    function initRenderer() {
        const canvas = document.getElementById('gameCanvas');
        const renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            powerPreference: 'high-performance'
        });
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.9;
        renderer.setClearColor(0x8899aa, 1);
        Game.renderer = renderer;
        applyGraphicsSettings();
        return renderer;
    }

    function applyGraphicsSettings() {
        const renderer = Game.renderer;
        if (!renderer) return;

        const quality = Game.settings.graphicsQuality;
        const pixelRatioCap = quality === 'low' ? 0.75 : quality === 'high' ? 1.5 : 1;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
        renderer.setSize(window.innerWidth, window.innerHeight);
        if (Game.composer) {
            Game.composer.setPixelRatio(renderer.getPixelRatio());
            Game.composer.setSize(window.innerWidth, window.innerHeight);
        }

        const shadowQuality = Game.settings.shadowQuality;
        renderer.shadowMap.enabled = shadowQuality !== 'off';
        const shadowMapSize = shadowQuality === 'high' ? 2048 : shadowQuality === 'low' ? 512 : 1024;
        if (Game.scene) {
            Game.scene.traverse(object => {
                if (object.isLight && object.castShadow) {
                    if (object.shadow.map) {
                        object.shadow.map.dispose();
                        object.shadow.map = null;
                    }
                    object.shadow.mapSize.set(shadowMapSize, shadowMapSize);
                    object.shadow.needsUpdate = true;
                }
            });
        }
    }
    Game.applyGraphicsSettings = applyGraphicsSettings;

    function initScene() {
        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x8899aa, 0.005); // Victorian London fog
        scene.background = new THREE.Color(0x8899aa);
        // Hemisphere light ensures everything is ALWAYS visible
        const hemi = new THREE.HemisphereLight(0xddeeff, 0x443311, 0.7);
        scene.add(hemi);
        Game.scene = scene;
        return scene;
    }

    function initCamera() {
        const camera = new THREE.PerspectiveCamera(
            65,
            window.innerWidth / window.innerHeight,
            0.3,   // near: increased from 0.1 to prevent z-fighting / invisible faces
            1200   // far: increased for large open world
        );
        camera.position.set(0, 10, 20);
        camera.lookAt(0, 0, 0);
        Game.camera = camera;
        return camera;
    }

    function initPostProcessing() {
        if (
            !THREE.EffectComposer ||
            !THREE.RenderPass ||
            !THREE.ShaderPass ||
            !THREE.CopyShader ||
            !THREE.LuminosityHighPassShader ||
            !THREE.UnrealBloomPass
        ) {
            console.error('[Renderer] Bloom scripts unavailable; using direct rendering.');
            return;
        }

        const composer = new THREE.EffectComposer(Game.renderer);
        composer.setPixelRatio(Game.renderer.getPixelRatio());
        composer.addPass(new THREE.RenderPass(Game.scene, Game.camera));
        composer.addPass(new THREE.UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            0.28,
            0.4,
            0.88
        ));
        Game.composer = composer;
    }

    // ── PHYSICS INIT ─────────────────────────────────────────────────
    function initPhysics() {
        const world = new CANNON.World();
        world.gravity.set(0, -18, 0);
        Game.physicsMaterials = {
            ground: new CANNON.Material('ground'),
            player: new CANNON.Material('player')
        };
        world.addContactMaterial(new CANNON.ContactMaterial(
            Game.physicsMaterials.player,
            Game.physicsMaterials.ground,
            { friction: 0.02, restitution: 0 }
        ));
        world.broadphase = new CANNON.NaiveBroadphase();
        world.allowSleep = true;
        world.defaultContactMaterial.friction = 0.4;
        world.defaultContactMaterial.restitution = 0.1;
        Game.physicsWorld = world;
        Game.player.velocity = new THREE.Vector3();
        return world;
    }

    // ── INPUT HANDLERS ───────────────────────────────────────────────
    function initInput() {
        const keys = Game.keys;

        document.addEventListener('keydown', (e) => {
            keys[e.code] = true;
            if (Game.state !== 'playing') return;

            switch (e.code) {
                case 'Escape':
                    if (Game.state === 'playing') openPause();
                    break;
                case 'Tab':
                    e.preventDefault();
                    toggleInventory();
                    break;
                case 'KeyM':
                    toggleWorldMap();
                    break;
                case 'KeyE':
                    handleInteract();
                    break;
                case 'KeyF':
                    handlePickup();
                    break;
                case 'KeyR':
                    if (Game.combatManager) Game.combatManager.reload();
                    break;
                case 'KeyQ':
                    cycleWeapon();
                    break;
                case 'KeyP':
                    if (Game.state === 'playing') openPause();
                    break;
            }
        });

        document.addEventListener('keyup', (e) => {
            keys[e.code] = false;
        });

        document.addEventListener('mousemove', (e) => {
            Game.mouse.dx = e.movementX || 0;
            Game.mouse.dy = e.movementY || 0;
        });

        document.addEventListener('mousedown', (e) => {
            Game.mouse.buttons[e.button] = true;
            if (e.button === 0 && Game.state === 'playing' && Game.isPointerLocked) {
                if (Game.combatManager) Game.combatManager.attack();
            }
        });

        document.addEventListener('mouseup', (e) => {
            Game.mouse.buttons[e.button] = false;
        });

        // Pointer lock
        const canvas = document.getElementById('gameCanvas');
        canvas.addEventListener('click', () => {
            if (Game.state === 'playing' && !Game.isPointerLocked) {
                canvas.requestPointerLock();
            }
        });

        document.addEventListener('pointerlockchange', () => {
            Game.isPointerLocked = document.pointerLockElement === canvas;
            if (!Game.isPointerLocked && Game.state === 'playing') {
                // Optionally auto-pause
            }
        });

        // Window resize
        window.addEventListener('resize', () => {
            if (Game.camera) {
                Game.camera.aspect = window.innerWidth / window.innerHeight;
                Game.camera.updateProjectionMatrix();
            }
            if (Game.renderer) {
                Game.renderer.setSize(window.innerWidth, window.innerHeight);
            }
            if (Game.composer) {
                Game.composer.setSize(window.innerWidth, window.innerHeight);
            }
        });
    }

    // ── MENU WIRING ──────────────────────────────────────────────────
    function wireMenuButtons() {
        const btn = (id, fn) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', fn);
        };

        btn('newGameBtn', startNewGame);
        btn('loadGameBtn', () => { if (Game.saveManager) Game.saveManager.loadGame(1); else startNewGame(); });
        btn('settingsBtn', () => { hide('mainMenu'); show('settingsMenu'); });
        btn('settingsBackBtn', () => { hide('settingsMenu'); show('mainMenu'); });

        btn('resumeBtn', closePause);
        btn('pauseMapBtn', () => { closePause(); toggleWorldMap(); });
        btn('pauseInvBtn', () => { closePause(); toggleInventory(); });
        btn('pauseMissBtn', () => { closePause(); toggleMissions(); });
        btn('pauseSaveBtn', () => { if (Game.saveManager) { Game.saveManager.saveGame(1); } });
        btn('pauseMainBtn', () => { location.reload(); });

        btn('closeMapBtn', () => hide('worldMap'));
        btn('closeInvBtn', () => hide('inventoryScreen'));
        btn('closeShopBtn', () => { hide('shopScreen'); resumePlay(); });
        btn('closeMissBtn', () => hide('missionsScreen'));

        btn('completeContinueBtn', () => { hide('missionComplete'); resumePlay(); });
        btn('respawnBtn', () => { hide('gameOver'); respawnPlayer(); });
        btn('gameOverMenuBtn', () => location.reload());
        btn('victoryMenuBtn', () => location.reload());

        // Settings
        const graphicsQ = document.getElementById('graphicsQuality');
        if (graphicsQ) graphicsQ.addEventListener('change', (e) => {
            Game.settings.graphicsQuality = e.target.value;
            applyGraphicsSettings();
        });
        const shadowQ = document.getElementById('shadowQuality');
        if (shadowQ) shadowQ.addEventListener('change', (e) => {
            Game.settings.shadowQuality = e.target.value;
            applyGraphicsSettings();
        });
        const vol = document.getElementById('masterVolume');
        if (vol) vol.addEventListener('input', (e) => {
            Game.settings.masterVolume = parseInt(e.target.value);
            if (Game.audioManager) Game.audioManager.setMasterVolume(Game.settings.masterVolume / 100);
        });
        const sens = document.getElementById('mouseSensitivity');
        if (sens) sens.addEventListener('input', (e) => { Game.settings.mouseSensitivity = parseInt(e.target.value); });
    }

    // ── OPEN/CLOSE HELPERS ───────────────────────────────────────────
    function show(id) { const el = document.getElementById(id); if (el) el.classList.remove('hidden'); }
    function hide(id) { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }

    function openPause() {
        Game.state = 'paused';
        show('pauseMenu');
        document.exitPointerLock();
    }
    function closePause() {
        Game.state = 'playing';
        hide('pauseMenu');
        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.requestPointerLock();
    }
    function resumePlay() {
        Game.state = 'playing';
        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.requestPointerLock();
    }
    function toggleInventory() {
        const el = document.getElementById('inventoryScreen');
        if (!el) return;
        if (el.classList.contains('hidden')) {
            if (Game.inventoryManager) Game.inventoryManager.renderInventoryUI();
            show('inventoryScreen');
            Game.state = 'paused';
            document.exitPointerLock();
        } else {
            hide('inventoryScreen');
            resumePlay();
        }
    }
    function toggleWorldMap() {
        const el = document.getElementById('worldMap');
        if (!el) return;
        if (el.classList.contains('hidden')) {
            if (Game.uiManager) Game.uiManager.drawWorldMap();
            show('worldMap');
            Game.state = 'paused';
            document.exitPointerLock();
        } else {
            hide('worldMap');
            resumePlay();
        }
    }
    function toggleMissions() {
        const el = document.getElementById('missionsScreen');
        if (!el) return;
        if (el.classList.contains('hidden')) {
            if (Game.missionManager) Game.missionManager.renderMissionsUI();
            show('missionsScreen');
            Game.state = 'paused';
            document.exitPointerLock();
        } else {
            hide('missionsScreen');
            resumePlay();
        }
    }

    // ── INTERACTIONS ─────────────────────────────────────────────────
    function handleInteract() {
        if (Game.player.stats.isInVehicle) {
            if (Game.vehicleManager && Game.vehicleManager.playerVehicle) {
                Game.vehicleManager.exitPlayerVehicle();
            } else if (Game.playerManager) {
                Game.playerManager.exitVehicle();
            }
            return;
        }

        if (Game.vehicleManager) {
            Game.vehicleManager.checkNearbyVehicles();
        }
        if (Game.nearbyVehicle) {
            if (Game.vehicleManager) {
                Game.vehicleManager.enterPlayerVehicle(Game.nearbyVehicle);
            } else if (Game.playerManager) {
                Game.playerManager.enterVehicle(Game.nearbyVehicle);
            }
            return;
        }
        if (Game.nearbyShop) {
            openShop(Game.nearbyShop);
            return;
        }
        if (Game.nearbyBuilding) {
            handleBuildingEntry(Game.nearbyBuilding);
            return;
        }
    }

    function handlePickup() {
        // Pick up nearby items / money
        if (Game.uiManager) Game.uiManager.showNotification('No items nearby.', 'info');
    }

    function openShop(shopType) {
        Game.state = 'paused';
        document.exitPointerLock();
        if (Game.inventoryManager) Game.inventoryManager.renderShopUI(shopType);
        show('shopScreen');
    }

    function handleBuildingEntry(building) {
        if (building.type === 'gym') {
            openShop('gym');
        } else if (building.type === 'hospital') {
            if (Game.player.stats.health < 100) {
                show('hospitalScreen');
                Game.state = 'paused';
                document.exitPointerLock();
                wireHospital();
            }
        } else if (building.type === 'prison') {
            // Cannot enter voluntarily
        } else {
            if (Game.uiManager) Game.uiManager.showLocationBanner(building.name, building.subtitle || 'Grimshore Island');
        }
    }

    function wireHospital() {
        const pay = document.getElementById('hospPayBtn');
        const esc = document.getElementById('hospEscapeBtn');
        const res = document.getElementById('hospResult');
        if (pay) pay.onclick = () => {
            if (Game.player.stats.money >= 150) {
                Game.player.stats.money -= 150;
                Game.player.stats.health = Math.min(Game.player.stats.maxHealth, Game.player.stats.health + 100);
                if (res) res.textContent = 'The surgeon nods. You feel much better.';
                setTimeout(() => { hide('hospitalScreen'); resumePlay(); }, 1500);
            } else {
                if (res) res.textContent = 'Insufficient funds! You need £150.';
            }
        };
        if (esc) esc.onclick = () => {
            if (res) res.textContent = 'You dash out before the nurse can stop you!';
            Game.player.stats.wantedLevel = Math.min(5, Game.player.stats.wantedLevel + 1);
            setTimeout(() => { hide('hospitalScreen'); resumePlay(); }, 1500);
        };
    }

    function wireJail() {
        const escBtn = document.getElementById('jailEscapeBtn');
        const briBtn = document.getElementById('jailBribeBtn');
        const waiBtn = document.getElementById('jailWaitBtn');
        const res = document.getElementById('jailResult');
        if (escBtn) escBtn.onclick = () => {
            const hasLockpick = Game.inventoryManager && Game.inventoryManager.hasItem('lockpick', 1);
            const success = hasLockpick ? Math.random() > 0.2 : Math.random() > 0.6;
            if (success) {
                if (hasLockpick && Game.inventoryManager) Game.inventoryManager.removeItem('lockpick', 1);
                if (res) res.textContent = 'You slip past the guard and escape into the night!';
                Game.player.stats.wantedLevel = 3;
                setTimeout(() => {
                    hide('jailScreen');
                    // Teleport player outside jail
                    if (Game.player.mesh) {
                        Game.player.mesh.position.set(50, 2, 500);
                        if (Game.player.body) Game.player.body.position.set(50, 2, 500);
                    }
                    resumePlay();
                }, 2000);
            } else {
                if (res) res.textContent = 'The guard catches you! No escape this time.';
                // Serve time penalty
            }
        };
        if (briBtn) briBtn.onclick = () => {
            if (Game.player.stats.money >= 200) {
                Game.player.stats.money -= 200;
                Game.player.stats.wantedLevel = 0;
                if (res) res.textContent = 'The guard pockets your coins with a wink. Free to go.';
                setTimeout(() => { hide('jailScreen'); resumePlay(); }, 1500);
            } else {
                if (res) res.textContent = 'Not enough coin. You need £200.';
            }
        };
        if (waiBtn) waiBtn.onclick = () => {
            if (res) res.textContent = 'You serve your time. Released at dawn.';
            Game.player.stats.wantedLevel = 0;
            // Skip time 2 minutes
            if (Game.dayNightManager) Game.dayNightManager.currentTime = (Game.dayNightManager.currentTime + 120) % 720;
            setTimeout(() => { hide('jailScreen'); resumePlay(); }, 1500);
        };
    }

    function cycleWeapon() {
        const weapons = Game.player.stats.weapons;
        if (weapons.length <= 1) return;
        const idx = weapons.indexOf(Game.player.stats.currentWeapon);
        const next = weapons[(idx + 1) % weapons.length];
        if (Game.combatManager) Game.combatManager.switchWeapon(next);
    }

    // ── RESPAWN ──────────────────────────────────────────────────────
    function respawnPlayer() {
        const stats = Game.player.stats;
        stats.health = 50;
        stats.stamina = 100;
        stats.sanity = 70;
        stats.hunger = 60;
        stats.wantedLevel = 0;
        stats.isInVehicle = false;
        const start = window.CONFIG.PLAYER_START || window.CONFIG.CITY_CENTER;
        if (Game.player.mesh) {
            Game.player.mesh.position.set(start.x, 2, start.z);
            if (Game.player.body) {
                Game.player.body.position.set(start.x, 2, start.z);
                Game.player.body.velocity.set(0, 0, 0);
                Game.player.body.wakeUp();
            }
        }
        Game.state = 'playing';
        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.requestPointerLock();
        if (Game.uiManager) {
            Game.uiManager.showNotification('Respawned at Grimshore Centre.', 'info');
            Game.uiManager.triggerSanityEffect(0);
        }
    }

    // ── GAME START ───────────────────────────────────────────────────
    function startNewGame() {
        hide('mainMenu');
        show('loadingScreen');
        advanceLoading('Raising the cursed island…');

        // Use requestAnimationFrame to avoid blocking
        setTimeout(initGame, 100);
    }

    async function initGame() {
        try {
            // 1. Core Three.js
            advanceLoading('Conjuring the renderer…');
            initRenderer();
            initScene();
            initCamera();
            initPostProcessing();
            Game.clock = new THREE.Clock();
            advanceLoading('Awakening the physics engine…');
            initPhysics();

            // 2. Audio (early so we can play loading ambience)
            advanceLoading('Tuning the gas pipe organ…');
            if (window.AudioManager) {
                Game.audioManager = new AudioManager();
            }

            // 3. Day/Night
            advanceLoading('Setting the Victorian clock…');
            if (window.DayNightManager) {
                Game.dayNightManager = new DayNightManager(Game.scene, Game.renderer);
            }

            // 4. World generation
            advanceLoading('Generating Grimshore Island…');
            if (window.WorldManager) {
                Game.worldManager = new WorldManager(Game.scene, Game.physicsWorld);
                await Game.worldManager.init();
                applyGraphicsSettings();
            }

            advanceLoading('Erecting the Victorian city…');
            await new Promise(r => setTimeout(r, 50));

            // 5. Player
            advanceLoading('Summoning the detective…');
            if (window.PlayerManager) {
                Game.playerManager = new PlayerManager(Game.scene, Game.physicsWorld);
            }

            // 6. Combat
            advanceLoading('Loading the arsenal…');
            if (window.CombatManager) {
                Game.combatManager = new CombatManager();
            }

            // 7. Inventory
            advanceLoading('Stocking the shops…');
            if (window.InventoryManager) {
                Game.inventoryManager = new InventoryManager();
            }

            // 8. Vehicles
            advanceLoading('Hitching horse carriages & steam automobiles…');
            if (window.VehicleManager) {
                Game.vehicleManager = new VehicleManager(Game.scene, Game.physicsWorld);
                Game.vehicleManager.spawnAllVehicles();
            }

            // 9. NPCs
            advanceLoading('Populating the streets of Grimshore…');
            if (window.NPCManager) {
                Game.npcManager = new NPCManager(Game.scene, Game.physicsWorld);
                Game.npcManager.spawnInitialNPCs();
            }

            // 10. Ghosts
            advanceLoading('Awakening the spirits…');
            if (window.GhostManager) {
                Game.ghostManager = new GhostManager(Game.scene, Game.physicsWorld);
            }

            // 11. Missions
            advanceLoading('Loading all 100 missions…');
            if (window.MissionManager) {
                Game.missionManager = new MissionManager();
            }

            // 12. UI
            advanceLoading('Polishing the HUD…');
            if (window.UIManager) {
                Game.uiManager = new UIManager();
            }

            // 13. Save
            advanceLoading('Preparing the ledger…');
            if (window.SaveManager) {
                Game.saveManager = new SaveManager();
                Game.saveManager.loadSettings();
                applyGraphicsSettings();
                Game.saveManager.startAutoSave();
            }

            // 14. Wire jail buttons
            wireJail();

            advanceLoading('London, 1901. The darkness awaits…');
            await new Promise(r => setTimeout(r, 600));

            // Start
            launchGame();

        } catch (err) {
            console.error('Game init error:', err);
            const txt = document.getElementById('loadingText');
            if (txt) txt.textContent = 'Error loading game: ' + err.message;
        }
    }

    function launchGame() {
        hide('loadingScreen');
        show('hud');
        show('keyHints');
        setTimeout(() => hide('keyHints'), 8000);

        Game.state = 'playing';

        // Start ambient audio
        if (Game.audioManager) {
            Game.audioManager.setAmbient('city');
            Game.audioManager.playThemeMusic();
        }

        // Show opening location banner
        setTimeout(() => {
            if (Game.uiManager) Game.uiManager.showLocationBanner('GRIMSHORE', 'London · 1901');
        }, 500);

        // Start first mission
        if (Game.missionManager) {
            Game.missionManager.startMission(1);
        }

        // Request pointer lock
        const canvas = document.getElementById('gameCanvas');
        if (canvas) {
            canvas.requestPointerLock().catch(() => {});
        }

        // Begin game loop
        requestAnimationFrame(gameLoop);
    }

    // ── MAIN GAME LOOP ───────────────────────────────────────────────
    const PHYSICS_STEP = 1 / 60;
    const MAX_DELTA = 1 / 10;
    let physicsAccum = 0;
    let frameCount = 0;
    let lastFPS = 0;

    function gameLoop(timestamp) {
        requestAnimationFrame(gameLoop);

        const rawDelta = Game.clock.getDelta();
        const deltaTime = Math.min(rawDelta, MAX_DELTA);
        Game.deltaTime = deltaTime;

        if (Game.state !== 'playing') {
            // Still update visual-only things
            if (Game.ghostManager) Game.ghostManager.updateParticles(deltaTime);
            if (Game.renderer && Game.scene && Game.camera) {
                if (Game.composer) Game.composer.render(deltaTime);
                else Game.renderer.render(Game.scene, Game.camera);
            }
            Game.mouse.dx = 0;
            Game.mouse.dy = 0;
            return;
        }

        // ── PHYSICS ──
        physicsAccum += deltaTime;
        while (physicsAccum >= PHYSICS_STEP) {
            if (Game.physicsWorld) Game.physicsWorld.step(PHYSICS_STEP);
            physicsAccum -= PHYSICS_STEP;
        }

        // ── UPDATE SYSTEMS ──
        if (Game.playerManager) Game.playerManager.update(deltaTime);
        if (Game.worldManager) Game.worldManager.updateLOD(Game.camera);
        if (Game.vehicleManager) Game.vehicleManager.update(deltaTime);
        if (Game.npcManager) Game.npcManager.update(deltaTime);
        if (Game.ghostManager) Game.ghostManager.update(deltaTime);
        if (Game.missionManager) Game.missionManager.updateMission(deltaTime);
        if (Game.dayNightManager) Game.dayNightManager.update(deltaTime);
        if (Game.uiManager) Game.uiManager.update(deltaTime);

        // ── UPDATE PROJECTILES ──
        updateProjectiles(deltaTime);

        if (Game.renderer && Game.scene && Game.camera) {
            if (Game.composer) Game.composer.render(deltaTime);
            else Game.renderer.render(Game.scene, Game.camera);
        }

        // ── RESET MOUSE DELTA ──
        Game.mouse.dx = 0;
        Game.mouse.dy = 0;

        // ── FPS COUNTER (every 60 frames) ──
        frameCount++;
        if (frameCount % 60 === 0) {
            lastFPS = Math.round(1 / deltaTime);
        }
    }

    function updateProjectiles(dt) {
        const toRemove = [];
        for (let i = 0; i < Game.projectiles.length; i++) {
            const p = Game.projectiles[i];
            if (!p) continue;
            p.life -= dt;
            if (p.life <= 0) {
                toRemove.push(i);
                if (p.mesh) Game.scene.remove(p.mesh);
                continue;
            }
            // Move projectile
            p.mesh.position.x += p.velocity.x * dt;
            p.mesh.position.y += p.velocity.y * dt;
            p.mesh.position.z += p.velocity.z * dt;

            // Check NPC collision
            const pPos = p.mesh.position;
            for (const npc of Game.npcs) {
                if (!npc || !npc.mesh || npc.state === 'DEAD') continue;
                const dist = pPos.distanceTo(npc.mesh.position);
                if (dist < 1.5) {
                    if (Game.combatManager) Game.combatManager.attackNPC(npc, p.damage);
                    toRemove.push(i);
                    if (p.mesh) Game.scene.remove(p.mesh);
                    break;
                }
            }
            // Check ghost collision
            for (const ghost of Game.ghosts) {
                if (!ghost || !ghost.mesh) continue;
                const dist = pPos.distanceTo(ghost.mesh.position);
                if (dist < 2) {
                    if (Game.combatManager) Game.combatManager.specialAttackGhost(ghost, p.weapon);
                    toRemove.push(i);
                    if (p.mesh) Game.scene.remove(p.mesh);
                    break;
                }
            }
        }
        // Remove in reverse order
        for (let i = toRemove.length - 1; i >= 0; i--) {
            Game.projectiles.splice(toRemove[i], 1);
        }
    }

    // ── BOOTSTRAP ────────────────────────────────────────────────────
    function bootstrap() {
        // Load settings first
        try {
            const saved = localStorage.getItem('haunted_shores_settings');
            if (saved) Object.assign(Game.settings, JSON.parse(saved));
        } catch (e) {}

        wireMenuButtons();
        initInput();

        // Check for existing save
        const hasSave = !!localStorage.getItem('haunted_shores_save_1');
        const loadBtn = document.getElementById('loadGameBtn');
        if (loadBtn && !hasSave) {
            loadBtn.style.opacity = '0.4';
            loadBtn.style.pointerEvents = 'none';
        }

        // Show main menu after a brief delay
        setTimeout(() => {
            hide('loadingScreen');
            show('mainMenu');
            Game.state = 'menu';
        }, 1500);

        // Loading tip rotation
        const tips = [
            'TIP: Press E to enter vehicles. Drive anywhere on the island!',
            'TIP: Normal bullets don\'t hurt ghosts. Use Holy Water!',
            'TIP: Silver Bullets are effective against Werewolves and Vampires.',
            'TIP: Visit the Gym to increase your stats.',
            'TIP: At night, your Sanity drains near monsters. Keep it high!',
            'TIP: Wearing a Constable uniform reduces your wanted level.',
            'TIP: The Haunted Mansion is deadliest at night.',
            'TIP: Buy food at the bakery or pub to restore Hunger.',
            'TIP: Press M for the full world map.',
            'TIP: The train runs East-West. The tram runs North-South along the city edge.'
        ];
        let tipIdx = 0;
        setInterval(() => {
            const el = document.getElementById('loadingTip');
            if (el) {
                tipIdx = (tipIdx + 1) % tips.length;
                el.textContent = tips[tipIdx];
            }
        }, 3000);
    }

    // ── WAIT FOR DOM ─────────────────────────────────────────────────
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
        bootstrap();
    }

    // ── GLOBAL HELPERS (accessible from other modules) ───────────────
    window.GameHelpers = {
        show, hide, openPause, closePause, resumePlay,
        openShop, wireJail, wireHospital,
        respawnPlayer, toggleInventory, toggleWorldMap,
        startNewGame, cycleWeapon
    };

})();
