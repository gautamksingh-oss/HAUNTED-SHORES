/**
 * HAUNTED SHORES — London, 1901
 * js/combat.js — Complete CombatManager Implementation
 * 
 * Handles weapons system (melee, ranged, special), ballistic projectiles,
 * raycast melee, ammo & reloading, police response & wanted levels,
 * simulated police airship searchlight, NPC combat & loot drops,
 * vehicle ramming combat, ghost/monster vulnerabilities & sanity drain,
 * and audio/particle effects.
 */

// Weapon definitions
window.CONFIG = window.CONFIG || {};
window.CONFIG.WEAPONS = window.CONFIG.WEAPONS || {
    fists: {
        name: 'Fists',
        type: 'melee',
        damage: 10,
        range: 1.5,
        fireRate: 0.4,
        ammo: Infinity,
        maxAmmo: Infinity,
        icon: '👊',
        description: 'Bare-knuckle London brawling.'
    },
    knife: {
        name: 'Bowie Knife',
        type: 'melee',
        damage: 25,
        range: 2.0,
        fireRate: 0.35,
        ammo: Infinity,
        maxAmmo: Infinity,
        icon: '🗡',
        description: 'A vicious hunting blade favoured by dockland cutthroats.'
    },
    pistol: {
        name: 'Webley Revolver',
        type: 'ranged',
        damage: 30,
        range: 50,
        fireRate: 0.35,
        clipSize: 6,
        ammo: 6,
        maxAmmo: 60,
        icon: '🔫',
        description: 'Standard issue British service revolver.'
    },
    shotgun: {
        name: 'Coach Gun',
        type: 'ranged',
        damage: 80,
        range: 20,
        fireRate: 0.85,
        spread: true,
        clipSize: 2,
        ammo: 2,
        maxAmmo: 30,
        icon: '💥',
        description: 'Double-barrel 12-gauge scattergun for close encounters.'
    },
    rifle: {
        name: 'Lee-Metford Rifle',
        type: 'ranged',
        damage: 100,
        range: 200,
        fireRate: 1.2,
        clipSize: 5,
        ammo: 5,
        maxAmmo: 25,
        icon: '🎯',
        description: 'High-caliber military bolt-action rifle.'
    },
    holy_water: {
        name: 'Holy Water',
        type: 'special',
        damage: 200,
        range: 15,
        fireRate: 0.6,
        clipSize: 4,
        ammo: 4,
        maxAmmo: 12,
        icon: '🧪',
        description: 'Blessed vials from St. Jude church. Burns phantoms and demons.'
    },
    silver_bullets: {
        name: 'Silver Bullets',
        type: 'special',
        damage: 300,
        range: 80,
        fireRate: 0.5,
        clipSize: 6,
        ammo: 6,
        maxAmmo: 24,
        icon: '✨',
        description: 'Pure silver slugs forged to pierce werewolves, vampires and ancient spectres.'
    },
    flare_gun: {
        name: 'Flare Gun',
        type: 'special',
        damage: 40,
        range: 40,
        fireRate: 1.5,
        clipSize: 3,
        ammo: 3,
        maxAmmo: 9,
        icon: '🔥',
        description: 'Illuminates the heavy fog and scares away unholy beasts for 10 seconds.'
    },
    jackal_revolver: {
        name: "Jack's Jackal Revolver",
        type: 'ranged',
        damage: 42,
        range: 60,
        fireRate: 0.28,
        clipSize: 7,
        ammo: 0,
        maxAmmo: 56,
        icon: '🔫',
        requiresUnlock: true,
        description: 'A quick, seven-shot pocket revolver smuggled through Grimshore Docks.'
    },
    silver_webley: {
        name: "Vulcan's Silver-Etched Webley",
        type: 'special',
        damage: 125,
        range: 75,
        fireRate: 0.45,
        clipSize: 6,
        ammo: 0,
        maxAmmo: 30,
        icon: '✨',
        requiresUnlock: true,
        description: 'A hand-engraved Webley whose silver cartridges can wound spectres.'
    },
    ironclad_coachgun: {
        name: "Vulcan's Ironclad Coach Gun",
        type: 'ranged',
        damage: 95,
        range: 26,
        fireRate: 0.75,
        spread: true,
        clipSize: 2,
        ammo: 0,
        maxAmmo: 20,
        icon: '💥',
        requiresUnlock: true,
        description: 'A reinforced double-barrel with a tighter, more forceful buckshot spread.'
    }
};

class CombatManager {
    constructor(scene, physicsWorld) {
        this.scene = scene || window.Game.scene;
        this.physicsWorld = physicsWorld || window.Game.physicsWorld;
        window.Game.combatManager = this;

        // Ensure projectile array exists
        window.Game.projectiles = window.Game.projectiles || [];

        // Weapon states
        this.lastShotTime = 0;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.reloadDuration = 2.0;

        // Raycaster for hit detection
        this.raycaster = new THREE.Raycaster();

        // Particles & flares
        this.particles = [];
        this.activeFlares = [];
        this.corpses = [];

        // Police Helicopter / Airship Searchlight (Wanted Level 5)
        this.policeHelicopter = null;
        this.spotlight = null;
        this.spotlightTarget = null;
        this.initPoliceSearchlight();

        // Audio synthesis fallback
        this.initAudioSynth();

        // Input listeners (Reload 'R', Cycle weapons)
        this.setupEventListeners();
    }

    initAudioSynth() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.audioCtx = new AudioCtx();
            }
        } catch (e) {
            this.audioCtx = null;
        }
    }

    playSynth(type, startFreq, endFreq, duration, volume = 0.25) {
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

            const masterVol = (window.Game.settings && window.Game.settings.masterVolume) ? window.Game.settings.masterVolume : 70;
            gain.gain.setValueAtTime(volume * (masterVol / 100), now);
            gain.gain.linearRampToValueAtTime(0.001, now + duration);

            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (err) {}
    }

    initPoliceSearchlight() {
        if (!this.scene) return;

        // Scotland Yard Dirigible / Airship searchlight simulation
        this.spotlightTarget = new THREE.Object3D();
        this.scene.add(this.spotlightTarget);

        this.spotlight = new THREE.SpotLight(0xfff8e7, 0, 150, Math.PI / 7, 0.45, 1.2);
        this.spotlight.position.set(0, 60, 0);
        this.spotlight.target = this.spotlightTarget;
        this.spotlight.castShadow = true;
        this.scene.add(this.spotlight);

        // Airship shadow / engine drone audio timer
        this.heliAngle = 0;
    }

    setupEventListeners() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyR') {
                this.reload();
            }
        });
    }

    // ================================================================
    // WEAPONS SYSTEM
    // ================================================================
    switchWeapon(weaponId) {
        if (!window.CONFIG.WEAPONS[weaponId]) return;

        const weapon = window.CONFIG.WEAPONS[weaponId];
        const stats = window.Game.player.stats;
        if (weapon.requiresUnlock && !(stats.weapons || []).includes(weaponId)) {
            this.showNotification('Complete its contract before equipping this firearm.', 'muted');
            return;
        }
        stats.currentWeapon = weaponId;

        // Cancel reload if switching
        this.isReloading = false;
        this.reloadTimer = 0;

        // Play weapon switch sound
        if (weapon.type === 'melee') {
            this.playSynth('triangle', 320, 160, 0.15, 0.2);
        } else {
            this.playSynth('square', 450, 200, 0.12, 0.2);
        }

        // Notify HUD
        this.updateHUDWeapon();
        this.showNotification(`Equipped: ${weapon.name}`, 'normal');
    }

    getWeaponIcon(weaponId) {
        if (window.CONFIG.WEAPONS[weaponId]) {
            return window.CONFIG.WEAPONS[weaponId].icon || '👊';
        }
        return '👊';
    }

    updateHUDWeapon() {
        const stats = window.Game.player.stats;
        const wId = stats.currentWeapon || 'fists';
        const weapon = window.CONFIG.WEAPONS[wId];
        if (!weapon) return;

        const wIcon = document.getElementById('weaponIcon');
        const wName = document.getElementById('weaponName');
        const aDisp = document.getElementById('ammoDisplay');

        if (wIcon) wIcon.textContent = weapon.icon;
        if (wName) wName.textContent = weapon.name.toUpperCase();
        if (aDisp) {
            if (weapon.type === 'melee') {
                aDisp.textContent = '∞';
            } else {
                const clip = stats.clip ? stats.clip[wId] : 0;
                const reserve = stats.ammo ? (stats.ammo[wId] || 0) : 0;
                aDisp.textContent = `${clip} / ${reserve}`;
            }
        }
    }

    // ================================================================
    // ATTACK DISPATCHER
    // ================================================================
    attack() {
        const stats = window.Game.player.stats;
        if (stats.health <= 0 || stats.isArrested || stats.isHospitalized) return;
        if (this.isReloading) return;

        const wId = stats.currentWeapon || 'fists';
        const weapon = window.CONFIG.WEAPONS[wId] || window.CONFIG.WEAPONS['fists'];

        const now = performance.now() / 1000;
        if (now - this.lastShotTime < weapon.fireRate) return;
        this.lastShotTime = now;

        // If driving, shoot from vehicle
        if (stats.isInVehicle) {
            this.shootFromVehicle(weapon);
            return;
        }

        // Standard on-foot attack
        if (weapon.type === 'melee') {
            this.meleeAttack(weapon);
        } else {
            this.shootProjectile(weapon);
        }
    }

    // ================================================================
    // MELEE COMBAT
    // ================================================================
    meleeAttack(weapon) {
        const playerMesh = window.Game.player.mesh;
        if (!playerMesh) return;

        // Visual arm swing
        if (window.Game.playerManager && window.Game.playerManager.rightArm) {
            const arm = window.Game.playerManager.rightArm;
            arm.rotation.x = -1.3;
            setTimeout(() => { arm.rotation.x = 0; }, 180);
        }

        // Sound effect
        if (weapon.name.includes('Knife')) {
            this.playSynth('sawtooth', 600, 300, 0.12, 0.25);
        } else {
            this.playSynth('sine', 140, 60, 0.15, 0.3);
        }

        // Raycast forward from chest height
        const startPos = playerMesh.position.clone();
        startPos.y += 1.3;

        let forward = new THREE.Vector3();
        if (window.Game.camera) {
            window.Game.camera.getWorldDirection(forward);
            forward.y = 0; // mostly horizontal for melee
            forward.normalize();
        } else {
            forward.set(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerMesh.rotation.y);
        }

        // Create visual slash arc
        this.createMeleeSlashEffect(startPos, forward, weapon);

        // Check hit against NPCs
        let hitSomething = false;
        if (window.Game.npcs) {
            for (let i = 0; i < window.Game.npcs.length; i++) {
                const npc = window.Game.npcs[i];
                if (!npc || !npc.mesh || npc.isDead) continue;
                const d = startPos.distanceTo(npc.mesh.position);
                if (d <= weapon.range + 0.8) {
                    const toNPC = npc.mesh.position.clone().sub(startPos).normalize();
                    const dot = forward.dot(toNPC);
                    if (dot > 0.4) {
                        this.attackNPC(npc, weapon.damage, weapon.name);
                        this.createBloodParticles(npc.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
                        hitSomething = true;
                        break;
                    }
                }
            }
        }

        // Check hit against Ghosts/Monsters
        if (!hitSomething && window.Game.ghosts) {
            for (let i = 0; i < window.Game.ghosts.length; i++) {
                const ghost = window.Game.ghosts[i];
                if (!ghost || !ghost.mesh) continue;
                const d = startPos.distanceTo(ghost.mesh.position);
                if (d <= weapon.range + 1.0) {
                    const toGhost = ghost.mesh.position.clone().sub(startPos).normalize();
                    const dot = forward.dot(toGhost);
                    if (dot > 0.4) {
                        this.specialAttackGhost(ghost, weapon.name.toLowerCase().includes('knife') ? 'knife' : 'fists', weapon.damage);
                        hitSomething = true;
                        break;
                    }
                }
            }
        }
    }

    createMeleeSlashEffect(pos, dir, weapon) {
        if (!this.scene) return;
        const slashGeo = new THREE.RingGeometry(0.3, weapon.range * 0.75, 12, 1, 0, Math.PI / 1.8);
        const slashMat = new THREE.MeshBasicMaterial({
            color: weapon.name.includes('Knife') ? 0xdddddd : 0xc9a84c,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.8
        });
        const slash = new THREE.Mesh(slashGeo, slashMat);
        slash.position.copy(pos).addScaledVector(dir, 0.7);
        slash.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI / 2;
        slash.rotation.x = Math.PI / 2;
        this.scene.add(slash);

        const startTime = Date.now();
        const fadeSlash = () => {
            const elapsed = Date.now() - startTime;
            if (elapsed < 140) {
                slash.scale.multiplyScalar(1.08);
                slash.material.opacity = 0.8 * (1 - elapsed / 140);
                requestAnimationFrame(fadeSlash);
            } else {
                if (slash.parent) slash.parent.remove(slash);
                slash.geometry.dispose();
                slash.material.dispose();
            }
        };
        requestAnimationFrame(fadeSlash);
    }

    // ================================================================
    // RANGED COMBAT & PROJECTILES
    // ================================================================
    shootProjectile(weapon) {
        const stats = window.Game.player.stats;
        const wId = stats.currentWeapon;

        // Check Ammo
        if (!stats.clip || stats.clip[wId] <= 0) {
            // Check if reserve ammo available to reload
            if (stats.ammo && stats.ammo[wId] > 0) {
                this.reload();
            } else {
                this.playSynth('square', 800, 400, 0.08, 0.15); // dry click
                this.showNotification('Out of ammunition! Search stores or defeat criminals.', 'muted');
            }
            return;
        }

        // Decrement clip
        stats.clip[wId]--;
        this.updateHUDWeapon();

        // Audio and camera kick
        this.playWeaponAudio(wId);

        // Calculate spawn position & aim direction
        const camera = window.Game.camera;
        const startPos = camera ? camera.position.clone() : window.Game.player.mesh.position.clone().add(new THREE.Vector3(0, 1.5, 0));
        let aimDir = new THREE.Vector3();
        if (camera) {
            camera.getWorldDirection(aimDir);
        } else {
            aimDir.set(0, 0, -1);
        }

        // Multi-pellet shotgun vs single projectile
        const pelletCount = weapon.spread ? 6 : 1;
        for (let p = 0; p < pelletCount; p++) {
            let pelletDir = aimDir.clone();
            if (weapon.spread) {
                pelletDir.x += (Math.random() - 0.5) * 0.12;
                pelletDir.y += (Math.random() - 0.5) * 0.1;
                pelletDir.z += (Math.random() - 0.5) * 0.12;
                pelletDir.normalize();
            }

            this.createProjectile(startPos, pelletDir, weapon, wId);
        }

        // Muzzle flash light
        this.createMuzzleFlash(startPos.clone().addScaledVector(aimDir, 1.2));
    }

    createProjectile(startPos, dir, weapon, weaponId) {
        if (!this.scene) return;

        let projColor = 0xffe680;
        let projRadius = 0.07;
        let speed = 90.0;
        let isSpecial = false;

        if (weaponId === 'holy_water') {
            projColor = 0x66ddff;
            projRadius = 0.18;
            speed = 28.0;
            isSpecial = true;
        } else if (weaponId === 'silver_bullets' || weaponId === 'silver_webley') {
            projColor = 0xf0f8ff;
            projRadius = 0.09;
            speed = 110.0;
            isSpecial = true;
        } else if (weaponId === 'flare_gun') {
            projColor = 0xff4411;
            projRadius = 0.22;
            speed = 35.0;
            isSpecial = true;
        } else if (weapon.spread) {
            speed = 70.0;
            projRadius = 0.05;
        }

        // Visible projectile mesh
        const geo = new THREE.SphereGeometry(projRadius, 8, 8);
        const mat = new THREE.MeshBasicMaterial({ color: projColor });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(startPos).addScaledVector(dir, 1.0);
        this.scene.add(mesh);

        // Optional attached light for holy water / flare
        let light = null;
        if (weaponId === 'flare_gun') {
            light = new THREE.PointLight(0xff5500, 2.5, 30);
            light.position.copy(mesh.position);
            this.scene.add(light);
        } else if (weaponId === 'holy_water') {
            light = new THREE.PointLight(0x44ccff, 1.5, 12);
            light.position.copy(mesh.position);
            this.scene.add(light);
        }

        const projObj = {
            mesh: mesh,
            light: light,
            velocity: dir.clone().multiplyScalar(speed),
            origin: startPos.clone(),
            prevPos: mesh.position.clone(),
            range: weapon.range,
            damage: weapon.damage,
            weaponId: weaponId,
            speed: speed,
            isSpecial: isSpecial,
            life: 0,
            maxLife: (weapon.range / speed) + 0.2
        };

        window.Game.projectiles.push(projObj);
    }

    createMuzzleFlash(pos) {
        if (!this.scene) return;
        const flashLight = new THREE.PointLight(0xffcc66, 3.0, 10);
        flashLight.position.copy(pos);
        this.scene.add(flashLight);

        setTimeout(() => {
            if (flashLight.parent) flashLight.parent.remove(flashLight);
        }, 50);
    }

    playWeaponAudio(wId) {
        switch (wId) {
            case 'pistol':
                this.playSynth('sawtooth', 700, 80, 0.22, 0.35);
                break;
            case 'shotgun':
                this.playSynth('square', 380, 50, 0.35, 0.45);
                break;
            case 'rifle':
                this.playSynth('sawtooth', 950, 90, 0.28, 0.4);
                break;
            case 'holy_water':
                this.playSynth('sine', 480, 260, 0.25, 0.25);
                break;
            case 'silver_bullets':
                this.playSynth('triangle', 1100, 150, 0.2, 0.35);
                break;
            case 'flare_gun':
                this.playSynth('sawtooth', 350, 180, 0.45, 0.3);
                break;
            default:
                this.playSynth('sawtooth', 500, 100, 0.2, 0.3);
                break;
        }
    }

    // ================================================================
    // RELOAD SYSTEM
    // ================================================================
    reload() {
        const stats = window.Game.player.stats;
        const wId = stats.currentWeapon;
        const weapon = window.CONFIG.WEAPONS[wId];

        if (!weapon || weapon.type === 'melee' || this.isReloading) return;

        const maxClip = weapon.clipSize || 6;
        const currentClip = stats.clip ? stats.clip[wId] : 0;
        const reserve = stats.ammo ? (stats.ammo[wId] || 0) : 0;

        if (currentClip >= maxClip) {
            this.showNotification('Magazine already full.', 'muted');
            return;
        }

        if (reserve <= 0) {
            this.showNotification('No reserve cartridges remaining!', 'danger');
            this.playSynth('square', 300, 150, 0.1, 0.2);
            return;
        }

        this.isReloading = true;
        this.reloadTimer = this.reloadDuration; // 2.0s animation

        // Sound of cartridges & cylinder click
        this.playSynth('triangle', 420, 320, 0.3, 0.25);

        const aDisp = document.getElementById('ammoDisplay');
        if (aDisp) aDisp.textContent = 'RELOAD…';

        this.showNotification('Reloading ammunition…', 'normal');
    }

    updateReload(delta) {
        if (!this.isReloading) return;

        this.reloadTimer -= delta;
        if (this.reloadTimer <= 0) {
            this.isReloading = false;
            const stats = window.Game.player.stats;
            const wId = stats.currentWeapon;
            const weapon = window.CONFIG.WEAPONS[wId];

            if (weapon && weapon.type !== 'melee') {
                const maxClip = weapon.clipSize || 6;
                const currentClip = stats.clip[wId] || 0;
                const needed = maxClip - currentClip;
                const available = stats.ammo[wId] || 0;
                const transfer = Math.min(needed, available);

                stats.clip[wId] = currentClip + transfer;
                stats.ammo[wId] = available - transfer;

                this.playSynth('square', 600, 480, 0.12, 0.3); // lock-in click
                this.updateHUDWeapon();
                this.showNotification('Weapon primed and loaded.', 'success');
            }
        }
    }

    // ================================================================
    // PROJECTILES & COLLISION UPDATE
    // ================================================================
    updateProjectiles(delta) {
        const projs = window.Game.projectiles;
        if (!projs || projs.length === 0) return;

        for (let i = projs.length - 1; i >= 0; i--) {
            const p = projs[i];
            p.life += delta;

            p.prevPos.copy(p.mesh.position);
            p.mesh.position.addScaledVector(p.velocity, delta);
            if (p.light) {
                p.light.position.copy(p.mesh.position);
            }

            // Ray between prevPos and current pos for solid continuous collision
            const moveVec = p.mesh.position.clone().sub(p.prevPos);
            const moveDist = moveVec.length();
            let hit = false;

            if (moveDist > 0.001) {
                const dir = moveVec.clone().normalize();
                this.raycaster.set(p.prevPos, dir);

                // 1. Check NPC collisions
                if (window.Game.npcs) {
                    for (let n = 0; n < window.Game.npcs.length; n++) {
                        const npc = window.Game.npcs[n];
                        if (!npc || !npc.mesh || npc.isDead) continue;
                        const distToNPC = p.mesh.position.distanceTo(npc.mesh.position);
                        if (distToNPC < 1.3) {
                            this.attackNPC(npc, p.damage, p.weaponId);
                            this.createBloodParticles(p.mesh.position);
                            this.playSynth('sawtooth', 240, 110, 0.15, 0.3);
                            hit = true;
                            break;
                        }
                    }
                }

                // 2. Check Ghost collisions
                if (!hit && window.Game.ghosts) {
                    for (let g = 0; g < window.Game.ghosts.length; g++) {
                        const ghost = window.Game.ghosts[g];
                        if (!ghost || !ghost.mesh) continue;
                        const distToGhost = p.mesh.position.distanceTo(ghost.mesh.position);
                        if (distToGhost < 1.8) {
                            this.specialAttackGhost(ghost, p.weaponId, p.damage);
                            hit = true;
                            break;
                        }
                    }
                }

                // 3. Check Vehicle collisions
                if (!hit && window.Game.vehicles) {
                    for (let v = 0; v < window.Game.vehicles.length; v++) {
                        const veh = window.Game.vehicles[v];
                        if (!veh || !veh.mesh || veh === window.Game.player.stats.currentVehicle) continue;
                        const distToVeh = p.mesh.position.distanceTo(veh.mesh.position);
                        if (distToVeh < 2.5) {
                            this.createSparkParticles(p.mesh.position);
                            this.playSynth('square', 450, 120, 0.15, 0.35);
                            if (veh.health !== undefined) veh.health -= p.damage;
                            hit = true;
                            break;
                        }
                    }
                }

                // 4. Check Buildings / Ground collision
                if (!hit && p.mesh.position.y <= 0.1) {
                    hit = true;
                    if (p.weaponId === 'flare_gun') {
                        this.spawnGroundFlare(p.mesh.position.clone());
                    } else {
                        this.createSparkParticles(p.mesh.position);
                    }
                }
            }

            // Exceeded lifetime or range
            if (hit || p.life >= p.maxLife) {
                if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
                if (p.light && p.light.parent) p.light.parent.remove(p.light);
                p.mesh.geometry.dispose();
                p.mesh.material.dispose();
                projs.splice(i, 1);
            }
        }
    }

    spawnGroundFlare(pos) {
        if (!this.scene) return;
        const flareLight = new THREE.PointLight(0xff4400, 3.5, 45);
        flareLight.position.set(pos.x, 0.4, pos.z);
        this.scene.add(flareLight);

        const flareObj = {
            light: flareLight,
            pos: pos,
            duration: 10.0,
            life: 0
        };
        this.activeFlares.push(flareObj);

        // Scare nearby monsters for 10 seconds!
        this.scareMonstersInRadius(pos, 35.0, 10.0);
        this.showNotification('Flare ignited! Monsters terrified by the holy blaze.', 'success');
    }

    scareMonstersInRadius(pos, radius, duration) {
        if (!window.Game.ghosts) return;
        for (let i = 0; i < window.Game.ghosts.length; i++) {
            const g = window.Game.ghosts[i];
            if (!g || !g.mesh) continue;
            if (g.mesh.position.distanceTo(pos) < radius) {
                g.isScared = true;
                g.scareTimer = duration;
            }
        }
    }

    // ================================================================
    // NPC COMBAT & LOOT
    // ================================================================
    attackNPC(npc, damage, source = 'Weapon') {
        if (!npc || npc.isDead) return;

        npc.health = (npc.health !== undefined ? npc.health : 60) - damage;

        // NPC screams / flinches
        if (npc.mesh) {
            npc.mesh.position.y += 0.2;
            setTimeout(() => { if (npc.mesh) npc.mesh.position.y -= 0.2; }, 100);
        }

        // Increase wanted level if attacking citizens
        if (!npc.isHostile) {
            this.increaseWanted(1);
        }

        if (npc.health <= 0) {
            this.onNPCDeath(npc);
        }
    }

    onNPCDeath(npc) {
        npc.isDead = true;

        // Fall down animation
        if (npc.mesh) {
            npc.mesh.rotation.z = Math.PI / 2;
            npc.mesh.position.y = 0.25;
        }

        // Audio death scream
        this.playSynth('sawtooth', 340, 70, 0.45, 0.35);

        // Update stats
        window.Game.player.stats.kills = (window.Game.player.stats.kills || 0) + 1;
        if (window.Game.missionManager) {
            window.Game.missionManager.onKilledEnemy();
        }
        this.increaseWanted(1);

        // Drop Victorian loot (Money Pouch + Ammunition)
        this.spawnLoot(npc.mesh ? npc.mesh.position.clone() : window.Game.player.mesh.position.clone());

        // Corpse cleanup after 30 seconds
        this.corpses.push({
            mesh: npc.mesh,
            time: 0,
            maxTime: 30.0
        });

        this.showNotification(`Target eliminated. Constable inquiry heightened.`, 'danger');
    }

    spawnLoot(pos) {
        if (!this.scene) return;

        // 1. Money pouch (+£15 to £50)
        const moneyGeo = new THREE.DodecahedronGeometry(0.2);
        const moneyMat = new THREE.MeshStandardMaterial({ color: 0xc9a84c, metalness: 0.8, roughness: 0.3 });
        const moneyMesh = new THREE.Mesh(moneyGeo, moneyMat);
        moneyMesh.position.set(pos.x + 0.4, 0.3, pos.z);
        this.scene.add(moneyMesh);

        // 2. Ammo box (+6 to 12 bullets)
        const ammoGeo = new THREE.BoxGeometry(0.3, 0.2, 0.25);
        const ammoMat = new THREE.MeshStandardMaterial({ color: 0x4a6a4a, metalness: 0.3, roughness: 0.7 });
        const ammoMesh = new THREE.Mesh(ammoGeo, ammoMat);
        ammoMesh.position.set(pos.x - 0.4, 0.25, pos.z);
        this.scene.add(ammoMesh);

        // Proximity pickup listener
        const lootDrop = {
            moneyMesh,
            ammoMesh,
            moneyValue: Math.floor(15 + Math.random() * 35),
            ammoValue: Math.floor(6 + Math.random() * 8),
            pos: pos.clone(),
            pickedUp: false
        };

        const checkPickup = () => {
            if (lootDrop.pickedUp) return;
            const pPos = window.Game.player.mesh.position;
            if (pPos.distanceTo(lootDrop.pos) < 2.0) {
                lootDrop.pickedUp = true;
                window.Game.player.stats.money += lootDrop.moneyValue;

                // Add ammo to current ranged weapon or pistol
                const wId = window.Game.player.stats.currentWeapon || 'pistol';
                if (window.Game.player.stats.ammo) {
                    window.Game.player.stats.ammo[wId] = (window.Game.player.stats.ammo[wId] || 0) + lootDrop.ammoValue;
                }

                // Pickup sound
                this.playSynth('sine', 523, 784, 0.2, 0.25);
                this.showNotification(`Acquired: £${lootDrop.moneyValue} and +${lootDrop.ammoValue} cartridges.`, 'success');

                if (moneyMesh.parent) moneyMesh.parent.remove(moneyMesh);
                if (ammoMesh.parent) ammoMesh.parent.remove(ammoMesh);
            } else {
                setTimeout(checkPickup, 300);
            }
        };
        setTimeout(checkPickup, 400);
    }

    // ================================================================
    // GHOST & MONSTER COMBAT
    // ================================================================
    specialAttackGhost(ghost, weaponId, baseDamage) {
        if (!ghost) return;

        // Ineffective weapons check: fists, knife, standard pistol/rifle do 0 damage to spectral entities!
        const isEffective = (
            weaponId === 'holy_water' ||
            weaponId === 'silver_bullets' ||
            weaponId === 'silver_webley' ||
            weaponId === 'flare_gun'
        );

        if (!isEffective) {
            // Spectral shimmer / immune effect
            this.createSpectralRipple(ghost.mesh ? ghost.mesh.position : window.Game.player.mesh.position);
            this.playSynth('sine', 150, 400, 0.3, 0.3); // mock spectral hum
            this.showNotification('Mundane steel and lead pass harmlessly through the phantom! Use Holy Water or Silver!', 'danger');
            return;
        }

        // Apply effective damage
        let dmg = baseDamage;
        if (weaponId === 'holy_water') {
            dmg = 200;
            this.createHolyExplosion(ghost.mesh.position);
            this.playSynth('sawtooth', 800, 150, 0.5, 0.4);
        } else if (weaponId === 'silver_bullets') {
            dmg = 300;
            this.createSparkParticles(ghost.mesh.position, 0xf0f8ff);
            this.playSynth('triangle', 1200, 200, 0.35, 0.4);
        } else if (weaponId === 'silver_webley') {
            this.createSparkParticles(ghost.mesh.position, 0xf0f8ff);
            this.playSynth('triangle', 1050, 260, 0.3, 0.35);
        } else if (weaponId === 'flare_gun') {
            dmg = 40;
            ghost.isScared = true;
            ghost.scareTimer = 10.0;
            this.showNotification('Phantom scorched and fleeing the flare!', 'success');
        }

        ghost.health = (ghost.health !== undefined ? ghost.health : 150) - dmg;

        if (ghost.health <= 0) {
            this.onGhostDeath(ghost);
        }
    }

    onGhostDeath(ghost) {
        // Ethereal soul release burst
        this.createHolyExplosion(ghost.mesh ? ghost.mesh.position : window.Game.player.mesh.position);
        this.playSynth('sine', 600, 100, 0.8, 0.35);

        // Restore player sanity (+20) & reward
        window.Game.player.stats.sanity = Math.min(window.Game.player.stats.maxSanity, window.Game.player.stats.sanity + 20);
        window.Game.player.stats.money += 75;

        // Remove ghost
        if (ghost.mesh && ghost.mesh.parent) {
            ghost.mesh.parent.remove(ghost.mesh);
        }
        const idx = window.Game.ghosts.indexOf(ghost);
        if (idx !== -1) window.Game.ghosts.splice(idx, 1);

        this.showNotification('Spectre banished! Sanity restored (+20) and £75 bounty collected.', 'success');
    }

    updateGhostAttacks(delta) {
        if (!window.Game.ghosts || window.Game.ghosts.length === 0) return;
        const player = window.Game.player;
        if (!player || !player.mesh || player.stats.health <= 0) return;

        const pPos = player.mesh.position;

        for (let i = 0; i < window.Game.ghosts.length; i++) {
            const ghost = window.Game.ghosts[i];
            if (!ghost || !ghost.mesh) continue;

            // Handle scared timer from flare gun
            if (ghost.isScared) {
                ghost.scareTimer -= delta;
                if (ghost.scareTimer <= 0) {
                    ghost.isScared = false;
                } else {
                    // Flee from player
                    const fleeDir = ghost.mesh.position.clone().sub(pPos).normalize();
                    ghost.mesh.position.addScaledVector(fleeDir, 8.0 * delta);
                    continue;
                }
            }

            // Ghost attack range
            const d = ghost.mesh.position.distanceTo(pPos);
            if (d < 2.5) {
                ghost.attackCooldown = (ghost.attackCooldown || 0) - delta;
                if (ghost.attackCooldown <= 0) {
                    ghost.attackCooldown = 1.6;

                    // Ghost deals damage AND drains sanity!
                    if (window.Game.playerManager) {
                        window.Game.playerManager.takeDamage(18, 'Ghost Spectre');
                    }
                    player.stats.sanity = Math.max(0, player.stats.sanity - 15);

                    // Eerie screech
                    this.playSynth('sawtooth', 650, 90, 0.45, 0.4);
                    this.showNotification('The spectre clawed into your mind and flesh!', 'danger');
                }
            }
        }
    }

    // ================================================================
    // VEHICLE COMBAT
    // ================================================================
    updateVehicleCombat(delta) {
        const stats = window.Game.player.stats;
        if (!stats.isInVehicle || !stats.currentVehicle) return;

        const vehicle = stats.currentVehicle;
        if (!vehicle.mesh) return;

        const speed = Math.abs(vehicle.speed || 0);

        // Ramming NPCs
        if (speed > 8.0 && window.Game.npcs) {
            for (let i = 0; i < window.Game.npcs.length; i++) {
                const npc = window.Game.npcs[i];
                if (!npc || !npc.mesh || npc.isDead) continue;
                if (vehicle.mesh.position.distanceTo(npc.mesh.position) < 3.2) {
                    const ramDamage = Math.floor(speed * 3.5);
                    this.attackNPC(npc, ramDamage, 'Vehicle Collision');
                    this.createBloodParticles(npc.mesh.position);
                    this.playSynth('square', 180, 50, 0.3, 0.4);
                }
            }
        }

        // Ramming other vehicles
        if (speed > 10.0 && window.Game.vehicles) {
            for (let v = 0; v < window.Game.vehicles.length; v++) {
                const other = window.Game.vehicles[v];
                if (!other || other === vehicle || !other.mesh) continue;
                if (vehicle.mesh.position.distanceTo(other.mesh.position) < 4.5) {
                    this.createSparkParticles(vehicle.mesh.position);
                    this.playSynth('sawtooth', 120, 40, 0.4, 0.45);
                    if (vehicle.health) vehicle.health -= 10;
                    if (other.health) other.health -= 15;
                    this.showNotification('Vehicle collision impact!', 'danger');
                }
            }
        }
    }

    shootFromVehicle(weapon) {
        const vehicle = window.Game.player.stats.currentVehicle;
        if (!vehicle || !vehicle.mesh) return;

        // Fire straight ahead from vehicle front
        const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), vehicle.mesh.rotation.y || 0);
        const startPos = vehicle.mesh.position.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(forward, 2.5);

        this.createProjectile(startPos, forward, weapon, window.Game.player.stats.currentWeapon);
        this.playWeaponAudio(window.Game.player.stats.currentWeapon);
        this.showNotification('Fired sidearm from moving carriage!', 'normal');
    }

    // ================================================================
    // POLICE RESPONSE & WANTED SYSTEM
    // ================================================================
    increaseWanted(levels) {
        const stats = window.Game.player.stats;
        stats.wantedLevel = Math.min(5, (stats.wantedLevel || 0) + levels);

        // Whistle sound
        this.playSynth('triangle', 900, 1400, 0.35, 0.35);

        // Sync stars
        if (window.Game.playerManager) {
            window.Game.playerManager.syncHUD();
        }

        this.showNotification(`★ CONSTABULARY ALERT: Wanted Level ${stats.wantedLevel}!`, 'danger');
    }

    updatePoliceResponse(delta) {
        const wanted = window.Game.player.stats.wantedLevel || 0;
        const pPos = window.Game.player.mesh ? window.Game.player.mesh.position : null;
        if (!pPos) return;

        // Wanted 5: Scotland Yard Airship / Tower Searchlight
        if (wanted === 5 && this.spotlight && this.spotlightTarget) {
            this.heliAngle += delta * 1.5;
            this.spotlight.intensity = 5.0;

            // Searchlight tracks player smoothly from above
            const airshipX = pPos.x + Math.sin(this.heliAngle) * 35;
            const airshipZ = pPos.z + Math.cos(this.heliAngle) * 35;
            this.spotlight.position.set(airshipX, 75, airshipZ);
            this.spotlightTarget.position.lerp(pPos, Math.min(1.0, delta * 5));

            // Airship engine hum sound
            if (Math.random() < 0.05) {
                this.playSynth('sawtooth', 65, 55, 0.3, 0.15);
            }
        } else if (this.spotlight) {
            this.spotlight.intensity = 0;
        }

        if (wanted <= 0 || !window.Game.npcs) return;

        // Police NPC behaviors based on Wanted Level
        for (let i = 0; i < window.Game.npcs.length; i++) {
            const npc = window.Game.npcs[i];
            if (!npc || !npc.isPolice || npc.isDead || !npc.mesh) continue;

            const dist = npc.mesh.position.distanceTo(pPos);

            // Level 1-2: Approach and warn
            if (wanted <= 2) {
                if (dist < 35 && dist > 2.0) {
                    const dir = pPos.clone().sub(npc.mesh.position).normalize();
                    npc.mesh.position.addScaledVector(dir, 3.8 * delta);
                    npc.mesh.rotation.y = Math.atan2(dir.x, dir.z);
                } else if (dist <= 2.0 && !window.Game.player.stats.isInVehicle) {
                    // Close arrest
                    if (window.Game.playerManager) {
                        window.Game.playerManager.arrest();
                    }
                    break;
                }
            }
            // Level 3-5: Aggressive pursuit and shooting
            else {
                if (dist < 55 && dist > 1.8) {
                    const dir = pPos.clone().sub(npc.mesh.position).normalize();
                    npc.mesh.position.addScaledVector(dir, 6.5 * delta);
                    npc.mesh.rotation.y = Math.atan2(dir.x, dir.z);

                    // Shoot at player when within 25 units
                    npc.shootCooldown = (npc.shootCooldown || 0) - delta;
                    if (dist < 25 && npc.shootCooldown <= 0) {
                        npc.shootCooldown = 2.0;
                        this.policeShootAtPlayer(npc.mesh.position);
                    }
                } else if (dist <= 1.8) {
                    if (window.Game.playerManager) {
                        window.Game.playerManager.arrest();
                    }
                    break;
                }
            }
        }
    }

    policeShootAtPlayer(policePos) {
        const pPos = window.Game.player.mesh.position;
        const dir = pPos.clone().sub(policePos).normalize();

        // Muzzle flash & gunshot sound
        this.createMuzzleFlash(policePos.clone().addScaledVector(dir, 1.0));
        this.playSynth('sawtooth', 600, 90, 0.2, 0.3);

        // 50% hit chance if player in open
        if (Math.random() < 0.55 && window.Game.playerManager) {
            window.Game.playerManager.takeDamage(12, 'Metropolitan Constabulary');
        }
    }

    // ================================================================
    // VISUAL PARTICLES & EFFECTS
    // ================================================================
    createBloodParticles(pos) {
        if (!this.scene) return;
        const count = 8;
        for (let i = 0; i < count; i++) {
            const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
            const mat = new THREE.MeshBasicMaterial({ color: 0x8b1a1a });
            const p = new THREE.Mesh(geo, mat);
            p.position.copy(pos);
            this.scene.add(p);

            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 4,
                Math.random() * 3 + 1,
                (Math.random() - 0.5) * 4
            );
            this.particles.push({ mesh: p, velocity: vel, life: 0, maxLife: 0.5 });
        }
    }

    createSparkParticles(pos, color = 0xffcc44) {
        if (!this.scene) return;
        const count = 6;
        for (let i = 0; i < count; i++) {
            const geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
            const mat = new THREE.MeshBasicMaterial({ color: color });
            const p = new THREE.Mesh(geo, mat);
            p.position.copy(pos);
            this.scene.add(p);

            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 6,
                Math.random() * 4 + 1,
                (Math.random() - 0.5) * 6
            );
            this.particles.push({ mesh: p, velocity: vel, life: 0, maxLife: 0.35 });
        }
    }

    createHolyExplosion(pos) {
        if (!this.scene) return;
        const count = 16;
        for (let i = 0; i < count; i++) {
            const geo = new THREE.SphereGeometry(0.12, 6, 6);
            const mat = new THREE.MeshBasicMaterial({ color: 0x44eeff, transparent: true, opacity: 0.9 });
            const p = new THREE.Mesh(geo, mat);
            p.position.copy(pos);
            this.scene.add(p);

            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 7,
                (Math.random() - 0.5) * 7 + 2,
                (Math.random() - 0.5) * 7
            );
            this.particles.push({ mesh: p, velocity: vel, life: 0, maxLife: 0.7 });
        }
    }

    createSpectralRipple(pos) {
        if (!this.scene) return;
        const rippleGeo = new THREE.RingGeometry(0.2, 1.2, 16);
        const rippleMat = new THREE.MeshBasicMaterial({ color: 0xcc66ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
        const ripple = new THREE.Mesh(rippleGeo, rippleMat);
        ripple.position.copy(pos);
        ripple.rotation.x = Math.PI / 2;
        this.scene.add(ripple);

        let t = 0;
        const anim = () => {
            t += 0.05;
            ripple.scale.multiplyScalar(1.08);
            ripple.material.opacity = Math.max(0, 0.8 - t);
            if (t < 0.8) {
                requestAnimationFrame(anim);
            } else {
                if (ripple.parent) ripple.parent.remove(ripple);
                ripple.geometry.dispose();
                ripple.material.dispose();
            }
        };
        requestAnimationFrame(anim);
    }

    updateParticles(delta) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life += delta;
            p.velocity.y -= 9.8 * delta; // gravity
            p.mesh.position.addScaledVector(p.velocity, delta);

            if (p.life >= p.maxLife) {
                if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
                p.mesh.geometry.dispose();
                p.mesh.material.dispose();
                this.particles.splice(i, 1);
            }
        }

        // Active ground flares
        for (let f = this.activeFlares.length - 1; f >= 0; f--) {
            const fl = this.activeFlares[f];
            fl.life += delta;
            if (fl.life >= fl.duration) {
                if (fl.light.parent) fl.light.parent.remove(fl.light);
                this.activeFlares.splice(f, 1);
            }
        }

        // Fading corpses
        for (let c = this.corpses.length - 1; c >= 0; c--) {
            const corpse = this.corpses[c];
            corpse.time += delta;
            if (corpse.time >= corpse.maxTime) {
                if (corpse.mesh && corpse.mesh.parent) {
                    corpse.mesh.parent.remove(corpse.mesh);
                }
                this.corpses.splice(c, 1);
            }
        }
    }

    // ================================================================
    // MAIN LOOP UPDATE
    // ================================================================
    update(delta) {
        if (!delta || isNaN(delta)) delta = 0.016;
        if (delta > 0.1) delta = 0.1;

        this.updateReload(delta);
        this.updateProjectiles(delta);
        this.updateParticles(delta);
        this.updateGhostAttacks(delta);
        this.updatePoliceResponse(delta);
        this.updateVehicleCombat(delta);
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
window.CombatManager = CombatManager;
