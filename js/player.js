/**
 * HAUNTED SHORES — London, 1901
 * js/player.js — Complete PlayerManager Implementation (FIXED)
 *
 * Fixes applied:
 *  1. Camera pitch: responsive exponential spring-arm, clamped -0.4 to 0.9 rad
 *  2. Mouse sensitivity: movementX/Y * sensitivity * 0.001 (was 0.00045 / 0.003)
 *  3. Physics body: removed `type` from CANNON.Body constructor (not supported in 0.6.2)
 *     low linear damping, angularDamping = 1.0, fixedRotation = true set after creation
 *  4. Camera near plane: 0.3 (was 0.1)
 *  5. Grounded detection: terrain-height check without per-frame scene raycasts
 *  6. Camera distance: 7 behind, 3.5 above; looks at player head (pos + 0,1.5,0)
 *  7. Camera collision raycasts only against building meshes
 *  8. Jump: CANNON impulse (0, 7, 0) on Space only when isGrounded
 *  9. WASD forward vector: horizontal (ignore pitch)
 */

// Global configuration fallbacks
window.CONFIG = window.CONFIG || {};
window.CONFIG.MAP_SIZE = window.CONFIG.MAP_SIZE || 2000;
window.CONFIG.CITY_CENTER = window.CONFIG.CITY_CENTER || { x: 0, z: 600 };
window.CONFIG.JUNGLE_CENTER = window.CONFIG.JUNGLE_CENTER || { x: 0, z: -200 };
window.CONFIG.MANSION_POS = window.CONFIG.MANSION_POS || { x: 0, z: -400 };
window.CONFIG.BEACH_NORTH_Z = window.CONFIG.BEACH_NORTH_Z || -800;
window.CONFIG.AIRPORT_POS = window.CONFIG.AIRPORT_POS || { x: -700, z: -600 };
window.CONFIG.RAILWAY_STATION_POS = window.CONFIG.RAILWAY_STATION_POS || { x: 300, z: 265 };
window.CONFIG.PRISON_POS = window.CONFIG.PRISON_POS || { x: -500, z: 400 };
window.CONFIG.HOSPITAL_POS = window.CONFIG.HOSPITAL_POS || { x: 200, z: 650 };
window.CONFIG.WATER_LEVEL = window.CONFIG.WATER_LEVEL || 0;

// Global Game object initialization
window.Game = window.Game || {};
window.Game.keys = window.Game.keys || {};
window.Game.mouse = window.Game.mouse || { x: 0, y: 0, buttons: {} };
window.Game.vehicles = window.Game.vehicles || [];
window.Game.npcs = window.Game.npcs || [];
window.Game.ghosts = window.Game.ghosts || [];
window.Game.projectiles = window.Game.projectiles || [];
window.Game.settings = window.Game.settings || {
    graphicsQuality: 'medium',
    shadowQuality: 'high',
    fogDensity: 'medium',
    masterVolume: 70,
    mouseSensitivity: 5
};
window.Game.world = window.Game.world || {
    terrain: null,
    buildings: [],
    trees: [],
    streetlights: [],
    trackMeshes: []
};

if (!window.Game.player) {
    window.Game.player = {
        mesh: null,
        body: null,
        stats: {
            health: 100,
            maxHealth: 100,
            stamina: 100,
            maxStamina: 100,
            sanity: 100,
            maxSanity: 100,
            hunger: 100,
            maxHunger: 100,
            money: 500,
            wantedLevel: 0,
            isInVehicle: false,
            currentVehicle: null,
            currentWeapon: 'fists',
            weapons: ['fists'],
            ammo: { pistol: 36, shotgun: 12, rifle: 10, holy_water: 4, silver_bullets: 6, flare_gun: 3 },
            clip: { pistol: 6, shotgun: 2, rifle: 5, holy_water: 4, silver_bullets: 6, flare_gun: 3 },
            isArrested: false,
            isHospitalized: false,
            completedMissions: 0,
            currentMission: 1,
            daysSurvived: 1,
            kills: 0,
            stats: { strength: 1, agility: 1, endurance: 1 }
        },
        velocity: (typeof THREE !== 'undefined') ? new THREE.Vector3() : null
    };
}

class PlayerManager {
    constructor(scene, physicsWorld) {
        this.scene = scene || window.Game.scene;
        this.physicsWorld = physicsWorld || window.Game.physicsWorld;
        window.Game.playerManager = this;

        // Base movement parameters
        this.walkSpeed = 14.0;
        this.sprintSpeed = 24.0;
        this.crouchSpeed = 6.0;
        this.swimSpeed = 7.5;
        this.jumpForce = 7.0;         // FIX: impulse magnitude

        // States
        this.isGrounded = false;
        this.isCrouched = false;
        this.isSwimming = false;
        this.isAiming = false;
        this.lastAttackTime = 0;

        // Camera control — FIX: tightened sensitivity, clamped pitch, lerped position
        this.camera = window.Game.camera;
        this.yaw = 0;                 // horizontal radians
        this.pitch = 0.2;             // vertical radians (start slightly tilted down)
        this.minPitch = -0.15;
        this.maxPitch = 0.9;          // FIX: was PI/3; now 0.9 rad (~52°)
        this.cameraDistance = 8.5;
        this.cameraHeight = 4.0;
        this.cameraFollowResponse = 14.0;
        this.walkCycle = 0;
        this.currentCameraPos = new THREE.Vector3();
        this.currentCameraTarget = new THREE.Vector3();
        this.normalFov = 55;
        this.aimFov = 45;

        // FIX: set camera near plane to 0.3 to prevent world-invisible artefact
        if (this.camera && this.camera.near !== undefined) {
            this.camera.near = 0.3;
            this.camera.updateProjectionMatrix();
        }

        this._camRaycaster = new THREE.Raycaster();

        // Timers & intervals
        this.wantedDecayTimer = 0;
        this.sanityDrainTimer = 0;
        this.interactionScanTimer = 0;
        this.minimapTimer = 0;
        this.bloodVignetteTimer = 0;
        this.ambulancePromptShown = false;

        // Create player elements
        this.createCameraPivot();
        this.createPlayerMesh();
        this.createPhysicsBody();
        this.setupAudioSynth();
        this.setupBloodVignette();
        this.setupEventListeners();
        this.setupModalButtons();

        // Seed currentCameraPos so there's no teleport on first frame
        if (this.camera) {
            this.currentCameraPos.copy(this.camera.position);
        }

        // Initial HUD synchronization
        this.syncHUD();
    }

    // ================================================================
    // SCENE SETUP
    // ================================================================
    createCameraPivot() {
        this.cameraPivot = new THREE.Object3D();
        this.cameraPivot.name = 'playerCameraPivot';
        if (this.scene) {
            this.scene.add(this.cameraPivot);
        }
    }

    createPlayerMesh() {
        // Victorian detective 3D model assembled from BoxGeometry parts
        this.mesh = new THREE.Group();
        this.mesh.name = 'detectivePlayerMesh';

        const coatColor    = 0x2a1a08;
        const coatTrimColor = 0x1c1307;
        const shirtColor   = 0xe8e0c8;
        const tieColor     = 0x8b1a1a;
        const skinColor    = 0xdfc8b0;
        const trouserColor = 0x1a1208;
        const shoeColor    = 0x0a0907;

        // Materials
        const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.85, metalness: 0.1 });
        const coatTrimMat = new THREE.MeshStandardMaterial({ color: coatTrimColor, roughness: 0.8 });
        const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
        const tieMat = new THREE.MeshStandardMaterial({ color: tieColor, roughness: 0.6 });
        const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
        const trouserMat = new THREE.MeshStandardMaterial({ color: trouserColor, roughness: 0.9 });
        const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.5, metalness: 0.2 });

        // 1. Torso / Overcoat
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.44), coatMat);
        torso.position.y = 1.05;
        torso.castShadow = true;
        torso.receiveShadow = true;
        this.mesh.add(torso);

        // 2. Overcoat Skirt / Tails
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.6, 0.46), coatTrimMat);
        skirt.position.y = 0.55;
        skirt.castShadow = true;
        skirt.receiveShadow = true;
        this.mesh.add(skirt);

        // 3. Shirt collar & Tie
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.05), shirtMat);
        collar.position.set(0, 1.45, 0.21);
        this.mesh.add(collar);

        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.25, 0.04), tieMat);
        tie.position.set(0, 1.3, 0.22);
        this.mesh.add(tie);

        // 4. Head & Face
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.38), skinMat);
        head.position.y = 1.65;
        head.castShadow = true;
        this.mesh.add(head);

        // Mustache
        const stacheMat = new THREE.MeshBasicMaterial({ color: 0x1f160e });
        const stache = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), stacheMat);
        stache.name = 'detectiveMoustache';
        stache.position.set(0, 1.58, 0.19);
        this.mesh.add(stache);

        // 6. Legs
        const legGeo = new THREE.BoxGeometry(0.24, 0.7, 0.24);
        this.leftLeg = new THREE.Mesh(legGeo, trouserMat);
        this.leftLeg.position.set(-0.18, 0.35, 0);
        this.leftLeg.castShadow = true;
        this.mesh.add(this.leftLeg);

        this.rightLeg = new THREE.Mesh(legGeo, trouserMat);
        this.rightLeg.position.set(0.18, 0.35, 0);
        this.rightLeg.castShadow = true;
        this.mesh.add(this.rightLeg);

        // 7. Shoes
        const shoeGeo = new THREE.BoxGeometry(0.25, 0.12, 0.35);
        const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
        leftShoe.position.set(-0.18, 0.06, 0.04);
        leftShoe.castShadow = true;
        this.mesh.add(leftShoe);

        const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
        rightShoe.position.set(0.18, 0.06, 0.04);
        rightShoe.castShadow = true;
        this.mesh.add(rightShoe);

        // 8. Arms
        const armGeo = new THREE.BoxGeometry(0.18, 0.7, 0.2);
        this.leftArm = new THREE.Mesh(armGeo, coatMat);
        this.leftArm.position.set(-0.46, 1.1, 0);
        this.leftArm.castShadow = true;
        this.mesh.add(this.leftArm);

        this.rightArm = new THREE.Mesh(armGeo, coatMat);
        this.rightArm.position.set(0.46, 1.1, 0);
        this.rightArm.castShadow = true;
        this.mesh.add(this.rightArm);

        // Hands
        const handGeo = new THREE.SphereGeometry(0.08, 8, 8);
        const leftHand = new THREE.Mesh(handGeo, skinMat);
        leftHand.position.set(-0.46, 0.72, 0);
        this.mesh.add(leftHand);

        const rightHand = new THREE.Mesh(handGeo, skinMat);
        rightHand.position.set(0.46, 0.72, 0);
        this.mesh.add(rightHand);

        // Initial position
        const start = window.CONFIG.PLAYER_START || window.CONFIG.CITY_CENTER;
        const startX = start.x || 0;
        const startZ = start.z || 600;
        this.mesh.position.set(startX, 2, startZ);

        if (this.scene) {
            this.scene.add(this.mesh);
        }
        window.Game.player.mesh = this.mesh;
        this.loadCharacterModel();
    }

    loadCharacterModel() {
        if (typeof THREE.GLTFLoader !== 'function') {
            console.error('[PlayerManager] GLTFLoader unavailable; keeping the procedural detective model.');
            return;
        }

        const loader = new THREE.GLTFLoader();
        loader.load(
            'assets/models/characters/modular_men/Suit.glb',
            (gltf) => {
                if (!gltf.scene || !this.mesh) {
                    console.error('[PlayerManager] Suit model loaded without a usable scene.');
                    return;
                }

                if (!window.CharacterRig || !window.CharacterRig.fitModelToHeight) {
                    console.error('[PlayerManager] Character rig helper unavailable; keeping the procedural detective model.');
                    return;
                }

                const model = gltf.scene;
                if (!window.CharacterRig.fitModelToHeight(model, 1.85)) {
                    console.error('[PlayerManager] Suit model has invalid dimensions; keeping the procedural detective model.');
                    return;
                }

                model.name = 'detectiveSuitModel';

                model.traverse((object) => {
                    if (!object.isMesh) return;
                    if (object.isSkinnedMesh) {
                        const materials = Array.isArray(object.material)
                            ? object.material
                            : [object.material];
                        materials.forEach((material) => {
                            if (material) material.skinning = true;
                        });
                    }
                    const materialNames = Array.isArray(object.material)
                        ? object.material.map((material) => material.name)
                        : [object.material && object.material.name];
                    if (/(hat|helmet|cap|headwear)/i.test(
                        [object.name].concat(materialNames).filter(Boolean).join(' ')
                    )) {
                        object.visible = false;
                    }
                });
                this.mesh.children.slice().forEach((child) => {
                    child.traverse((object) => {
                        if (object.isMesh && object.geometry) object.geometry.dispose();
                    });
                    this.mesh.remove(child);
                });
                this.mesh.add(model);

                this.characterRig = window.CharacterRig.create(this.mesh, model);
                if (!this.characterRig) {
                    console.error('[PlayerManager] Suit model is missing the expected arm or leg bones.');
                }
                this.setupCharacterAnimations(model, gltf.animations || []);
                this.leftLeg = null;
                this.rightLeg = null;
                this.leftArm = null;
                this.rightArm = null;

            },
            undefined,
            (error) => {
                console.error('[PlayerManager] Could not load the Suit character model; keeping the procedural detective model.', error);
            }
        );
    }

    createLocomotionClip(model, name, duration, legSwing, armSwing, breathing) {
        const tracks = [];
        const times = [0, duration * 0.25, duration * 0.5, duration * 0.75, duration];
        const angles = [0, 1, 0, -1, 0];
        const addTrack = (boneName, amplitude) => {
            const bone = model.getObjectByName(boneName);
            if (!bone) return;

            const base = bone.quaternion.clone();
            const rootAxis = new THREE.Vector3(1, 0, 0)
                .applyQuaternion(model.getWorldQuaternion(new THREE.Quaternion()))
                .normalize();
            const localAxis = rootAxis
                .applyQuaternion(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert())
                .normalize();
            const values = [];
            for (let i = 0; i < angles.length; i++) {
                const offset = new THREE.Quaternion().setFromAxisAngle(localAxis, angles[i] * amplitude);
                const rotation = offset.multiply(base.clone());
                values.push(rotation.x, rotation.y, rotation.z, rotation.w);
            }
            tracks.push(new THREE.QuaternionKeyframeTrack(
                bone.name + '.quaternion',
                times,
                values
            ));
        };

        if (name === 'Idle') {
            addTrack('Torso', breathing);
        } else {
            addTrack('UpperLegL', legSwing);
            addTrack('UpperLegR', -legSwing);
            addTrack('UpperArmL', -armSwing);
            addTrack('UpperArmR', armSwing);
        }

        return new THREE.AnimationClip(name, duration, tracks);
    }

    setupCharacterAnimations(model, sourceClips) {
        const clips = sourceClips.slice();
        const ensureClip = (name, duration, legSwing, armSwing, breathing) => {
            if (!clips.some(clip => clip.name.toLowerCase() === name.toLowerCase())) {
                clips.push(this.createLocomotionClip(
                    model, name, duration, legSwing, armSwing, breathing
                ));
            }
        };

        ensureClip('Idle', 2.0, 0, 0, 0.015);
        ensureClip('Walk', 0.8, 0.42, 0.045, 0);
        ensureClip('Run', 0.55, 0.6, 0.07, 0);

        this.animationMixer = new THREE.AnimationMixer(model);
        this.animationActions = {};
        clips.forEach(clip => {
            const name = clip.name.toLowerCase();
            if (name === 'idle' || name === 'walk' || name === 'run') {
                this.animationActions[name] = this.animationMixer.clipAction(clip);
            }
        });

        if (!this.animationActions.idle || !this.animationActions.walk) {
            console.error('[PlayerManager] Character model is missing usable Idle or Walk animations.');
            this.animationMixer = null;
            this.animationActions = null;
            return;
        }

        this.activeAnimationName = 'idle';
        this.animationActions.idle.play();
    }

    updateCharacterAnimation(speed, delta) {
        if (!this.animationMixer || !this.animationActions) return;

        const moving = speed > 0.5;
        const wantsRun = moving && speed >= this.sprintSpeed * 0.85;
        const nextName = moving
            ? (wantsRun && this.animationActions.run ? 'run' : 'walk')
            : 'idle';
        const nextAction = this.animationActions[nextName];
        const currentAction = this.animationActions[this.activeAnimationName];

        if (nextAction !== currentAction) {
            nextAction.reset();
            nextAction.setEffectiveWeight(1);
            nextAction.crossFadeFrom(currentAction, 0.2, true);
            nextAction.play();
            this.activeAnimationName = nextName;
        }

        const referenceSpeed = nextName === 'run' ? this.sprintSpeed : this.walkSpeed;
        nextAction.setEffectiveTimeScale(moving ? speed / referenceSpeed : 1);
        this.animationMixer.update(delta);
    }

    createPhysicsBody() {
        if (!this.physicsWorld || typeof CANNON === 'undefined') {
            console.warn('[PlayerManager] CANNON physics world not available; operating in kinematic mode.');
            return;
        }

        // FIX: CANNON 0.6.2 does NOT support `type` in constructor options.
        // Create body with mass only, then configure properties after.
        const radius = 0.4;
        const boxHeight = 1.0;

        this.body = new CANNON.Body({ mass: 80 });

        // FIX: set damping & rotation lock after construction, then updateMassProperties
        this.body.linearDamping = 0.05;
        this.body.angularDamping = 1.0;
        this.body.fixedRotation = true;
        this.body.updateMassProperties();

        // Attach player physics material if available
        if (window.Game.physicsMaterials && window.Game.physicsMaterials.player) {
            this.body.material = window.Game.physicsMaterials.player;
        }

        // Capsule approximation: central box + bottom & top spheres
        const centerBox = new CANNON.Box(new CANNON.Vec3(radius, boxHeight * 0.5, radius));
        this.body.addShape(centerBox, new CANNON.Vec3(0, 0, 0));

        const bottomSphere = new CANNON.Sphere(radius);
        this.body.addShape(bottomSphere, new CANNON.Vec3(0, -boxHeight * 0.5, 0));

        const topSphere = new CANNON.Sphere(radius);
        this.body.addShape(topSphere, new CANNON.Vec3(0, boxHeight * 0.5, 0));

        const start = window.CONFIG.PLAYER_START || window.CONFIG.CITY_CENTER;
        const startX = start.x || 0;
        const startZ = start.z || 600;
        this.body.position.set(startX, 2, startZ);

        this.physicsWorld.addBody(this.body);
        window.Game.player.body = this.body;
    }

    setupBloodVignette() {
        let el = document.getElementById('bloodVignette');
        if (!el) {
            el = document.createElement('div');
            el.id = 'bloodVignette';
            el.style.position = 'fixed';
            el.style.inset = '0';
            el.style.pointerEvents = 'none';
            el.style.zIndex = '95';
            el.style.opacity = '0';
            el.style.transition = 'opacity 0.25s ease-out';
            el.style.background = 'radial-gradient(ellipse at center, transparent 35%, rgba(180,20,20,0.65) 75%, rgba(120,0,0,0.95) 100%)';
            document.body.appendChild(el);
        }
        this.bloodVignetteEl = el;
    }

    setupAudioSynth() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.audioCtx = new AudioCtx();
            }
        } catch (e) {
            this.audioCtx = null;
        }
    }

    playSynthTone(type, startFreq, endFreq, duration, volume = 0.2) {
        if (!this.audioCtx) return;
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
        try {
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.type = type;
            const now = this.audioCtx.currentTime;
            osc.frequency.setValueAtTime(startFreq, now);
            osc.frequency.exponentialRampToValueAtTime(Math.max(10, endFreq), now + duration);
            gain.gain.setValueAtTime(volume * ((window.Game.settings.masterVolume || 70) / 100), now);
            gain.gain.linearRampToValueAtTime(0.001, now + duration);
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (err) {}
    }

    setupEventListeners() {
        // Keyboard tracking
        window.addEventListener('keydown', (e) => {
            window.Game.keys[e.code] = true;
            window.Game.keys[e.key] = true;

            if (e.code === 'KeyH') {
                this.callAmbulance();
            }

            if (e.code.startsWith('Digit')) {
                const digit = parseInt(e.code.replace('Digit', ''), 10);
                this.switchWeaponByIndex(digit - 1);
            }
        });

        window.addEventListener('keyup', (e) => {
            window.Game.keys[e.code] = false;
            window.Game.keys[e.key] = false;
        });

        // Mouse look & Pointer lock
        const canvas = document.getElementById('gameCanvas') || document.body;
        canvas.addEventListener('click', () => {
            if (!window.Game.isPointerLocked && !this.isModalOpen()) {
                canvas.requestPointerLock = canvas.requestPointerLock || canvas.mozRequestPointerLock;
                if (canvas.requestPointerLock) {
                    canvas.requestPointerLock();
                }
            }
        });

        document.addEventListener('pointerlockchange', () => {
            window.Game.isPointerLocked = (document.pointerLockElement === canvas);
        });
        document.addEventListener('mozpointerlockchange', () => {
            window.Game.isPointerLocked = (document.mozPointerLockElement === canvas);
        });

        // FIX: Mouse look — sensitivity * 0.001 (was 0.00045), pitch also * 0.001 (was 0.003)
        window.addEventListener('mousemove', (e) => {
            window.Game.mouse.x = e.clientX;
            window.Game.mouse.y = e.clientY;

            if (window.Game.isPointerLocked) {
                const sensitivity = (window.Game.settings.mouseSensitivity || 5);
                // FIX: both axes use sensitivity * 0.001
                this.yaw   -= e.movementX * sensitivity * 0.001;
                this.pitch -= e.movementY * sensitivity * 0.001;

                // FIX: clamped to -0.4 … 0.9 radians
                this.pitch = Math.max(this.minPitch, Math.min(this.maxPitch, this.pitch));
            }
        });

        window.addEventListener('mousedown', (e) => {
            window.Game.mouse.buttons[e.button] = true;
            if (e.button === 0 && window.Game.isPointerLocked) {
                this.attack();
            } else if (e.button === 2) {
                this.isAiming = true;
            }
        });

        window.addEventListener('mouseup', (e) => {
            window.Game.mouse.buttons[e.button] = false;
            if (e.button === 2) {
                this.isAiming = false;
            }
        });

        window.addEventListener('contextmenu', (e) => {
            if (window.Game.isPointerLocked || e.target === canvas) {
                e.preventDefault();
            }
        });
    }

    setupModalButtons() {
        const respawnBtn = document.getElementById('respawnBtn');
        if (respawnBtn) {
            respawnBtn.onclick = () => this.respawn();
        }

        const jailBribeBtn = document.getElementById('jailBribeBtn');
        if (jailBribeBtn) {
            jailBribeBtn.onclick = () => {
                const res = document.getElementById('jailResult');
                if (window.Game.player.stats.money >= 200) {
                    window.Game.player.stats.money -= 200;
                    this.syncHUD();
                    if (res) res.textContent = 'Guard took £200. "Out the side door, mate!"';
                    setTimeout(() => this.releaseFromJail(), 1000);
                } else {
                    if (res) res.textContent = 'You do not have £200 to bribe the constabulary!';
                }
            };
        }

        const jailEscapeBtn = document.getElementById('jailEscapeBtn');
        if (jailEscapeBtn) {
            jailEscapeBtn.onclick = () => {
                const res = document.getElementById('jailResult');
                if (Math.random() < 0.5) {
                    if (res) res.textContent = 'Jailbreak succeeded! You slipped into the London fog.';
                    window.Game.player.stats.wantedLevel = 3;
                    setTimeout(() => this.releaseFromJail(), 1000);
                } else {
                    if (res) res.textContent = 'Guards tackled you! Solitary confinement served.';
                    window.Game.player.stats.health = Math.max(20, window.Game.player.stats.health - 20);
                    setTimeout(() => this.releaseFromJail(), 1500);
                }
            };
        }

        const jailWaitBtn = document.getElementById('jailWaitBtn');
        if (jailWaitBtn) {
            jailWaitBtn.onclick = () => {
                const res = document.getElementById('jailResult');
                if (res) res.textContent = 'Sentence served. Released into Whitechapel.';
                setTimeout(() => this.releaseFromJail(), 1000);
            };
        }

        const hospPayBtn = document.getElementById('hospPayBtn');
        if (hospPayBtn) {
            hospPayBtn.onclick = () => {
                const res = document.getElementById('hospResult');
                const fee = 150;
                if (window.Game.player.stats.money >= fee) {
                    window.Game.player.stats.money -= fee;
                } else {
                    window.Game.player.stats.money = 0;
                }
                this.syncHUD();
                if (res) res.textContent = 'Hospital bill settled. Take care in the damp streets.';
                setTimeout(() => this.releaseFromHospital(), 800);
            };
        }

        const hospEscapeBtn = document.getElementById('hospEscapeBtn');
        if (hospEscapeBtn) {
            hospEscapeBtn.onclick = () => {
                const res = document.getElementById('hospResult');
                if (res) res.textContent = 'You fled into the alleyway without paying!';
                window.Game.player.stats.wantedLevel = Math.max(1, window.Game.player.stats.wantedLevel);
                setTimeout(() => this.releaseFromHospital(), 800);
            };
        }
    }

    isModalOpen() {
        const screens = [
            'mainMenu', 'settingsMenu', 'pauseMenu', 'worldMap',
            'inventoryScreen', 'shopScreen', 'missionsScreen',
            'jailScreen', 'hospitalScreen', 'gameOver', 'victoryScreen'
        ];
        return screens.some(id => {
            const el = document.getElementById(id);
            return el && !el.classList.contains('hidden');
        });
    }

    switchWeaponByIndex(idx) {
        if (!window.CONFIG.WEAPONS) return;
        const unlockedWeapons = window.Game.player.stats.weapons || [];
        const weaponKeys = Object.keys(window.CONFIG.WEAPONS).filter(weaponId =>
            !window.CONFIG.WEAPONS[weaponId].requiresUnlock || unlockedWeapons.includes(weaponId)
        );
        if (idx >= 0 && idx < weaponKeys.length) {
            const wId = weaponKeys[idx];
            if (window.Game.combatManager) {
                window.Game.combatManager.switchWeapon(wId);
            } else {
                window.Game.player.stats.currentWeapon = wId;
                this.syncHUD();
            }
        }
    }

    // ================================================================
    // GROUNDED DETECTION
    // ================================================================
    _getGroundHeightAt(x, z) {
        const worldManager = window.Game && window.Game.worldManager;
        if (worldManager && typeof worldManager.getTerrainHeightAt === 'function') {
            const height = worldManager.getTerrainHeightAt(x, z);
            if (Number.isFinite(height)) return Math.max(0, height);
        }
        return 0;
    }

    _checkGrounded() {
        if (!this.body) return true;
        const groundHeight = this._getGroundHeightAt(this.body.position.x, this.body.position.z);
        const feetHeight = this.body.position.y - 0.9;
        return this.body.velocity.y <= 0.5 && feetHeight <= groundHeight + 0.15;
    }

    // ================================================================
    // MAIN UPDATE
    // ================================================================
    update(delta) {
        if (!delta || isNaN(delta)) delta = 0.016;
        if (delta > 0.1) delta = 0.1;

        // Skip if dead / arrested / hospitalized
        if (
            window.Game.player.stats.health <= 0 ||
            window.Game.player.stats.isArrested ||
            window.Game.player.stats.isHospitalized
        ) {
            return;
        }

        // Vehicle mode
        if (window.Game.player.stats.isInVehicle && window.Game.player.stats.currentVehicle) {
            this.updateVehicleCamera(delta);
            this.syncHUD();
            return;
        }

        // 1. Crouch
        this.isCrouched = !!(window.Game.keys['KeyC']);
        this.mesh.scale.set(1.0, this.isCrouched ? 0.65 : 1.0, 1.0);

        // 2. Swimming check
        const playerY = this.body ? this.body.position.y : this.mesh.position.y;
        const waterLevel = window.CONFIG.WATER_LEVEL || 0;
        this.isSwimming = (playerY < waterLevel + 0.35);

        // 3. Terrain-height support check
        this.isGrounded = this._checkGrounded();
        if (this.body && this.isGrounded) {
            const groundHeight = this._getGroundHeightAt(this.body.position.x, this.body.position.z);
            const groundedBodyY = groundHeight + 0.9;
            if (this.body.position.y < groundedBodyY) this.body.position.y = groundedBodyY;
            if (this.body.velocity.y < 0) this.body.velocity.y = 0;
        }

        // 4. Movement input
        const keys = window.Game.keys;
        let moveX = 0;
        let moveZ = 0;

        if (keys['KeyW'] || keys['ArrowUp'])    moveZ -= 1;
        if (keys['KeyS'] || keys['ArrowDown'])  moveZ += 1;
        if (keys['KeyA'] || keys['ArrowLeft'])  moveX -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

        const isMoving = (moveX !== 0 || moveZ !== 0);

        // Sprint
        const wantsSprint = !!(keys['ShiftLeft'] || keys['ShiftRight']) && isMoving && !this.isCrouched && !this.isSwimming;
        const hasStamina  = window.Game.player.stats.stamina > 0;
        const isSprinting = wantsSprint && hasStamina;

        if (isSprinting) {
            window.Game.player.stats.stamina = Math.max(0, window.Game.player.stats.stamina - 15 * delta);
        } else {
            window.Game.player.stats.stamina = Math.min(
                window.Game.player.stats.maxStamina,
                window.Game.player.stats.stamina + 10 * delta
            );
        }

        // Speed selection
        let speed = this.walkSpeed;
        if (this.isCrouched)      speed = this.crouchSpeed;
        else if (this.isSwimming) speed = this.swimSpeed;
        else if (isSprinting)     speed = this.sprintSpeed;

        // FIX: WASD forward = camera's horizontal direction (pitch ignored)
        const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const right   = new THREE.Vector3( Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const moveDir = new THREE.Vector3();

        if (moveZ !== 0) moveDir.addScaledVector(forward, -moveZ);
        if (moveX !== 0) moveDir.addScaledVector(right,    moveX);

        if (moveDir.lengthSq() > 0.001) {
            moveDir.normalize();

            // Rotate detective mesh toward movement heading
            const targetRotation = Math.atan2(moveDir.x, moveDir.z);
            let diff = targetRotation - this.mesh.rotation.y;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff >  Math.PI) diff -= Math.PI * 2;
            this.mesh.rotation.y += diff * Math.min(1.0, delta * 14);

            // Leg walk animation
            this.walkCycle += delta * Math.max(8, Math.min(24, speed * 0.9));
            const legSwing = Math.sin(this.walkCycle) * 0.45;
            if (this.leftLeg && this.rightLeg) {
                this.leftLeg.rotation.x  =  legSwing;
                this.rightLeg.rotation.x = -legSwing;
            }
        } else {
            if (this.leftLeg && this.rightLeg) {
                const settle = 1 - Math.exp(-12 * delta);
                this.leftLeg.rotation.x += (0 - this.leftLeg.rotation.x) * settle;
                this.rightLeg.rotation.x += (0 - this.rightLeg.rotation.x) * settle;
            }
        }

        // 5. Apply physics / kinematic movement
        if (this.body) {
            if (isMoving) this.body.wakeUp();

            if (this.isSwimming) {
                // Buoyancy
                const submerged = waterLevel - playerY;
                const buoyancy  = 80 * 9.82 * (1.2 + Math.max(0, submerged));
                this.body.applyForce(new CANNON.Vec3(0, buoyancy, 0), this.body.position);

                if (keys['Space']) {
                    this.body.velocity.y = Math.min(2.5, this.body.velocity.y + 4.0 * delta);
                }

                this.body.velocity.x = moveDir.x * speed;
                this.body.velocity.z = moveDir.z * speed;
            } else {
                this.body.velocity.x = moveDir.x * speed;
                this.body.velocity.z = moveDir.z * speed;

                // FIX: Jump uses CANNON impulse (0, 7, 0) only when isGrounded
                if (keys['Space'] && this.isGrounded) {
                    this.body.applyImpulse(
                        new CANNON.Vec3(0, this.jumpForce, 0),
                        this.body.position
                    );
                    this.isGrounded = false;
                    this.playSynthTone('sine', 160, 280, 0.15, 0.12);
                }
            }

            // Sync visual mesh with CANNON body
            this.mesh.position.set(
                this.body.position.x,
                this.body.position.y - 0.9,
                this.body.position.z
            );

            if (window.Game.player.velocity) {
                window.Game.player.velocity.set(
                    this.body.velocity.x,
                    this.body.velocity.y,
                    this.body.velocity.z
                );
            }
        } else {
            // Kinematic fallback
            this.mesh.position.addScaledVector(moveDir, speed * delta);
            if (window.Game.player.velocity) {
                window.Game.player.velocity.copy(moveDir).multiplyScalar(speed);
            }
        }

        const animationSpeed = this.body
            ? Math.hypot(this.body.velocity.x, this.body.velocity.z)
            : (isMoving ? speed : 0);
        this.updateCharacterAnimation(animationSpeed, delta);
        this.mesh.rotation.x = 0;
        this.mesh.rotation.z = 0;

        // 6. Spring-arm camera (FIX: lerp 0.12, collision check, head target)
        this._updateCamera(delta);

        // 7. Survival & world systems
        this.updateSurvival(delta);
        this.updateSanity(delta);
        this.updateWantedDecay(delta);
        this.updateInteractionScan(delta);

        // 8. HUD sync
        this.syncHUD();
    }

    // ================================================================
    // CAMERA — FIX: smooth lerp 0.12, collision check, head-look target
    // ================================================================
    _updateCamera(delta) {
        if (!this.camera) return;

        // Player head position
        const headPos = new THREE.Vector3(
            this.mesh.position.x,
            this.mesh.position.y + 1.5,
            this.mesh.position.z
        );

        // Desired camera offset from head (yaw + pitch spherical)
        const dist   = this.isAiming ? 3.2 : this.cameraDistance;
        const height = this.isAiming ? 1.6 : this.cameraHeight;

        // FIX: camera position computed from yaw/pitch/distance
        const sinY = Math.sin(this.yaw);
        const cosY = Math.cos(this.yaw);
        const sinP = Math.sin(this.pitch);
        const cosP = Math.cos(this.pitch);

        // Behind the player along camera direction, elevated by pitch
        const desiredCamPos = new THREE.Vector3(
            headPos.x + sinY * cosP * dist,
            headPos.y + sinP * dist + height,
            headPos.z + cosY * cosP * dist
        );

        // FIX: Raycaster camera collision — check from head toward desired camera pos
        const camDir = new THREE.Vector3().subVectors(desiredCamPos, headPos);
        const camDist = camDir.length();
        const camDirNorm = camDir.clone().normalize();

        this._camRaycaster.ray.origin.copy(headPos);
        this._camRaycaster.ray.direction.copy(camDirNorm);
        this._camRaycaster.near = 0.3;
        this._camRaycaster.far  = camDist;

        const worldManager = window.Game && window.Game.worldManager;
        const buildings = worldManager && worldManager.buildings ? worldManager.buildings : [];
        const collidables = [];
        const seen = new Set();
        for (let i = 0; i < buildings.length; i++) {
            const building = buildings[i];
            if (building && building.mesh && building.mesh.visible && !seen.has(building.mesh)) {
                collidables.push(building.mesh);
                seen.add(building.mesh);
            }
        }
        const cameraObstacles = worldManager && worldManager.cameraObstacles
            ? worldManager.cameraObstacles
            : [];
        for (let i = 0; i < cameraObstacles.length; i++) {
            const obstacle = cameraObstacles[i];
            if (obstacle && obstacle.visible && !seen.has(obstacle)) {
                collidables.push(obstacle);
                seen.add(obstacle);
            }
        }

        let effectiveDist = camDist;
        if (collidables.length > 0) {
            const hits = this._camRaycaster.intersectObjects(collidables, true);
            if (hits.length > 0) {
                // Push camera forward to avoid clipping through geometry
                effectiveDist = Math.max(0.5, hits[0].distance - 0.3);
            }
        }

        const finalCamPos = new THREE.Vector3(
            headPos.x + camDirNorm.x * effectiveDist,
            headPos.y + camDirNorm.y * effectiveDist,
            headPos.z + camDirNorm.z * effectiveDist
        );

        const cameraAlpha = 1 - Math.exp(-this.cameraFollowResponse * delta);
        this.currentCameraPos.lerp(finalCamPos, cameraAlpha);
        if (collidables.length > 0) {
            const smoothedDirection = new THREE.Vector3()
                .subVectors(this.currentCameraPos, headPos)
                .normalize();
            this._camRaycaster.ray.origin.copy(headPos);
            this._camRaycaster.ray.direction.copy(smoothedDirection);
            this._camRaycaster.near = 0.3;
            this._camRaycaster.far = this.currentCameraPos.distanceTo(headPos);
            const smoothedHits = this._camRaycaster.intersectObjects(collidables, true);
            if (smoothedHits.length > 0) {
                this.currentCameraPos.copy(headPos).addScaledVector(
                    smoothedDirection,
                    Math.max(0.5, smoothedHits[0].distance - 0.3)
                );
            }
        }
        this.camera.position.copy(this.currentCameraPos);

        // FIX: Look at player head (position + 0, 1.5, 0)
        this.camera.lookAt(headPos);

        // Aiming FOV zoom
        const targetFov = this.isAiming ? this.aimFov : this.normalFov;
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, delta * 8);
        this.camera.updateProjectionMatrix();
    }

    // Legacy alias kept for callers that use the old name
    updateThirdPersonCamera(delta) {
        this._updateCamera(delta);
    }

    updateVehicleCamera(delta) {
        if (!this.camera) return;
        const vehicle = window.Game.player.stats.currentVehicle;
        if (!vehicle || !vehicle.mesh) return;

        const vPos = vehicle.mesh.position;
        const vRot = vehicle.mesh.rotation.y || 0;

        const followDist   = 12.0;
        const followHeight = 5.0;

        const targetX = vPos.x - Math.sin(vRot) * followDist;
        const targetY = vPos.y + followHeight;
        const targetZ = vPos.z - Math.cos(vRot) * followDist;

        this.camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), Math.min(1.0, delta * 6));
        this.camera.lookAt(vPos.x, vPos.y + 1.5, vPos.z);
    }

    // ================================================================
    // SURVIVAL & STATS
    // ================================================================
    updateSurvival(delta) {
        const stats = window.Game.player.stats;

        stats.hunger = Math.max(0, stats.hunger - 0.5 * delta);

        if (stats.hunger < 10) {
            stats.health = Math.max(0, stats.health - 1.0 * delta);
            if (stats.health <= 0) {
                this.triggerDeath('Starvation consumed your withered soul in the fog.');
                return;
            }
        }

        if (stats.health < 20 && !stats.isInVehicle) {
            if (!this.ambulancePromptShown) {
                this.showNotification('CRITICAL INJURIES: Press H to dispatch Horse Ambulance (£100)', 'danger');
                this.ambulancePromptShown = true;
            }
        } else {
            this.ambulancePromptShown = false;
        }

        if (this.bloodVignetteTimer > 0) {
            this.bloodVignetteTimer -= delta;
            if (this.bloodVignetteTimer <= 0 && this.bloodVignetteEl) {
                this.bloodVignetteEl.style.opacity = '0';
            }
        }
    }

    updateSanity(delta) {
        const stats = window.Game.player.stats;
        let drainRate = 0;

        if (window.Game.ghosts && window.Game.ghosts.length > 0) {
            const pPos = this.mesh.position;
            for (let i = 0; i < window.Game.ghosts.length; i++) {
                const g = window.Game.ghosts[i];
                if (!g || !g.mesh) continue;
                const d = pPos.distanceTo(g.mesh.position);
                if (d < 25) drainRate += (25 - d) * 0.75;
            }
        }

        const mPos = window.CONFIG.MANSION_POS || { x: 0, z: -400 };
        const distToMansion = Math.hypot(this.mesh.position.x - mPos.x, this.mesh.position.z - mPos.z);
        if (distToMansion < 80) drainRate += (80 - distToMansion) * 0.08;

        if (window.Game.dayNightManager && window.Game.dayNightManager.isNight) {
            if (window.Game.dayNightManager.isNight()) drainRate += 0.4;
        }

        if (drainRate > 0) {
            stats.sanity = Math.max(0, stats.sanity - drainRate * delta);
        }

        const horrorVig = document.getElementById('horrorVignette');
        const canvas    = document.getElementById('gameCanvas');

        if (stats.sanity < 30) {
            const terrorFactor = (30 - stats.sanity) / 30;

            if (horrorVig) {
                horrorVig.classList.remove('hidden');
                horrorVig.style.opacity = (0.2 + terrorFactor * 0.75).toFixed(2);
            }

            if (canvas) {
                const rot      = (Math.sin(Date.now() * 0.003) * terrorFactor * 20).toFixed(1);
                const sat      = (100 - terrorFactor * 50).toFixed(0);
                const contrast = (100 + terrorFactor * 60).toFixed(0);
                canvas.style.filter = `contrast(${contrast}%) saturate(${sat}%) hue-rotate(${rot}deg)`;
            }

            if (Math.random() < 0.02 * terrorFactor) {
                this.playSynthTone('sawtooth', 80 + Math.random() * 60, 40, 0.4, 0.15);
            }
        } else {
            if (horrorVig) horrorVig.classList.add('hidden');
            if (canvas && canvas.style.filter && canvas.style.filter !== 'none') {
                canvas.style.filter = 'none';
            }
        }

        if (stats.sanity <= 0) {
            this.triggerDeath('Your mind shattered into madness among the shadows of Grimshore.');
        }
    }

    updateWantedDecay(delta) {
        const stats = window.Game.player.stats;
        if (stats.wantedLevel <= 0) {
            this.wantedDecayTimer = 0;
            return;
        }

        let inPoliceSight = false;
        if (window.Game.npcs && window.Game.npcs.length > 0) {
            const pPos = this.mesh.position;
            for (let i = 0; i < window.Game.npcs.length; i++) {
                const npc = window.Game.npcs[i];
                if (npc && npc.isPolice && !npc.isDead && npc.mesh) {
                    if (pPos.distanceTo(npc.mesh.position) < 40) {
                        inPoliceSight = true;
                        break;
                    }
                }
            }
        }

        if (!inPoliceSight) {
            this.wantedDecayTimer += delta;
            if (this.wantedDecayTimer >= 30) {
                stats.wantedLevel = Math.max(0, stats.wantedLevel - 1);
                this.wantedDecayTimer = 0;
                this.showNotification(`Constabulary vigilance lowered: Wanted Level ${stats.wantedLevel}`, 'success');
            }
        } else {
            this.wantedDecayTimer = 0;
        }
    }

    // ================================================================
    // INTERACTION SYSTEM
    // ================================================================
    detectNearby() {
        const pPos = this.mesh.position;
        window.Game.nearbyVehicle  = null;
        window.Game.nearbyBuilding = null;
        window.Game.nearbyShop     = null;

        let closestVehDist = 9.0;
        if (window.Game.vehicles) {
            for (let i = 0; i < window.Game.vehicles.length; i++) {
                const veh = window.Game.vehicles[i];
                if (!veh || !veh.mesh) continue;
                const d = pPos.distanceTo(veh.mesh.position);
                if (d < closestVehDist) {
                    closestVehDist = d;
                    window.Game.nearbyVehicle = veh;
                }
            }
        }

        let closestBldDist = 8.0;
        if (window.Game.world && window.Game.world.buildings) {
            for (let i = 0; i < window.Game.world.buildings.length; i++) {
                const bld = window.Game.world.buildings[i];
                if (!bld || !bld.mesh) continue;
                const d = pPos.distanceTo(bld.mesh.position);
                if (d < closestBldDist) {
                    closestBldDist = d;
                    window.Game.nearbyBuilding = bld;
                    if (bld.isShop || bld.type === 'shop') {
                        window.Game.nearbyShop = bld;
                    }
                }
            }
        }
    }

    updateInteractionScan(delta) {
        this.interactionScanTimer += delta;
        if (this.interactionScanTimer < 0.2) return;
        this.interactionScanTimer = 0;

        this.detectNearby();

        const prompt     = document.getElementById('interactionPrompt');
        const promptText = document.getElementById('promptText');
        if (!prompt || !promptText) return;

        if (window.Game.player.stats.isInVehicle) {
            prompt.classList.remove('hidden');
            promptText.textContent = 'Press E — Exit Vehicle';
        } else if (window.Game.nearbyVehicle) {
            prompt.classList.remove('hidden');
            promptText.textContent = `Press E — Enter ${window.Game.nearbyVehicle.type || 'Vehicle'}`;
        } else if (window.Game.nearbyShop) {
            prompt.classList.remove('hidden');
            promptText.textContent = `Press E — Enter Shop (${window.Game.nearbyShop.name || 'Merchant'})`;
        } else if (window.Game.nearbyBuilding) {
            prompt.classList.remove('hidden');
            promptText.textContent = `Press E — Enter ${window.Game.nearbyBuilding.name || 'Building'}`;
        } else {
            prompt.classList.add('hidden');
        }
    }

    handleInteraction() {
        if (window.Game.player.stats.isInVehicle) {
            this.exitVehicle();
            return;
        }

        if (window.Game.nearbyVehicle) {
            this.enterVehicle(window.Game.nearbyVehicle);
            return;
        }

        if (window.Game.nearbyShop) {
            const shopScreen = document.getElementById('shopScreen');
            if (shopScreen) {
                shopScreen.classList.remove('hidden');
                document.exitPointerLock?.();
            }
            return;
        }

        if (window.Game.nearbyBuilding) {
            const b = window.Game.nearbyBuilding;
            if (b.type === 'infirmary' || b.name === 'Infirmary') {
                this.hospitalize();
            } else if (b.type === 'gaol' || b.name === 'Grimshore Gaol') {
                this.arrest();
            } else {
                this.showNotification(`Entered ${b.name || 'Victorian Building'}.`, 'success');
            }
        }
    }

    // ================================================================
    // VEHICLE ENTRY & EXIT
    // ================================================================
    enterVehicle(vehicle) {
        if (!vehicle) return;
        window.Game.player.stats.isInVehicle   = true;
        window.Game.player.stats.currentVehicle = vehicle;

        this.mesh.visible = false;

        if (this.body) {
            this.body.velocity.set(0, 0, 0);
            this.body.angularVelocity.set(0, 0, 0);
            this.body.sleep();
        }

        const vHUD = document.getElementById('vehicleHUD');
        if (vHUD) {
            vHUD.classList.remove('hidden');
            const vType = document.getElementById('vehicleType');
            if (vType) vType.textContent = vehicle.icon || '🚂';
        }

        this.showNotification(`Mounted ${vehicle.type || 'Carriage'}. Use WASD to steer.`, 'success');
        this.playSynthTone('triangle', 180, 110, 0.3, 0.2);
    }

    exitVehicle() {
        const vehicle = window.Game.player.stats.currentVehicle;
        window.Game.player.stats.isInVehicle   = false;
        window.Game.player.stats.currentVehicle = null;

        this.mesh.visible = true;

        if (vehicle && vehicle.mesh) {
            const exitOffset = new THREE.Vector3(2.5, 0.5, 0);
            exitOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), vehicle.mesh.rotation.y || 0);
            const exitPos = vehicle.mesh.position.clone().add(exitOffset);

            this.mesh.position.copy(exitPos);
            if (this.body) {
                this.body.wakeUp();
                this.body.position.copy(new CANNON.Vec3(exitPos.x, exitPos.y + 1, exitPos.z));
                this.body.velocity.set(0, 0, 0);
            }
        }

        const vHUD = document.getElementById('vehicleHUD');
        if (vHUD) vHUD.classList.add('hidden');

        this.showNotification('Dismounted vehicle.', 'success');
    }

    // ================================================================
    // HEALTH, DAMAGE, ARREST, HOSPITAL & DEATH
    // ================================================================
    takeDamage(amount, source = 'Enemy') {
        const stats = window.Game.player.stats;
        stats.health = Math.max(0, stats.health - amount);

        if (this.bloodVignetteEl) {
            this.bloodVignetteEl.style.opacity = '1';
            this.bloodVignetteTimer = 0.45;
        }

        this.playSynthTone('sawtooth', 220, 90, 0.25, 0.3);

        if (stats.health <= 0) {
            this.triggerDeath(`Slain by ${source}.`);
        } else {
            this.syncHUD();
        }
    }

    heal(amount) {
        const stats = window.Game.player.stats;
        stats.health = Math.min(stats.maxHealth, stats.health + amount);
        this.syncHUD();
        this.showNotification(`Restored ${amount} health.`, 'success');
    }

    arrest() {
        const stats = window.Game.player.stats;
        stats.isArrested  = true;
        stats.wantedLevel = 0;

        if (stats.isInVehicle) this.exitVehicle();

        document.exitPointerLock?.();

        const jailScreen = document.getElementById('jailScreen');
        if (jailScreen) jailScreen.classList.remove('hidden');

        const gaol = window.CONFIG.PRISON_POS || { x: -500, z: 400 };
        this.mesh.position.set(gaol.x, 2, gaol.z);
        if (this.body) {
            this.body.position.set(gaol.x, 2, gaol.z);
            this.body.velocity.set(0, 0, 0);
        }

        this.playSynthTone('sawtooth', 140, 60, 0.6, 0.3);
    }

    releaseFromJail() {
        window.Game.player.stats.isArrested = false;
        const jailScreen = document.getElementById('jailScreen');
        if (jailScreen) jailScreen.classList.add('hidden');

        const gaol = window.CONFIG.PRISON_POS || { x: -500, z: 400 };
        this.mesh.position.set(gaol.x + 8, 2, gaol.z + 8);
        if (this.body) {
            this.body.position.set(gaol.x + 8, 2, gaol.z + 8);
            this.body.velocity.set(0, 0, 0);
        }
        this.showNotification('Discharged from Grimshore Gaol.', 'success');
    }

    hospitalize() {
        const stats = window.Game.player.stats;
        stats.isHospitalized = true;
        stats.health = 70;

        if (stats.isInVehicle) this.exitVehicle();

        document.exitPointerLock?.();

        const hospScreen = document.getElementById('hospitalScreen');
        if (hospScreen) hospScreen.classList.remove('hidden');

        const hosp = window.CONFIG.HOSPITAL_POS || { x: 200, z: 650 };
        this.mesh.position.set(hosp.x, 2, hosp.z);
        if (this.body) {
            this.body.position.set(hosp.x, 2, hosp.z);
            this.body.velocity.set(0, 0, 0);
        }

        this.playSynthTone('sine', 300, 180, 0.5, 0.2);
    }

    releaseFromHospital() {
        window.Game.player.stats.isHospitalized = false;
        const hospScreen = document.getElementById('hospitalScreen');
        if (hospScreen) hospScreen.classList.add('hidden');

        const hosp = window.CONFIG.HOSPITAL_POS || { x: 200, z: 650 };
        this.mesh.position.set(hosp.x + 6, 2, hosp.z + 6);
        if (this.body) {
            this.body.position.set(hosp.x + 6, 2, hosp.z + 6);
            this.body.velocity.set(0, 0, 0);
        }
        this.syncHUD();
    }

    callAmbulance() {
        const stats = window.Game.player.stats;
        if (stats.health >= 20) {
            this.showNotification('Ambulance constabulary declined: You are not critically injured.', 'muted');
            return;
        }
        this.showNotification('Horse Ambulance arrived! Transporting to Infirmary...', 'success');
        this.hospitalize();
    }

    triggerDeath(reason = 'The darkness of Grimshore consumed you…') {
        const stats = window.Game.player.stats;
        stats.health = 0;

        document.exitPointerLock?.();

        const gameOverScreen = document.getElementById('gameOver');
        if (gameOverScreen) {
            gameOverScreen.classList.remove('hidden');
            const sub = gameOverScreen.querySelector('.gameover-sub');
            if (sub) sub.textContent = reason;
        }

        this.playSynthTone('sine', 110, 45, 1.5, 0.4);
    }

    respawn() {
        const stats = window.Game.player.stats;
        stats.health         = 100;
        stats.stamina        = 100;
        stats.sanity         = 100;
        stats.hunger         = 100;
        stats.wantedLevel    = 0;
        stats.isInVehicle    = false;
        stats.currentVehicle = null;
        stats.isArrested     = false;
        stats.isHospitalized = false;

        ['gameOver', 'jailScreen', 'hospitalScreen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });

        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.style.filter = 'none';

        const horrorVig = document.getElementById('horrorVignette');
        if (horrorVig) horrorVig.classList.add('hidden');

        const start = window.CONFIG.PLAYER_START || window.CONFIG.CITY_CENTER || { x: 0, z: 600 };
        this.mesh.position.set(start.x, 2, start.z);
        if (this.body) {
            this.body.position.set(start.x, 2, start.z);
            this.body.velocity.set(0, 0, 0);
            this.body.wakeUp();
        }

        this.mesh.visible = true;
        this.syncHUD();
        this.showNotification('Awakened in the gaslit streets of Central London.', 'success');
    }

    // ================================================================
    // COMBAT
    // ================================================================
    attack() {
        if (window.Game.combatManager) {
            window.Game.combatManager.attack();
        } else {
            const now = Date.now();
            if (now - this.lastAttackTime < 400) return;
            this.lastAttackTime = now;

            if (this.rightArm) {
                this.rightArm.rotation.x = -1.2;
                setTimeout(() => {
                    if (this.rightArm) this.rightArm.rotation.x = 0;
                }, 180);
            }
            this.playSynthTone('square', 180, 80, 0.1, 0.2);
        }
    }

    // ================================================================
    // HUD & MINIMAP SYNCHRONIZATION
    // ================================================================
    syncHUD() {
        const stats = window.Game.player.stats;

        const hFill = document.getElementById('healthFill');
        const hVal  = document.getElementById('healthVal');
        if (hFill) hFill.style.width = `${Math.max(0, Math.min(100, (stats.health / stats.maxHealth) * 100))}%`;
        if (hVal)  hVal.textContent   = Math.ceil(stats.health);

        const sFill = document.getElementById('staminaFill');
        const sVal  = document.getElementById('staminaVal');
        if (sFill) sFill.style.width = `${Math.max(0, Math.min(100, (stats.stamina / stats.maxStamina) * 100))}%`;
        if (sVal)  sVal.textContent   = Math.ceil(stats.stamina);

        const sanFill = document.getElementById('sanityFill');
        const sanVal  = document.getElementById('sanityVal');
        if (sanFill) sanFill.style.width = `${Math.max(0, Math.min(100, (stats.sanity / stats.maxSanity) * 100))}%`;
        if (sanVal)  sanVal.textContent   = Math.ceil(stats.sanity);

        const hunFill = document.getElementById('hungerFill');
        const hunVal  = document.getElementById('hungerVal');
        if (hunFill) hunFill.style.width = `${Math.max(0, Math.min(100, (stats.hunger / stats.maxHunger) * 100))}%`;
        if (hunVal)  hunVal.textContent   = Math.ceil(stats.hunger);

        const moneyAmt = document.getElementById('moneyAmt');
        if (moneyAmt) moneyAmt.textContent = stats.money;

        const wanted = stats.wantedLevel || 0;
        for (let i = 1; i <= 5; i++) {
            const star = document.getElementById(`s${i}`);
            if (star) {
                if (i <= wanted) {
                    star.classList.add(wanted >= 4 ? 'red' : 'active');
                } else {
                    star.classList.remove('active', 'red');
                }
            }
        }

        const wIcon = document.getElementById('weaponIcon');
        const wName = document.getElementById('weaponName');
        const aDisp = document.getElementById('ammoDisplay');
        const wId   = stats.currentWeapon || 'fists';
        const weaponDef = (window.CONFIG.WEAPONS && window.CONFIG.WEAPONS[wId]) ? window.CONFIG.WEAPONS[wId] : null;

        if (wIcon && weaponDef) wIcon.textContent = weaponDef.icon || '👊';
        if (wName && weaponDef) wName.textContent = weaponDef.name.toUpperCase();
        if (aDisp) {
            if (!weaponDef || weaponDef.type === 'melee') {
                aDisp.textContent = '∞';
            } else {
                const currentClip = stats.clip ? stats.clip[wId] : 0;
                const reserve     = stats.ammo  ? (stats.ammo[wId] || 0) : 0;
                aDisp.textContent = `${currentClip} / ${reserve}`;
            }
        }

        if (stats.isInVehicle && stats.currentVehicle) {
            const spd = document.getElementById('speedDisplay');
            if (spd) {
                const mph = Math.round(stats.currentVehicle.speed || 0);
                spd.textContent = `${mph} MPH`;
            }
        }

        this.renderMinimap();
    }

    renderMinimap() {
        const canvas = document.getElementById('minimap');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const w  = canvas.width;
        const h  = canvas.height;
        const cx = w / 2;
        const cy = h / 2;

        ctx.clearRect(0, 0, w, h);

        ctx.fillStyle = '#0d0b08';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(201, 168, 76, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 35, 0, Math.PI * 2);
        ctx.arc(cx, cy, 70, 0, Math.PI * 2);
        ctx.stroke();

        const pX       = this.mesh.position.x;
        const pZ       = this.mesh.position.z;
        const mapScale = 0.45;

        if (window.Game.npcs) {
            for (let i = 0; i < window.Game.npcs.length; i++) {
                const npc = window.Game.npcs[i];
                if (!npc || !npc.mesh || npc.isDead) continue;
                const dx = (npc.mesh.position.x - pX) * mapScale;
                const dz = (npc.mesh.position.z - pZ) * mapScale;
                if (Math.hypot(dx, dz) < 85) {
                    ctx.fillStyle = npc.isPolice ? '#3a7acc' : '#a09070';
                    ctx.beginPath();
                    ctx.arc(cx + dx, cy + dz, 2.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        if (window.Game.ghosts) {
            for (let i = 0; i < window.Game.ghosts.length; i++) {
                const ghost = window.Game.ghosts[i];
                if (!ghost || !ghost.mesh) continue;
                const dx = (ghost.mesh.position.x - pX) * mapScale;
                const dz = (ghost.mesh.position.z - pZ) * mapScale;
                if (Math.hypot(dx, dz) < 85) {
                    ctx.fillStyle = '#b04acc';
                    ctx.beginPath();
                    ctx.arc(cx + dx, cy + dz, 3.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        if (window.Game.vehicles) {
            for (let i = 0; i < window.Game.vehicles.length; i++) {
                const veh = window.Game.vehicles[i];
                if (!veh || !veh.mesh) continue;
                const dx = (veh.mesh.position.x - pX) * mapScale;
                const dz = (veh.mesh.position.z - pZ) * mapScale;
                if (Math.hypot(dx, dz) < 85) {
                    ctx.fillStyle = '#4acc88';
                    ctx.beginPath();
                    ctx.arc(cx + dx, cy + dz, 3.0, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-this.yaw);

        ctx.fillStyle = 'rgba(201, 168, 76, 0.15)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 30, -Math.PI / 3 - Math.PI / 2, Math.PI / 3 - Math.PI / 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#c9a84c';
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(4, 5);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    showNotification(msg, type = 'normal') {
        const container = document.getElementById('notifications');
        if (!container) return;

        const notif = document.createElement('div');
        notif.className = `notif ${type}`;
        notif.textContent = msg;

        container.appendChild(notif);
        setTimeout(() => {
            if (notif.parentNode === container) {
                container.removeChild(notif);
            }
        }, 3000);
    }
}

// Expose globally
window.PlayerManager = PlayerManager;
