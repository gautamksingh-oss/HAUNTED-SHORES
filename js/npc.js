/* ===================================================================
   HAUNTED SHORES — Victorian London 1901 Open World Horror Game
   File: js/npc.js
   Module: NPCManager & Crowd AI Systems
   =================================================================== */

(function () {
    'use strict';

    const CONFIG = window.CONFIG || {
        MAP_SIZE: 2000,
        CITY_CENTER: { x: 0, z: 600 },
        JUNGLE_CENTER: { x: 0, z: -200 },
        MANSION_POS: { x: 0, z: -400 },
        BEACH_NORTH_Z: -800,
        AIRPORT_POS: { x: -700, z: -600 },
        RAILWAY_STATION_POS: { x: 300, z: 265 }
    };

    // Victorian Coat & Outfit Color Palette
    const CoatColors = [
        0x3a2010, // Dark Victorian Brown
        0x1f1d1b, // Charcoal Black
        0x2c2621, // Deep Umber
        0x202b23, // Tweed Dark Forest
        0x1a2130, // Navy Slate
        0x452a1d, // Russet Wool
        0x331c1a  // Burgundy Tweed
    ];

    // Shared Materials for Low-Poly Victorian NPCs
    const NPCMaterials = {
        skinLight: new THREE.MeshLambertMaterial({ color: 0xf5d3b3 }),
        skinTanned: new THREE.MeshLambertMaterial({ color: 0xe6bf98 }),
        skinPale: new THREE.MeshLambertMaterial({ color: 0xf8e0ce }),
        policeUniform: new THREE.MeshLambertMaterial({ color: 0x141838 }), // Deep Metropolitan Navy
        policeBadge: new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.3, metalness: 0.9 }),
        trousersDark: new THREE.MeshLambertMaterial({ color: 0x1c1a18 }),
        trousersGrey: new THREE.MeshLambertMaterial({ color: 0x2b2b2b }),
        shoesBlack: new THREE.MeshLambertMaterial({ color: 0x0f0e0e }),
        brassCane: new THREE.MeshStandardMaterial({ color: 0xc9a84c, roughness: 0.4, metalness: 0.8 }),
        woodCane: new THREE.MeshLambertMaterial({ color: 0x3d2314 }),
        truncheonWood: new THREE.MeshLambertMaterial({ color: 0x24170e }),
        gangCoat: new THREE.MeshLambertMaterial({ color: 0x222222 }),
        shopApron: new THREE.MeshLambertMaterial({ color: 0xede8dc }),
        urchinPants: new THREE.MeshLambertMaterial({ color: 0x4a3d2e })
    };

    const NPCModelVariants = {
        civilian: ['Casual.glb', 'Farmer.glb', 'Suit.glb'],
        police: ['Suit.glb'],
        gang: ['Punk.glb'],
        shopkeeper: ['Worker.glb'],
        urchin: ['Farmer.glb']
    };
    const npcModelCache = new Map();
    const npcModelLoader = typeof THREE.GLTFLoader === 'function' ? new THREE.GLTFLoader() : null;

    function applyNPCModel(npc, gltf) {
        if (!npc.mesh || !THREE.SkeletonUtils || typeof THREE.SkeletonUtils.clone !== 'function') {
            console.error('[NPCManager] SkeletonUtils unavailable; keeping the procedural NPC model.');
            return;
        }

        const model = THREE.SkeletonUtils.clone(gltf.scene);
        if (!window.CharacterRig || !window.CharacterRig.fitModelToHeight) {
            console.error('[NPCManager] Character rig helper unavailable; keeping the procedural NPC model.');
            return;
        }
        if (!window.CharacterRig.fitModelToHeight(model, 1.85)) {
            console.error('[NPCManager] NPC model has invalid dimensions; keeping the procedural NPC model.');
            return;
        }

        const root = npc.mesh;
        root.children.slice().forEach((child) => {
            child.traverse((object) => {
                if (object.isMesh && object.geometry) object.geometry.dispose();
            });
            root.remove(child);
        });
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
        root.add(model);
        root.traverse(object => {
            if (object.isMesh) {
                object.castShadow = false;
                object.receiveShadow = false;
            }
        });

        root.updateMatrixWorld(true);
        const characterRig = window.CharacterRig.create(root, model, Math.random() * Math.PI * 2);
        if (!characterRig) {
            console.error('[NPCManager] NPC model is missing the expected arm or leg bones.');
        }
        root.userData = { characterRig: characterRig, walkCycle: 0 };
    }

    function requestNPCModel(npc) {
        if (!npcModelLoader) {
            console.error('[NPCManager] GLTFLoader unavailable; keeping the procedural NPC model.');
            return;
        }
        if (!THREE.SkeletonUtils || typeof THREE.SkeletonUtils.clone !== 'function') {
            console.error('[NPCManager] SkeletonUtils unavailable; keeping the procedural NPC model.');
            return;
        }

        const variants = NPCModelVariants[npc.type];
        if (!variants || variants.length === 0) return;
        const modelName = variants[Math.floor(Math.random() * variants.length)];
        let entry = npcModelCache.get(modelName);

        if (!entry) {
            entry = { gltf: null, pending: [], failed: false };
            npcModelCache.set(modelName, entry);
            npcModelLoader.load(
                'assets/models/characters/modular_men/' + modelName,
                (gltf) => {
                    entry.gltf = gltf;
                    entry.pending.splice(0).forEach((pendingNPC) => applyNPCModel(pendingNPC, gltf));
                },
                undefined,
                (error) => {
                    entry.failed = true;
                    entry.pending.length = 0;
                    console.error('[NPCManager] Could not load NPC model "' + modelName + '"; using procedural NPCs.', error);
                }
            );
        }

        if (entry.gltf) {
            applyNPCModel(npc, entry.gltf);
        } else if (!entry.failed) {
            entry.pending.push(npc);
        }
    }

    /* ===================================================================
       NPC 3D MESH BUILDERS (Victorian Low-Poly Style)
       =================================================================== */

    function createNPCMesh(type, scale, coatColorHex) {
        scale = scale || 1.0;
        const root = new THREE.Group();
        root.scale.set(scale, scale, scale);

        const coatMat = coatColorHex ? new THREE.MeshLambertMaterial({ color: coatColorHex }) : NPCMaterials.policeUniform;
        const skinMat = NPCMaterials.skinLight;

        // Torso / Coat Group
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.32), coatMat);
        torso.position.set(0, 1.25, 0);
        torso.castShadow = true;
        root.add(torso);

        // Head Box
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), skinMat);
        head.position.set(0, 1.8, 0);
        head.castShadow = true;
        root.add(head);

        // Legs (pivoting at hips)
        const legGeo = new THREE.BoxGeometry(0.18, 0.75, 0.18);
        legGeo.translate(0, -0.375, 0);

        const leftLeg = new THREE.Mesh(legGeo, NPCMaterials.trousersDark);
        leftLeg.position.set(0.14, 0.85, 0);
        leftLeg.castShadow = true;
        root.add(leftLeg);

        const rightLeg = new THREE.Mesh(legGeo, NPCMaterials.trousersDark);
        rightLeg.position.set(-0.14, 0.85, 0);
        rightLeg.castShadow = true;
        root.add(rightLeg);

        // Arms (pivoting at shoulders)
        const armGeo = new THREE.BoxGeometry(0.14, 0.65, 0.14);
        armGeo.translate(0, -0.32, 0);

        const leftArm = new THREE.Mesh(armGeo, coatMat);
        leftArm.position.set(0.36, 1.55, 0);
        leftArm.castShadow = true;
        root.add(leftArm);

        const rightArm = new THREE.Mesh(armGeo, coatMat);
        rightArm.position.set(-0.36, 1.55, 0);
        rightArm.castShadow = true;
        root.add(rightArm);

        let prop = null;

        // Type-specific outfit details and hand props
        if (type === 'civilian') {
            // Walking Cane in hand
            const caneGroup = new THREE.Group();
            const caneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6), NPCMaterials.woodCane);
            caneShaft.position.set(0, -0.4, 0);
            const caneKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), NPCMaterials.brassCane);
            caneGroup.add(caneShaft);
            caneGroup.add(caneKnob);
            caneGroup.position.set(0, -0.55, 0.1);
            rightArm.add(caneGroup);
            prop = caneGroup;
        } else if (type === 'police') {
            // Police Truncheon (wooden nightstick)
            const truncheon = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.55, 8), NPCMaterials.truncheonWood);
            truncheon.rotation.x = Math.PI / 3;
            truncheon.position.set(0, -0.4, 0.2);
            rightArm.add(truncheon);
            prop = truncheon;
        } else if (type === 'gang') {
            // Shiv / cosh prop
            const cosh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.35, 0.04), NPCMaterials.truncheonWood);
            cosh.position.set(0, -0.35, 0.1);
            rightArm.add(cosh);
            prop = cosh;
        } else if (type === 'shopkeeper') {
            // White Apron draped over torso
            const apron = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.8, 0.34), NPCMaterials.shopApron);
            apron.position.set(0, 1.2, 0.01);
            root.add(apron);
        }

        root.userData = {
            leftLeg: leftLeg,
            rightLeg: rightLeg,
            leftArm: leftArm,
            rightArm: rightArm,
            prop: prop,
            walkCycle: Math.random() * Math.PI * 2
        };

        return root;
    }

    /* ===================================================================
       NPC CLASS (Single NPC Instance & AI State Machine)
       =================================================================== */

    class NPC {
        constructor(id, type, x, z, options = {}) {
            this.id = id;
            this.type = type;
            this.options = options;

            // Dimensions and scaling
            this.scale = type === 'urchin' ? 0.72 : 1.0;
            this.coatColor = CoatColors[Math.floor(Math.random() * CoatColors.length)];

            // Mesh & Skeleton
            this.mesh = createNPCMesh(type, this.scale, this.coatColor);
            this.mesh.position.set(x, 0, z);

            // State Machine: IDLE, WANDER, CHASE_PLAYER, FLEE, ATTACK, PATROL, DEAD
            this.state = options.initialState || (type === 'police' ? 'PATROL' : (type === 'shopkeeper' ? 'IDLE' : 'WANDER'));
            this.stateTimer = 0;
            this.aiTickInterval = 0.5 + Math.random() * 0.2; // Staggered 0.5s AI tick
            this.aiTickTimer = Math.random() * 0.5;

            // Stats
            this.maxHealth = this.getMaxHealthForType(type);
            this.health = this.maxHealth;
            this.baseSpeed = this.getBaseSpeedForType(type);
            this.currentSpeed = 0;
            this.isDead = false;
            this.isIndoors = false;

            // Navigation & Target
            this.position = this.mesh.position;
            this.targetPosition = new THREE.Vector3(x, 0, z);
            this.spawnPosition = new THREE.Vector3(x, 0, z);

            // Police Patrol loop waypoints
            this.patrolPoints = options.patrolPoints || this.generatePatrolPoints(x, z);
            this.patrolIndex = 0;

            // Combat & Detection
            this.detectionRadius = type === 'police' ? 35 : (type === 'gang' ? 16 : 10);
            this.attackRange = 1.8;
            this.attackCooldown = 0;
            this.dialogueCooldown = Math.random() * 5;
            this.pickpocketCooldown = 0;

            // Physics Body (CANNON)
            this.physicsBody = this.createPhysicsBody(x, z);

            // Speech Bubble reference
            this.speechBubbleEl = null;
            this.speechBubbleExpiry = 0;

            if (window.Game && window.Game.scene) {
                window.Game.scene.add(this.mesh);
            }
            requestNPCModel(this);
        }

        getMaxHealthForType(type) {
            switch (type) {
                case 'police': return 130;
                case 'gang': return 90;
                case 'shopkeeper': return 100;
                case 'urchin': return 35;
                case 'civilian':
                default:
                    return 50;
            }
        }

        getBaseSpeedForType(type) {
            switch (type) {
                case 'police': return 6.5;
                case 'gang': return 6.0;
                case 'urchin': return 7.0;
                case 'shopkeeper': return 0.0;
                case 'civilian':
                default:
                    return 4.5;
            }
        }

        generatePatrolPoints(x, z) {
            const size = 35 + Math.random() * 20;
            return [
                new THREE.Vector3(x + size, 0, z),
                new THREE.Vector3(x + size, 0, z + size),
                new THREE.Vector3(x, 0, z + size),
                new THREE.Vector3(x, 0, z)
            ];
        }

        createPhysicsBody(x, z) {
            if (!window.CANNON || !window.Game || !window.Game.physicsWorld) {
                return null;
            }

            const CANNON = window.CANNON;
            const radius = 0.45 * this.scale;
            const height = 1.8 * this.scale;

            const shape = new CANNON.Cylinder(radius, radius, height, 8);
            const body = new CANNON.Body({ mass: 75 * this.scale });
            body.addShape(shape);
            body.position.set(x, 1.0 * this.scale, z);
            body.linearDamping = 0.4;
            body.angularDamping = 1.0;
            body.fixedRotation = true;
            body.updateMassProperties();

            window.Game.physicsWorld.addBody(body);
            return body;
        }

        say(text) {
            if (this.isDead || this.isIndoors) return;

            // Get or create dialogue layer in DOM
            let layer = document.getElementById('npcDialogueContainer');
            if (!layer) {
                layer = document.createElement('div');
                layer.id = 'npcDialogueContainer';
                layer.style.position = 'fixed';
                layer.style.inset = '0';
                layer.style.pointerEvents = 'none';
                layer.style.zIndex = '60';
                document.body.appendChild(layer);
            }

            // Remove existing bubble if present
            if (this.speechBubbleEl && this.speechBubbleEl.parentNode) {
                this.speechBubbleEl.parentNode.removeChild(this.speechBubbleEl);
            }

            const bubble = document.createElement('div');
            bubble.className = 'npc-speech-bubble';
            bubble.innerText = text;
            bubble.style.position = 'absolute';
            bubble.style.background = 'rgba(15, 12, 8, 0.94)';
            bubble.style.border = '1px solid rgba(201, 168, 76, 0.8)';
            bubble.style.color = '#ebdcb9';
            bubble.style.fontFamily = "'IM Fell English', serif";
            bubble.style.fontSize = '12px';
            bubble.style.fontStyle = 'italic';
            bubble.style.padding = '6px 12px';
            bubble.style.borderRadius = '3px';
            bubble.style.boxShadow = '0 4px 15px rgba(0,0,0,0.8), 0 0 10px rgba(201,168,76,0.2)';
            bubble.style.maxWidth = '220px';
            bubble.style.textAlign = 'center';
            bubble.style.transform = 'translate(-50%, -100%)';
            bubble.style.transition = 'opacity 0.3s ease';
            bubble.style.opacity = '1';

            layer.appendChild(bubble);
            this.speechBubbleEl = bubble;
            this.speechBubbleExpiry = performance.now() + 3500;
        }

        updateSpeechBubblePosition() {
            if (!this.speechBubbleEl) return;

            if (performance.now() > this.speechBubbleExpiry) {
                this.speechBubbleEl.style.opacity = '0';
                setTimeout(() => {
                    if (this.speechBubbleEl && this.speechBubbleEl.parentNode) {
                        this.speechBubbleEl.parentNode.removeChild(this.speechBubbleEl);
                    }
                    this.speechBubbleEl = null;
                }, 300);
                return;
            }

            if (!window.Game || !window.Game.camera) return;

            const cam = window.Game.camera;
            const headPos = this.mesh.position.clone().add(new THREE.Vector3(0, 2.2 * this.scale, 0));
            headPos.project(cam);

            // Check if behind camera
            if (headPos.z > 1.0) {
                this.speechBubbleEl.style.display = 'none';
                return;
            }

            this.speechBubbleEl.style.display = 'block';
            const screenX = (headPos.x * 0.5 + 0.5) * window.innerWidth;
            const screenY = (-(headPos.y * 0.5) + 0.5) * window.innerHeight;

            this.speechBubbleEl.style.left = `${screenX}px`;
            this.speechBubbleEl.style.top = `${screenY - 10}px`;
        }

        takeDamage(amount, attacker) {
            if (this.isDead) return;

            this.health = Math.max(0, this.health - amount);

            // Shudder mesh slightly
            this.mesh.position.y += 0.2;

            if (window.Game && window.Game.audioManager && window.Game.audioManager.playSound) {
                window.Game.audioManager.playSound('hit', 0.7);
            }

            if (this.health <= 0) {
                this.die();
                return;
            }

            // Reaction to being attacked
            if (this.type === 'civilian' || this.type === 'urchin') {
                this.state = 'FLEE';
                this.stateTimer = 8.0;
                this.say('Murder! Call the Constabulary!');

                // Alert nearby police and civilians
                if (window.Game && window.Game.npcManager) {
                    window.Game.npcManager.alertNearbyNPCs(this.mesh.position, 40);
                }
            } else if (this.type === 'police' || this.type === 'gang') {
                this.state = 'CHASE_PLAYER';
            }
        }

        die() {
            this.isDead = true;
            this.state = 'DEAD';

            // Collapse to the ground
            this.mesh.rotation.z = Math.PI / 2;
            this.mesh.position.y = 0.2;

            // Remove physics collider
            if (this.physicsBody && window.Game && window.Game.physicsWorld) {
                window.Game.physicsWorld.removeBody(this.physicsBody);
                this.physicsBody = null;
            }

            // Drop Victorian coins / loot
            let bounty = 5;
            if (this.type === 'police') bounty = 25;
            else if (this.type === 'gang') bounty = 35;
            else if (this.type === 'shopkeeper') bounty = 50;

            if (window.Game && window.Game.player && window.Game.player.stats) {
                window.Game.player.stats.kills = (window.Game.player.stats.kills || 0) + 1;
            }

            // Cleanup bubble
            if (this.speechBubbleEl && this.speechBubbleEl.parentNode) {
                this.speechBubbleEl.parentNode.removeChild(this.speechBubbleEl);
                this.speechBubbleEl = null;
            }
        }

        /* ===================================================================
           AI BEHAVIOR LOGIC (Ticked every 0.5s for performance)
           =================================================================== */

        tickAI(deltaTime) {
            if (this.isDead || this.isIndoors) return;

            const player = window.Game ? window.Game.player : null;
            const playerPos = player && player.mesh ? player.mesh.position : null;
            const distToPlayer = playerPos ? this.mesh.position.distanceTo(playerPos) : 9999;
            const wantedLevel = player && player.stats ? (player.stats.wantedLevel || 0) : 0;

            // 1. Police Detection & Chase Check
            if (this.type === 'police') {
                if (wantedLevel > 0 && distToPlayer < (this.detectionRadius + wantedLevel * 10)) {
                    this.state = 'CHASE_PLAYER';
                    if (this.dialogueCooldown <= 0) {
                        const lines = ['Oi! Stop right there!', "You're nicked!", 'In the name of the Law, halt!'];
                        this.say(lines[Math.floor(Math.random() * lines.length)]);
                        this.dialogueCooldown = 6.0;
                    }
                } else if (this.state === 'CHASE_PLAYER' && wantedLevel === 0) {
                    this.state = 'PATROL';
                }
            }

            // 2. Gang Member Hostility
            if (this.type === 'gang') {
                if (distToPlayer < this.detectionRadius) {
                    this.state = 'CHASE_PLAYER';
                    if (this.dialogueCooldown <= 0) {
                        const gangLines = ["Yer in the wrong part of town...", 'Hand over yer coin!', "Carve 'im up, lads!"];
                        this.say(gangLines[Math.floor(Math.random() * gangLines.length)]);
                        this.dialogueCooldown = 5.0;
                    }
                }
            }

            // 3. State Actions
            switch (this.state) {
                case 'IDLE':
                    this.currentSpeed = 0;
                    this.stateTimer -= deltaTime;
                    if (this.stateTimer <= 0) {
                        if (this.type === 'police') {
                            this.state = 'PATROL';
                        } else if (this.type !== 'shopkeeper') {
                            this.state = 'WANDER';
                            this.pickRandomDestination(35);
                        }
                    }
                    break;

                case 'WANDER':
                    this.currentSpeed = this.baseSpeed;
                    if (this.mesh.position.distanceTo(this.targetPosition) < 2.0) {
                        this.state = 'IDLE';
                        this.stateTimer = 2.0 + Math.random() * 3.0;
                    }
                    break;

                case 'PATROL':
                    this.currentSpeed = this.baseSpeed * 0.9;
                    if (this.patrolPoints && this.patrolPoints.length > 0) {
                        const pt = this.patrolPoints[this.patrolIndex];
                        this.targetPosition.copy(pt);
                        if (this.mesh.position.distanceTo(pt) < 3.0) {
                            this.patrolIndex = (this.patrolIndex + 1) % this.patrolPoints.length;
                            this.state = 'IDLE';
                            this.stateTimer = 1.5;
                        }
                    }
                    break;

                case 'CHASE_PLAYER':
                    this.currentSpeed = this.baseSpeed * 1.45; // Sprint towards player
                    if (playerPos) {
                        this.targetPosition.copy(playerPos);
                        if (distToPlayer <= this.attackRange) {
                            this.state = 'ATTACK';
                        }
                    }
                    break;

                case 'ATTACK':
                    this.currentSpeed = 0;
                    if (distToPlayer > this.attackRange + 0.8) {
                        this.state = 'CHASE_PLAYER';
                    } else {
                        this.performAttack(player);
                    }
                    break;

                case 'FLEE':
                    this.currentSpeed = this.baseSpeed * 1.5;
                    if (playerPos) {
                        // Move directly away from player
                        const fleeDir = this.mesh.position.clone().sub(playerPos).normalize();
                        this.targetPosition = this.mesh.position.clone().addScaledVector(fleeDir, 40);
                    }
                    this.stateTimer -= deltaTime;
                    if (this.stateTimer <= 0) {
                        this.state = 'WANDER';
                        this.pickRandomDestination(25);
                    }
                    break;
            }

            // 4. Street Urchin Pickpocket mechanic
            if (this.type === 'urchin' && distToPlayer < 2.0 && this.pickpocketCooldown <= 0) {
                this.performPickpocket(player);
            }

            // 5. Ambient Greetings & Dialogue
            this.dialogueCooldown -= deltaTime;
            if (this.dialogueCooldown <= 0 && distToPlayer < 12.0) {
                this.triggerAmbientDialogue();
                this.dialogueCooldown = 15.0 + Math.random() * 20.0;
            }
        }

        pickRandomDestination(radius) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 10 + Math.random() * radius;
            this.targetPosition.set(
                this.spawnPosition.x + Math.cos(angle) * dist,
                0,
                this.spawnPosition.z + Math.sin(angle) * dist
            );
        }

        performAttack(player) {
            if (this.attackCooldown > 0) return;

            this.attackCooldown = 1.1;

            // Arm swinging animation
            if (this.mesh.userData && this.mesh.userData.rightArm) {
                this.mesh.userData.rightArm.rotation.x = -Math.PI / 2;
            }

            if (player && player.stats) {
                const dmg = this.type === 'police' ? 14 : 20;
                player.stats.health = Math.max(0, player.stats.health - dmg);

                // Update UI health fill
                const hFill = document.getElementById('healthFill');
                const hVal = document.getElementById('healthVal');
                if (hFill) hFill.style.width = `${player.stats.health}%`;
                if (hVal) hVal.innerText = Math.round(player.stats.health);

                if (window.Game && window.Game.audioManager && window.Game.audioManager.playSound) {
                    window.Game.audioManager.playSound('punch', 0.8);
                }

                // If police Constable is within 1.5 units and player is wanted: trigger arrest!
                if (this.type === 'police' && (player.stats.wantedLevel || 0) > 0) {
                    if (window.Game && window.Game.npcManager) {
                        window.Game.npcManager.arrestPlayer();
                    }
                }
            }
        }

        performPickpocket(player) {
            this.pickpocketCooldown = 30.0; // 30s cooldown
            if (!player || !player.stats) return;

            const currentMoney = player.stats.money || 0;
            if (currentMoney >= 5) {
                const stolen = Math.min(currentMoney, Math.floor(5 + Math.random() * 10));
                player.stats.money -= stolen;

                const moneyDisplay = document.getElementById('moneyAmt');
                if (moneyDisplay) moneyDisplay.innerText = player.stats.money;

                this.say("Finders keepers, guv'nor!");
                this.state = 'FLEE';
                this.stateTimer = 6.0;

                // UI notification
                const notifs = document.getElementById('notifications');
                if (notifs) {
                    const notif = document.createElement('div');
                    notif.className = 'notif danger';
                    notif.innerText = `A street urchin picked your pocket! (-£${stolen})`;
                    notifs.appendChild(notif);
                    setTimeout(() => notif.remove(), 3000);
                }
            }
        }

        triggerAmbientDialogue() {
            let quote = '';
            switch (this.type) {
                case 'civilian': {
                    const civQuotes = [
                        'Good day!',
                        'Frightful weather, eh?',
                        'Have you heard the rumours?',
                        'Stay away from the mansion!',
                        'The smog is thicker than pea soup today...'
                    ];
                    quote = civQuotes[Math.floor(Math.random() * civQuotes.length)];
                    break;
                }
                case 'police': {
                    const polQuotes = [
                        'Move along citizen!',
                        'Keep your nose clean, sir.',
                        'All quiet on the beat.'
                    ];
                    quote = polQuotes[Math.floor(Math.random() * polQuotes.length)];
                    break;
                }
                case 'shopkeeper': {
                    const shopQuotes = [
                        'Come in, come in!',
                        'Quality goods, fine prices!',
                        'Supplies for the long night, sir?'
                    ];
                    quote = shopQuotes[Math.floor(Math.random() * shopQuotes.length)];
                    break;
                }
                case 'gang': {
                    quote = 'Keep walking if you know what is good for you.';
                    break;
                }
                case 'urchin': {
                    quote = "Spare a copper for an orphan, guv'nor?";
                    break;
                }
            }
            if (quote) this.say(quote);
        }

        /* ===================================================================
           PHYSICS, MOVEMENT & SKELETAL ANIMATION
           =================================================================== */

        update(deltaTime) {
            if (this.isDead || this.isIndoors) return;

            // Attack & Dialogue cooldown timers
            if (this.attackCooldown > 0) this.attackCooldown -= deltaTime;
            if (this.pickpocketCooldown > 0) this.pickpocketCooldown -= deltaTime;

            // Update AI Tick
            this.aiTickTimer -= deltaTime;
            if (this.aiTickTimer <= 0) {
                this.tickAI(this.aiTickInterval);
                this.aiTickTimer = this.aiTickInterval;
            }

            // Movement & Steering towards targetPosition
            if (this.currentSpeed > 0) {
                const dx = this.targetPosition.x - this.mesh.position.x;
                const dz = this.targetPosition.z - this.mesh.position.z;
                const dist = Math.hypot(dx, dz);

                if (dist > 0.3) {
                    const moveDir = new THREE.Vector3(dx, 0, dz).normalize();

                    // Obstacle avoidance: Raycast / distance check against buildings
                    if (window.Game && window.Game.world && window.Game.world.buildings) {
                        const buildings = window.Game.world.buildings;
                        for (let i = 0; i < buildings.length; i++) {
                            const b = buildings[i];
                            const bPos = b.position || (b.mesh ? b.mesh.position : null);
                            if (bPos) {
                                const distToB = Math.hypot(this.mesh.position.x - bPos.x, this.mesh.position.z - bPos.z);
                                if (distToB < 15.0) {
                                    // Steer away from building center
                                    const away = new THREE.Vector3(this.mesh.position.x - bPos.x, 0, this.mesh.position.z - bPos.z).normalize();
                                    moveDir.addScaledVector(away, 1.8).normalize();
                                    break;
                                }
                            }
                        }
                    }

                    // Turn smoothly towards move direction
                    const targetAngle = Math.atan2(moveDir.x, moveDir.z);
                    let diff = targetAngle - this.mesh.rotation.y;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    this.mesh.rotation.y += Math.sign(diff) * Math.min(Math.abs(diff), 8.0 * deltaTime);

                    // Translate position
                    const step = moveDir.multiplyScalar(this.currentSpeed * deltaTime);
                    this.mesh.position.add(step);
                }

                // Skeletal leg and arm swinging animation
                const u = this.mesh.userData;
                if (u && u.leftLeg && u.rightLeg) {
                    u.walkCycle += deltaTime * this.currentSpeed * 2.8;
                    const swing = Math.sin(u.walkCycle) * 0.55;
                    u.leftLeg.rotation.x = swing;
                    u.rightLeg.rotation.x = -swing;

                    if (u.leftArm && u.rightArm && this.attackCooldown <= 0) {
                        u.leftArm.rotation.x = -swing * 0.7;
                        u.rightArm.rotation.x = swing * 0.7;
                    }
                }
            } else {
                // Return limbs to idle
                const u = this.mesh.userData;
                if (u && u.leftLeg && u.rightLeg) {
                    u.leftLeg.rotation.x = 0;
                    u.rightLeg.rotation.x = 0;
                    if (u.leftArm && u.rightArm && this.attackCooldown <= 0) {
                        u.leftArm.rotation.x = 0;
                        u.rightArm.rotation.x = 0;
                    }
                }
            }

            const modelRig = this.mesh.userData && this.mesh.userData.characterRig;
            if (modelRig) window.CharacterRig.update(modelRig, deltaTime, this.currentSpeed);

            // Sync physics body
            if (this.physicsBody) {
                this.physicsBody.position.set(this.mesh.position.x, 0.9 * this.scale, this.mesh.position.z);
            }

            // Update dialogue bubble overlay position
            this.updateSpeechBubblePosition();
        }
    }

    /* ===================================================================
       NPC MANAGER CLASS
       =================================================================== */

    class NPCManager {
        constructor() {
            this.npcs = [];
            this.maxRenderedNPCs = 100;
            this.cullDistance = 200.0;
            this.isNightTime = false;

            // City center coordinates
            this.cityCenter = CONFIG.CITY_CENTER;

            // Listen for wanted level changes
            this.lastWantedLevel = 0;
        }

        spawnCivilian(x, z, options = {}) {
            const id = 'civ_' + Math.random().toString(36).substring(2, 9);
            const npc = new NPC(id, 'civilian', x, z, options);
            this.npcs.push(npc);
            if (window.Game) window.Game.npcs = this.npcs;
            return npc;
        }

        spawnPolice(x, z, options = {}) {
            const id = 'pol_' + Math.random().toString(36).substring(2, 9);
            const npc = new NPC(id, 'police', x, z, options);
            this.npcs.push(npc);
            if (window.Game) window.Game.npcs = this.npcs;
            return npc;
        }

        spawnGang(x, z, options = {}) {
            const id = 'gng_' + Math.random().toString(36).substring(2, 9);
            const npc = new NPC(id, 'gang', x, z, options);
            this.npcs.push(npc);
            if (window.Game) window.Game.npcs = this.npcs;
            return npc;
        }

        spawnShopkeeper(x, z, options = {}) {
            const id = 'shp_' + Math.random().toString(36).substring(2, 9);
            const npc = new NPC(id, 'shopkeeper', x, z, options);
            this.npcs.push(npc);
            if (window.Game) window.Game.npcs = this.npcs;
            return npc;
        }

        spawnUrchin(x, z, options = {}) {
            const id = 'urc_' + Math.random().toString(36).substring(2, 9);
            const npc = new NPC(id, 'urchin', x, z, options);
            this.npcs.push(npc);
            if (window.Game) window.Game.npcs = this.npcs;
            return npc;
        }

        spawnInitialNPCs() {
            const cx = this.cityCenter.x;
            const cz = this.cityCenter.z;

            // 1. Spawn 80 Civilians in city area
            for (let i = 0; i < 80; i++) {
                const rx = cx + (Math.random() - 0.5) * 600;
                const rz = cz + (Math.random() - 0.5) * 500;
                this.spawnCivilian(rx, rz);
            }

            // 2. Spawn 15 Police Constables on patrol
            const policeSpawnPoints = [
                { x: cx - 120, z: cz + 80 }, { x: cx + 140, z: cz + 100 },
                { x: cx - 50, z: cz - 120 }, { x: cx + 60, z: cz - 140 },
                { x: cx - 220, z: cz + 200 }, { x: cx + 240, z: cz + 180 },
                { x: cx, z: cz + 280 }, { x: cx, z: cz - 260 },
                { x: cx + 300, z: cz }, { x: cx - 280, z: cz },
                { x: cx - 180, z: cz - 80 }, { x: cx + 190, z: cz - 60 },
                { x: cx + 80, z: cz + 40 }, { x: cx - 90, z: cz - 40 },
                { x: CONFIG.MANSION_POS.x + 30, z: CONFIG.MANSION_POS.z + 120 } // Perimeter guard
            ];

            policeSpawnPoints.forEach((pt) => {
                this.spawnPolice(pt.x, pt.z);
            });

            // 3. Spawn 5 Gang Members in dark alleys & dockside
            const gangPoints = [
                { x: cx - 320, z: cz + 220 },
                { x: cx - 280, z: cz + 260 },
                { x: cx - 340, z: cz + 180 },
                { x: cx + 290, z: cz + 240 },
                { x: cx + 320, z: cz + 280 }
            ];

            gangPoints.forEach((pt) => {
                this.spawnGang(pt.x, pt.z);
            });

            // 4. Spawn 6 Street Urchins
            const urchinPoints = [
                { x: cx - 30, z: cz + 40 }, { x: cx + 50, z: cz + 60 },
                { x: cx - 80, z: cz - 50 }, { x: cx + 110, z: cz - 80 },
                { x: cx - 150, z: cz + 120 }, { x: cx + 160, z: cz + 140 }
            ];

            urchinPoints.forEach((pt) => {
                this.spawnUrchin(pt.x, pt.z);
            });

            // 5. Spawn Shopkeepers at key merchant locations
            this.spawnShopkeeper(cx - 20, cz + 10);
            this.spawnShopkeeper(cx + 120, cz - 30);
            this.spawnShopkeeper(cx - 140, cz + 80);
            this.spawnShopkeeper(cx + 80, cz + 160);
        }

        onPlayerWantedChange(level) {
            if (level === this.lastWantedLevel) return;
            this.lastWantedLevel = level;

            const player = window.Game ? window.Game.player : null;
            const playerPos = player && player.mesh ? player.mesh.position : null;
            if (!playerPos) return;

            if (level >= 1 && level <= 2) {
                // Level 1-2: Nearby police warn player and begin chase
                this.npcs.forEach((npc) => {
                    if (npc.type === 'police' && !npc.isDead) {
                        const dist = npc.mesh.position.distanceTo(playerPos);
                        if (dist < 45.0) {
                            npc.state = 'CHASE_PLAYER';
                            npc.say('Oi! Stop right there, criminal!');
                        }
                    }
                });
            } else if (level >= 3 && level <= 4) {
                // Level 3+: All police in 150 units chase player
                this.npcs.forEach((npc) => {
                    if (npc.type === 'police' && !npc.isDead) {
                        const dist = npc.mesh.position.distanceTo(playerPos);
                        if (dist < 150.0) {
                            npc.state = 'CHASE_PLAYER';
                            npc.say('Apprehend that rogue!');
                        }
                    }
                });
            } else if (level >= 5) {
                // Level 5: Maximum manhunt, spawn extra police from station
                const stX = CONFIG.RAILWAY_STATION_POS.x;
                const stZ = CONFIG.RAILWAY_STATION_POS.z;
                for (let k = 0; k < 6; k++) {
                    const extraPolice = this.spawnPolice(stX + (Math.random() - 0.5) * 20, stZ + (Math.random() - 0.5) * 20);
                    extraPolice.state = 'CHASE_PLAYER';
                    extraPolice.say('Surround him! Leave no escape!');
                }
            }
        }

        arrestPlayer() {
            const player = window.Game ? window.Game.player : null;
            if (!player || !player.stats) return;

            player.stats.isArrested = true;
            player.stats.wantedLevel = 0;

            // Reset wanted stars UI
            for (let i = 1; i <= 5; i++) {
                const star = document.getElementById(`s${i}`);
                if (star) {
                    star.classList.remove('active');
                    star.classList.remove('red');
                }
            }

            // Display Gaol Screen
            const jailScreen = document.getElementById('jailScreen');
            if (jailScreen) {
                jailScreen.classList.remove('hidden');
            }

            // Sound
            if (window.Game && window.Game.audioManager && window.Game.audioManager.playSound) {
                window.Game.audioManager.playSound('gong', 0.8);
            }

            // Revert chasing police to patrol
            this.npcs.forEach((npc) => {
                if (npc.type === 'police' && npc.state === 'CHASE_PLAYER') {
                    npc.state = 'PATROL';
                }
            });
        }

        alertNearbyNPCs(position, radius) {
            this.npcs.forEach((npc) => {
                if (npc.isDead || npc.isIndoors) return;
                const dist = npc.mesh.position.distanceTo(position);
                if (dist < radius) {
                    if (npc.type === 'civilian' || npc.type === 'urchin') {
                        npc.state = 'FLEE';
                        npc.stateTimer = 7.0;
                    } else if (npc.type === 'police') {
                        npc.state = 'CHASE_PLAYER';
                    }
                }
            });
        }

        updateTimeOfDayReactions() {
            // Check day/night status from dayNightManager
            let isNight = false;
            if (window.Game && window.Game.dayNightManager) {
                isNight = !!window.Game.dayNightManager.isNight;
            }

            if (isNight !== this.isNightTime) {
                this.isNightTime = isNight;

                if (this.isNightTime) {
                    // Civilians disappear indoors at night (reduce count by 70%)
                    let civIndex = 0;
                    this.npcs.forEach((npc) => {
                        if (npc.type === 'civilian') {
                            civIndex++;
                            if (civIndex % 10 < 7) {
                                npc.isIndoors = true;
                                npc.mesh.visible = false;
                                if (npc.physicsBody) npc.physicsBody.sleep();
                            }
                        } else if (npc.type === 'gang') {
                            // Gang members emerge and roam
                            npc.isIndoors = false;
                            npc.mesh.visible = true;
                            npc.detectionRadius = 24;
                        } else if (npc.type === 'police') {
                            // Increase police near mansion
                            if (Math.random() < 0.4) {
                                npc.patrolPoints = [
                                    new THREE.Vector3(CONFIG.MANSION_POS.x - 40, 0, CONFIG.MANSION_POS.z + 80),
                                    new THREE.Vector3(CONFIG.MANSION_POS.x + 40, 0, CONFIG.MANSION_POS.z + 80),
                                    new THREE.Vector3(CONFIG.MANSION_POS.x + 60, 0, CONFIG.MANSION_POS.z + 140),
                                    new THREE.Vector3(CONFIG.MANSION_POS.x - 60, 0, CONFIG.MANSION_POS.z + 140)
                                ];
                            }
                        }
                    });
                } else {
                    // Daytime: Civilians return outside
                    this.npcs.forEach((npc) => {
                        if (npc.type === 'civilian') {
                            npc.isIndoors = false;
                            npc.mesh.visible = true;
                            if (npc.physicsBody) npc.physicsBody.wakeUp();
                        } else if (npc.type === 'gang') {
                            npc.detectionRadius = 14;
                        }
                    });
                }
            }
        }

        update(deltaTime) {
            deltaTime = Math.min(deltaTime || 0.016, 0.1);

            // Check Wanted Level Changes
            if (window.Game && window.Game.player && window.Game.player.stats) {
                this.onPlayerWantedChange(window.Game.player.stats.wantedLevel || 0);
            }

            // Check Day/Night Reactions
            this.updateTimeOfDayReactions();

            // Camera reference for Distance Culling
            const camPos = window.Game && window.Game.camera ? window.Game.camera.position : null;
            let renderedCount = 0;

            for (let i = 0; i < this.npcs.length; i++) {
                const npc = this.npcs[i];
                if (npc.isDead || npc.isIndoors) continue;

                // Distance Culling (Max 100 NPCs rendered at once)
                if (camPos) {
                    const dist = npc.mesh.position.distanceTo(camPos);
                    if (dist > this.cullDistance || renderedCount >= this.maxRenderedNPCs) {
                        npc.mesh.visible = false;
                        continue;
                    } else {
                        npc.mesh.visible = true;
                        renderedCount++;
                    }
                }

                npc.update(deltaTime);
            }
        }
    }

    // Expose globally on window
    window.NPC = NPC;
    window.NPCManager = NPCManager;

    // Attach to Game global if already present
    if (window.Game) {
        window.Game.npcManager = new NPCManager();
        window.Game.npcs = window.Game.npcManager.npcs;
    }
})();
