/**
 * ================================================================
 * HAUNTED SHORES — Victorian Horror Open World (London, 1901)
 * js/ghost.js — GhostManager & Horror Entity Systems
 * ================================================================
 */

(function () {
    'use strict';

    // ── GHOST CONFIGURATION & CONSTANTS ─────────────────────────────
    const GHOST_TYPES = {
        SPECTER: {
            id: 'specter',
            name: 'Victorian Specter',
            color: 0xd8eeff,
            lightColor: 0x88ccff,
            health: 60,
            speed: 3.2,
            detectionRadius: 28,
            attackRadius: 6,
            attackDamage: 0, // Drains sanity instead
            sanityDrain: 15, // 15 sanity/sec
            weakness: 'holy_water',
            immune: ['fists', 'knife', 'bat', 'pistol', 'shotgun', 'rifle'],
            floating: true,
            floatHeight: 2.2,
            nightOnly: true,
            spawnZones: ['city_cemetery', 'jungle_ruins', 'mansion_grounds']
        },
        WEREWOLF: {
            id: 'werewolf',
            name: 'Cursed Werewolf',
            color: 0x4a3020,
            lightColor: 0xaa2200,
            health: 150,
            speed: 8.5,
            detectionRadius: 36,
            attackRadius: 3.5,
            attackDamage: 30,
            sanityDrain: 4,
            weakness: 'silver_bullet',
            immune: [],
            floating: false,
            floatHeight: 0,
            nightOnly: true,
            spawnZones: ['jungle_deep', 'jungle_edge', 'beach_woods']
        },
        VAMPIRE: {
            id: 'vampire',
            name: 'London Vampire',
            color: 0x2a0a2a,
            lightColor: 0x660033,
            health: 120,
            speed: 5.8,
            detectionRadius: 32,
            attackRadius: 3.2,
            attackDamage: 20, // 20 health/sec
            sanityDrain: 5,
            weakness: 'flare_gun',
            immune: [],
            floating: false,
            floatHeight: 0,
            nightOnly: true,
            spawnZones: ['city_alleys', 'docks_warehouses', 'mansion_crypt']
        },
        DEMON: {
            id: 'demon',
            name: 'Abyssal Demon',
            color: 0xcc1a1a,
            lightColor: 0xff1100,
            health: 200,
            speed: 4.2,
            detectionRadius: 35,
            attackRadius: 24, // Ranged fireball
            attackDamage: 35,
            sanityDrain: 8,
            weakness: 'holy_water_silver', // Requires holy water + silver combo
            immune: ['fists', 'knife', 'bat', 'pistol', 'shotgun', 'rifle'],
            floating: true,
            floatHeight: 2.8,
            nightOnly: false, // Mansion vicinity
            spawnZones: ['mansion_gates', 'mansion_grounds', 'catacombs']
        },
        BANSHEE: {
            id: 'banshee',
            name: 'Wailing Banshee',
            color: 0xe8ffff,
            lightColor: 0x99ffff,
            health: 80,
            speed: 4.8,
            detectionRadius: 32,
            attackRadius: 10,
            attackDamage: 10,
            sanityDrain: 30, // 30 burst on scream
            weakness: 'holy_water',
            immune: [],
            floating: true,
            floatHeight: 2.5,
            nightOnly: true,
            spawnZones: ['jungle_deep', 'swamp_marsh', 'graveyard']
        },
        GHOST_OVERLORD: {
            id: 'ghost_overlord',
            name: 'The Ghost Overlord',
            color: 0x3d004d,
            lightColor: 0xaa00ff,
            health: 1000,
            speed: 5.0,
            detectionRadius: 80,
            attackRadius: 35,
            attackDamage: 40,
            sanityDrain: 12,
            weakness: 'all',
            immune: [],
            floating: true,
            floatHeight: 4.5,
            nightOnly: false,
            spawnZones: ['mansion_courtyard']
        }
    };

    // ── PROCEDURAL HORROR AUDIO SYNTHESIZER ────────────────────────
    class HorrorAudioEngine {
        constructor() {
            this.ctx = null;
            this.masterGain = null;
            this.initialized = false;
        }

        init() {
            if (this.initialized) return;
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                this.ctx = new AudioCtx();
                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
                this.masterGain.connect(this.ctx.destination);
                this.initialized = true;
            } catch (e) {
                console.warn('HorrorAudioEngine audio init muted until user interaction');
            }
        }

        resume() {
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }

        play(type, volume = 0.5) {
            this.init();
            if (!this.ctx || this.ctx.state === 'suspended') return;
            const now = this.ctx.currentTime;

            try {
                if (type === 'wail') {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(800, now);
                    osc.frequency.exponentialRampToValueAtTime(220, now + 2.5);
                    gain.gain.setValueAtTime(volume * 0.4, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
                    osc.connect(gain);
                    gain.connect(this.masterGain);
                    osc.start(now);
                    osc.stop(now + 2.6);
                } else if (type === 'growl') {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(110, now);
                    osc.frequency.linearRampToValueAtTime(65, now + 0.8);
                    gain.gain.setValueAtTime(volume * 0.5, now);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
                    osc.connect(gain);
                    gain.connect(this.masterGain);
                    osc.start(now);
                    osc.stop(now + 0.9);
                } else if (type === 'fireball') {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(350, now);
                    osc.frequency.exponentialRampToValueAtTime(80, now + 0.6);
                    gain.gain.setValueAtTime(volume * 0.6, now);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
                    osc.connect(gain);
                    gain.connect(this.masterGain);
                    osc.start(now);
                    osc.stop(now + 0.65);
                } else if (type === 'beam') {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(200, now);
                    osc.frequency.linearRampToValueAtTime(1200, now + 1.2);
                    gain.gain.setValueAtTime(0.05, now);
                    gain.gain.linearRampToValueAtTime(volume * 0.7, now + 1.0);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
                    osc.connect(gain);
                    gain.connect(this.masterGain);
                    osc.start(now);
                    osc.stop(now + 1.5);
                } else if (type === 'holy') {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(980, now);
                    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.4);
                    gain.gain.setValueAtTime(volume * 0.4, now);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
                    osc.connect(gain);
                    gain.connect(this.masterGain);
                    osc.start(now);
                    osc.stop(now + 0.85);
                } else if (type === 'heartbeat') {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(75, now);
                    osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
                    gain.gain.setValueAtTime(volume * 0.7, now);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
                    osc.connect(gain);
                    gain.connect(this.masterGain);
                    osc.start(now);
                    osc.stop(now + 0.22);
                } else if (type === 'whisper') {
                    const bufferSize = this.ctx.sampleRate * 1.5;
                    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                    const data = buffer.getChannelData(0);
                    for (let i = 0; i < bufferSize; i++) {
                        data[i] = (Math.random() * 2 - 1) * 0.15;
                    }
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = buffer;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'bandpass';
                    filter.frequency.setValueAtTime(800, now);
                    filter.Q.setValueAtTime(4, now);
                    const gain = this.ctx.createGain();
                    gain.gain.setValueAtTime(0.01, now);
                    gain.gain.linearRampToValueAtTime(volume * 0.25, now + 0.5);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
                    noise.connect(filter);
                    filter.connect(gain);
                    gain.connect(this.masterGain);
                    noise.start(now);
                    noise.stop(now + 1.5);
                }
            } catch (err) {
                // Audio synthesis safety fallback
            }
        }
    }

    // ── GHOST ENTITY CLASS ──────────────────────────────────────────
    class GhostEntity {
        constructor(typeKey, spawnPos, manager) {
            this.id = 'ghost_' + Math.random().toString(36).substr(2, 9);
            this.config = GHOST_TYPES[typeKey] || GHOST_TYPES.SPECTER;
            this.type = this.config.id;
            this.manager = manager;

            this.health = this.config.health;
            this.maxHealth = this.config.health;
            this.state = 'ROAMING'; // DORMANT, ROAMING, HUNTING, ATTACKING, FLEEING, DEAD, DISSOLVING
            this.isNightOnly = this.config.nightOnly;
            this.isBoss = (this.type === 'ghost_overlord');

            this.spawnPos = new THREE.Vector3(spawnPos.x, spawnPos.y || 1, spawnPos.z);
            this.position = this.spawnPos.clone();
            this.wanderTarget = this.spawnPos.clone();
            this.wanderTimer = 0;

            this.attackCooldown = 0;
            this.fleeTimer = 0;
            this.stunTimer = 0;
            this.dissolveProgress = 0;
            this.hoverTime = Math.random() * 10;
            this.isBat = false; // Vampire bat transformation state

            this.mesh = this.buildMesh();
            this.mesh.position.copy(this.position);
            this.glowLight = this.buildLight();
            if (this.glowLight) this.mesh.add(this.glowLight);

            this.physicsBody = null;
            this.createPhysicsBody();
        }

        buildLight() {
            if (!this.config.lightColor) return null;
            const intensity = this.isBoss ? 3.0 : 1.2;
            const distance = this.isBoss ? 35 : 12;
            const light = new THREE.PointLight(this.config.lightColor, intensity, distance);
            light.position.set(0, 1.8, 0);
            return light;
        }

        buildMesh() {
            const group = new THREE.Group();
            group.name = 'Ghost_' + this.type + '_' + this.id;
            const conf = this.config;

            if (this.type === 'specter') {
                // Translucent floating Victorian Specter
                const ghostMat = new THREE.MeshLambertMaterial({
                    color: conf.color,
                    transparent: true,
                    opacity: 0.65,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });

                // Shroud / body
                const bodyGeo = new THREE.ConeGeometry(0.8, 2.2, 12, 1, true);
                const bodyMesh = new THREE.Mesh(bodyGeo, ghostMat);
                bodyMesh.rotation.x = Math.PI;
                bodyMesh.position.y = 1.2;
                group.add(bodyMesh);

                // Head
                const headGeo = new THREE.SphereGeometry(0.45, 12, 12);
                const headMesh = new THREE.Mesh(headGeo, ghostMat);
                headMesh.position.y = 2.2;
                group.add(headMesh);

                // Empty dark eye sockets
                const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
                const eyeGeo = new THREE.SphereGeometry(0.08, 6, 6);
                const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
                leftEye.position.set(-0.15, 2.25, 0.4);
                const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
                rightEye.position.set(0.15, 2.25, 0.4);
                group.add(leftEye);
                group.add(rightEye);

                // Tattered flowing dress ribbons
                for (let i = 0; i < 4; i++) {
                    const ribbonGeo = new THREE.PlaneGeometry(0.2, 0.9);
                    const ribbon = new THREE.Mesh(ribbonGeo, ghostMat);
                    ribbon.position.set((i - 1.5) * 0.3, 0.5, 0);
                    ribbon.rotation.z = (Math.random() - 0.5) * 0.4;
                    group.add(ribbon);
                }

            } else if (this.type === 'werewolf') {
                // Large hunched beast with box geometry #4a3020
                const furMat = new THREE.MeshLambertMaterial({ color: 0x4a3020 });
                const darkMat = new THREE.MeshLambertMaterial({ color: 0x24160d });
                const redEyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });

                // Torso (hunched)
                const torsoGeo = new THREE.BoxGeometry(1.2, 1.4, 0.9);
                const torso = new THREE.Mesh(torsoGeo, furMat);
                torso.position.y = 1.4;
                torso.rotation.x = 0.25;
                group.add(torso);

                // Beast Head
                const headGeo = new THREE.BoxGeometry(0.7, 0.7, 0.8);
                const head = new THREE.Mesh(headGeo, furMat);
                head.position.set(0, 2.2, 0.4);
                group.add(head);

                // Snout / Jaws
                const snoutGeo = new THREE.BoxGeometry(0.45, 0.35, 0.6);
                const snout = new THREE.Mesh(snoutGeo, darkMat);
                snout.position.set(0, 2.05, 0.9);
                group.add(snout);

                // Red glowing eyes
                const eyeGeo = new THREE.SphereGeometry(0.07, 6, 6);
                const eyeL = new THREE.Mesh(eyeGeo, redEyeMat);
                eyeL.position.set(-0.2, 2.3, 0.8);
                const eyeR = new THREE.Mesh(eyeGeo, redEyeMat);
                eyeR.position.set(0.2, 2.3, 0.8);
                group.add(eyeL);
                group.add(eyeR);

                // Extended menacing arms with sharp claws
                const armGeo = new THREE.BoxGeometry(0.35, 1.3, 0.35);
                const armL = new THREE.Mesh(armGeo, furMat);
                armL.position.set(-0.85, 1.4, 0.4);
                armL.rotation.x = -0.5;
                armL.rotation.z = 0.2;
                const armR = new THREE.Mesh(armGeo, furMat);
                armR.position.set(0.85, 1.4, 0.4);
                armR.rotation.x = -0.5;
                armR.rotation.z = -0.2;
                group.add(armL);
                group.add(armR);

                // Legs
                const legGeo = new THREE.BoxGeometry(0.4, 1.1, 0.5);
                const legL = new THREE.Mesh(legGeo, darkMat);
                legL.position.set(-0.4, 0.55, 0);
                const legR = new THREE.Mesh(legGeo, darkMat);
                legR.position.set(0.4, 0.55, 0);
                group.add(legL);
                group.add(legR);

            } else if (this.type === 'vampire') {
                // Tall thin figure in cape #2a0a2a
                const suitMat = new THREE.MeshLambertMaterial({ color: 0x111115 });
                const capeMat = new THREE.MeshLambertMaterial({ color: 0x2a0a2a, side: THREE.DoubleSide });
                const paleMat = new THREE.MeshLambertMaterial({ color: 0xe0d6d0 });
                const redInnerMat = new THREE.MeshLambertMaterial({ color: 0x880011, side: THREE.DoubleSide });

                // Humanoid container
                this.vampireHumanGroup = new THREE.Group();

                // Slender body
                const bodyGeo = new THREE.CylinderGeometry(0.3, 0.35, 1.4, 8);
                const body = new THREE.Mesh(bodyGeo, suitMat);
                body.position.y = 1.3;
                this.vampireHumanGroup.add(body);

                // Pale head
                const headGeo = new THREE.SphereGeometry(0.32, 10, 10);
                const head = new THREE.Mesh(headGeo, paleMat);
                head.position.y = 2.15;
                this.vampireHumanGroup.add(head);

                // Top hat
                const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 8), suitMat);
                hatBrim.position.y = 2.4;
                const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 8), suitMat);
                hatTop.position.y = 2.65;
                this.vampireHumanGroup.add(hatBrim);
                this.vampireHumanGroup.add(hatTop);

                // Cape
                const capeGeo = new THREE.CylinderGeometry(0.65, 0.9, 1.6, 8, 1, true, -Math.PI * 0.7, Math.PI * 1.4);
                const cape = new THREE.Mesh(capeGeo, capeMat);
                cape.position.y = 1.25;
                this.vampireHumanGroup.add(cape);

                // Bat container (for shapeshifting mode)
                this.vampireBatGroup = new THREE.Group();
                this.vampireBatGroup.visible = false;
                const batMat = new THREE.MeshLambertMaterial({ color: 0x1a0a1a });
                const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.4), batMat);
                batBody.position.y = 0.5;
                this.vampireBatGroup.add(batBody);
                const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), batMat);
                wingL.position.set(-0.4, 0.5, 0);
                wingL.rotation.y = Math.PI * 0.5;
                this.vampireBatGroup.add(wingL);
                const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), batMat);
                wingR.position.set(0.4, 0.5, 0);
                wingR.rotation.y = -Math.PI * 0.5;
                this.vampireBatGroup.add(wingR);
                this.batWings = [wingL, wingR];

                group.add(this.vampireHumanGroup);
                group.add(this.vampireBatGroup);

            } else if (this.type === 'demon') {
                // Large glowing red entity #cc1a1a with horns
                const demonMat = new THREE.MeshLambertMaterial({ color: 0xcc1a1a });
                const hornMat = new THREE.MeshLambertMaterial({ color: 0x110505 });
                const fireMat = new THREE.MeshBasicMaterial({ color: 0xff4400 });

                // Muscular bulky chest
                const chestGeo = new THREE.BoxGeometry(1.6, 1.8, 1.2);
                const chest = new THREE.Mesh(chestGeo, demonMat);
                chest.position.y = 1.8;
                group.add(chest);

                // Head
                const headGeo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
                const head = new THREE.Mesh(headGeo, demonMat);
                head.position.set(0, 2.9, 0.2);
                group.add(head);

                // Giant obsidian horns
                const hornGeo = new THREE.ConeGeometry(0.2, 0.9, 6);
                const hornL = new THREE.Mesh(hornGeo, hornMat);
                hornL.position.set(-0.5, 3.4, 0.1);
                hornL.rotation.z = 0.4;
                hornL.rotation.x = -0.3;
                const hornR = new THREE.Mesh(hornGeo, hornMat);
                hornR.position.set(0.5, 3.4, 0.1);
                hornR.rotation.z = -0.4;
                hornR.rotation.x = -0.3;
                group.add(hornL);
                group.add(hornR);

                // Burning core eyes
                const eyeGeo = new THREE.SphereGeometry(0.1, 6, 6);
                const eyeL = new THREE.Mesh(eyeGeo, fireMat);
                eyeL.position.set(-0.25, 3.0, 0.65);
                const eyeR = new THREE.Mesh(eyeGeo, fireMat);
                eyeR.position.set(0.25, 3.0, 0.65);
                group.add(eyeL);
                group.add(eyeR);

                // Heavy arms
                const armL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), demonMat);
                armL.position.set(-1.1, 1.7, 0);
                const armR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), demonMat);
                armR.position.set(1.1, 1.7, 0);
                group.add(armL);
                group.add(armR);

            } else if (this.type === 'banshee') {
                // Screaming ghost, white shroud, invisible until close
                this.bansheeMat = new THREE.MeshLambertMaterial({
                    color: 0xddffff,
                    transparent: true,
                    opacity: 0.1, // Near invisible until player gets close
                    depthWrite: false,
                    side: THREE.DoubleSide
                });

                const shroudGeo = new THREE.ConeGeometry(0.7, 2.4, 10, 1, true);
                const shroud = new THREE.Mesh(shroudGeo, this.bansheeMat);
                shroud.rotation.x = Math.PI;
                shroud.position.y = 1.3;
                group.add(shroud);

                const headGeo = new THREE.SphereGeometry(0.42, 10, 10);
                const head = new THREE.Mesh(headGeo, this.bansheeMat);
                head.position.y = 2.4;
                group.add(head);

                // Screaming open jaw
                const jawGeo = new THREE.CylinderGeometry(0.18, 0.08, 0.25, 8);
                const jawMat = new THREE.MeshBasicMaterial({ color: 0x050510 });
                const jaw = new THREE.Mesh(jawGeo, jawMat);
                jaw.position.set(0, 2.25, 0.35);
                jaw.rotation.x = Math.PI * 0.4;
                group.add(jaw);

            } else if (this.type === 'ghost_overlord') {
                // MASSIVE Boss Entity (Mission 100)
                const voidMat = new THREE.MeshLambertMaterial({
                    color: 0x250033,
                    transparent: true,
                    opacity: 0.88,
                    side: THREE.DoubleSide
                });
                const flameMat = new THREE.MeshBasicMaterial({ color: 0xaa00ff });
                const skullMat = new THREE.MeshLambertMaterial({ color: 0xd8c8b0 });

                // Colossal floating ribcage & robes
                const robesGeo = new THREE.ConeGeometry(3.5, 9.0, 16, 1, true);
                const robes = new THREE.Mesh(robesGeo, voidMat);
                robes.rotation.x = Math.PI;
                robes.position.y = 5.0;
                group.add(robes);

                // Giant crowned skull
                const skullGeo = new THREE.SphereGeometry(1.6, 14, 14);
                const skull = new THREE.Mesh(skullGeo, skullMat);
                skull.position.y = 9.8;
                group.add(skull);

                // Crown of purple flames
                for (let i = 0; i < 6; i++) {
                    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.8, 6), flameMat);
                    const ang = (i / 6) * Math.PI * 2;
                    spike.position.set(Math.cos(ang) * 1.3, 11.2, Math.sin(ang) * 1.3);
                    spike.rotation.z = Math.cos(ang) * 0.25;
                    spike.rotation.x = Math.sin(ang) * 0.25;
                    group.add(spike);
                }

                // Dual floating soul orbs orbiting
                this.soulOrbs = [];
                for (let i = 0; i < 2; i++) {
                    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), flameMat);
                    group.add(orb);
                    this.soulOrbs.push(orb);
                }

                // Gigantic spectral scythe
                const scytheStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 11, 8), voidMat);
                scytheStaff.position.set(3.8, 6.0, 0);
                scytheStaff.rotation.z = 0.2;
                const scytheBlade = new THREE.Mesh(new THREE.RingGeometry(1.2, 3.2, 12, 1, 0, Math.PI * 0.6), flameMat);
                scytheBlade.position.set(4.2, 11.0, 0);
                scytheBlade.rotation.y = Math.PI * 0.5;
                group.add(scytheStaff);
                group.add(scytheBlade);
            }

            return group;
        }

        createPhysicsBody() {
            if (!window.CANNON || !window.Game || !window.Game.physicsWorld) return;
            const size = this.isBoss ? 2.5 : 0.8;
            const height = this.isBoss ? 6.0 : 1.8;
            const shape = new CANNON.Cylinder(size, size, height, 8);
            this.physicsBody = new CANNON.Body({
                mass: this.config.floating ? 0 : 70, // Kinematic for floating ghosts
                type: this.config.floating ? 4 : 1, // 4=KINEMATIC, 1=DYNAMIC in cannon.js 0.6.2
                position: new CANNON.Vec3(this.position.x, this.position.y, this.position.z),
                fixedRotation: true
            });
            this.physicsBody.addShape(shape);
            this.physicsBody.ghostRef = this;
            window.Game.physicsWorld.addBody(this.physicsBody);
        }

        update(deltaTime, playerPos, isNight) {
            if (this.state === 'DEAD') return;

            // Handle Dissolving
            if (this.state === 'DISSOLVING') {
                this.dissolve(deltaTime);
                return;
            }

            // Handle day/night dormancy
            if (this.isNightOnly && !isNight && !this.isBoss) {
                this.state = 'DORMANT';
                this.mesh.visible = false;
                if (this.glowLight) this.glowLight.intensity = 0;
                return;
            } else {
                this.mesh.visible = true;
                if (this.glowLight) this.glowLight.intensity = this.isBoss ? 3.0 : 1.2;
            }

            this.hoverTime += deltaTime;
            if (this.attackCooldown > 0) this.attackCooldown -= deltaTime;
            if (this.fleeTimer > 0) this.fleeTimer -= deltaTime;
            if (this.stunTimer > 0) this.stunTimer -= deltaTime;

            const distToPlayer = this.position.distanceTo(playerPos);

            // Special Banshee invisibility until close
            if (this.type === 'banshee' && this.bansheeMat) {
                if (distToPlayer < 18) {
                    const alpha = THREE.MathUtils.clamp((18 - distToPlayer) / 10, 0.15, 0.85);
                    this.bansheeMat.opacity = alpha;
                } else {
                    this.bansheeMat.opacity = 0.05;
                }
            }

            // Special Vampire Shapeshifting into Bat
            if (this.type === 'vampire' && this.vampireHumanGroup && this.vampireBatGroup) {
                if (distToPlayer > 18 && this.state === 'HUNTING') {
                    this.isBat = true;
                    this.vampireHumanGroup.visible = false;
                    this.vampireBatGroup.visible = true;
                    if (this.batWings) {
                        const flap = Math.sin(this.hoverTime * 20) * 0.8;
                        this.batWings[0].rotation.z = flap;
                        this.batWings[1].rotation.z = -flap;
                    }
                } else {
                    this.isBat = false;
                    this.vampireHumanGroup.visible = true;
                    this.vampireBatGroup.visible = false;
                }
            }

            // Overlord soul orbs animation
            if (this.soulOrbs && this.soulOrbs.length === 2) {
                const orbDist = 4.2;
                const orbAng = this.hoverTime * 2.5;
                this.soulOrbs[0].position.set(Math.cos(orbAng) * orbDist, 7.5 + Math.sin(orbAng * 2) * 0.8, Math.sin(orbAng) * orbDist);
                this.soulOrbs[1].position.set(Math.cos(orbAng + Math.PI) * orbDist, 7.5 - Math.sin(orbAng * 2) * 0.8, Math.sin(orbAng + Math.PI) * orbDist);
            }

            // AI State Transitions
            if (this.fleeTimer > 0) {
                this.state = 'FLEEING';
            } else if (distToPlayer <= this.config.attackRadius) {
                this.state = 'ATTACKING';
            } else if (distToPlayer <= this.config.detectionRadius) {
                this.state = 'HUNTING';
            } else {
                this.state = 'ROAMING';
            }

            // Movement logic
            const moveSpeed = (this.isBat ? this.config.speed * 1.6 : this.config.speed) * (this.state === 'FLEEING' ? 1.4 : 1.0);
            const moveVec = new THREE.Vector3();

            if (this.state === 'FLEEING') {
                // Run directly away from player
                moveVec.subVectors(this.position, playerPos).normalize();
            } else if (this.state === 'ATTACKING') {
                this.performAttack(distToPlayer, playerPos);
                // Slow drift towards player during attack
                moveVec.subVectors(playerPos, this.position).normalize().multiplyScalar(0.2);
            } else if (this.state === 'HUNTING') {
                // Chase player
                moveVec.subVectors(playerPos, this.position).normalize();
            } else if (this.state === 'ROAMING') {
                // Wander around spawn position
                this.wanderTimer -= deltaTime;
                if (this.wanderTimer <= 0) {
                    this.wanderTimer = 3 + Math.random() * 5;
                    const wanderRadius = this.isBoss ? 15 : 25;
                    const ang = Math.random() * Math.PI * 2;
                    const r = Math.random() * wanderRadius;
                    this.wanderTarget.set(this.spawnPos.x + Math.cos(ang) * r, this.spawnPos.y, this.spawnPos.z + Math.sin(ang) * r);
                }
                if (this.position.distanceTo(this.wanderTarget) > 1.5) {
                    moveVec.subVectors(this.wanderTarget, this.position).normalize();
                }
            }

            // Apply movement
            if (this.stunTimer <= 0) {
                this.position.x += moveVec.x * moveSpeed * deltaTime;
                this.position.z += moveVec.z * moveSpeed * deltaTime;

                // Face movement or player
                if (moveVec.lengthSq() > 0.001) {
                    const lookTarget = (this.state === 'FLEEING') ?
                        new THREE.Vector3(this.position.x + moveVec.x, this.position.y, this.position.z + moveVec.z) :
                        playerPos;
                    this.mesh.lookAt(lookTarget.x, this.mesh.position.y, lookTarget.z);
                }
            }

            // Vertical floating / terrain snapping
            if (this.config.floating) {
                const bob = Math.sin(this.hoverTime * 2.2) * 0.45;
                this.position.y = this.spawnPos.y + this.config.floatHeight + bob;
            } else if (this.isBat) {
                this.position.y = 5.5 + Math.sin(this.hoverTime * 4) * 1.2;
            } else {
                this.position.y = this.spawnPos.y;
            }

            this.mesh.position.copy(this.position);

            // Sync Cannon physics body
            if (this.physicsBody) {
                this.physicsBody.position.set(this.position.x, this.position.y, this.position.z);
            }

            // Particle trail
            if (Math.random() < 0.3) {
                this.manager.createGhostParticles(this.position, this.config.lightColor);
            }
        }

        performAttack(distToPlayer, playerPos) {
            if (this.attackCooldown > 0) return;

            const player = window.Game && window.Game.player;
            if (!player) return;

            if (this.type === 'specter') {
                // Drain sanity + screen blur
                this.attackCooldown = 0.5;
                this.manager.drainPlayerSanity(this.config.sanityDrain * 0.5);
                this.manager.applyScreenHorrorEffect('blur_purple', 1.0);
                this.manager.audio.play('wail', 0.4);

            } else if (this.type === 'werewolf') {
                // Melee strike 30 damage, screen shake, red flash
                this.attackCooldown = 1.3;
                this.manager.damagePlayer(this.config.attackDamage);
                this.manager.applyScreenHorrorEffect('red_flash', 0.5);
                this.manager.triggerScreenShake(8, 0.4);
                this.manager.createBloodParticles(playerPos);
                this.manager.audio.play('growl', 0.8);

            } else if (this.type === 'vampire') {
                // Continuous health drain if contact, dark vignette
                this.attackCooldown = 0.8;
                this.manager.damagePlayer(this.config.attackDamage * 0.8);
                this.manager.drainPlayerSanity(this.config.sanityDrain);
                this.manager.applyScreenHorrorEffect('vignette_dark', 1.2);
                this.manager.audio.play('whisper', 0.7);

            } else if (this.type === 'demon') {
                // Ranged fireball projectile
                this.attackCooldown = 2.4;
                this.manager.spawnFireball(this.position, playerPos, 35);
                this.manager.audio.play('fireball', 0.9);

            } else if (this.type === 'banshee') {
                // Horrifying scream: stuns player 3s, drains 30 sanity
                this.attackCooldown = 5.0;
                this.manager.drainPlayerSanity(30);
                this.manager.stunPlayer(3.0);
                this.manager.applyScreenHorrorEffect('banshee_shock', 3.0);
                this.manager.triggerScreenShake(12, 1.2);
                this.manager.audio.play('wail', 1.0);

            } else if (this.type === 'ghost_overlord') {
                // Boss attack: Energy Beam or Minion Spawn
                this.attackCooldown = 2.8;
                this.manager.bossOverlordAttack(this, playerPos);
            }
        }

        takeDamage(amount, weaponType = 'normal') {
            if (this.state === 'DEAD' || this.state === 'DISSOLVING') return;

            // Check immunities
            if (this.config.immune && this.config.immune.includes(weaponType)) {
                if (window.Game && window.Game.uiManager && window.Game.uiManager.showNotification) {
                    window.Game.uiManager.showNotification(this.config.name + ' is immune to normal weapons!', 'horror');
                }
                return;
            }

            let finalDamage = amount;
            let wasWeaknessHit = false;

            // Check Weakness
            if (this.config.weakness === 'holy_water' && weaponType === 'holy_water') {
                finalDamage *= 2.5;
                wasWeaknessHit = true;
                this.manager.createHolyParticles(this.position);
                this.manager.audio.play('holy', 0.8);
            } else if (this.config.weakness === 'silver_bullet' && (weaponType === 'silver_bullet' || weaponType === 'silver')) {
                finalDamage *= 2.5;
                wasWeaknessHit = true;
                this.manager.createBloodParticles(this.position);
                this.manager.audio.play('growl', 0.6);
            } else if (this.config.weakness === 'flare_gun' && (weaponType === 'flare_gun' || weaponType === 'flare')) {
                finalDamage *= 3.0;
                wasWeaknessHit = true;
                this.manager.createHolyParticles(this.position);
                this.manager.audio.play('fireball', 0.7);
            } else if (this.config.weakness === 'holy_water_silver') {
                if (weaponType === 'holy_water' || weaponType === 'silver_bullet') {
                    finalDamage *= 2.0;
                    wasWeaknessHit = true;
                    this.manager.createHolyParticles(this.position);
                }
            } else if (this.isBoss) {
                // Boss takes damage from all special weapons
                if (weaponType === 'holy_water' || weaponType === 'silver_bullet' || weaponType === 'flare_gun') {
                    finalDamage *= 1.8;
                    wasWeaknessHit = true;
                    this.manager.createHolyParticles(this.position);
                }
            }

            this.health -= finalDamage;

            // If weakness exploited, ghost briefly flees in terror
            if (wasWeaknessHit && !this.isBoss) {
                this.fleeTimer = 2.5;
            }

            // Boss phase check
            if (this.isBoss) {
                this.manager.updateBossHealth(this.health, this.maxHealth);
            }

            if (this.health <= 0) {
                this.die();
            }
        }

        die() {
            this.state = 'DEAD';
            if (this.isBoss) {
                this.manager.onBossDefeated(this);
            } else {
                this.manager.createGhostParticles(this.position, 0xffffff);
                this.manager.createBloodParticles(this.position);
                if (window.Game && window.Game.player && window.Game.player.stats) {
                    window.Game.player.stats.kills = (window.Game.player.stats.kills || 0) + 1;
                    window.Game.player.stats.money = (window.Game.player.stats.money || 0) + 35;
                }
                this.dispose();
            }
        }

        dissolve(deltaTime) {
            this.dissolveProgress += deltaTime / 3.0; // 3 seconds dissolve
            const opacity = Math.max(0, 1.0 - this.dissolveProgress);
            this.mesh.traverse((child) => {
                if (child.isMesh && child.material) {
                    child.material.transparent = true;
                    child.material.opacity = opacity;
                }
            });
            if (this.glowLight) {
                this.glowLight.intensity = Math.max(0, 1.2 * (1.0 - this.dissolveProgress));
            }
            if (this.dissolveProgress >= 1.0) {
                this.dispose();
            }
        }

        dispose() {
            if (this.physicsBody && window.Game && window.Game.physicsWorld) {
                window.Game.physicsWorld.removeBody(this.physicsBody);
            }
            if (this.mesh && this.mesh.parent) {
                this.mesh.parent.remove(this.mesh);
            }
            this.manager.removeGhost(this);
        }
    }

    // ── GHOST MANAGER CLASS ─────────────────────────────────────────
    class GhostManager {
        constructor() {
            this.ghosts = [];
            this.projectiles = [];
            this.particles = [];
            this.floatingCandles = [];
            this.mansionParticles = null;
            this.hallucinations = [];

            this.audio = new HorrorAudioEngine();

            this.bossFight = {
                active: false,
                overlord: null,
                phase: 1, // Phase 1 (100%), Phase 2 (66%), Phase 3 (33%)
                gates: [],
                minionTimer: 0
            };

            this.screenShake = { intensity: 0, duration: 0, timer: 0 };
            this.sanityState = 100;
            this.hallucinationTimer = 0;
            this.isNight = false;

            // Ensure window.Game.ghosts array reference is connected
            if (window.Game) {
                window.Game.ghosts = this.ghosts;
                window.Game.projectiles = this.projectiles;
                window.Game.ghostManager = this;
            }

            this.initMansionGrounds();
            this.setupHorrorDOM();
        }

        setupHorrorDOM() {
            let vig = document.getElementById('horrorVignette');
            if (!vig) {
                vig = document.createElement('div');
                vig.id = 'horrorVignette';
                vig.className = 'hidden';
                document.body.appendChild(vig);
            }

            // Boss health bar container
            let bossBar = document.getElementById('bossHealthContainer');
            if (!bossBar) {
                bossBar = document.createElement('div');
                bossBar.id = 'bossHealthContainer';
                bossBar.style.cssText = `
                    position: fixed; top: 30px; left: 50%; transform: translateX(-50%);
                    width: 480px; max-width: 90vw; background: rgba(10,5,15,0.92);
                    border: 2px solid #aa00ff; box-shadow: 0 0 25px rgba(170,0,255,0.5);
                    padding: 10px 18px; text-align: center; z-index: 95; display: none;
                    clip-path: polygon(12px 0%, calc(100% - 12px) 0%, 100% 50%, calc(100% - 12px) 100%, 12px 100%, 0% 50%);
                `;
                bossBar.innerHTML = `
                    <div id="bossTitle" style="font-family:'Cinzel Decorative',serif; color:#d888ff; font-size:1.1rem; letter-spacing:0.15em; font-weight:700;">THE GHOST OVERLORD</div>
                    <div id="bossSub" style="font-size:0.7rem; color:#a090b0; letter-spacing:0.2em; text-transform:uppercase; margin-bottom:6px;">Phase I — Master of the Damned</div>
                    <div style="height:10px; background:rgba(255,255,255,0.1); border:1px solid rgba(170,0,255,0.4); border-radius:3px; overflow:hidden;">
                        <div id="bossHealthFill" style="height:100%; width:100%; background:linear-gradient(90deg, #660099, #aa00ff, #ee44ff); transition: width 0.3s ease;"></div>
                    </div>
                `;
                document.body.appendChild(bossBar);
            }
        }

        // ── MANSION HAUNTING & GRAVEYARD ENVIRONMENT ────────────────
        initMansionGrounds() {
            if (!window.Game || !window.Game.scene) return;
            const scene = window.Game.scene;
            const mansionPos = (window.CONFIG && window.CONFIG.MANSION_POS) || { x: 0, z: -400 };

            // 1. Floating candles with PointLights drifting around mansion
            for (let i = 0; i < 22; i++) {
                const candleGroup = new THREE.Group();
                const candleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6);
                const candleMat = new THREE.MeshLambertMaterial({ color: 0xeeeecc });
                const candle = new THREE.Mesh(candleGeo, candleMat);
                candleGroup.add(candle);

                const flameGeo = new THREE.SphereGeometry(0.05, 6, 6);
                const flameMat = new THREE.MeshBasicMaterial({ color: 0xffaa33 });
                const flame = new THREE.Mesh(flameGeo, flameMat);
                flame.position.y = 0.2;
                candleGroup.add(flame);

                const light = new THREE.PointLight(0xffaa33, 0.45, 8);
                light.position.y = 0.25;
                candleGroup.add(light);

                const angle = (i / 22) * Math.PI * 2;
                const radius = 20 + Math.random() * 45;
                const cx = mansionPos.x + Math.cos(angle) * radius;
                const cz = mansionPos.z + Math.sin(angle) * radius;
                const cy = 2.0 + Math.random() * 2.5;

                candleGroup.position.set(cx, cy, cz);
                candleGroup.userData = {
                    baseY: cy,
                    speed: 1.5 + Math.random() * 1.5,
                    offset: Math.random() * Math.PI * 2
                };
                scene.add(candleGroup);
                this.floatingCandles.push(candleGroup);
            }

            // 2. 200 Floating ghost particles drifting slowly throughout mansion grounds
            const particleCount = 200;
            const particleGeo = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            for (let i = 0; i < particleCount; i++) {
                positions[i * 3 + 0] = mansionPos.x + (Math.random() - 0.5) * 160;
                positions[i * 3 + 1] = 0.5 + Math.random() * 12;
                positions[i * 3 + 2] = mansionPos.z + (Math.random() - 0.5) * 160;
            }
            particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            const particleMat = new THREE.PointsMaterial({
                color: 0xd8eeff,
                size: 0.35,
                transparent: true,
                opacity: 0.55,
                depthWrite: false
            });
            this.mansionParticles = new THREE.Points(particleGeo, particleMat);
            scene.add(this.mansionParticles);

            // 3. Tombstones in Graveyard (20 flat box markers)
            const tombMat = new THREE.MeshLambertMaterial({ color: 0x4a4844 });
            const crossMat = new THREE.MeshLambertMaterial({ color: 0x3d3b38 });
            for (let i = 0; i < 20; i++) {
                const tombGroup = new THREE.Group();
                const tombGeo = new THREE.BoxGeometry(0.7, 1.2, 0.25);
                const tomb = new THREE.Mesh(tombGeo, tombMat);
                tomb.position.y = 0.6;
                tombGroup.add(tomb);

                // Cross marker atop some tombstones
                if (i % 2 === 0) {
                    const cVert = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.1), crossMat);
                    cVert.position.y = 1.4;
                    const cHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.1), crossMat);
                    cHoriz.position.y = 1.45;
                    tombGroup.add(cVert);
                    tombGroup.add(cHoriz);
                }

                const gx = mansionPos.x - 70 + (i % 5) * 14 + (Math.random() - 0.5) * 4;
                const gz = mansionPos.z - 30 + Math.floor(i / 5) * 16 + (Math.random() - 0.5) * 4;
                tombGroup.position.set(gx, 0, gz);
                tombGroup.rotation.y = (Math.random() - 0.5) * 0.4;
                scene.add(tombGroup);
            }
        }

        // ── SPAWNING & NIGHT CYCLE ──────────────────────────────────
        onNightStart() {
            this.isNight = true;
            this.audio.resume();
            this.audio.play('growl', 0.8);

            if (window.Game && window.Game.uiManager && window.Game.uiManager.showNotification) {
                window.Game.uiManager.showNotification('NIGHTFALL: The mists awaken... unholy spirits roam Grimshore!', 'horror');
            }

            const cityCenter = (window.CONFIG && window.CONFIG.CITY_CENTER) || { x: 0, z: 600 };
            const jungleCenter = (window.CONFIG && window.CONFIG.JUNGLE_CENTER) || { x: 0, z: -200 };
            const mansionPos = (window.CONFIG && window.CONFIG.MANSION_POS) || { x: 0, z: -400 };

            // Spawn Specters in city & graveyard
            for (let i = 0; i < 5; i++) {
                this.spawnGhost('SPECTER', {
                    x: cityCenter.x + (Math.random() - 0.5) * 200,
                    z: cityCenter.z + (Math.random() - 0.5) * 200
                });
            }

            // Spawn Werewolves in deep jungle
            for (let i = 0; i < 4; i++) {
                this.spawnGhost('WEREWOLF', {
                    x: jungleCenter.x + (Math.random() - 0.5) * 250,
                    z: jungleCenter.z + (Math.random() - 0.5) * 250
                });
            }

            // Spawn Banshees in mist-shrouded jungle
            for (let i = 0; i < 3; i++) {
                this.spawnGhost('BANSHEE', {
                    x: jungleCenter.x + (Math.random() - 0.5) * 220,
                    z: jungleCenter.z + (Math.random() - 0.5) * 220
                });
            }

            // Spawn Vampires in dark city alleys
            for (let i = 0; i < 3; i++) {
                this.spawnGhost('VAMPIRE', {
                    x: cityCenter.x + (Math.random() - 0.5) * 150,
                    z: cityCenter.z + (Math.random() - 0.5) * 150
                });
            }

            // Spawn Demons patroling mansion grounds
            for (let i = 0; i < 2; i++) {
                this.spawnGhost('DEMON', {
                    x: mansionPos.x + (Math.random() - 0.5) * 80,
                    z: mansionPos.z + 40 + (Math.random() - 0.5) * 60
                });
            }
        }

        onDayStart() {
            this.isNight = false;
            // Despawn non-mansion ghosts with 3s dissolve
            for (const ghost of this.ghosts) {
                if (!ghost.isBoss && ghost.isNightOnly) {
                    ghost.state = 'DISSOLVING';
                }
            }
            if (window.Game && window.Game.uiManager && window.Game.uiManager.showNotification) {
                window.Game.uiManager.showNotification('DAWN BREAKS: Sunlight pierces the cursed fog.', 'success');
            }
        }

        spawnGhost(typeKey, position) {
            if (!window.Game || !window.Game.scene) return null;
            const ghost = new GhostEntity(typeKey, position, this);
            this.ghosts.push(ghost);
            window.Game.scene.add(ghost.mesh);
            return ghost;
        }

        removeGhost(ghost) {
            const idx = this.ghosts.indexOf(ghost);
            if (idx !== -1) {
                this.ghosts.splice(idx, 1);
            }
        }

        // ── PROJECTILES & FIREBALLS ─────────────────────────────────
        spawnFireball(fromPos, targetPos, damage = 35) {
            if (!window.Game || !window.Game.scene) return;
            const dir = new THREE.Vector3().subVectors(targetPos, fromPos).normalize();
            // Start fireball slightly in front of caster
            const startPos = fromPos.clone().add(dir.clone().multiplyScalar(1.5));

            const geo = new THREE.SphereGeometry(0.45, 10, 10);
            const mat = new THREE.MeshBasicMaterial({ color: 0xff3300 });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(startPos);

            const light = new THREE.PointLight(0xff6600, 2.0, 12);
            mesh.add(light);
            window.Game.scene.add(mesh);

            const projectile = {
                type: 'fireball',
                mesh: mesh,
                velocity: dir.multiplyScalar(22),
                damage: damage,
                lifetime: 4.0,
                radius: 1.2
            };
            this.projectiles.push(projectile);
        }

        // ── MISSION 100 BOSS FIGHT: GHOST OVERLORD ──────────────────
        initBossFight() {
            if (this.bossFight.active) return;
            const mansionPos = (window.CONFIG && window.CONFIG.MANSION_POS) || { x: 0, z: -400 };

            this.bossFight.active = true;
            this.bossFight.phase = 1;
            this.bossFight.minionTimer = 0;

            // 1. Seal mansion exits with spectral barricades
            this.sealMansionGates(mansionPos);

            // 2. Spawn Ghost Overlord
            const overlord = this.spawnGhost('GHOST_OVERLORD', {
                x: mansionPos.x,
                y: 5.0,
                z: mansionPos.z - 20
            });
            this.bossFight.overlord = overlord;

            // 3. Show Boss HUD
            const bar = document.getElementById('bossHealthContainer');
            if (bar) bar.style.display = 'block';
            this.updateBossHealth(overlord.health, overlord.maxHealth);

            // 4. Dramatic Audio & Notification
            this.audio.play('wail', 1.0);
            this.audio.play('beam', 0.9);
            this.triggerScreenShake(15, 2.0);

            if (window.Game && window.Game.uiManager && window.Game.uiManager.showNotification) {
                window.Game.uiManager.showNotification('THE GHOST OVERLORD AWAKENS! The gates have sealed shut!', 'danger');
            }
        }

        sealMansionGates(mansionPos) {
            if (!window.Game || !window.Game.scene) return;
            const scene = window.Game.scene;

            // Create towering purple spectral forcefield gates
            const gateGeo = new THREE.BoxGeometry(22, 12, 1.5);
            const gateMat = new THREE.MeshLambertMaterial({
                color: 0xaa00ff,
                transparent: true,
                opacity: 0.65,
                side: THREE.DoubleSide
            });

            // South main archway
            const gateSouth = new THREE.Mesh(gateGeo, gateMat);
            gateSouth.position.set(mansionPos.x, 6, mansionPos.z + 55);
            scene.add(gateSouth);
            this.bossFight.gates.push(gateSouth);

            // Add Cannon body to block player
            if (window.CANNON && window.Game.physicsWorld) {
                const shape = new CANNON.Box(new CANNON.Vec3(11, 6, 0.75));
                const body = new CANNON.Body({ mass: 0 });
                body.addShape(shape);
                body.position.set(gateSouth.position.x, gateSouth.position.y, gateSouth.position.z);
                window.Game.physicsWorld.addBody(body);
                gateSouth.physicsBody = body;
            }
        }

        updateBossHealth(current, max) {
            const fill = document.getElementById('bossHealthFill');
            const sub = document.getElementById('bossSub');
            if (fill) {
                const pct = Math.max(0, Math.min(100, (current / max) * 100));
                fill.style.width = pct + '%';
            }

            // Phase transition checks
            const hpPct = current / max;
            if (hpPct <= 0.33 && this.bossFight.phase < 3) {
                this.setBossPhase(3);
            } else if (hpPct <= 0.66 && this.bossFight.phase < 2) {
                this.setBossPhase(2);
            }
        }

        setBossPhase(phase) {
            this.bossFight.phase = phase;
            const sub = document.getElementById('bossSub');
            const overlord = this.bossFight.overlord;

            if (phase === 2) {
                if (sub) sub.innerText = 'Phase II — Wrath of the Underworld';
                if (overlord && overlord.mesh) {
                    overlord.mesh.scale.set(1.4, 1.4, 1.4);
                }
                this.triggerScreenShake(18, 1.5);
                this.audio.play('growl', 1.0);
                // Summon 2 Werewolf minions
                this.spawnGhost('WEREWOLF', { x: overlord.position.x - 12, z: overlord.position.z });
                this.spawnGhost('WEREWOLF', { x: overlord.position.x + 12, z: overlord.position.z });
                if (window.Game && window.Game.uiManager) {
                    window.Game.uiManager.showNotification('PHASE 2: The Overlord summons primal beasts!', 'danger');
                }
            } else if (phase === 3) {
                if (sub) sub.innerText = 'Phase III — Cataclysm of Souls';
                this.triggerScreenShake(25, 3.0);
                this.audio.play('wail', 1.0);
                this.audio.play('beam', 1.0);
                if (overlord) {
                    overlord.config.speed = 8.0;
                    overlord.config.floatHeight = 7.0;
                }
                if (window.Game && window.Game.uiManager) {
                    window.Game.uiManager.showNotification('PHASE 3: The Overlord ascends! Continuous tremors shake Grimshore!', 'danger');
                }
            }
        }

        bossOverlordAttack(overlord, playerPos) {
            const phase = this.bossFight.phase;

            if (phase === 1) {
                // Phase 1: Sweeping Energy Beam & Specters
                this.fireOverlordEnergyBeam(overlord.position, playerPos);
                if (Math.random() < 0.4) {
                    this.spawnGhost('SPECTER', {
                        x: overlord.position.x + (Math.random() - 0.5) * 20,
                        z: overlord.position.z + (Math.random() - 0.5) * 20
                    });
                }
            } else if (phase === 2) {
                // Phase 2: Rapid dual beams + ground shockwave
                this.fireOverlordEnergyBeam(overlord.position, playerPos);
                this.triggerScreenShake(12, 0.8);
                this.spawnFireball(overlord.position, playerPos, 45);
            } else if (phase === 3) {
                // Phase 3: Triple barrage and mansion shaking
                this.fireOverlordEnergyBeam(overlord.position, playerPos);
                this.spawnFireball(overlord.position, playerPos, 50);
                this.triggerScreenShake(18, 1.2);
            }
        }

        fireOverlordEnergyBeam(fromPos, playerPos) {
            if (!window.Game || !window.Game.scene) return;
            const scene = window.Game.scene;

            // Create energy beam line
            const dir = new THREE.Vector3().subVectors(playerPos, fromPos).normalize();
            const beamLength = 40;
            const beamGeo = new THREE.CylinderGeometry(0.4, 0.4, beamLength, 8);
            const beamMat = new THREE.MeshBasicMaterial({ color: 0xee44ff, transparent: true, opacity: 0.85 });
            const beam = new THREE.Mesh(beamGeo, beamMat);

            // Orient beam
            beam.position.copy(fromPos).add(dir.clone().multiplyScalar(beamLength * 0.5));
            beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            scene.add(beam);

            this.audio.play('beam', 0.85);

            // Telegraph: after 0.4s deal damage if player is within beam line
            setTimeout(() => {
                if (window.Game && window.Game.player) {
                    const pPos = window.Game.player.mesh ? window.Game.player.mesh.position : window.Game.player.body.position;
                    // Distance from line segment
                    const lineStart = fromPos;
                    const lineEnd = fromPos.clone().add(dir.clone().multiplyScalar(beamLength));
                    const distToBeam = new THREE.Line3(lineStart, lineEnd).closestPointToPoint(pPos, true, new THREE.Vector3()).distanceTo(pPos);

                    if (distToBeam < 3.2) {
                        this.damagePlayer(45);
                        this.triggerScreenShake(15, 0.6);
                        this.applyScreenHorrorEffect('blur_purple', 1.0);
                    }
                }
                scene.remove(beam);
            }, 400);
        }

        onBossDefeated(boss) {
            // Unseal gates
            for (const gate of this.bossFight.gates) {
                if (gate.physicsBody && window.Game && window.Game.physicsWorld) {
                    window.Game.physicsWorld.removeBody(gate.physicsBody);
                }
                if (gate.parent) gate.parent.remove(gate);
            }
            this.bossFight.gates = [];

            // Hide Boss Bar
            const bar = document.getElementById('bossHealthContainer');
            if (bar) bar.style.display = 'none';

            // Mega explosion
            this.createHolyParticles(boss.position);
            this.createGhostParticles(boss.position, 0xee88ff);
            this.audio.play('holy', 1.0);
            this.triggerScreenShake(30, 4.0);

            // Trigger Victory via MissionManager
            if (window.Game && window.Game.missionManager && window.Game.missionManager.completeMission) {
                window.Game.missionManager.completeMission(100);
            } else {
                this.triggerVictory();
            }
        }

        triggerVictory() {
            const vScreen = document.getElementById('victoryScreen');
            if (vScreen) {
                vScreen.classList.remove('hidden');
                const statsEl = document.getElementById('victoryStats');
                if (statsEl && window.Game && window.Game.player) {
                    const p = window.Game.player.stats;
                    statsEl.innerHTML = `
                        <div>💀 Total Kills: <b>${p.kills || 1}</b></div>
                        <div>💰 Wealth Accumulated: <b>£${p.money || 1500}</b></div>
                        <div>📜 Missions Conquered: <b>100 / 100</b></div>
                    `;
                }
            }
        }

        // ── SANITY SYSTEM ───────────────────────────────────────────
        sanityDrainNearGhost(type, distance) {
            const baseDrain = {
                specter: 15,
                banshee: 18,
                demon: 8,
                vampire: 6,
                werewolf: 4,
                ghost_overlord: 15
            }[type] || 5;

            const factor = Math.max(0, 1.0 - (distance / 30));
            return baseDrain * factor;
        }

        updateSanitySystem(deltaTime, playerPos) {
            const player = window.Game && window.Game.player;
            if (!player || !player.stats) return;

            // Proximity sanity drain
            let totalDrain = 0;
            for (const ghost of this.ghosts) {
                if (ghost.state !== 'DEAD' && ghost.state !== 'DISSOLVING' && ghost.mesh.visible) {
                    const d = ghost.position.distanceTo(playerPos);
                    if (d < 30) {
                        totalDrain += this.sanityDrainNearGhost(ghost.type, d) * deltaTime;
                    }
                }
            }

            if (totalDrain > 0) {
                this.drainPlayerSanity(totalDrain);
            } else if (player.stats.sanity < 100) {
                // Slow sanity recovery in safe zones or daylight
                player.stats.sanity = Math.min(100, player.stats.sanity + deltaTime * 1.5);
            }

            this.sanityState = player.stats.sanity;

            // Apply low sanity visual / audio distortion
            const vig = document.getElementById('horrorVignette');
            const canvas = document.getElementById('gameCanvas');

            if (this.sanityState <= 0) {
                // Death by madness
                player.stats.health = 0;
                if (window.Game.uiManager && window.Game.uiManager.showGameOver) {
                    window.Game.uiManager.showGameOver();
                }
                return;
            }

            if (this.sanityState < 70 && this.sanityState >= 50) {
                // 70-50: slight blur on edges, light horror vignette
                if (vig) {
                    vig.classList.remove('hidden');
                    vig.style.opacity = '0.25';
                }
                if (canvas) canvas.style.filter = 'contrast(105%)';
            } else if (this.sanityState < 50 && this.sanityState >= 30) {
                // 50-30: desaturation + whisper sounds
                if (vig) {
                    vig.classList.remove('hidden');
                    vig.style.opacity = '0.5';
                }
                if (canvas) canvas.style.filter = 'grayscale(45%) contrast(115%) blur(0.5px)';
                if (Math.random() < 0.01) {
                    this.audio.play('whisper', 0.5);
                }
            } else if (this.sanityState < 30 && this.sanityState >= 10) {
                // 30-10: strong vignette + fake hallucination shadows
                if (vig) {
                    vig.classList.remove('hidden');
                    vig.style.opacity = '0.8';
                }
                if (canvas) canvas.style.filter = 'grayscale(75%) contrast(135%) blur(1.2px)';
                this.hallucinationTimer += deltaTime;
                if (this.hallucinationTimer > 4.0) {
                    this.hallucinationTimer = 0;
                    this.spawnHallucination(playerPos);
                }
                if (Math.random() < 0.02) {
                    this.audio.play('heartbeat', 0.8);
                }
            } else if (this.sanityState < 10) {
                // Below 10: severe distortion & lunging hallucination ghosts
                if (vig) {
                    vig.classList.remove('hidden');
                    vig.style.opacity = '0.95';
                }
                if (canvas) {
                    const flicker = (Math.random() * 4 - 2).toFixed(1);
                    canvas.style.filter = `invert(12%) hue-rotate(270deg) contrast(150%) blur(${Math.abs(flicker)}px)`;
                }
                if (Math.random() < 0.04) {
                    this.audio.play('heartbeat', 1.0);
                    this.audio.play('wail', 0.4);
                }
            } else {
                // Normal high sanity
                if (vig) vig.classList.add('hidden');
                if (canvas) canvas.style.filter = 'none';
            }
        }

        spawnHallucination(playerPos) {
            if (!window.Game || !window.Game.scene) return;
            const scene = window.Game.scene;
            const geo = new THREE.CylinderGeometry(0.35, 0.4, 1.8, 8);
            const mat = new THREE.MeshBasicMaterial({ color: 0x0a0515, transparent: true, opacity: 0.75 });
            const mesh = new THREE.Mesh(geo, mat);

            const ang = Math.random() * Math.PI * 2;
            mesh.position.set(playerPos.x + Math.cos(ang) * 14, playerPos.y + 0.9, playerPos.z + Math.sin(ang) * 14);
            mesh.lookAt(playerPos.x, mesh.position.y, playerPos.z);
            scene.add(mesh);

            const hal = { mesh: mesh, life: 3.5 };
            this.hallucinations.push(hal);
        }

        updateHallucinations(deltaTime, playerPos) {
            for (let i = this.hallucinations.length - 1; i >= 0; i--) {
                const h = this.hallucinations[i];
                h.life -= deltaTime;
                // Move towards player then vanish
                const dir = new THREE.Vector3().subVectors(playerPos, h.mesh.position).normalize();
                h.mesh.position.add(dir.multiplyScalar(4 * deltaTime));

                if (h.life <= 0 || h.mesh.position.distanceTo(playerPos) < 2.0) {
                    if (h.mesh.parent) h.mesh.parent.remove(h.mesh);
                    this.hallucinations.splice(i, 1);
                }
            }
        }

        // ── HORROR SCREEN EFFECTS ───────────────────────────────────
        applyScreenHorrorEffect(type, duration = 1.0) {
            const vig = document.getElementById('horrorVignette');
            const canvas = document.getElementById('gameCanvas');
            if (!vig) return;

            vig.classList.remove('hidden');
            if (type === 'blur_purple') {
                vig.style.background = 'radial-gradient(ellipse at center, transparent 30%, rgba(90,0,140,0.7) 100%)';
                if (canvas) canvas.style.filter = 'blur(3px) hue-rotate(280deg)';
            } else if (type === 'red_flash') {
                vig.style.background = 'radial-gradient(ellipse at center, transparent 20%, rgba(180,20,20,0.8) 100%)';
            } else if (type === 'vignette_dark') {
                vig.style.background = 'radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,0.92) 100%)';
            } else if (type === 'banshee_shock') {
                vig.style.background = 'radial-gradient(ellipse at center, rgba(200,255,255,0.4) 0%, rgba(40,0,80,0.9) 100%)';
                if (canvas) canvas.style.filter = 'invert(25%) blur(4px)';
            }

            setTimeout(() => {
                if (vig && this.sanityState >= 70) vig.classList.add('hidden');
                if (canvas && this.sanityState >= 70) canvas.style.filter = 'none';
            }, duration * 1000);
        }

        triggerScreenShake(intensity = 10, duration = 0.5) {
            this.screenShake.intensity = intensity;
            this.screenShake.duration = duration;
            this.screenShake.timer = duration;
        }

        drainPlayerSanity(amount) {
            if (window.Game && window.Game.player && window.Game.player.stats) {
                window.Game.player.stats.sanity = Math.max(0, window.Game.player.stats.sanity - amount);
                const fill = document.getElementById('sanityFill');
                const val = document.getElementById('sanityVal');
                if (fill) fill.style.width = window.Game.player.stats.sanity + '%';
                if (val) val.innerText = Math.round(window.Game.player.stats.sanity);
            }
        }

        damagePlayer(amount) {
            if (window.Game && window.Game.player && window.Game.player.stats) {
                window.Game.player.stats.health = Math.max(0, window.Game.player.stats.health - amount);
                const fill = document.getElementById('healthFill');
                const val = document.getElementById('healthVal');
                if (fill) fill.style.width = window.Game.player.stats.health + '%';
                if (val) val.innerText = Math.round(window.Game.player.stats.health);

                if (window.Game.player.stats.health <= 0) {
                    if (window.Game.uiManager && window.Game.uiManager.showGameOver) {
                        window.Game.uiManager.showGameOver();
                    }
                }
            }
        }

        stunPlayer(duration) {
            if (window.Game && window.Game.player) {
                window.Game.player.isStunned = true;
                setTimeout(() => {
                    if (window.Game && window.Game.player) {
                        window.Game.player.isStunned = false;
                    }
                }, duration * 1000);
            }
        }

        // ── PARTICLE SYSTEMS ────────────────────────────────────────
        createGhostParticles(position, color = 0xd8eeff) {
            if (!window.Game || !window.Game.scene) return;
            const count = 50;
            const geo = new THREE.BufferGeometry();
            const pos = new Float32Array(count * 3);
            const vels = [];

            for (let i = 0; i < count; i++) {
                pos[i * 3 + 0] = position.x + (Math.random() - 0.5) * 1.5;
                pos[i * 3 + 1] = position.y + (Math.random() - 0.5) * 1.5;
                pos[i * 3 + 2] = position.z + (Math.random() - 0.5) * 1.5;
                vels.push(new THREE.Vector3(
                    (Math.random() - 0.5) * 1.5,
                    0.5 + Math.random() * 1.8,
                    (Math.random() - 0.5) * 1.5
                ));
            }
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            const mat = new THREE.PointsMaterial({
                color: color,
                size: 0.22,
                transparent: true,
                opacity: 0.8,
                depthWrite: false
            });
            const p = new THREE.Points(geo, mat);
            window.Game.scene.add(p);
            this.particles.push({ points: p, vels: vels, life: 1.4, maxLife: 1.4 });
        }

        createBloodParticles(position) {
            if (!window.Game || !window.Game.scene) return;
            const count = 30;
            const geo = new THREE.BufferGeometry();
            const pos = new Float32Array(count * 3);
            const vels = [];

            for (let i = 0; i < count; i++) {
                pos[i * 3 + 0] = position.x;
                pos[i * 3 + 1] = position.y + 1.0;
                pos[i * 3 + 2] = position.z;
                vels.push(new THREE.Vector3(
                    (Math.random() - 0.5) * 4.0,
                    1.5 + Math.random() * 3.0,
                    (Math.random() - 0.5) * 4.0
                ));
            }
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            const mat = new THREE.PointsMaterial({ color: 0x990000, size: 0.28 });
            const p = new THREE.Points(geo, mat);
            window.Game.scene.add(p);
            this.particles.push({ points: p, vels: vels, life: 0.9, maxLife: 0.9, gravity: -8.0 });
        }

        createHolyParticles(position) {
            if (!window.Game || !window.Game.scene) return;
            const count = 40;
            const geo = new THREE.BufferGeometry();
            const pos = new Float32Array(count * 3);
            const vels = [];

            for (let i = 0; i < count; i++) {
                pos[i * 3 + 0] = position.x + (Math.random() - 0.5);
                pos[i * 3 + 1] = position.y + 1.2;
                pos[i * 3 + 2] = position.z + (Math.random() - 0.5);
                vels.push(new THREE.Vector3(
                    (Math.random() - 0.5) * 3.0,
                    2.0 + Math.random() * 2.5,
                    (Math.random() - 0.5) * 3.0
                ));
            }
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            const mat = new THREE.PointsMaterial({ color: 0xffd700, size: 0.25, transparent: true, opacity: 0.9 });
            const p = new THREE.Points(geo, mat);
            window.Game.scene.add(p);
            this.particles.push({ points: p, vels: vels, life: 1.2, maxLife: 1.2 });
        }

        updateParticles(deltaTime) {
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.life -= deltaTime;
                const pos = p.points.geometry.attributes.position.array;
                for (let j = 0; j < p.vels.length; j++) {
                    if (p.gravity) p.vels[j].y += p.gravity * deltaTime;
                    pos[j * 3 + 0] += p.vels[j].x * deltaTime;
                    pos[j * 3 + 1] += p.vels[j].y * deltaTime;
                    pos[j * 3 + 2] += p.vels[j].z * deltaTime;
                }
                p.points.geometry.attributes.position.needsUpdate = true;
                p.points.material.opacity = Math.max(0, p.life / p.maxLife);

                if (p.life <= 0) {
                    if (p.points.parent) p.points.parent.remove(p.points);
                    this.particles.splice(i, 1);
                }
            }
        }

        // ── MAIN TICK UPDATE ────────────────────────────────────────
        update(deltaTime) {
            if (!window.Game) return;
            const player = window.Game.player;
            if (!player) return;

            const playerPos = player.mesh ? player.mesh.position :
                (player.body ? new THREE.Vector3(player.body.position.x, player.body.position.y, player.body.position.z) : new THREE.Vector3());

            // Check Day/Night state
            if (window.Game.dayNightManager) {
                const currentNight = window.Game.dayNightManager.isNight || false;
                if (currentNight !== this.isNight) {
                    if (currentNight) this.onNightStart();
                    else this.onDayStart();
                }
            }

            // Update all active ghosts
            for (let i = this.ghosts.length - 1; i >= 0; i--) {
                const ghost = this.ghosts[i];
                ghost.update(deltaTime, playerPos, this.isNight);
            }

            // Update Projectiles
            for (let i = this.projectiles.length - 1; i >= 0; i--) {
                const proj = this.projectiles[i];
                proj.lifetime -= deltaTime;
                proj.mesh.position.add(proj.velocity.clone().multiplyScalar(deltaTime));

                // Hit detection against player
                if (proj.mesh.position.distanceTo(playerPos) <= proj.radius) {
                    this.damagePlayer(proj.damage);
                    this.createBloodParticles(playerPos);
                    this.triggerScreenShake(8, 0.4);
                    if (proj.mesh.parent) proj.mesh.parent.remove(proj.mesh);
                    this.projectiles.splice(i, 1);
                    continue;
                }

                if (proj.lifetime <= 0) {
                    if (proj.mesh.parent) proj.mesh.parent.remove(proj.mesh);
                    this.projectiles.splice(i, 1);
                }
            }

            // Update Candlesticks bobbing
            for (const c of this.floatingCandles) {
                const d = c.userData;
                c.position.y = d.baseY + Math.sin(window.Game.clock ? window.Game.clock.getElapsedTime() * d.speed + d.offset : 0) * 0.4;
            }

            // Update Mansion Ground Soul Particles drifting
            if (this.mansionParticles) {
                const pos = this.mansionParticles.geometry.attributes.position.array;
                const mansionPos = (window.CONFIG && window.CONFIG.MANSION_POS) || { x: 0, z: -400 };
                for (let i = 0; i < pos.length; i += 3) {
                    pos[i + 1] += deltaTime * 0.4; // Slowly rising
                    pos[i + 0] += Math.sin(pos[i + 1] * 2) * 0.05;
                    if (pos[i + 1] > 14) {
                        pos[i + 1] = 0.5;
                        pos[i + 0] = mansionPos.x + (Math.random() - 0.5) * 160;
                        pos[i + 2] = mansionPos.z + (Math.random() - 0.5) * 160;
                    }
                }
                this.mansionParticles.geometry.attributes.position.needsUpdate = true;
            }

            // Update particle systems
            this.updateParticles(deltaTime);

            // Update Sanity and Hallucinations
            this.updateSanitySystem(deltaTime, playerPos);
            this.updateHallucinations(deltaTime, playerPos);

            // Update Screen Shake on Camera
            if (this.screenShake.timer > 0) {
                this.screenShake.timer -= deltaTime;
                if (window.Game.camera) {
                    const factor = this.screenShake.timer / this.screenShake.duration;
                    const offset = (Math.random() - 0.5) * (this.screenShake.intensity * 0.04) * factor;
                    window.Game.camera.position.x += offset;
                    window.Game.camera.position.y += offset;
                }
            }
        }
    }

    // Expose to global window
    window.GhostEntity = GhostEntity;
    window.GhostManager = GhostManager;

})();
