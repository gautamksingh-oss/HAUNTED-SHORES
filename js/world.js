/**
 * HAUNTED SHORES — Victorian London 1901
 * js/world.js — World Generation & Environment Manager
 * DRAMATICALLY ENHANCED GRAPHICS — MeshStandardMaterial everywhere,
 * instanced meshes, atmospheric fog, vertex-displaced terrain,
 * layered building geometry, procedural normal maps, rich lighting.
 */

(function () {
    'use strict';

    // Ensure CONFIG exists with appropriate Victorian London defaults
    window.CONFIG = window.CONFIG || {};
    window.CONFIG.MAP_SIZE = window.CONFIG.MAP_SIZE || 2000;
    window.CONFIG.CITY_CENTER = window.CONFIG.CITY_CENTER || { x: 0, z: 600 };
    window.CONFIG.JUNGLE_CENTER = window.CONFIG.JUNGLE_CENTER || { x: 0, z: -200 };
    window.CONFIG.MANSION_POS = window.CONFIG.MANSION_POS || { x: 0, z: -400 };
    window.CONFIG.BEACH_NORTH_Z = window.CONFIG.BEACH_NORTH_Z || -800;
    window.CONFIG.AIRPORT_POS = window.CONFIG.AIRPORT_POS || { x: -700, z: -600 };
    window.CONFIG.RAILWAY_STATION_POS = window.CONFIG.RAILWAY_STATION_POS || { x: 300, z: 265 };
    window.CONFIG.TRAM_STATION_POS = window.CONFIG.TRAM_STATION_POS || { x: 345, z: 580 };

    /* ============================================================
     * Tiny deterministic PRNG (Mulberry32) for consistent noise
     * ============================================================ */
    function mulberry32(seed) {
        return function () {
            seed |= 0; seed = seed + 0x6D2B79F5 | 0;
            let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    const rng = mulberry32(0xDEADBEEF);

    /* ============================================================
     * Smooth noise helper (2D, used for terrain)
     * ============================================================ */
    function smoothNoise(x, z, freq, amp) {
        return Math.sin(x * freq + 1.3) * Math.cos(z * freq * 1.1 + 0.7) * amp
             + Math.sin(x * freq * 2.3 + 0.4) * Math.cos(z * freq * 1.9 + 1.2) * amp * 0.5;
    }

    class WorldManager {
        /**
         * @param {THREE.Scene} scene
         * @param {CANNON.World} physicsWorld
         */
        constructor(scene, physicsWorld) {
            this.scene = scene;
            this.physicsWorld = physicsWorld;

            // World storage
            this.terrain = null;
            this.water = null;
            this.buildings = [];
            this.cameraObstacles = [];
            this.lodObjects = [];
            this.shops = [];
            this.trees = [];
            this.streetlights = [];
            this.trackMeshes = [];
            this.obstacles = [];
            this.environmentBuildingModelPromises = new Map();

            // Special landmarks
            this.mansion = null;
            this.mansionLight = null;
            this.ghostParticles = null;
            this.ghostParticleCount = 300;
            this.ghostParticlePositions = null;
            this.ghostParticleSpeeds = null;

            // Shared procedural textures / normal maps
            this.cobblestoneTexture = null;
            this.cobblestoneNormal = null;
            this.terrainDetailTexture = null;
            this.windowBrickTexture = null;
            this.stoneTexture = null;
            this.stoneNormal = null;
            this.woodTexture = null;
            this.cityStreetZPositions = [420, 480, 540, 600, 660, 720, 780];
            this.cityStreetXPositions = [-240, -180, -120, -60, 0, 60, 120, 180, 240];

            // Link with global Game object if available
            if (window.Game) {
                window.Game.world = window.Game.world || {};
                window.Game.world.buildings = this.buildings;
                window.Game.world.trees = this.trees;
                window.Game.world.streetlights = this.streetlights;
                window.Game.world.trackMeshes = this.trackMeshes;
            }
        }

        /* =========================================================================
         * MASTER INIT
         * ========================================================================= */

        init() {
            // 0. Scene-wide atmosphere
            this._setupAtmosphere();

            // 1. Procedural canvas textures + normal maps
            this._generateProceduralTextures();

            // 2. Terrain & Ocean
            this._generateTerrain();
            this._generateOcean();
            this._generateBoundaries();

            // 3. Victorian City
            this._generateCityStreets();
            this._generateCityRowHouses();
            this._generateKeyBuildings();
            this._generateBiggerLandmarks();
            this._generateEnvironmentModels();

            // 4. Railway & Train Station
            this._generateRailway();

            // 5. Tram Tracks & Tram Station
            this._generateTramTracks();

            // 6. Victorian Jungle & obstacles
            this._generateJungle();

            // 7. Haunted Mansion & Graveyard
            this._generateHauntedMansion();

            // 8. Beaches, Pier & Boats
            this._generateBeaches();

            // 9. Airport
            this._generateAirport();

            // Sync with global Game state
            if (window.Game) {
                window.Game.world.terrain = this.terrain;
                window.Game.world.buildings = this.buildings;
                window.Game.world.trees = this.trees;
                window.Game.world.streetlights = this.streetlights;
                window.Game.world.trackMeshes = this.trackMeshes;
            }
        }

        updateLOD(camera) {
            if (!camera) return;
            for (let i = 0; i < this.lodObjects.length; i++) {
                this.lodObjects[i].update(camera);
            }
        }

        /* =========================================================================
         * 0. ATMOSPHERE — Fog, Sky, Global Lighting
         * ========================================================================= */

        _setupAtmosphere() {
            const sc = this.scene;

            // Deep Victorian smog/fog — denser exponential fog
            sc.fog = new THREE.FogExp2(0x8899aa, 0.005);

            // Large shader sky dome: it remains visible beyond the world boundary.
            const skyGeometry = new THREE.SphereGeometry(1400, 32, 16);
            const skyMaterial = new THREE.ShaderMaterial({
                side: THREE.BackSide,
                depthWrite: false,
                uniforms: {
                    topColor: { value: new THREE.Color(0x31486a) },
                    horizonColor: { value: new THREE.Color(0x9a8f82) },
                    bottomColor: { value: new THREE.Color(0x242330) },
                    offset: { value: 120 },
                    exponent: { value: 0.62 }
                },
                vertexShader: [
                    'varying vec3 vWorldPosition;',
                    'void main() {',
                    '  vec4 worldPosition = modelMatrix * vec4(position, 1.0);',
                    '  vWorldPosition = worldPosition.xyz;',
                    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                    '}'
                ].join('\n'),
                fragmentShader: [
                    'uniform vec3 topColor;',
                    'uniform vec3 horizonColor;',
                    'uniform vec3 bottomColor;',
                    'uniform float offset;',
                    'uniform float exponent;',
                    'varying vec3 vWorldPosition;',
                    'void main() {',
                    '  float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;',
                    '  vec3 low = mix(bottomColor, horizonColor, smoothstep(-0.18, 0.12, h));',
                    '  vec3 color = mix(low, topColor, pow(max(h, 0.0), exponent));',
                    '  gl_FragColor = vec4(color, 1.0);',
                    '}'
                ].join('\n')
            });
            const sky = new THREE.Mesh(skyGeometry, skyMaterial);
            sky.renderOrder = -1000;
            sky.name = 'VictorianSmogSky';
            this.skyMaterial = skyMaterial;
            sc.add(sky);
            sc.background = new THREE.Color(0x31394c);
            this._createCloudBanks();

            // Hemisphere sky/ground light — warm upper sky, dark damp ground
            const hemi = new THREE.HemisphereLight(0x443322, 0x1a1008, 0.6);
            sc.add(hemi);

            // Main directional sun / moon — cool slightly blue-white
            const sun = new THREE.DirectionalLight(0xfff4e0, 1.2);
            sun.position.set(300, 500, 200);
            sun.castShadow = true;
            sun.shadow.mapSize.width  = 2048;
            sun.shadow.mapSize.height = 2048;
            sun.shadow.camera.near = 1;
            sun.shadow.camera.far  = 2000;
            sun.shadow.camera.left   = -600;
            sun.shadow.camera.right  = 600;
            sun.shadow.camera.top    = 600;
            sun.shadow.camera.bottom = -600;
            sun.shadow.bias = -0.0003;
            sc.add(sun);

            // Dim ambient night fill — very muted blue
            const ambient = new THREE.AmbientLight(0x101828, 0.35);
            sc.add(ambient);
        }

        _createCloudBanks() {
            const cloudMaterial = new THREE.MeshBasicMaterial({
                color: 0xc9c2b7,
                transparent: true,
                opacity: 0.18,
                depthWrite: false,
                side: THREE.DoubleSide
            });
            const cloudGeometry = new THREE.SphereGeometry(1, 12, 8);
            const bankPositions = [
                [-420, 210, -520, 2.0], [260, 260, -650, 2.4],
                [520, 230, 80, 1.8], [-620, 190, 420, 2.2],
                [120, 300, 720, 2.6], [-180, 240, 940, 1.9]
            ];
            bankPositions.forEach((position, bankIndex) => {
                const bank = new THREE.Group();
                bank.name = 'CloudBank_' + bankIndex;
                for (let i = 0; i < 7; i++) {
                    const puff = new THREE.Mesh(cloudGeometry, cloudMaterial);
                    puff.position.set(
                        (i - 3) * 18 + rng() * 8,
                        rng() * 8,
                        rng() * 12
                    );
                    puff.scale.set(24 + rng() * 18, 7 + rng() * 5, 12 + rng() * 8);
                    bank.add(puff);
                }
                bank.position.set(position[0], position[1], position[2]);
                bank.scale.setScalar(position[3]);
                this.scene.add(bank);
            });
        }

        /* =========================================================================
         * 1. PROCEDURAL TEXTURES & NORMAL MAPS
         * ========================================================================= */

        _generateProceduralTextures() {

            // ── Cobblestone diffuse ──────────────────────────────────────────────
            const cobbleCanvas = document.createElement('canvas');
            cobbleCanvas.width = 512; cobbleCanvas.height = 512;
            const cCtx = cobbleCanvas.getContext('2d');

            cCtx.fillStyle = '#2d2926';
            cCtx.fillRect(0, 0, 512, 512);

            const rows = 20, cols = 20;
            const rw = 512 / cols, rh = 512 / rows;
            for (let r = 0; r < rows; r++) {
                const xOff = (r % 2 === 0) ? 0 : rw * 0.5;
                for (let c = -1; c <= cols; c++) {
                    const x = c * rw + xOff + 2;
                    const y = r * rh + 2;
                    const w = rw - 4, h = rh - 4;
                    const v = 48 + Math.floor(rng() * 38);
                    cCtx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
                    cCtx.fillRect(x, y, w, h);
                    cCtx.strokeStyle = '#1a1816';
                    cCtx.lineWidth = 1.5;
                    cCtx.strokeRect(x, y, w, h);
                    // slight highlight edge
                    cCtx.strokeStyle = `rgba(${v+20},${v+18},${v+14},0.3)`;
                    cCtx.lineWidth = 0.6;
                    cCtx.strokeRect(x + 1, y + 1, w - 2, h - 2);
                }
            }
            this.cobblestoneTexture = new THREE.CanvasTexture(cobbleCanvas);
            this.cobblestoneTexture.wrapS = THREE.RepeatWrapping;
            this.cobblestoneTexture.wrapT = THREE.RepeatWrapping;

            // ── Cobblestone normal map (derived from same grid pattern) ──────────
            const cobNormCanvas = document.createElement('canvas');
            cobNormCanvas.width = 512; cobNormCanvas.height = 512;
            const cnCtx = cobNormCanvas.getContext('2d');
            // Flat normal base = (0.5, 0.5, 1.0) = rgb(128,128,255)
            cnCtx.fillStyle = 'rgb(128,128,255)';
            cnCtx.fillRect(0, 0, 512, 512);
            // Mortar grooves → darken Z (inward)
            cnCtx.strokeStyle = 'rgb(100,100,200)';
            cnCtx.lineWidth = 3;
            for (let r = 0; r < rows; r++) {
                const xOff = (r % 2 === 0) ? 0 : rw * 0.5;
                for (let c = -1; c <= cols; c++) {
                    cnCtx.strokeRect(c * rw + xOff + 2, r * rh + 2, rw - 4, rh - 4);
                }
            }
            this.cobblestoneNormal = new THREE.CanvasTexture(cobNormCanvas);
            this.cobblestoneNormal.wrapS = THREE.RepeatWrapping;
            this.cobblestoneNormal.wrapT = THREE.RepeatWrapping;

            const groundCanvas = document.createElement('canvas');
            groundCanvas.width = 512;
            groundCanvas.height = 512;
            const groundContext = groundCanvas.getContext('2d');
            groundContext.fillStyle = '#77736a';
            groundContext.fillRect(0, 0, 512, 512);
            for (let i = 0; i < 9000; i++) {
                const shade = 120 + Math.floor(rng() * 48);
                groundContext.fillStyle = `rgba(${shade},${shade},${shade},${0.04 + rng() * 0.08})`;
                groundContext.fillRect(rng() * 512, rng() * 512, 1 + rng() * 4, 1 + rng() * 2);
            }
            this.terrainDetailTexture = new THREE.CanvasTexture(groundCanvas);
            this.terrainDetailTexture.wrapS = THREE.RepeatWrapping;
            this.terrainDetailTexture.wrapT = THREE.RepeatWrapping;
            this.terrainDetailTexture.repeat.set(80, 80);
            this.terrainDetailTexture.encoding = THREE.sRGBEncoding;

            // ── Brick + sash window texture ───────────────────────────────────────
            const winCanvas = document.createElement('canvas');
            winCanvas.width = 512; winCanvas.height = 512;
            const wCtx = winCanvas.getContext('2d');

            wCtx.fillStyle = '#3d2a1a';
            wCtx.fillRect(0, 0, 512, 512);

            // Horizontal mortar lines
            wCtx.strokeStyle = '#251508';
            wCtx.lineWidth = 1.5;
            for (let y = 0; y < 512; y += 10) {
                wCtx.beginPath(); wCtx.moveTo(0, y); wCtx.lineTo(512, y); wCtx.stroke();
            }
            // Vertical brick joints (alternating rows)
            for (let row = 0; row < 51; row++) {
                const xOff = (row % 2 === 0) ? 0 : 32;
                for (let x = xOff; x < 512; x += 64) {
                    wCtx.beginPath(); wCtx.moveTo(x, row * 10); wCtx.lineTo(x, row * 10 + 10); wCtx.stroke();
                }
            }

            // Victorian multi-pane sash windows (4 rows × 5 cols)
            for (let wy = 25; wy < 480; wy += 115) {
                for (let wx = 20; wx < 500; wx += 100) {
                    // Stone surround
                    wCtx.fillStyle = '#6e6259';
                    wCtx.fillRect(wx - 4, wy - 4, 60, 76);
                    // Glass
                    const isLit = rng() > 0.4;
                    const r2 = isLit ? (160 + Math.floor(rng() * 60)) : 15;
                    const g2 = isLit ? (120 + Math.floor(rng() * 40)) : 15;
                    const b2 = isLit ? 50 : 25;
                    wCtx.fillStyle = `rgb(${r2},${g2},${b2})`;
                    wCtx.fillRect(wx, wy, 52, 68);
                    // Glazing bars
                    wCtx.strokeStyle = '#c4b89e'; wCtx.lineWidth = 2;
                    wCtx.beginPath();
                    wCtx.moveTo(wx + 26, wy); wCtx.lineTo(wx + 26, wy + 68);
                    wCtx.moveTo(wx, wy + 23); wCtx.lineTo(wx + 52, wy + 23);
                    wCtx.moveTo(wx, wy + 46); wCtx.lineTo(wx + 52, wy + 46);
                    wCtx.stroke();
                    // Stone sill
                    wCtx.fillStyle = '#4a443e';
                    wCtx.fillRect(wx - 6, wy + 68, 64, 6);
                }
            }
            this.windowBrickTexture = new THREE.CanvasTexture(winCanvas);
            this.windowBrickTexture.wrapS = THREE.RepeatWrapping;
            this.windowBrickTexture.wrapT = THREE.RepeatWrapping;

            // ── Stone normal map (generic for buildings) ───────────────────────
            const stoneNormCanvas = document.createElement('canvas');
            stoneNormCanvas.width = 256; stoneNormCanvas.height = 256;
            const snCtx = stoneNormCanvas.getContext('2d');
            snCtx.fillStyle = 'rgb(128,128,255)';
            snCtx.fillRect(0, 0, 256, 256);
            // Random stone surface bumps
            for (let i = 0; i < 400; i++) {
                const bx = Math.floor(rng() * 256);
                const by = Math.floor(rng() * 256);
                const br = 2 + Math.floor(rng() * 8);
                const grad = snCtx.createRadialGradient(bx, by, 0, bx, by, br);
                grad.addColorStop(0, 'rgb(148,148,255)');
                grad.addColorStop(1, 'rgb(108,108,235)');
                snCtx.fillStyle = grad;
                snCtx.beginPath(); snCtx.arc(bx, by, br, 0, Math.PI * 2); snCtx.fill();
            }
            this.stoneNormal = new THREE.CanvasTexture(stoneNormCanvas);
            this.stoneNormal.wrapS = THREE.RepeatWrapping;
            this.stoneNormal.wrapT = THREE.RepeatWrapping;
        }

        /* =========================================================================
         * 2. TERRAIN HEIGHT
         * ========================================================================= */

        getTerrainHeightAt(x, z) {
            const distFromCenter = Math.hypot(x, z);

            if (distFromCenter > 950) return -2.5;
            if (distFromCenter > 840) {
                const alpha = (distFromCenter - 840) / 110;
                return (1 - alpha) * 0.4 - alpha * 2.5;
            }

            // North Beach flat
            if (z < -750) return 0.0;

            // Airport flat plateau
            const dAirport = Math.hypot(x - (-700), z - (-600));
            if (dAirport < 160) return 0.3;

            // City flat ground
            if (z >= 330 && z <= 870 && x >= -320 && x <= 320) return 0.5;

            // Mansion hill
            const dMansion = Math.hypot(x - 0, z - (-400));
            if (dMansion < 170) {
                const hf = Math.cos((dMansion / 170) * (Math.PI / 2));
                return Math.max(0.5, 10.0 * Math.pow(hf, 2.0) + 0.5);
            }

            // Jungle rolling terrain
            if (z >= -750 && z <= 50 && x >= -620 && x <= 620) {
                const pathDist = Math.abs(x);
                const pathFlat = Math.min(1.0, pathDist / 20.0);
                const wave1 = Math.sin(x * 0.035) * Math.cos(z * 0.035) * 2.5;
                const wave2 = Math.sin(x * 0.07 + z * 0.05) * 1.2;
                const wave3 = Math.cos(x * 0.02 + z * 0.08) * 0.8;
                return Math.max(0.1, (1.5 + wave1 + wave2 + wave3) * pathFlat);
            }

            // Rural countryside rolling
            const roll = Math.sin(x * 0.02) * Math.cos(z * 0.02) * 2.0
                       + Math.sin(x * 0.05 + z * 0.03) * 0.8
                       + Math.cos(x * 0.011 + z * 0.014) * 1.1;
            return Math.max(0.1, 1.0 + roll);
        }

        _generateTerrain() {
            // High-resolution displaced plane geometry
            const geo = new THREE.PlaneGeometry(2000, 2000, 128, 128);
            geo.rotateX(-Math.PI / 2);

            const pos = geo.attributes.position;
            const count = pos.count;
            const colors = new Float32Array(count * 3);

            for (let i = 0; i < count; i++) {
                const x = pos.getX(i);
                const z = pos.getZ(i);
                const y = this.getTerrainHeightAt(x, z);
                pos.setY(i, y);

                const dist = Math.hypot(x, z);
                const dMansion = Math.hypot(x, z - (-400));
                const dAirport = Math.hypot(x - (-700), z - (-600));

                // Default: lush dark grass
                let r = 0.17, g = 0.24, b = 0.12;

                if (z < -750 || dist > 830) {
                    // Beach/shore sand with subtle warm variation
                    const sv = 0.02 * (rng() - 0.5);
                    r = 0.82 + sv; g = 0.70 + sv; b = 0.56 + sv;
                } else if (dAirport < 150) {
                    r = 0.19; g = 0.19; b = 0.19;
                } else if (z >= 330 && z <= 870 && x >= -320 && x <= 320) {
                    // City cobblestone gray
                    r = 0.27; g = 0.26; b = 0.24;
                } else if (dMansion < 160) {
                    // Scorched hill earth
                    r = 0.14; g = 0.12; b = 0.10;
                } else if (z >= -750 && z <= 50 && x >= -620 && x <= 620) {
                    // Dark jungle floor
                    r = 0.09; g = 0.27; b = 0.09;
                }

                colors[i * 3 + 0] = r;
                colors[i * 3 + 1] = g;
                colors[i * 3 + 2] = b;
            }

            geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            geo.computeVertexNormals();

            const mat = new THREE.MeshStandardMaterial({
                map: this.terrainDetailTexture,
                vertexColors: true,
                roughness: 0.92,
                metalness: 0.0
            });

            this.terrain = new THREE.Mesh(geo, mat);
            this.terrain.receiveShadow = true;
            this.scene.add(this.terrain);

            // Physics ground plane
            if (this.physicsWorld && typeof CANNON !== 'undefined') {
                const groundBody = new CANNON.Body({ mass: 0 });
                groundBody.addShape(new CANNON.Plane());
                if (window.Game && window.Game.physicsMaterials && window.Game.physicsMaterials.ground) {
                    groundBody.material = window.Game.physicsMaterials.ground;
                }
                groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
                groundBody.position.set(0, 0, 0);
                this.physicsWorld.addBody(groundBody);
            }
        }

        _generateOcean() {
            const waterGeo = new THREE.PlaneGeometry(3200, 3200, 48, 48);
            waterGeo.rotateX(-Math.PI / 2);

            const waterMat = new THREE.MeshStandardMaterial({
                color: 0x0d2535,
                roughness: 0.08,
                metalness: 0.72,
                transparent: true,
                opacity: 0.88
            });

            this.water = new THREE.Mesh(waterGeo, waterMat);
            this.water.position.set(0, -0.5, 0);
            this.scene.add(this.water);
        }

        _generateBoundaries() {
            if (!this.physicsWorld || typeof CANNON === 'undefined') return;
            const mapSize = 980, wallH = 60, wallT = 10;
            const walls = [
                { pos: [0, wallH / 2, -mapSize], size: [mapSize, wallH / 2, wallT] },
                { pos: [0, wallH / 2,  mapSize], size: [mapSize, wallH / 2, wallT] },
                { pos: [ mapSize, wallH / 2, 0], size: [wallT, wallH / 2, mapSize] },
                { pos: [-mapSize, wallH / 2, 0], size: [wallT, wallH / 2, mapSize] }
            ];
            for (const w of walls) {
                const body = new CANNON.Body({ mass: 0 });
                body.addShape(new CANNON.Box(new CANNON.Vec3(w.size[0], w.size[1], w.size[2])));
                body.position.set(w.pos[0], w.pos[1], w.pos[2]);
                this.physicsWorld.addBody(body);
            }
        }

        /* =========================================================================
         * 3. VICTORIAN CITY STREETS
         * ========================================================================= */

        _generateCityStreets() {
            const roadMatEW = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                roughness: 0.92,
                metalness: 0.02,
                normalScale: new THREE.Vector2(0.45, 0.45)
            });
            const roadMatNS = roadMatEW.clone();
            const textureLoader = new THREE.TextureLoader();
            const anisotropy = window.Game && window.Game.renderer
                ? Math.min(4, window.Game.renderer.capabilities.getMaxAnisotropy())
                : 1;
            // Poly Haven Cobblestone 05 (CC0), using 1K maps for browser performance.
            const loadRoadMap = (file, property, isColorMap) => {
                textureLoader.load('assets/textures/cobblestone_05/' + file, texture => {
                    texture.wrapS = THREE.RepeatWrapping;
                    texture.wrapT = THREE.RepeatWrapping;
                    texture.anisotropy = anisotropy;
                    if (isColorMap) texture.encoding = THREE.sRGBEncoding;
                    texture.repeat.set(310, 5.5);

                    const northSouthTexture = texture.clone();
                    northSouthTexture.repeat.set(5.5, 225);
                    roadMatEW[property] = texture;
                    roadMatNS[property] = northSouthTexture;
                    roadMatEW.needsUpdate = true;
                    roadMatNS.needsUpdate = true;
                }, undefined, error => {
                    console.error('Failed to load Poly Haven cobblestone map:', file, error);
                });
            };
            loadRoadMap('cobblestone_05_diff_1k.jpg', 'map', true);
            loadRoadMap('cobblestone_05_nor_gl_1k.jpg', 'normalMap', false);
            loadRoadMap('cobblestone_05_rough_1k.jpg', 'roughnessMap', false);

            const ewZPositions = this.cityStreetZPositions;
            const nsXPositions = this.cityStreetXPositions;
            const roadHalfWidth = 5.5;
            const roadY = 0.66;
            const ewRoadQuads = [];
            const nsRoadQuads = [];
            const roadSlabs = [];

            for (const z of ewZPositions) {
                ewRoadQuads.push({
                    x0: -310, x1: 310, z0: z - roadHalfWidth, z1: z + roadHalfWidth,
                    u0: 0, v0: 0, u1: 1, v1: 1
                });
                roadSlabs.push({ x: 0, z: z, length: 620, rotation: 0 });
            }

            for (const x of nsXPositions) {
                let segmentStart = 375;
                for (const z of ewZPositions) {
                    const segmentEnd = z - roadHalfWidth;
                    if (segmentEnd > segmentStart) {
                        nsRoadQuads.push({
                            x0: x - roadHalfWidth, x1: x + roadHalfWidth,
                            z0: segmentStart, z1: segmentEnd,
                            u0: 0, v0: (segmentStart - 375) / 450,
                            u1: 1, v1: (segmentEnd - 375) / 450
                        });
                        roadSlabs.push({
                            x: x, z: (segmentStart + segmentEnd) / 2,
                            length: segmentEnd - segmentStart, rotation: Math.PI / 2
                        });
                    }
                    segmentStart = z + roadHalfWidth;
                }
                if (segmentStart < 825) {
                    nsRoadQuads.push({
                        x0: x - roadHalfWidth, x1: x + roadHalfWidth,
                        z0: segmentStart, z1: 825,
                        u0: 0, v0: (segmentStart - 375) / 450,
                        u1: 1, v1: 1
                    });
                    roadSlabs.push({
                        x: x, z: (segmentStart + 825) / 2,
                        length: 825 - segmentStart, rotation: Math.PI / 2
                    });
                }
            }

            const roadBaseSide = new THREE.MeshStandardMaterial({ color: 0x363330, roughness: 0.96 });
            const roadBaseHiddenTop = roadBaseSide.clone();
            roadBaseHiddenTop.side = THREE.BackSide;
            const roadBase = new THREE.InstancedMesh(
                new THREE.BoxGeometry(1, 0.15, 1),
                [roadBaseSide, roadBaseSide, roadBaseHiddenTop, roadBaseSide, roadBaseSide, roadBaseSide],
                roadSlabs.length
            );
            const roadDummy = new THREE.Object3D();
            roadSlabs.forEach((slab, index) => {
                roadDummy.position.set(slab.x, 0.575, slab.z);
                roadDummy.rotation.set(0, slab.rotation, 0);
                roadDummy.scale.set(slab.length, 1, 11);
                roadDummy.updateMatrix();
                roadBase.setMatrixAt(index, roadDummy.matrix);
            });
            roadBase.instanceMatrix.needsUpdate = true;
            roadBase.frustumCulled = false;
            roadBase.receiveShadow = true;
            this.scene.add(roadBase);

            const ewRoad = new THREE.Mesh(this._createFlatSurfaceGeometry(ewRoadQuads), roadMatEW);
            ewRoad.position.y = roadY;
            ewRoad.receiveShadow = true;
            this.scene.add(ewRoad);

            const nsRoad = new THREE.Mesh(this._createFlatSurfaceGeometry(nsRoadQuads), roadMatNS);
            nsRoad.position.y = roadY;
            nsRoad.receiveShadow = true;
            this.scene.add(nsRoad);

            this._generateCityFootpaths(ewZPositions, nsXPositions);

            // Street lamps along EW avenues
            this._generateStreetLamps(ewZPositions, nsXPositions);
        }

        _createFlatSurfaceGeometry(quads) {
            const positions = [];
            const uvs = [];
            const indices = [];

            quads.forEach((quad) => {
                const vertex = positions.length / 3;
                positions.push(
                    quad.x0, 0, quad.z0,
                    quad.x1, 0, quad.z0,
                    quad.x1, 0, quad.z1,
                    quad.x0, 0, quad.z1
                );
                uvs.push(
                    quad.u0, quad.v0,
                    quad.u1, quad.v0,
                    quad.u1, quad.v1,
                    quad.u0, quad.v1
                );
                indices.push(vertex, vertex + 2, vertex + 1, vertex, vertex + 3, vertex + 2);
            });

            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
            geometry.setIndex(indices);
            geometry.computeVertexNormals();
            geometry.computeBoundingSphere();
            return geometry;
        }

        _generateCityFootpaths(ewZPositions, nsXPositions) {
            const roadHalfWidth = 5.5;
            const curbWidth = 0.25;
            const footpathWidth = 4.0;
            const edgeGap = roadHalfWidth + curbWidth + footpathWidth;
            const footpathQuads = [];
            const slabPlacements = [];
            const curbPlacements = [];

            const splitStreet = (start, end, crossings) => {
                const segments = [];
                let cursor = start;
                for (const crossing of crossings) {
                    const segmentEnd = crossing - edgeGap;
                    if (segmentEnd > cursor) segments.push([cursor, segmentEnd]);
                    cursor = Math.max(cursor, crossing + edgeGap);
                }
                if (cursor < end) segments.push([cursor, end]);
                return segments;
            };

            const addFootpath = (x0, x1, z0, z1) => {
                footpathQuads.push({
                    x0: x0, x1: x1, z0: z0, z1: z1,
                    u0: x0 / 2, v0: z0 / 2, u1: x1 / 2, v1: z1 / 2
                });
                slabPlacements.push({
                    x: (x0 + x1) / 2, z: (z0 + z1) / 2,
                    width: x1 - x0, depth: z1 - z0, rotation: 0
                });
            };

            const addCurb = (x, z, length, rotation) => {
                curbPlacements.push({ x: x, z: z, length: length, rotation: rotation });
            };

            for (const z of ewZPositions) {
                const segments = splitStreet(-310, 310, nsXPositions);
                for (const segment of segments) {
                    for (const side of [-1, 1]) {
                        const centerZ = z + side * (roadHalfWidth + curbWidth + footpathWidth / 2);
                        addFootpath(segment[0], segment[1],
                            centerZ - footpathWidth / 2, centerZ + footpathWidth / 2);
                        addCurb(
                            (segment[0] + segment[1]) / 2,
                            z + side * (roadHalfWidth + curbWidth / 2),
                            segment[1] - segment[0],
                            0
                        );
                    }
                }
            }

            for (const x of nsXPositions) {
                const segments = splitStreet(375, 825, ewZPositions);
                for (const segment of segments) {
                    for (const side of [-1, 1]) {
                        const centerX = x + side * (roadHalfWidth + curbWidth + footpathWidth / 2);
                        addFootpath(
                            centerX - footpathWidth / 2, centerX + footpathWidth / 2,
                            segment[0], segment[1]
                        );
                        addCurb(
                            x + side * (roadHalfWidth + curbWidth / 2),
                            (segment[0] + segment[1]) / 2,
                            segment[1] - segment[0],
                            Math.PI / 2
                        );
                    }
                }
            }

            for (const x of nsXPositions) {
                for (const z of ewZPositions) {
                    for (const sideX of [-1, 1]) {
                        for (const sideZ of [-1, 1]) {
                            const xStart = x + sideX * (roadHalfWidth + curbWidth);
                            const xEnd = x + sideX * (roadHalfWidth + curbWidth + footpathWidth);
                            const zStart = z + sideZ * (roadHalfWidth + curbWidth);
                            const zEnd = z + sideZ * (roadHalfWidth + curbWidth + footpathWidth);
                            addFootpath(
                                Math.min(xStart, xEnd), Math.max(xStart, xEnd),
                                Math.min(zStart, zEnd), Math.max(zStart, zEnd)
                            );
                        }
                    }
                }
            }

            const footpathBaseSide = new THREE.MeshStandardMaterial({ color: 0x625b53, roughness: 0.95 });
            const footpathBaseHiddenTop = footpathBaseSide.clone();
            footpathBaseHiddenTop.side = THREE.BackSide;
            const footpathBase = new THREE.InstancedMesh(
                new THREE.BoxGeometry(1, 0.19, 1),
                [footpathBaseSide, footpathBaseSide, footpathBaseHiddenTop, footpathBaseSide, footpathBaseSide, footpathBaseSide],
                slabPlacements.length
            );
            const slabDummy = new THREE.Object3D();
            slabPlacements.forEach((slab, index) => {
                slabDummy.position.set(slab.x, 0.595, slab.z);
                slabDummy.scale.set(slab.width, 1, slab.depth);
                slabDummy.updateMatrix();
                footpathBase.setMatrixAt(index, slabDummy.matrix);
            });
            footpathBase.instanceMatrix.needsUpdate = true;
            footpathBase.frustumCulled = false;
            footpathBase.receiveShadow = true;
            this.scene.add(footpathBase);

            const curbMesh = new THREE.InstancedMesh(
                new THREE.BoxGeometry(1, 0.2, curbWidth),
                new THREE.MeshStandardMaterial({ color: 0x47423b, roughness: 0.94 }),
                curbPlacements.length
            );
            const curbDummy = new THREE.Object3D();
            curbPlacements.forEach((curb, index) => {
                curbDummy.position.set(curb.x, 0.6, curb.z);
                curbDummy.rotation.set(0, curb.rotation, 0);
                curbDummy.scale.set(curb.length, 1, 1);
                curbDummy.updateMatrix();
                curbMesh.setMatrixAt(index, curbDummy.matrix);
            });
            curbMesh.instanceMatrix.needsUpdate = true;
            curbMesh.frustumCulled = false;
            curbMesh.receiveShadow = true;
            this.scene.add(curbMesh);

            const footpathMat = new THREE.MeshStandardMaterial({
                color: 0x766e63,
                map: this.cobblestoneTexture,
                normalMap: this.cobblestoneNormal,
                normalScale: new THREE.Vector2(0.25, 0.25),
                roughness: 0.92,
                metalness: 0.0
            });
            footpathMat.map.encoding = THREE.sRGBEncoding;
            const footpaths = new THREE.Mesh(this._createFlatSurfaceGeometry(footpathQuads), footpathMat);
            footpaths.position.y = 0.70;
            footpaths.receiveShadow = true;
            this.scene.add(footpaths);
        }

        _generateEnvironmentModels() {
            if (typeof THREE.GLTFLoader !== 'function') {
                console.error('GLTFLoader is unavailable; skipping Quaternius environment models.');
                return;
            }

            const buildingAssets = [
                {
                    file: 'buildings/House1.glb',
                    name: 'Riverside Cottage',
                    type: 'residential',
                    height: 14,
                    placements: [
                        { x: -300, z: 450, rotation: 0 },
                        { x: 300, z: 750, rotation: Math.PI },
                        { x: -300, z: 510, rotation: 0 },
                        { x: 300, z: 570, rotation: Math.PI },
                        { x: -300, z: 630, rotation: 0 },
                        { x: 300, z: 690, rotation: Math.PI },
                        { x: -180, z: 660, rotation: 0 }
                    ]
                },
                {
                    file: 'buildings/House2.glb',
                    name: 'Brick Terrace House',
                    type: 'residential',
                    height: 14,
                    placements: [
                        { x: 300, z: 450, rotation: 0 },
                        { x: -300, z: 750, rotation: Math.PI },
                        { x: 300, z: 510, rotation: 0 },
                        { x: -300, z: 570, rotation: Math.PI },
                        { x: 300, z: 630, rotation: 0 },
                        { x: -300, z: 690, rotation: Math.PI },
                        { x: 180, z: 660, rotation: Math.PI }
                    ]
                },
                {
                    file: 'buildings/3Story_Balcony_Mat.glb',
                    name: 'Balcony Apartments',
                    type: 'residential',
                    height: 20,
                    placements: [{ x: -300, z: 600, rotation: 0 }]
                },
                {
                    file: 'buildings/4Story_Wide_2Doors_Roof_Mat.glb',
                    name: 'Four-Storey Tenement',
                    type: 'residential',
                    height: 22,
                    placements: [{ x: 300, z: 600, rotation: Math.PI }]
                }
            ];
            this._loadEnvironmentBuildings(buildingAssets);

            const treeFiles = ['CommonTree_1.glb', 'CommonTree_2.glb', 'BirchTree_1.glb', 'Willow_1.glb'];
            const treeHeights = [10, 11, 12, 10];
            const treePositions = this._createEnvironmentPlacements(32, 18, 0.85, 1.2);
            const treePlacementsByType = treeFiles.map(() => []);
            treePositions.forEach((placement, index) => {
                treePlacementsByType[index % treeFiles.length].push(placement);
            });
            treeFiles.forEach((file, index) => {
                this._loadInstancedEnvironmentModel(
                    'nature/' + file,
                    treeHeights[index],
                    treePlacementsByType[index],
                    false
                );
            });

            const treeExclusion = treePositions.map(placement => ({
                x: placement.x, z: placement.z, radius: 11
            }));
            this._loadInstancedEnvironmentModel(
                'nature/Grass.glb',
                1.1,
                this._createEnvironmentPlacements(320, 3.5, 0.7, 1.35, treeExclusion),
                false
            );
            this._loadInstancedEnvironmentModel(
                'nature/Flowers.glb',
                0.9,
                this._createEnvironmentPlacements(90, 7, 0.65, 1.1, treeExclusion),
                false
            );
            this._loadInstancedEnvironmentModel(
                'nature/Bush_1.glb',
                2.2,
                this._createEnvironmentPlacements(55, 9, 0.75, 1.15, treeExclusion),
                false
            );
        }

        _createEnvironmentPlacements(count, minSpacing, minScale, maxScale, exclusions) {
            const placements = [];
            const reserved = exclusions || [];
            let attempts = 0;

            while (placements.length < count && attempts < count * 30) {
                attempts++;
                const x = -820 + rng() * 1640;
                const z = 100 + rng() * 780;
                const distanceFromOrigin = Math.hypot(x, z);
                if (distanceFromOrigin > 900) continue;
                if (Math.abs(x) < 335 && z >= 310 && z <= 890) continue;
                if (reserved.some(point => Math.hypot(x - point.x, z - point.z) < point.radius)) continue;
                if (placements.some(point => Math.hypot(x - point.x, z - point.z) < minSpacing)) continue;

                const y = this.getTerrainHeightAt(x, z);
                if (y < 0) continue;
                placements.push({
                    x: x,
                    y: y,
                    z: z,
                    rotation: rng() * Math.PI * 2,
                    scale: minScale + rng() * (maxScale - minScale)
                });
            }

            return placements;
        }

        _fitEnvironmentModel(model, targetHeight) {
            const bounds = new THREE.Box3().setFromObject(model);
            const size = bounds.getSize(new THREE.Vector3());
            if (!Number.isFinite(size.y) || size.y <= 0) return null;

            const scale = targetHeight / size.y;
            const center = bounds.getCenter(new THREE.Vector3());
            model.scale.setScalar(scale);
            model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
            model.updateMatrixWorld(true);

            return size.multiplyScalar(scale);
        }

        _getEnvironmentBuildingModel(file) {
            const cached = this.environmentBuildingModelPromises.get(file);
            if (cached) return cached;

            if (typeof THREE.GLTFLoader !== 'function') {
                return Promise.reject(new Error('GLTFLoader is unavailable.'));
            }

            const loader = new THREE.GLTFLoader();
            const promise = new Promise((resolve, reject) => {
                loader.load(
                    'assets/models/environment/quaternius/' + file,
                    gltf => resolve(gltf.scene),
                    undefined,
                    reject
                );
            });
            this.environmentBuildingModelPromises.set(file, promise);
            return promise;
        }

        _loadEnvironmentBuildings(assets) {
            assets.forEach(asset => {
                this._getEnvironmentBuildingModel(asset.file).then(template => {
                    asset.placements.forEach((placement, index) => {
                        const model = template.clone(true);
                        const size = this._fitEnvironmentModel(model, asset.height);
                        if (!size) {
                            console.error('Environment building has invalid dimensions:', asset.file);
                            return;
                        }

                        model.traverse(object => {
                            if (object.isMesh) {
                                object.castShadow = true;
                                object.receiveShadow = true;
                            }
                        });

                        const groundY = this.getTerrainHeightAt(placement.x, placement.z);
                        const group = new THREE.Group();
                        group.position.set(placement.x, groundY, placement.z);
                        group.rotation.y = placement.rotation;
                        const lod = new THREE.LOD();
                        lod.addLevel(model, 0);
                        group.add(lod);
                        this.scene.add(group);
                        this.cameraObstacles.push(group);
                        this.lodObjects.push(lod);

                        let body = null;
                        if (this.physicsWorld && typeof CANNON !== 'undefined') {
                            body = new CANNON.Body({ mass: 0 });
                            body.addShape(new CANNON.Box(new CANNON.Vec3(
                                size.x / 2, size.y / 2, size.z / 2
                            )));
                            body.position.set(
                                placement.x, groundY + size.y / 2, placement.z
                            );
                            body.quaternion.setFromAxisAngle(
                                new CANNON.Vec3(0, 1, 0), placement.rotation
                            );
                            this.physicsWorld.addBody(body);
                        }

                        this.buildings.push({
                            id: 'quaternius-' + asset.file.replace(/[^a-z0-9]+/gi, '-') + '-' + index,
                            name: asset.name,
                            type: asset.type,
                            isShop: false,
                            position: new THREE.Vector3(placement.x, groundY, placement.z),
                            size: size,
                            mesh: group,
                            body: body
                        });
                    });
                }, error => {
                    console.error('Failed to load Quaternius building model:', asset.file, error);
                });
            });
        }

        _loadInstancedEnvironmentModel(file, targetHeight, placements, castShadow) {
            if (!placements.length) return;

            const loader = new THREE.GLTFLoader();
            loader.load('assets/models/environment/quaternius/' + file, gltf => {
                const model = gltf.scene;
                const size = this._fitEnvironmentModel(model, targetHeight);
                if (!size) {
                    console.error('Environment model has invalid dimensions:', file);
                    return;
                }

                model.updateMatrixWorld(true);
                let meshCount = 0;
                model.traverse(object => {
                    if (!object.isMesh || object.isSkinnedMesh) return;
                    const geometry = object.geometry.clone();
                    geometry.applyMatrix4(object.matrixWorld);
                    const instances = new THREE.InstancedMesh(
                        geometry, object.material, placements.length
                    );
                    const dummy = new THREE.Object3D();
                    placements.forEach((placement, index) => {
                        dummy.position.set(placement.x, placement.y, placement.z);
                        dummy.rotation.set(0, placement.rotation, 0);
                        dummy.scale.setScalar(placement.scale);
                        dummy.updateMatrix();
                        instances.setMatrixAt(index, dummy.matrix);
                    });
                    instances.instanceMatrix.needsUpdate = true;
                    instances.frustumCulled = false;
                    instances.castShadow = castShadow;
                    instances.receiveShadow = false;
                    this.scene.add(instances);
                    meshCount++;
                });

                if (meshCount === 0) {
                    console.error('Environment model contains no static meshes:', file);
                }
            }, undefined, error => {
                console.error('Failed to load Quaternius environment model:', file, error);
            });
        }

        _generateStreetLamps(ewZ /*, nsX */) {
            // Cast iron post: tapered cylinder
            const postGeo  = new THREE.CylinderGeometry(0.12, 0.26, 5.8, 8);
            const armGeo   = new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6);
            const globeGeo = new THREE.SphereGeometry(0.42, 10, 10);
            const shadeGeo = new THREE.CylinderGeometry(0.55, 0.3, 0.7, 8, 1, true);

            const postMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5, metalness: 0.85 });
            const globeMat = new THREE.MeshStandardMaterial({
                color: 0xffe8a0,
                emissive: 0xffbb33,
                emissiveIntensity: 1.2,
                roughness: 0.15,
                metalness: 0.0
            });
            const shadeMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5, metalness: 0.7, side: THREE.DoubleSide });

            const dayNight = (window.Game && window.Game.dayNightManager) ? window.Game.dayNightManager : null;
            const quality = window.Game && window.Game.settings ? window.Game.settings.graphicsQuality : 'medium';
            const detailStride = quality === 'high' ? 3 : quality === 'low' ? 18 : 6;
            const detailedLampSlots = [];
            const lampCapacity = ewZ.length * 18;
            const postInstances = new THREE.InstancedMesh(postGeo, postMat, lampCapacity);
            const armInstances = new THREE.InstancedMesh(armGeo, postMat, lampCapacity);
            const globeInstances = new THREE.InstancedMesh(globeGeo, globeMat, lampCapacity);
            const shadeInstances = new THREE.InstancedMesh(shadeGeo, shadeMat, lampCapacity);
            const dummy = new THREE.Object3D();
            let lampIndex = 0;

            for (const z of ewZ) {
                for (let x = -270; x <= 270; x += 30) {
                    if (Math.abs(x) < 5) continue;

                    const lampGroup = new THREE.Group();
                    const side = (Math.abs(x) % 60 < 1) ? 1 : -1;
                    lampGroup.position.set(x, 0.5, z + side * 6);

                    dummy.position.set(x, 3.4, z + side * 6);
                    dummy.rotation.set(0, 0, 0);
                    dummy.updateMatrix();
                    postInstances.setMatrixAt(lampIndex, dummy.matrix);

                    dummy.position.set(x + 0.8, 6.1, z + side * 6);
                    dummy.rotation.set(0, 0, Math.PI / 2);
                    dummy.updateMatrix();
                    armInstances.setMatrixAt(lampIndex, dummy.matrix);

                    dummy.position.set(x + 1.6, 6.1, z + side * 6);
                    dummy.rotation.set(0, 0, 0);
                    dummy.updateMatrix();
                    globeInstances.setMatrixAt(lampIndex, dummy.matrix);

                    dummy.position.set(x + 1.6, 6.4, z + side * 6);
                    dummy.updateMatrix();
                    shadeInstances.setMatrixAt(lampIndex, dummy.matrix);

                    // Warm gas-lamp PointLight
                    const light = new THREE.PointLight(0xffcc44, 1.4, 25, 2);
                    light.position.set(1.6, 5.6, 0);
                    light.castShadow = false;
                    lampGroup.add(light);

                    this.scene.add(lampGroup);
                    this.streetlights.push(light);

                    if (lampIndex % detailStride === 0) {
                        detailedLampSlots.push({ group: lampGroup, light });
                    }
                    lampIndex++;

                    if (dayNight) dayNight.registerStreetLight(light);
                }
            }

            [postInstances, armInstances, globeInstances, shadeInstances].forEach(instances => {
                instances.count = lampIndex;
                instances.instanceMatrix.needsUpdate = true;
                instances.castShadow = false;
                instances.frustumCulled = false;
                this.scene.add(instances);
            });

            this._loadDetailedStreetLamps(detailedLampSlots);
        }

        _loadDetailedStreetLamps(slots) {
            if (!THREE.GLTFLoader) {
                console.error('GLTFLoader is unavailable; using procedural street lamps.');
                return;
            }

            // Poly Haven street_lamp_01 (CC0), using its 1K-texture glTF export.
            const loader = new THREE.GLTFLoader();
            loader.load('assets/models/street_lamp_01/street_lamp_01_1k.gltf', gltf => {
                const bounds = new THREE.Box3().setFromObject(gltf.scene);
                const height = bounds.max.y - bounds.min.y;
                if (!Number.isFinite(height) || height <= 0) {
                    console.error('Street-lamp model has invalid dimensions; keeping procedural lamps.');
                    return;
                }

                const scale = 6.4 / height;
                const center = bounds.getCenter(new THREE.Vector3());
                slots.forEach(({ group, light }) => {
                    const model = gltf.scene.clone(true);
                    model.scale.setScalar(scale);
                    model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
                    model.traverse(object => {
                        if (object.isMesh) {
                            object.castShadow = false;
                            object.receiveShadow = false;
                        }
                    });

                    group.children.slice().forEach(child => {
                        if (!child.isLight) group.remove(child);
                    });
                    group.add(model);
                    light.position.set(0, 5.5, 0);
                });
            }, undefined, error => {
                console.error('Failed to load Poly Haven street-lamp model:', error);
            });
        }

        /* =========================================================================
         * 4. ROW HOUSES — Non-blocky: main body + pitched roof + chimney stacks + window insets
         * ========================================================================= */

        _generateCityRowHouses() {
            const houseMat = new THREE.MeshStandardMaterial({
                map: this.windowBrickTexture,
                normalMap: this.stoneNormal,
                normalScale: new THREE.Vector2(0.5, 0.5),
                color: 0x3d2a1a,
                roughness: 0.85,
                metalness: 0.08
            });
            houseMat.map.repeat.set(1, 2);

            const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e1c22, roughness: 0.92, metalness: 0.0 });
            const chimneyMat = new THREE.MeshStandardMaterial({ color: 0x4a2a1a, roughness: 0.9, metalness: 0.0 });
            const stoneMat  = new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.80, metalness: 0.05 });
            const doorMat   = new THREE.MeshStandardMaterial({ color: 0x1a0e06, roughness: 0.9, metalness: 0.05 });
            const windowMat = new THREE.MeshStandardMaterial({
                color: 0x35444a,
                emissive: 0x1b1308,
                emissiveIntensity: 0.15,
                roughness: 0.32,
                metalness: 0.05
            });
            const windowFrameMat = new THREE.MeshStandardMaterial({ color: 0x21170f, roughness: 0.8 });
            const roofShape = new THREE.Shape();
            roofShape.moveTo(-6.5, 0);
            roofShape.lineTo(6.5, 0);
            roofShape.lineTo(0, 6);
            roofShape.closePath();
            const gableGeo = new THREE.ShapeGeometry(roofShape);
            const gableMat = houseMat.clone();
            gableMat.side = THREE.DoubleSide;
            const roofPlaneGeo = new THREE.BoxGeometry(Math.sqrt(85), 0.3, 10);
            const roofAngle = Math.atan2(6, 7);
            const roofRidgeGeo = new THREE.BoxGeometry(0.35, 0.3, 10);
            const windowPaneGeo = new THREE.BoxGeometry(2.0, 3.2, 0.08);
            const windowVerticalFrameGeo = new THREE.BoxGeometry(0.1, 3.2, 0.12);
            const windowHorizontalFrameGeo = new THREE.BoxGeometry(2.0, 0.1, 0.12);

            const blockZ = [450, 510, 570, 630, 690, 750];
            const blockX = [-210, -150, -90, -30, 30, 90, 150, 210];

            const cameraColliderGeometry = new THREE.BoxGeometry(13, 20, 9);
            const cameraColliderMaterial = new THREE.MeshBasicMaterial({ colorWrite: false });
            const houseLocations = [];
            for (const bz of blockZ) {
                for (const bx of blockX) {
                    if (this._isKeyBuildingLocation(bx, bz)) continue;
                    houseLocations.push({ x: bx, z: bz });

                    const cameraCollider = new THREE.Mesh(
                        cameraColliderGeometry,
                        cameraColliderMaterial
                    );
                    cameraCollider.position.set(bx, 10.5, bz);
                    cameraCollider.updateMatrixWorld(true);
                    this.cameraObstacles.push(cameraCollider);

                    // Physics body
                    if (this.physicsWorld && typeof CANNON !== 'undefined') {
                        const body2 = new CANNON.Body({ mass: 0 });
                        body2.addShape(new CANNON.Box(new CANNON.Vec3(6.5, 10, 4.5)));
                        body2.position.set(bx, 10.5, bz);
                        this.physicsWorld.addBody(body2);
                    }
                }
            }

            const house = new THREE.Group();
            house.position.y = 0.5;

            const body = new THREE.Mesh(new THREE.BoxGeometry(13, 20, 9), houseMat);
            body.position.y = 10;
            body.castShadow = true;
            body.receiveShadow = true;
            house.add(body);

            const leftRoof = new THREE.Mesh(roofPlaneGeo, roofMat);
            leftRoof.position.set(-3.5, 23, 0);
            leftRoof.rotation.z = roofAngle;
            leftRoof.castShadow = true;
            house.add(leftRoof);
            const rightRoof = new THREE.Mesh(roofPlaneGeo, roofMat);
            rightRoof.position.set(3.5, 23, 0);
            rightRoof.rotation.z = -roofAngle;
            rightRoof.castShadow = true;
            house.add(rightRoof);
            const ridge = new THREE.Mesh(roofRidgeGeo, roofMat);
            ridge.position.y = 25.9;
            ridge.castShadow = true;
            house.add(ridge);

            for (const frontZ of [-4.55, 4.55]) {
                const gable = new THREE.Mesh(gableGeo, gableMat);
                gable.position.set(0, 20, frontZ);
                gable.castShadow = true;
                house.add(gable);
            }

            for (const cx of [-3, 3]) {
                const chimney = new THREE.Group();
                chimney.position.set(cx, 21.5, 1);
                const chimneyMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.5, 1.4), chimneyMat);
                chimneyMesh.position.y = 2.25;
                chimneyMesh.castShadow = true;
                const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 1.0, 6), chimneyMat);
                pot.position.y = 5.0;
                chimney.add(chimneyMesh, pot);
                house.add(chimney);
            }

            const doorSurround = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.2, 0.6), stoneMat);
            doorSurround.position.set(0, 3.6, 4.65);
            house.add(doorSurround);
            const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 6.0, 0.4), doorMat);
            door.position.set(0, 3.0, 4.95);
            house.add(door);

            const addWindow = (x, y) => {
                const surround = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.2, 0.5), stoneMat);
                surround.position.set(x, y, 4.65);
                house.add(surround);
                const pane = new THREE.Mesh(windowPaneGeo, windowMat);
                pane.position.set(x, y, 4.94);
                house.add(pane);
                const verticalFrame = new THREE.Mesh(windowVerticalFrameGeo, windowFrameMat);
                verticalFrame.position.set(x, y, 5.01);
                house.add(verticalFrame);
                const horizontalFrame = new THREE.Mesh(windowHorizontalFrameGeo, windowFrameMat);
                horizontalFrame.position.set(x, y, 5.01);
                house.add(horizontalFrame);
            };
            for (let wi = -1; wi <= 1; wi++) addWindow(wi * 4.0, 14);
            for (const wi of [-1, 1]) addWindow(wi * 4.0, 7.5);

            const floorBand = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.22, 0.28), stoneMat);
            floorBand.position.set(0, 10, 4.55);
            house.add(floorBand);
            const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.4, 2.0), stoneMat);
            step.position.set(0, 0.2, 5.5);
            house.add(step);

            house.updateMatrixWorld(true);
            const batches = new Map();
            house.traverse(object => {
                if (!object.isMesh || object.isSkinnedMesh || Array.isArray(object.material)) return;
                const key = object.geometry.uuid + ':' + object.material.uuid;
                let batch = batches.get(key);
                if (!batch) {
                    batch = {
                        mesh: object,
                        instances: new THREE.InstancedMesh(
                            object.geometry, object.material, houseLocations.length
                        )
                    };
                    batches.set(key, batch);
                }

                const localMatrix = object.matrixWorld;
                houseLocations.forEach((location, index) => {
                    const placement = new THREE.Matrix4().makeTranslation(
                        location.x, 0, location.z
                    );
                    batch.instances.setMatrixAt(
                        index,
                        placement.multiply(localMatrix)
                    );
                });
            });

            batches.forEach(batch => {
                const instances = batch.instances;
                instances.castShadow = batch.mesh.castShadow;
                instances.receiveShadow = batch.mesh.receiveShadow;
                instances.frustumCulled = false;
                instances.instanceMatrix.needsUpdate = true;
                this.scene.add(instances);
            });
        }

        _isKeyBuildingLocation(x, z) {
            const reserved = [
                { x: -120, z: 660 }, { x: -210, z: 720 }, { x: 150, z: 720 },
                { x: 0,    z: 750 }, { x: -90,  z: 480 }, { x: 90,  z: 480 },
                { x: 180,  z: 420 }, { x: -60,  z: 540 }, { x: 60,  z: 540 },
                { x: -60,  z: 660 }, { x: 60,   z: 660 }, { x: -180, z: 540 },
                { x: 180,  z: 600 }, { x: -150, z: 420 }, { x: 0,   z: 420 },
                { x: 0,    z: 600 }
            ];
            return reserved.some(r => Math.hypot(x - r.x, z - r.z) < 35);
        }

        _generateBiggerLandmarks() {
            const stoneMat = new THREE.MeshStandardMaterial({
                color: 0x777266, roughness: 0.82, metalness: 0.05
            });
            const darkStoneMat = new THREE.MeshStandardMaterial({
                color: 0x46423b, roughness: 0.88, metalness: 0.08
            });
            const roofMat = new THREE.MeshStandardMaterial({
                color: 0x232028, roughness: 0.9, metalness: 0.08
            });

            const addTower = (x, z, height, width, depth, name) => {
                const groundY = this.getTerrainHeightAt(x, z);
                const group = new THREE.Group();
                group.name = name;
                group.position.set(x, groundY, z);

                const body = new THREE.Mesh(
                    new THREE.BoxGeometry(width, height, depth), stoneMat
                );
                body.position.y = height / 2;
                body.castShadow = true;
                body.receiveShadow = true;
                group.add(body);

                const roof = new THREE.Mesh(
                    new THREE.CylinderGeometry(0, width * 0.72, height * 0.18, 4),
                    roofMat
                );
                roof.position.y = height + height * 0.09;
                roof.rotation.y = Math.PI / 4;
                roof.castShadow = true;
                group.add(roof);

                for (let floor = 8; floor < height - 5; floor += 9) {
                    const band = new THREE.Mesh(
                        new THREE.BoxGeometry(width + 1.2, 0.55, depth + 1.2),
                        darkStoneMat
                    );
                    band.position.y = floor;
                    group.add(band);
                }
                this.scene.add(group);
            };

            // Larger civic skyline around the existing hospital and school.
            addTower(-285, 805, 54, 30, 24, 'Royal Infirmary West Wing');
            addTower(285, 805, 48, 26, 22, 'Grammar School East Block');
            addTower(-420, 390, 64, 34, 28, 'Grimshore Municipal Tower');
            addTower(420, 390, 58, 31, 26, 'Metropolitan Commercial Building');
            addTower(0, 930, 72, 38, 32, 'Central Grand Hall');
        }

        /* =========================================================================
         * 5. KEY BUILDINGS — Distinctive Victorian Gothic Architecture
         * ========================================================================= */

        _generateKeyBuildings() {

            // ── 1. Police Station ────────────────────────────────────────────────
            this._createBuilding({
                id: 'police', name: 'Metropolitan Constabulary (Police)', type: 'police',
                pos: { x: -120, y: 0.5, z: 660 }, size: { x: 42, y: 26, z: 32 },
                color: 0x5c5c5c, roughness: 0.80, metalness: 0.12,
                decor: (g) => {
                    // Portico with 4 columns
                    const colMat = new THREE.MeshStandardMaterial({ color: 0x484848, roughness: 0.75, metalness: 0.1 });
                    const colGeo = new THREE.CylinderGeometry(0.9, 1.1, 14, 10);
                    for (let cx of [-10, -3, 3, 10]) {
                        const col = new THREE.Mesh(colGeo, colMat);
                        col.position.set(cx, 7, 17); col.castShadow = true;
                        g.add(col);
                    }
                    // Pediment triangle
                    const pedGeo = new THREE.CylinderGeometry(0, 14, 4.5, 4);
                    pedGeo.rotateY(Math.PI / 4);
                    const ped = new THREE.Mesh(pedGeo, colMat);
                    ped.position.set(0, 15.5, 17); ped.scale.set(1.08, 1.0, 0.65);
                    g.add(ped);
                    // Blue police lamp
                    const pLight = new THREE.PointLight(0x2255ff, 2.0, 18, 2);
                    pLight.position.set(0, 7, 17);
                    g.add(pLight);
                    const lGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8),
                        new THREE.MeshStandardMaterial({ color: 0x2255ff, emissive: 0x1133cc, emissiveIntensity: 1.5 }));
                    lGlobe.position.set(0, 7, 17);
                    g.add(lGlobe);
                    // Steps
                    for (let s = 0; s < 3; s++) {
                        const step = new THREE.Mesh(new THREE.BoxGeometry(28 - s * 4, 0.5, 2.5),
                            new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.8 }));
                        step.position.set(0, s * 0.5, 18 + s * 2.5);
                        g.add(step);
                    }
                }
            });

            // ── 2. Gaol/Prison ───────────────────────────────────────────────────
            this._createBuilding({
                id: 'gaol', name: 'Grimshore Gaol & Fortress', type: 'gaol',
                pos: { x: -210, y: 0.5, z: 720 }, size: { x: 52, y: 22, z: 42 },
                color: 0x383838, roughness: 0.88, metalness: 0.14,
                decor: (g) => {
                    const fMat = new THREE.MeshStandardMaterial({ color: 0x0e0e0e, metalness: 0.85, roughness: 0.25 });
                    // Corner watchtowers
                    const twrGeo = new THREE.CylinderGeometry(4.5, 5.5, 32, 10);
                    const twrCapGeo = new THREE.ConeGeometry(5.5, 10, 10);
                    const twrMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.9 });
                    const capMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 });
                    for (const [tx, tz] of [[-25, -20], [25, -20], [-25, 20], [25, 20]]) {
                        const tw = new THREE.Mesh(twrGeo, twrMat);
                        tw.position.set(tx, 16, tz); tw.castShadow = true;
                        g.add(tw);
                        const tc = new THREE.Mesh(twrCapGeo, capMat);
                        tc.position.set(tx, 37, tz);
                        g.add(tc);
                        // Battlements (small boxes on top of tower ring)
                        for (let bi = 0; bi < 8; bi++) {
                            const ba = (bi / 8) * Math.PI * 2;
                            const bm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2, 1.6), twrMat);
                            bm.position.set(tx + Math.cos(ba) * 4.2, 32.5, tz + Math.sin(ba) * 4.2);
                            g.add(bm);
                        }
                    }
                    // Iron fence
                    const fence = new THREE.Mesh(new THREE.BoxGeometry(60, 4.5, 50), fMat);
                    fence.position.y = 2.25;
                    g.add(fence);
                }
            });

            // ── 3. Hospital ──────────────────────────────────────────────────────
            this._createBuilding({
                id: 'hospital', name: 'Grimshore Royal Infirmary (Hospital)', type: 'hospital',
                pos: { x: 150, y: 0.5, z: 720 }, size: { x: 62, y: 22, z: 52 },
                color: 0xcfcfc0, roughness: 0.75, metalness: 0.05,
                decor: (g) => {
                    const redCross = new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.4 });
                    const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(16, 1.0, 4.5), redCross);
                    hBar1.position.set(0, 22.5, 0);
                    g.add(hBar1);
                    const hBar2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.0, 16), redCross);
                    hBar2.position.set(0, 22.5, 0);
                    g.add(hBar2);
                    // Ambulance porch canopy
                    const porch = new THREE.Mesh(new THREE.BoxGeometry(22, 10, 12),
                        new THREE.MeshStandardMaterial({ color: 0x8a8a80, roughness: 0.75 }));
                    porch.position.set(0, 5, 32);
                    g.add(porch);
                    // Porch columns
                    const pColGeo = new THREE.CylinderGeometry(0.8, 1.0, 10, 8);
                    const pColMat = new THREE.MeshStandardMaterial({ color: 0xb0b09a, roughness: 0.7 });
                    for (const cx of [-8, 8]) {
                        const pc = new THREE.Mesh(pColGeo, pColMat);
                        pc.position.set(cx, 5, 38);
                        g.add(pc);
                    }
                }
            });

            // ── 4. Mall / Victorian Arcade ───────────────────────────────────────
            this._createBuilding({
                id: 'mall', name: 'The Royal Victorian Arcade (Mall)', type: 'mall',
                pos: { x: 0, y: 0.5, z: 750 }, size: { x: 82, y: 26, z: 62 },
                color: 0xc8b878, roughness: 0.70, metalness: 0.08,
                decor: (g) => {
                    // Barrel-vault glass skylight
                    const glassMat = new THREE.MeshStandardMaterial({
                        color: 0x88ccdd, transparent: true, opacity: 0.55,
                        roughness: 0.08, metalness: 0.3, side: THREE.DoubleSide
                    });
                    const vault = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 78, 20, 1, false, 0, Math.PI), glassMat);
                    vault.rotation.z = Math.PI / 2;
                    vault.position.set(0, 26, 0);
                    g.add(vault);
                    // Grand arched entrance
                    const archMat = new THREE.MeshStandardMaterial({ color: 0x9a8a6a, roughness: 0.75 });
                    const archGeo = new THREE.TorusGeometry(8, 1.2, 8, 20, Math.PI);
                    const arch = new THREE.Mesh(archGeo, archMat);
                    arch.rotation.z = Math.PI;
                    arch.position.set(0, 16, 32);
                    g.add(arch);
                    // Flanking columns
                    const colMat = new THREE.MeshStandardMaterial({ color: 0xb0a080, roughness: 0.70 });
                    const colGeo = new THREE.CylinderGeometry(1.2, 1.5, 22, 10);
                    for (const cx of [-40, -28, 28, 40]) {
                        const c = new THREE.Mesh(colGeo, colMat);
                        c.position.set(cx, 11, 32); c.castShadow = true;
                        g.add(c);
                    }
                }
            });

            // ── 5. Gym ───────────────────────────────────────────────────────────
            this._createBuilding({
                id: 'gym', name: 'Grimshore Pugilist Academy (Gym)', type: 'gym',
                pos: { x: -90, y: 0.5, z: 480 }, size: { x: 32, y: 16, z: 26 },
                color: 0x5a3a2a, roughness: 0.88, metalness: 0.06,
                decor: (g) => {
                    // Pitched roof
                    const r = new THREE.Mesh(new THREE.CylinderGeometry(0, 18, 5, 4),
                        new THREE.MeshStandardMaterial({ color: 0x1e1618, roughness: 0.9 }));
                    r.rotateY(Math.PI / 4); r.position.y = 18.5; r.scale.set(1.0, 1.0, 0.75);
                    g.add(r);
                    // Signboard
                    const sign = new THREE.Mesh(new THREE.BoxGeometry(16, 3.5, 0.6),
                        new THREE.MeshStandardMaterial({ color: 0x1a0a04, roughness: 0.9 }));
                    sign.position.set(0, 12, 14);
                    g.add(sign);
                }
            });

            // ── 6. School ────────────────────────────────────────────────────────
            this._createBuilding({
                id: 'school', name: 'Grimshore Grammar School', type: 'school',
                pos: { x: 90, y: 0.5, z: 480 }, size: { x: 52, y: 22, z: 42 },
                color: 0x8b3a1a, roughness: 0.84, metalness: 0.06,
                decor: (g) => {
                    const bMat = new THREE.MeshStandardMaterial({ color: 0x6e2b14, roughness: 0.88 });
                    // Clock tower
                    const belfry = new THREE.Mesh(new THREE.BoxGeometry(10, 16, 10), bMat);
                    belfry.position.set(0, 29, 0);
                    belfry.castShadow = true;
                    g.add(belfry);
                    // Octagonal spire on belfry
                    const spireGeo = new THREE.CylinderGeometry(0, 6, 14, 8);
                    const spire = new THREE.Mesh(spireGeo, new THREE.MeshStandardMaterial({ color: 0x3d1c10, roughness: 0.85 }));
                    spire.position.set(0, 44, 0);
                    g.add(spire);
                    // Clock face circles (N/S/E/W)
                    const clockMat = new THREE.MeshStandardMaterial({ color: 0xd4c090, roughness: 0.5, emissive: 0x332200, emissiveIntensity: 0.3 });
                    for (const [cx, cz, ry] of [[0, 5.1, 0], [0, -5.1, Math.PI], [5.1, 0, Math.PI / 2], [-5.1, 0, -Math.PI / 2]]) {
                        const face = new THREE.Mesh(new THREE.CircleGeometry(3.5, 16), clockMat);
                        face.position.set(cx, 29, cz);
                        face.rotation.y = ry;
                        g.add(face);
                    }
                }
            });

            // ── 7. College ───────────────────────────────────────────────────────
            this._createBuilding({
                id: 'college', name: 'Royal Victorian College', type: 'college',
                pos: { x: 180, y: 0.5, z: 420 }, size: { x: 72, y: 32, z: 52 },
                color: 0x6a6a5a, roughness: 0.82, metalness: 0.10,
                decor: (g) => {
                    const spireMat = new THREE.MeshStandardMaterial({ color: 0x3d3d38, roughness: 0.85, metalness: 0.08 });
                    const octGeo = new THREE.CylinderGeometry(5, 6, 22, 8);
                    const coneGeo = new THREE.ConeGeometry(0, 6, 8);
                    // 4-corner spire towers
                    for (const [tx, tz] of [[-32, -24], [32, -24], [-32, 24], [32, 24]]) {
                        const tw = new THREE.Mesh(octGeo, spireMat);
                        tw.position.set(tx, 43, tz);
                        g.add(tw);
                        const tc = new THREE.Mesh(coneGeo, spireMat);
                        tc.position.set(tx, 55, tz);
                        g.add(tc);
                    }
                    // Colonnaded front entrance
                    const colGeo = new THREE.CylinderGeometry(1.1, 1.3, 24, 10);
                    const colMat = new THREE.MeshStandardMaterial({ color: 0x7a7a68, roughness: 0.8 });
                    for (const cx of [-28, -16, -4, 4, 16, 28]) {
                        const c = new THREE.Mesh(colGeo, colMat);
                        c.position.set(cx, 12, 27);
                        g.add(c);
                    }
                }
            });

            // ── 8. Weapon Shop ───────────────────────────────────────────────────
            this._createBuilding({
                id: 'weapon_shop', name: 'Grimshore Gunsmith & Arms (Weapon Shop)', type: 'weapon_shop', isShop: true,
                pos: { x: -60, y: 0.5, z: 540 }, size: { x: 22, y: 14, z: 17 },
                color: 0x3a2a1a, roughness: 0.92, metalness: 0.05,
                decor: (g) => {
                    // Pitched roof
                    const r = new THREE.Mesh(new THREE.CylinderGeometry(0, 12, 4, 4),
                        new THREE.MeshStandardMaterial({ color: 0x150e08, roughness: 0.95 }));
                    r.rotateY(Math.PI / 4); r.position.y = 16; r.scale.set(1.0, 1.0, 0.76);
                    g.add(r);
                    const sign = new THREE.Mesh(new THREE.BoxGeometry(12, 3, 0.5),
                        new THREE.MeshStandardMaterial({ color: 0x0e0906, roughness: 0.9 }));
                    sign.position.set(0, 11, 9.1);
                    g.add(sign);
                }
            });

            // ── 9. Food/Bakery Shop ──────────────────────────────────────────────
            this._createBuilding({
                id: 'food_shop', name: 'Ye Olde Bakery & Provisions (Food Shop)', type: 'food_shop', isShop: true,
                pos: { x: 60, y: 0.5, z: 540 }, size: { x: 22, y: 14, z: 17 },
                color: 0xd4c89a, roughness: 0.80, metalness: 0.0,
                decor: (g) => {
                    // Pitched roof
                    const r = new THREE.Mesh(new THREE.CylinderGeometry(0, 12, 4, 4),
                        new THREE.MeshStandardMaterial({ color: 0x8a4a22, roughness: 0.9 }));
                    r.rotateY(Math.PI / 4); r.position.y = 16; r.scale.set(1.0, 1.0, 0.76);
                    g.add(r);
                    // Striped awning
                    const awningMat = new THREE.MeshStandardMaterial({ color: 0xaa2222, roughness: 0.8, side: THREE.DoubleSide });
                    for (let i = 0; i < 4; i++) {
                        const strip = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 5), awningMat);
                        strip.position.set(-7.5 + i * 5, 7.0, 10);
                        strip.rotation.x = 0.22;
                        g.add(strip);
                    }
                    // Warm interior glow
                    const glow = new THREE.PointLight(0xff9933, 0.8, 20, 2);
                    glow.position.set(0, 5, 5);
                    g.add(glow);
                }
            });

            // ── 10. Clothes Shop ─────────────────────────────────────────────────
            this._createBuilding({
                id: 'clothes_shop', name: 'Victorian Drapers & Tailors (Clothes Shop)', type: 'clothes_shop', isShop: true,
                pos: { x: -60, y: 0.5, z: 660 }, size: { x: 22, y: 14, z: 17 },
                color: 0x2a4a2a, roughness: 0.88, metalness: 0.04,
                decor: (g) => {
                    const r = new THREE.Mesh(new THREE.CylinderGeometry(0, 12, 4, 4),
                        new THREE.MeshStandardMaterial({ color: 0x0e1e0e, roughness: 0.9 }));
                    r.rotateY(Math.PI / 4); r.position.y = 16; r.scale.set(1.0, 1.0, 0.76);
                    g.add(r);
                    const sign = new THREE.Mesh(new THREE.BoxGeometry(12, 2.8, 0.5),
                        new THREE.MeshStandardMaterial({ color: 0x0a1a0a, roughness: 0.9 }));
                    sign.position.set(0, 10, 9.1);
                    g.add(sign);
                }
            });

            // ── 11. Pubs ─────────────────────────────────────────────────────────
            const pubDefs = [
                { id: 'pub_1', name: 'The Black Dog Pub',       pos: { x: 60,   y: 0.5, z: 660 } },
                { id: 'pub_2', name: 'The Royal Oak Tavern',    pos: { x: -180, y: 0.5, z: 540 } },
                { id: 'pub_3', name: "The Raven's Nest Alehouse", pos: { x: 180, y: 0.5, z: 600 } }
            ];
            for (const p of pubDefs) {
                this._createBuilding({
                    id: p.id, name: p.name, type: 'pub', isShop: true,
                    pos: p.pos, size: { x: 26, y: 16, z: 22 },
                    color: 0x2a1a08, roughness: 0.90, metalness: 0.05,
                    decor: (g) => {
                        const roofMat = new THREE.MeshStandardMaterial({ color: 0x100805, roughness: 0.95 });
                        const r = new THREE.Mesh(new THREE.CylinderGeometry(0, 14, 5, 4), roofMat);
                        r.rotateY(Math.PI / 4); r.position.y = 18.5; r.scale.set(1.0, 1.0, 0.82);
                        g.add(r);
                        // Hanging sign bracket
                        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3),
                            new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.3 }));
                        bracket.position.set(8, 11, 12);
                        g.add(bracket);
                        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(5, 4.5, 0.4),
                            new THREE.MeshStandardMaterial({ color: 0x1a0d04, roughness: 0.9 }));
                        signBoard.position.set(8, 8.5, 12);
                        g.add(signBoard);
                        // Warm pub light
                        const pubLight = new THREE.PointLight(0xff8800, 1.0, 22, 2);
                        pubLight.position.set(0, 5, 10);
                        g.add(pubLight);
                        // Ale barrels
                        for (const bx of [10, 13]) {
                            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 2.8, 10),
                                new THREE.MeshStandardMaterial({ color: 0x4a2a10, roughness: 0.9 }));
                            barrel.position.set(bx, 1.4, 12);
                            barrel.rotation.z = Math.PI / 2;
                            g.add(barrel);
                        }
                    }
                });
            }

            // ── 12. Churches ─────────────────────────────────────────────────────
            const churchDefs = [
                { id: 'church_1', name: "St. Jude's Gothic Cathedral",    pos: { x: -150, y: 0.5, z: 420 } },
                { id: 'church_2', name: "St. Mary's Graveyard Church",    pos: { x: 0,    y: 0.5, z: 420 } }
            ];
            for (const ch of churchDefs) {
                this._createBuilding({
                    id: ch.id, name: ch.name, type: 'church',
                    pos: ch.pos, size: { x: 46, y: 26, z: 36 },
                    color: 0x787878, roughness: 0.82, metalness: 0.10,
                    decor: (g) => {
                        const spMat = new THREE.MeshStandardMaterial({ color: 0x484844, roughness: 0.84, metalness: 0.08 });
                        // Octagonal bell tower body
                        const oct = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 24, 8), spMat);
                        oct.position.set(0, 37, 14);
                        g.add(oct);
                        // Gothic spire: CylinderGeometry(0, 2, 20) on top of octagonal tower
                        const spireGeo = new THREE.CylinderGeometry(0, 7, 28, 8);
                        const spire = new THREE.Mesh(spireGeo, spMat);
                        spire.position.set(0, 63, 14);
                        spire.castShadow = true;
                        g.add(spire);
                        // Cross finial
                        const crossMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.3 });
                        const cv = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4, 0.5), crossMat);
                        cv.position.set(0, 78, 14);
                        g.add(cv);
                        const ch2 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.5, 0.5), crossMat);
                        ch2.position.set(0, 80, 14);
                        g.add(ch2);
                        // Rose window
                        const roseMat = new THREE.MeshStandardMaterial({
                            color: 0x8800aa, emissive: 0x440055, emissiveIntensity: 0.9,
                            roughness: 0.3, transparent: true, opacity: 0.85
                        });
                        const rose = new THREE.Mesh(new THREE.CircleGeometry(5.5, 24), roseMat);
                        rose.position.set(0, 16, 18.1);
                        g.add(rose);
                        // Purple light emanating from rose window
                        const rLight = new THREE.PointLight(0x660088, 1.0, 30, 2);
                        rLight.position.set(0, 16, 15);
                        g.add(rLight);
                        // Buttresses
                        const butMat = new THREE.MeshStandardMaterial({ color: 0x686860, roughness: 0.88 });
                        for (const bx of [-22, 22]) {
                            const but = new THREE.Mesh(new THREE.BoxGeometry(5, 20, 8), butMat);
                            but.position.set(bx, 10, 0);
                            g.add(but);
                        }
                    }
                });
            }

            // ── 13. City Hall — grand dome + columned portico ─────────────────
            this._createBuilding({
                id: 'city_hall', name: 'Grimshore Grand City Hall', type: 'civic',
                pos: { x: 0, y: 0.5, z: 600 }, size: { x: 82, y: 36, z: 62 },
                color: 0x8a7a5a, roughness: 0.75, metalness: 0.12,
                decor: (g) => {
                    // Central dome — SphereGeometry half hemisphere
                    const domeMat = new THREE.MeshStandardMaterial({
                        color: 0x426b58, roughness: 0.55, metalness: 0.45,
                        emissive: 0x0a1a14, emissiveIntensity: 0.2
                    });
                    const domeGeo = new THREE.SphereGeometry(16, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
                    const dome = new THREE.Mesh(domeGeo, domeMat);
                    dome.position.set(0, 36, 0);
                    dome.castShadow = true;
                    g.add(dome);
                    // Dome drum (cylindrical base)
                    const drum = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 6, 20),
                        new THREE.MeshStandardMaterial({ color: 0x9a8a6a, roughness: 0.75 }));
                    drum.position.set(0, 33, 0);
                    g.add(drum);
                    // Flagpole
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 10, 6),
                        new THREE.MeshStandardMaterial({ color: 0xd4a040, metalness: 0.9, roughness: 0.2 }));
                    pole.position.set(0, 58, 0);
                    g.add(pole);
                    // Portico columns
                    const colGeo = new THREE.CylinderGeometry(1.4, 1.7, 22, 10);
                    const colMat = new THREE.MeshStandardMaterial({ color: 0xb0a07a, roughness: 0.70 });
                    for (let cx = -32; cx <= 32; cx += 10.5) {
                        const c = new THREE.Mesh(colGeo, colMat);
                        c.position.set(cx, 11, 33);
                        c.castShadow = true;
                        g.add(c);
                    }
                    // Pediment
                    const pedGeo = new THREE.CylinderGeometry(0, 36, 7, 4);
                    pedGeo.rotateY(Math.PI / 4);
                    const ped = new THREE.Mesh(pedGeo, new THREE.MeshStandardMaterial({ color: 0x9a8a6a, roughness: 0.75 }));
                    ped.position.set(0, 25, 33); ped.scale.set(1.0, 1.0, 0.5);
                    g.add(ped);
                    // Grand steps
                    const stepMat = new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 0.80 });
                    for (let s = 0; s < 4; s++) {
                        const step = new THREE.Mesh(new THREE.BoxGeometry(76 - s * 8, 0.6, 3), stepMat);
                        step.position.set(0, s * 0.6, 34 + s * 3);
                        g.add(step);
                    }
                    // Warm golden dome interior light
                    const domeLight = new THREE.PointLight(0xffdd88, 1.5, 60, 1.8);
                    domeLight.position.set(0, 50, 0);
                    g.add(domeLight);
                }
            });
        }

        _createBuilding(config) {
            const group = new THREE.Group();
            group.position.set(config.pos.x, config.pos.y, config.pos.z);
            if (typeof config.decor === 'function') config.decor(group);

            this.scene.add(group);
            this._loadBuildingVisual(group, config);

            let body = null;
            if (this.physicsWorld && typeof CANNON !== 'undefined') {
                body = new CANNON.Body({ mass: 0 });
                body.addShape(new CANNON.Box(new CANNON.Vec3(
                    config.size.x / 2, config.size.y / 2, config.size.z / 2
                )));
                body.position.set(config.pos.x, config.pos.y + config.size.y / 2, config.pos.z);
                this.physicsWorld.addBody(body);
            }

            const bObj = {
                id: config.id,
                name: config.name,
                type: config.type,
                isShop: !!config.isShop,
                position: new THREE.Vector3(config.pos.x, config.pos.y, config.pos.z),
                size: new THREE.Vector3(config.size.x, config.size.y, config.size.z),
                mesh: group,
                body: body
            };

            this.buildings.push(bObj);
            if (bObj.isShop) this.shops.push(bObj);
            return bObj;
        }

        _loadBuildingVisual(group, config) {
            let file;
            if (config.size.y >= 28 || config.size.x >= 50) {
                file = 'buildings/4Story_Wide_2Doors_Roof_Mat.glb';
            } else if (config.size.y >= 18) {
                file = 'buildings/3Story_Balcony_Mat.glb';
            } else {
                let idValue = 0;
                for (let i = 0; i < config.id.length; i++) {
                    idValue += config.id.charCodeAt(i);
                }
                file = idValue % 2 === 0
                    ? 'buildings/House1.glb'
                    : 'buildings/House2.glb';
            }

            this._getEnvironmentBuildingModel(file).then(template => {
                const fittedTemplate = template.clone(true);
                const fittedSize = this._fitEnvironmentModel(fittedTemplate, config.size.y);
                if (!fittedSize) {
                    console.error('Building model has invalid dimensions:', file, config.id);
                    return;
                }

                const moduleCount = (target, model) => {
                    let count = Math.max(1, Math.ceil(target / (model * 1.45)));
                    while (count > 1 && target / ((count - 1) * model) <= 1.45) {
                        count--;
                    }
                    return count;
                };
                const columns = moduleCount(config.size.x, fittedSize.x);
                const rows = moduleCount(config.size.z, fittedSize.z);
                const tileWidth = config.size.x / columns;
                const tileDepth = config.size.z / rows;

                for (let row = 0; row < rows; row++) {
                    for (let column = 0; column < columns; column++) {
                        const model = template.clone(true);
                        const modelSize = this._fitEnvironmentModel(model, config.size.y);
                        if (!modelSize) {
                            console.error('Building model has invalid dimensions:', file, config.id);
                            return;
                        }

                        const scaleX = tileWidth / modelSize.x;
                        const scaleZ = tileDepth / modelSize.z;
                        model.scale.x *= scaleX;
                        model.scale.z *= scaleZ;
                        model.position.x = model.position.x * scaleX
                            - config.size.x / 2 + tileWidth * (column + 0.5);
                        model.position.z = model.position.z * scaleZ
                            - config.size.z / 2 + tileDepth * (row + 0.5);
                        model.traverse(object => {
                            if (object.isMesh) {
                                object.castShadow = true;
                                object.receiveShadow = true;
                            }
                        });
                        model.updateMatrixWorld(true);
                        group.add(model);
                    }
                }
            }, error => {
                console.error('Failed to load building model:', file, config.id, error);
            });
        }

        /* =========================================================================
         * 6. RAILWAY & TRAIN STATION
         * ========================================================================= */

        _generateRailway() {
            const railMat = new THREE.MeshStandardMaterial({ color: 0x6e7278, metalness: 0.88, roughness: 0.22 });
            const railGeo  = new THREE.BoxGeometry(1800, 0.38, 0.28);

            const r1 = new THREE.Mesh(railGeo, railMat);
            r1.position.set(0, 0.60, 314.1);
            this.scene.add(r1); this.trackMeshes.push(r1);

            const r2 = new THREE.Mesh(railGeo, railMat);
            r2.position.set(0, 0.60, 315.9);
            this.scene.add(r2); this.trackMeshes.push(r2);

            // Sleepers every 5 units
            const sleeperGeo = new THREE.BoxGeometry(1.1, 0.24, 2.8);
            const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x2e1c0d, roughness: 0.95, metalness: 0.0 });
            for (let x = -895; x <= 895; x += 5) {
                const tie = new THREE.Mesh(sleeperGeo, sleeperMat);
                tie.position.set(x, 0.52, 315);
                this.scene.add(tie); this.trackMeshes.push(tie);
            }

            // Train Station
            const stPos = window.CONFIG.RAILWAY_STATION_POS || { x: 300, z: 265 };
            const stGroup = new THREE.Group();
            stGroup.position.set(stPos.x, 0.5, stPos.z);

            // Raised platform — stone surface
            const platMat = new THREE.MeshStandardMaterial({ color: 0x5a5854, roughness: 0.82, metalness: 0.0 });
            const plat = new THREE.Mesh(new THREE.BoxGeometry(130, 2.8, 26), platMat);
            plat.position.y = 1.4; plat.castShadow = true; plat.receiveShadow = true;
            stGroup.add(plat);

            // Victorian iron-and-glass canopy
            const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e2e22, roughness: 0.60, metalness: 0.3 });
            const canopy = new THREE.Mesh(new THREE.BoxGeometry(120, 1.2, 22), canopyMat);
            canopy.position.set(0, 13, 0); canopy.castShadow = true;
            stGroup.add(canopy);

            // Glass panels along canopy
            const glassMat = new THREE.MeshStandardMaterial({
                color: 0x88aacc, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2
            });
            const glassPanels = new THREE.Mesh(new THREE.BoxGeometry(118, 1.1, 20), glassMat);
            glassPanels.position.set(0, 12, 0);
            stGroup.add(glassPanels);

            // Iron pillar supports
            const pillarGeo = new THREE.CylinderGeometry(0.4, 0.5, 11, 8);
            const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0f0f0f, metalness: 0.9, roughness: 0.2 });
            for (let px = -48; px <= 48; px += 32) {
                for (const pz of [-9, 9]) {
                    const p = new THREE.Mesh(pillarGeo, pillarMat);
                    p.position.set(px, 7, pz);
                    stGroup.add(p);
                }
            }

            // Station building at one end
            const stBldg = new THREE.Mesh(new THREE.BoxGeometry(28, 20, 24),
                new THREE.MeshStandardMaterial({ color: 0x6e5e44, roughness: 0.80 }));
            stBldg.position.set(-58, 10, 0); stBldg.castShadow = true;
            stGroup.add(stBldg);
            // Station roof
            const stRoof = new THREE.Mesh(new THREE.CylinderGeometry(0, 15, 6, 4),
                new THREE.MeshStandardMaterial({ color: 0x1e1618, roughness: 0.9 }));
            stRoof.rotateY(Math.PI / 4);
            stRoof.position.set(-58, 23, 0); stRoof.scale.set(1.0, 1.0, 0.86);
            stGroup.add(stRoof);

            this.scene.add(stGroup);

            if (this.physicsWorld && typeof CANNON !== 'undefined') {
                const sb = new CANNON.Body({ mass: 0 });
                sb.addShape(new CANNON.Box(new CANNON.Vec3(65, 1.4, 13)));
                sb.position.set(stPos.x, 1.9, stPos.z);
                this.physicsWorld.addBody(sb);
            }
        }

        /* =========================================================================
         * 7. TRAM TRACKS & TRAM STATION
         * ========================================================================= */

        _generateTramTracks() {
            const railMat = new THREE.MeshStandardMaterial({ color: 0x5a6068, metalness: 0.88, roughness: 0.22 });
            const tramTrackX = 330;
            const railGeo  = new THREE.BoxGeometry(0.22, 0.26, 490);

            const r1 = new THREE.Mesh(railGeo, railMat);
            r1.position.set(tramTrackX - 0.9, 0.56, 600);
            this.scene.add(r1); this.trackMeshes.push(r1);

            const r2 = new THREE.Mesh(railGeo, railMat);
            r2.position.set(tramTrackX + 0.9, 0.56, 600);
            this.scene.add(r2); this.trackMeshes.push(r2);

            const trPos = window.CONFIG.TRAM_STATION_POS || { x: 345, z: 580 };
            const tGroup = new THREE.Group();
            tGroup.position.set(trPos.x, 0.5, trPos.z);

            // Victorian cast-iron shelter
            const shelterMat = new THREE.MeshStandardMaterial({ color: 0x0e1a14, roughness: 0.60, metalness: 0.5 });
            const glassMat   = new THREE.MeshStandardMaterial({ color: 0x88aacc, transparent: true, opacity: 0.5, roughness: 0.1 });

            const roof = new THREE.Mesh(new THREE.BoxGeometry(9, 0.5, 20), shelterMat);
            roof.position.y = 5.5;
            tGroup.add(roof);

            // Shelter side panels
            const side = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 0.3), glassMat);
            side.position.set(0, 2.5, -9.8);
            tGroup.add(side);

            // Iron corner posts
            const postGeo = new THREE.CylinderGeometry(0.22, 0.22, 5.5, 8);
            for (const [px, pz] of [[-3.8, -9], [3.8, -9], [-3.8, 9], [3.8, 9]]) {
                const p = new THREE.Mesh(postGeo, shelterMat);
                p.position.set(px, 2.75, pz);
                tGroup.add(p);
            }

            // Bench
            const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 14),
                new THREE.MeshStandardMaterial({ color: 0x4a2a10, roughness: 0.9 }));
            bench.position.set(0, 0.45, 0);
            tGroup.add(bench);

            this.scene.add(tGroup);
        }

        /* =========================================================================
         * 8. JUNGLE — InstancedMesh trees (500) with layered cone canopies
         * ========================================================================= */

        _generateJungle() {
            const treeCount = 500;

            // Trunk geometry — tapered cylinder
            const trunkGeo = new THREE.CylinderGeometry(0.3, 0.6, 5.0, 8);
            const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2b1a0e, roughness: 0.95, metalness: 0.0 });

            // 3 canopy cone layers for each tree (simulate layered foliage)
            const cone1Geo = new THREE.ConeGeometry(3.5, 4.5, 8); // bottom layer
            const cone2Geo = new THREE.ConeGeometry(2.8, 4.0, 8); // middle layer
            const cone3Geo = new THREE.ConeGeometry(2.0, 3.5, 8); // top layer
            const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1a4a1a, roughness: 0.88, metalness: 0.0 });

            const trunkIM  = new THREE.InstancedMesh(trunkGeo, trunkMat,  treeCount);
            const cone1IM  = new THREE.InstancedMesh(cone1Geo, canopyMat, treeCount);
            const cone2IM  = new THREE.InstancedMesh(cone2Geo, canopyMat, treeCount);
            const cone3IM  = new THREE.InstancedMesh(cone3Geo, canopyMat, treeCount);
            trunkIM.castShadow = false;
            cone1IM.castShadow = false;
            cone2IM.castShadow = false;
            cone3IM.castShadow = false;

            const dummy = new THREE.Object3D();
            let idx = 0;

            for (let i = 0; i < treeCount * 2 && idx < treeCount; i++) {
                const x = -580 + rng() * 1160;
                const z = -680 + rng() * 620;

                if (Math.abs(x) < 18) continue;
                if (Math.hypot(x, z - (-400)) < 120) continue;
                if (Math.hypot(x - (-700), z - (-600)) < 155) continue;

                const y  = this.getTerrainHeightAt(x, z);
                const sc2 = 0.75 + rng() * 0.65;
                const ry  = rng() * Math.PI * 2;

                // Trunk
                dummy.position.set(x, y + 2.5 * sc2, z);
                dummy.scale.set(sc2, sc2, sc2);
                dummy.rotation.y = ry;
                dummy.updateMatrix();
                trunkIM.setMatrixAt(idx, dummy.matrix);

                // Canopy layer 1 (bottom)
                dummy.position.set(x + (rng() - 0.5) * 0.6, y + 5.5 * sc2, z + (rng() - 0.5) * 0.6);
                dummy.updateMatrix();
                cone1IM.setMatrixAt(idx, dummy.matrix);

                // Canopy layer 2 (middle, offset +2)
                dummy.position.set(x + (rng() - 0.5) * 0.4, y + 7.8 * sc2, z + (rng() - 0.5) * 0.4);
                dummy.scale.set(sc2 * 0.9, sc2 * 0.9, sc2 * 0.9);
                dummy.updateMatrix();
                cone2IM.setMatrixAt(idx, dummy.matrix);

                // Canopy layer 3 (top)
                dummy.position.set(x + (rng() - 0.5) * 0.3, y + 9.8 * sc2, z + (rng() - 0.5) * 0.3);
                dummy.scale.set(sc2 * 0.75, sc2 * 0.75, sc2 * 0.75);
                dummy.updateMatrix();
                cone3IM.setMatrixAt(idx, dummy.matrix);

                // Color variation
                const green = new THREE.Color(0x1a4a1a).offsetHSL(
                    (rng() - 0.5) * 0.08, (rng() - 0.5) * 0.12, (rng() - 0.5) * 0.08
                );
                cone1IM.setColorAt(idx, green);
                cone2IM.setColorAt(idx, green.clone().offsetHSL(0, 0, 0.04));
                cone3IM.setColorAt(idx, green.clone().offsetHSL(0, 0, 0.08));

                this.trees.push({ position: new THREE.Vector3(x, y, z), radius: 2.8 * sc2 });
                idx++;
            }

            trunkIM.count = idx; cone1IM.count = idx; cone2IM.count = idx; cone3IM.count = idx;
            trunkIM.instanceMatrix.needsUpdate = true;
            cone1IM.instanceMatrix.needsUpdate = true;
            cone2IM.instanceMatrix.needsUpdate = true;
            cone3IM.instanceMatrix.needsUpdate = true;
            if (cone1IM.instanceColor) cone1IM.instanceColor.needsUpdate = true;
            if (cone2IM.instanceColor) cone2IM.instanceColor.needsUpdate = true;
            if (cone3IM.instanceColor) cone3IM.instanceColor.needsUpdate = true;

            this.scene.add(trunkIM);
            this.scene.add(cone1IM);
            this.scene.add(cone2IM);
            this.scene.add(cone3IM);

            this._generateUnderbrush();
            this._generateJunglePath();
            this._generateJungleObstacles();
            this._loadJungleEnvironmentModels();
        }

        _loadJungleEnvironmentModels() {
            if (typeof THREE.GLTFLoader !== 'function') return;

            const clearings = [{ x: 0, z: -400, radius: 140 }];
            const existingTreeExclusions = this.trees.map(tree => ({
                x: tree.position.x,
                z: tree.position.z,
                radius: tree.radius + 5
            })).concat(clearings);
            const treeFiles = ['CommonTree_1.glb', 'CommonTree_2.glb', 'BirchTree_1.glb', 'Willow_1.glb'];
            const treeHeights = [10, 11, 12, 10];
            const treePlacements = this._createJungleEnvironmentPlacements(
                36, 18, 0.8, 1.2, existingTreeExclusions
            );
            const placementsByType = treeFiles.map(() => []);

            treePlacements.forEach((placement, index) => {
                placementsByType[index % treeFiles.length].push(placement);
            });
            treeFiles.forEach((file, index) => {
                this._loadInstancedEnvironmentModel(
                    'nature/' + file,
                    treeHeights[index],
                    placementsByType[index],
                    false
                );
            });

            const understoryExclusions = existingTreeExclusions.concat(
                treePlacements.map(placement => ({
                    x: placement.x,
                    z: placement.z,
                    radius: 12
                }))
            );
            this._loadInstancedEnvironmentModel(
                'nature/Bush_1.glb',
                2.2,
                this._createJungleEnvironmentPlacements(28, 8, 0.75, 1.15, understoryExclusions),
                false
            );
            this._loadInstancedEnvironmentModel(
                'nature/Flowers.glb',
                0.9,
                this._createJungleEnvironmentPlacements(48, 5, 0.7, 1.1, understoryExclusions),
                false
            );
            this._loadInstancedEnvironmentModel(
                'nature/Grass.glb',
                1.1,
                this._createJungleEnvironmentPlacements(120, 3.5, 0.7, 1.3, understoryExclusions),
                false
            );
        }

        _createJungleEnvironmentPlacements(count, minSpacing, minScale, maxScale, exclusions) {
            const placements = [];
            let attempts = 0;

            while (placements.length < count && attempts < count * 30) {
                attempts++;
                const x = -560 + rng() * 1120;
                const z = -670 + rng() * 570;
                if (Math.abs(x) < 24) continue;
                if (exclusions.some(point => Math.hypot(x - point.x, z - point.z) < point.radius)) continue;
                if (placements.some(point => Math.hypot(x - point.x, z - point.z) < minSpacing)) continue;

                const y = this.getTerrainHeightAt(x, z);
                if (y < 0) continue;
                placements.push({
                    x: x,
                    y: y,
                    z: z,
                    rotation: rng() * Math.PI * 2,
                    scale: minScale + rng() * (maxScale - minScale)
                });
            }

            return placements;
        }

        _generateUnderbrush() {
            const bushGeo = new THREE.SphereGeometry(1.5, 7, 6);
            const bushMat = new THREE.MeshStandardMaterial({ color: 0x213218, roughness: 0.92, metalness: 0.0 });
            const bushIM  = new THREE.InstancedMesh(bushGeo, bushMat, 180);
            const dummy   = new THREE.Object3D();
            let bIdx = 0;

            for (let i = 0; i < 360 && bIdx < 180; i++) {
                const x = -550 + rng() * 1100;
                const z = -660 + rng() * 600;
                if (Math.abs(x) < 14) continue;
                if (Math.hypot(x, z - (-400)) < 90) continue;

                const y = this.getTerrainHeightAt(x, z);
                dummy.position.set(x, y + 0.6, z);
                dummy.rotation.y = rng() * Math.PI;
                dummy.scale.set(0.8 + rng() * 0.6, 0.6 + rng() * 0.4, 0.8 + rng() * 0.6);
                dummy.updateMatrix();
                bushIM.setMatrixAt(bIdx++, dummy.matrix);
            }
            bushIM.count = bIdx;
            bushIM.instanceMatrix.needsUpdate = true;
            this.scene.add(bushIM);
        }

        _generateJunglePath() {
            const pathMat = new THREE.MeshStandardMaterial({ color: 0x241d16, roughness: 0.95, metalness: 0.0 });
            for (let z = 0; z >= -340; z -= 18) {
                const y = this.getTerrainHeightAt(0, z);
                const strip = new THREE.Mesh(new THREE.PlaneGeometry(14, 20), pathMat);
                strip.rotateX(-Math.PI / 2);
                strip.position.set(0, y + 0.06, z);
                strip.receiveShadow = true;
                this.scene.add(strip);
            }
        }

        _generateJungleObstacles() {
            // Fallen logs
            const logMat = new THREE.MeshStandardMaterial({ color: 0x3b2514, roughness: 0.95, metalness: 0.0 });
            for (let i = 0; i < 20; i++) {
                const lx = -450 + rng() * 900;
                const lz = -650 + rng() * 550;
                if (Math.abs(lx) < 20 || Math.hypot(lx, lz - (-400)) < 110) continue;

                const ly = this.getTerrainHeightAt(lx, lz);
                const len = 6 + rng() * 6;
                const logGeo = new THREE.CylinderGeometry(0.5 + rng() * 0.3, 0.6 + rng() * 0.3, len, 8);
                logGeo.rotateZ(Math.PI / 2);
                const log = new THREE.Mesh(logGeo, logMat);
                log.position.set(lx, ly + 0.5, lz);
                log.rotation.y = rng() * Math.PI;
                log.castShadow = true;
                this.scene.add(log);
                this.obstacles.push(log);

                if (this.physicsWorld && typeof CANNON !== 'undefined') {
                    const body = new CANNON.Body({ mass: 0 });
                    body.addShape(new CANNON.Box(new CANNON.Vec3(len / 2, 0.5, 0.5)));
                    body.position.set(lx, ly + 0.5, lz);
                    this.physicsWorld.addBody(body);
                }
            }

            // Standing stones (menhirs) — slightly irregular shapes
            const stoneMat = new THREE.MeshStandardMaterial({
                color: 0x3a3836, roughness: 0.92, metalness: 0.05,
                normalMap: this.stoneNormal, normalScale: new THREE.Vector2(1.0, 1.0)
            });
            for (let i = 0; i < 16; i++) {
                const sx = -420 + rng() * 840;
                const sz = -620 + rng() * 520;
                if (Math.abs(sx) < 20 || Math.hypot(sx, sz - (-400)) < 110) continue;

                const sy = this.getTerrainHeightAt(sx, sz);
                const h  = 5 + rng() * 4;
                const stoneGeo = new THREE.BoxGeometry(1.8 + rng() * 0.8, h, 1.8 + rng() * 0.8);
                const stone = new THREE.Mesh(stoneGeo, stoneMat);
                stone.position.set(sx, sy + h / 2, sz);
                stone.rotation.y = rng() * Math.PI;
                stone.rotation.z = (rng() - 0.5) * 0.15;
                stone.castShadow = true;
                this.scene.add(stone);
                this.obstacles.push(stone);

                if (this.physicsWorld && typeof CANNON !== 'undefined') {
                    const body = new CANNON.Body({ mass: 0 });
                    body.addShape(new CANNON.Box(new CANNON.Vec3(1.1, h / 2, 1.1)));
                    body.position.set(sx, sy + h / 2, sz);
                    this.physicsWorld.addBody(body);
                }
            }
        }

        /* =========================================================================
         * 9. HAUNTED MANSION
         * ========================================================================= */

        _generateHauntedMansion() {
            const mPos = window.CONFIG.MANSION_POS || { x: 0, z: -400 };
            const mansionY = this.getTerrainHeightAt(mPos.x, mPos.z);
            const mg = new THREE.Group();
            mg.position.set(mPos.x, mansionY, mPos.z);

            const mainMat = new THREE.MeshStandardMaterial({
                color: 0x242424, roughness: 0.95, metalness: 0.06,
                normalMap: this.stoneNormal, normalScale: new THREE.Vector2(0.8, 0.8)
            });
            const towerMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.92, metalness: 0.08 });
            const spireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.85, metalness: 0.1 });
            const ironMat  = new THREE.MeshStandardMaterial({ color: 0x0e0e0e, metalness: 0.90, roughness: 0.22 });

            // Main building body
            const mainMesh = new THREE.Mesh(new THREE.BoxGeometry(62, 32, 52), mainMat);
            mainMesh.position.y = 16; mainMesh.castShadow = true; mainMesh.receiveShadow = true;
            mg.add(mainMesh);

            // Central roof ridge
            const ridgeGeo = new THREE.CylinderGeometry(0, 32, 8, 4);
            ridgeGeo.rotateY(Math.PI / 4);
            const ridge = new THREE.Mesh(ridgeGeo, spireMat);
            ridge.position.set(0, 36, 0); ridge.scale.set(1.0, 1.0, 0.85);
            mg.add(ridge);

            // Battlements along the main roof edge
            const battleMat = new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.95 });
            const battGeo = new THREE.BoxGeometry(2.5, 3.0, 2.5);
            // Along front face
            for (let bx = -28; bx <= 28; bx += 7) {
                const b = new THREE.Mesh(battGeo, battleMat);
                b.position.set(bx, 32.5, 26.5);
                mg.add(b);
            }
            // Along back face
            for (let bx = -28; bx <= 28; bx += 7) {
                const b = new THREE.Mesh(battGeo, battleMat);
                b.position.set(bx, 32.5, -26.5);
                mg.add(b);
            }

            // Corner towers (octagonal cylinders)
            const towerGeo = new THREE.CylinderGeometry(7, 8, 54, 8);
            const towerSpireGeo = new THREE.ConeGeometry(8, 22, 8);
            const towerPositions = [[-32, 28], [32, 28], [-32, -28], [32, -28]];
            for (const [tx, tz] of towerPositions) {
                const tw = new THREE.Mesh(towerGeo, towerMat);
                tw.position.set(tx, 27, tz); tw.castShadow = true;
                mg.add(tw);
                const sp = new THREE.Mesh(towerSpireGeo, spireMat);
                sp.position.set(tx, 65, tz);
                mg.add(sp);
                // Battlements on top of each tower
                for (let bi = 0; bi < 8; bi++) {
                    const ba = (bi / 8) * Math.PI * 2;
                    const batt = new THREE.Mesh(battGeo, battleMat);
                    batt.position.set(tx + Math.cos(ba) * 7.5, 55, tz + Math.sin(ba) * 7.5);
                    mg.add(batt);
                }
            }

            // Arched gothic windows as dark glowing planes
            const winMat = new THREE.MeshStandardMaterial({
                color: 0x180a28,
                emissive: 0x440066,
                emissiveIntensity: 1.1,
                roughness: 0.2,
                transparent: true,
                opacity: 0.9
            });
            // Front windows (with stone arch surrounds)
            const archSurroundMat = new THREE.MeshStandardMaterial({ color: 0x303030, roughness: 0.88 });
            for (let wx = -20; wx <= 20; wx += 10) {
                for (let wy = 8; wy <= 24; wy += 10) {
                    // Stone surround
                    const sur = new THREE.Mesh(new THREE.BoxGeometry(5.5, 11, 0.8), archSurroundMat);
                    sur.position.set(wx, wy, 26.4);
                    mg.add(sur);
                    // Window glass
                    const win = new THREE.Mesh(new THREE.PlaneGeometry(4, 9), winMat);
                    win.position.set(wx, wy, 26.6);
                    mg.add(win);
                    // Arch (TorusGeometry half circle on top)
                    const archGeo = new THREE.TorusGeometry(2, 0.4, 6, 12, Math.PI);
                    const archMesh = new THREE.Mesh(archGeo, archSurroundMat);
                    archMesh.position.set(wx, wy + 4.5, 26.4);
                    archMesh.rotation.z = Math.PI;
                    mg.add(archMesh);
                }
            }

            // Iron gate
            const gate = new THREE.Mesh(new THREE.BoxGeometry(22, 10, 1.2), ironMat);
            gate.position.set(0, 5, 42);
            mg.add(gate);
            // Gate bars (vertical iron rods)
            for (let gx = -9; gx <= 9; gx += 3) {
                const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 10, 6), ironMat);
                bar.position.set(gx, 5, 42.1);
                mg.add(bar);
            }

            // Mansion entrance porch with columns
            const porchColMat = new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.9 });
            const porchColGeo = new THREE.CylinderGeometry(1.0, 1.2, 14, 8);
            for (const cx of [-10, 10]) {
                const pc = new THREE.Mesh(porchColGeo, porchColMat);
                pc.position.set(cx, 7, 36);
                mg.add(pc);
            }
            const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(28, 1.5, 10),
                new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }));
            porchRoof.position.set(0, 15, 36);
            mg.add(porchRoof);

            // Eerie purple entrance light
            this.mansionLight = new THREE.PointLight(0x6600cc, 2.5, 60, 1.5);
            this.mansionLight.position.set(0, 10, 32);
            mg.add(this.mansionLight);

            // Additional blue-purple moonlight from above
            const moonLight = new THREE.PointLight(0x2200aa, 1.2, 100, 1.5);
            moonLight.position.set(0, 80, 0);
            mg.add(moonLight);

            this.scene.add(mg);

            this._generateGraveyard(mPos.x, mansionY, mPos.z);
            this._generateDeadTrees(mPos.x, mansionY, mPos.z);
            this._generateGhostParticles(mPos.x, mansionY, mPos.z);

            // Physics bodies
            if (this.physicsWorld && typeof CANNON !== 'undefined') {
                const mb = new CANNON.Body({ mass: 0 });
                mb.addShape(new CANNON.Box(new CANNON.Vec3(31, 16, 26)));
                mb.position.set(mPos.x, mansionY + 16, mPos.z);
                this.physicsWorld.addBody(mb);
                for (const [tx, tz] of towerPositions) {
                    const tb = new CANNON.Body({ mass: 0 });
                    tb.addShape(new CANNON.Box(new CANNON.Vec3(7.5, 27, 7.5)));
                    tb.position.set(mPos.x + tx, mansionY + 27, mPos.z + tz);
                    this.physicsWorld.addBody(tb);
                }
            }

            this.mansion = {
                id: 'mansion', name: 'The Haunted Mansion', type: 'mansion',
                position: new THREE.Vector3(mPos.x, mansionY, mPos.z),
                size: new THREE.Vector3(62, 32, 52),
                mesh: mg
            };
            this.buildings.push(this.mansion);
        }

        _generateGraveyard(mx, my, mz) {
            const graveMat = new THREE.MeshStandardMaterial({
                color: 0x3e3c3a, roughness: 0.95, metalness: 0.05,
                normalMap: this.stoneNormal, normalScale: new THREE.Vector2(0.8, 0.8)
            });
            // Instanced gravestones (all similar) — InstancedMesh for performance
            const count = 32;
            const graveGeo = new THREE.BoxGeometry(1.8, 2.8, 0.6);
            // Add arch top to gravestone
            const graveIM = new THREE.InstancedMesh(graveGeo, graveMat, count);
            graveIM.castShadow = true;
            const dummy = new THREE.Object3D();
            for (let i = 0; i < count; i++) {
                const gx = mx - 44 - rng() * 36;
                const gz = mz - 18 + rng() * 55;
                const gy = this.getTerrainHeightAt(gx, gz);
                dummy.position.set(gx, gy + 1.4, gz);
                dummy.rotation.y = (rng() - 0.5) * 0.6;
                dummy.rotation.z = (rng() - 0.5) * 0.25;
                dummy.scale.setScalar(1);
                dummy.updateMatrix();
                graveIM.setMatrixAt(i, dummy.matrix);
            }
            graveIM.instanceMatrix.needsUpdate = true;
            this.scene.add(graveIM);

            // Iron fence around graveyard
            const fMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, metalness: 0.88, roughness: 0.24 });
            const fence = new THREE.Mesh(new THREE.BoxGeometry(50, 3.2, 65), fMat);
            fence.position.set(mx - 62, my + 1.6, mz + 10);
            this.scene.add(fence);
            // Fence rails
            for (let fi = 0; fi < 10; fi++) {
                const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.0, 6), fMat);
                rail.position.set(mx - 62 - 23 + fi * 5, my + 1.5, mz - 23);
                this.scene.add(rail);
            }

            // Mausoleum / tomb structure in center of graveyard
            const mausGeo = new THREE.BoxGeometry(10, 8, 10);
            const mausMat = new THREE.MeshStandardMaterial({ color: 0x444240, roughness: 0.88 });
            const mausoleum = new THREE.Mesh(mausGeo, mausMat);
            mausoleum.position.set(mx - 62, my + 4, mz + 10);
            mausoleum.castShadow = true;
            this.scene.add(mausoleum);
            // Mausoleum peaked roof
            const mausRoof = new THREE.Mesh(new THREE.CylinderGeometry(0, 6, 5, 4),
                new THREE.MeshStandardMaterial({ color: 0x1e1c1a, roughness: 0.9 }));
            mausRoof.rotateY(Math.PI / 4);
            mausRoof.position.set(mx - 62, my + 10.5, mz + 10);
            this.scene.add(mausRoof);

            this._loadGothicStatue(mx - 84, mz + 10);
        }

        _loadGothicStatue(x, z) {
            if (!THREE.GLTFLoader) {
                console.error('GLTFLoader is unavailable; skipping Poly Haven gothic statue.');
                return;
            }

            const loader = new THREE.GLTFLoader();
            loader.load('assets/models/gothic_statue/gothic_statue_1k.gltf', gltf => {
                const bounds = new THREE.Box3().setFromObject(gltf.scene);
                const height = bounds.max.y - bounds.min.y;
                if (!Number.isFinite(height) || height <= 0) {
                    console.error('Gothic statue model has invalid dimensions.');
                    return;
                }

                const scale = 4.5 / height;
                const center = bounds.getCenter(new THREE.Vector3());
                const statue = gltf.scene.clone(true);
                statue.scale.setScalar(scale);
                statue.position.set(
                    x - center.x * scale,
                    this.getTerrainHeightAt(x, z) - bounds.min.y * scale,
                    z - center.z * scale
                );
                statue.traverse(object => {
                    if (object.isMesh) {
                        object.castShadow = true;
                        object.receiveShadow = true;
                    }
                });
                this.scene.add(statue);
            }, undefined, error => {
                console.error('Failed to load Poly Haven gothic statue:', error);
            });
        }

        _generateDeadTrees(mx, my, mz) {
            const deadMat = new THREE.MeshStandardMaterial({ color: 0x1e1c1a, roughness: 0.96, metalness: 0.0 });
            for (let i = 0; i < 20; i++) {
                const angle = (i / 20) * Math.PI * 2;
                const rad = 58 + rng() * 28;
                const tx = mx + Math.cos(angle) * rad;
                const tz = mz + Math.sin(angle) * rad;
                const ty = this.getTerrainHeightAt(tx, tz);

                const dtG = new THREE.Group();
                dtG.position.set(tx, ty, tz);

                // Trunk
                const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.7, 11, 7), deadMat);
                trunk.position.y = 5.5;
                trunk.rotation.z = (rng() - 0.5) * 0.2;
                dtG.add(trunk);

                // Gnarled branches (4–6 per tree)
                const branchCount = 3 + Math.floor(rng() * 4);
                for (let b = 0; b < branchCount; b++) {
                    const ba = rng() * Math.PI * 2;
                    const bl = 2.5 + rng() * 4;
                    const bGeo = new THREE.CylinderGeometry(0.1, 0.25, bl, 5);
                    const branch = new THREE.Mesh(bGeo, deadMat);
                    const bh = 7 + rng() * 3;
                    branch.position.set(Math.cos(ba) * 1.2, bh, Math.sin(ba) * 1.2);
                    branch.rotation.z = (rng() - 0.5) * 1.4;
                    branch.rotation.y = ba;
                    dtG.add(branch);
                }

                this.scene.add(dtG);
            }
        }

        _generateGhostParticles(mx, my, mz) {
            const count = this.ghostParticleCount;
            const geo = new THREE.BufferGeometry();
            const positions = new Float32Array(count * 3);
            const colors    = new Float32Array(count * 3);
            this.ghostParticleSpeeds = new Float32Array(count);

            for (let i = 0; i < count; i++) {
                positions[i * 3 + 0] = mx + (rng() - 0.5) * 90;
                positions[i * 3 + 1] = my + 2 + rng() * 30;
                positions[i * 3 + 2] = mz + (rng() - 0.5) * 90;

                const isPurple = rng() > 0.35;
                colors[i * 3 + 0] = isPurple ? 0.72 : 0.92;
                colors[i * 3 + 1] = isPurple ? 0.28 : 0.90;
                colors[i * 3 + 2] = 1.0;

                this.ghostParticleSpeeds[i] = 0.7 + rng() * 1.6;
            }

            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geo.setAttribute('color',    new THREE.BufferAttribute(colors,    3));

            const pMat = new THREE.PointsMaterial({
                size: 2.0, vertexColors: true,
                transparent: true, opacity: 0.72,
                blending: THREE.AdditiveBlending, depthWrite: false
            });

            this.ghostParticles = new THREE.Points(geo, pMat);
            this.ghostParticlePositions = positions;
            this.scene.add(this.ghostParticles);
        }

        /* =========================================================================
         * 10. BEACHES, PIER & BOATS
         * ========================================================================= */

        _generateBeaches() {
            // Pier
            const pierMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.92, metalness: 0.0 });
            const pier = new THREE.Mesh(new THREE.BoxGeometry(11, 1.4, 95), pierMat);
            pier.position.set(0, 0.7, -830);
            pier.castShadow = true; pier.receiveShadow = true;
            this.scene.add(pier);

            // Pier planks detail
            const plankMat = new THREE.MeshStandardMaterial({ color: 0x2e1c0d, roughness: 0.95 });
            for (let pz = -785; pz >= -875; pz -= 5) {
                const plank = new THREE.Mesh(new THREE.BoxGeometry(10, 0.18, 2.8), plankMat);
                plank.position.set(0, 1.44, pz);
                this.scene.add(plank);
            }

            // Wooden pilings
            const pileGeo = new THREE.CylinderGeometry(0.45, 0.6, 7, 7);
            const pileMat = new THREE.MeshStandardMaterial({ color: 0x1f140b, roughness: 0.95 });
            for (let pz = -790; pz >= -875; pz -= 16) {
                for (const px of [-4.6, 4.6]) {
                    const pile = new THREE.Mesh(pileGeo, pileMat);
                    pile.position.set(px, -1.5, pz);
                    this.scene.add(pile);
                }
            }

            // 3 rowboats — multi-part (hull + seats + oars)
            const boatPositions = [
                { x: -10, z: -845, rot: 0.4 },
                { x:  10, z: -858, rot: -0.3 },
                { x:   0, z: -885, rot: 0.0 }
            ];
            const hullMat  = new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.88 });
            const seatMat  = new THREE.MeshStandardMaterial({ color: 0x3a2210, roughness: 0.92 });

            for (const bp of boatPositions) {
                const bg = new THREE.Group();
                bg.position.set(bp.x, -0.1, bp.z);
                bg.rotation.y = bp.rot;

                // Hull
                const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.6, 8), hullMat);
                hull.position.y = 0;
                bg.add(hull);
                // Bow taper
                const bow = new THREE.Mesh(new THREE.CylinderGeometry(0, 1.6, 2, 6), hullMat);
                bow.rotation.z = Math.PI / 2;
                bow.position.set(0, 0, -5);
                bg.add(bow);
                // Seats
                for (const sz of [-2, 0, 2]) {
                    const seat = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.3, 0.8), seatMat);
                    seat.position.set(0, 0.95, sz);
                    bg.add(seat);
                }

                this.scene.add(bg);
            }

            // Shoreline rocks (DodecahedronGeometry for irregular look)
            const rockMat = new THREE.MeshStandardMaterial({
                color: 0x555555, roughness: 0.95,
                normalMap: this.stoneNormal, normalScale: new THREE.Vector2(1.0, 1.0)
            });
            for (let i = 0; i < 24; i++) {
                const rx = -360 + rng() * 720;
                const rz = -775 - rng() * 60;
                const ry = this.getTerrainHeightAt(rx, rz);
                const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + rng() * 2.0, 0), rockMat);
                rock.position.set(rx, ry + 0.8, rz);
                rock.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
                rock.scale.set(1 + rng() * 0.9, 0.5 + rng() * 0.5, 1 + rng() * 0.9);
                rock.castShadow = true;
                this.scene.add(rock);
            }
        }

        /* =========================================================================
         * 11. AIRPORT
         * ========================================================================= */

        _generateAirport() {
            const ap = window.CONFIG.AIRPORT_POS || { x: -700, z: -600 };

            // Runway
            const runwayMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.84, metalness: 0.0 });
            const runway = new THREE.Mesh(new THREE.PlaneGeometry(32, 520), runwayMat);
            runway.rotateX(-Math.PI / 2);
            runway.position.set(ap.x, 0.33, ap.z);
            runway.receiveShadow = true;
            this.scene.add(runway);

            // Centre-line dashes
            const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd0d0cc, roughness: 0.6 });
            for (let sz = ap.z - 230; sz <= ap.z + 230; sz += 38) {
                const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 16), stripeMat);
                stripe.rotateX(-Math.PI / 2);
                stripe.position.set(ap.x, 0.35, sz);
                this.scene.add(stripe);
            }
            // Edge markings (yellow)
            const edgeMat = new THREE.MeshStandardMaterial({ color: 0xddaa00, roughness: 0.6 });
            for (const ex of [ap.x - 14, ap.x + 14]) {
                for (let sz = ap.z - 230; sz <= ap.z + 230; sz += 20) {
                    const em = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 10), edgeMat);
                    em.rotateX(-Math.PI / 2);
                    em.position.set(ex, 0.35, sz);
                    this.scene.add(em);
                }
            }

            // Control tower — cylindrical base + octagonal cab
            const tGroup = new THREE.Group();
            tGroup.position.set(ap.x + 42, 0.3, ap.z - 65);

            const twrBaseMat = new THREE.MeshStandardMaterial({ color: 0x8a8a7a, roughness: 0.80 });
            const twrBase = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7, 28, 14), twrBaseMat);
            twrBase.position.y = 14; twrBase.castShadow = true;
            tGroup.add(twrBase);

            const cabMat = new THREE.MeshStandardMaterial({ color: 0x445566, roughness: 0.28, metalness: 0.3 });
            const cab = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 16), cabMat);
            cab.position.y = 31; cab.castShadow = true;
            tGroup.add(cab);

            // Control cab windows (glass ring)
            const cabGlassMat = new THREE.MeshStandardMaterial({
                color: 0x88ccff, transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0.3
            });
            const cabGlass = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 6, 20, 1, true), cabGlassMat);
            cabGlass.position.y = 31;
            tGroup.add(cabGlass);

            const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 1, 14), twrBaseMat);
            cabRoof.position.y = 35;
            tGroup.add(cabRoof);

            // Red aviation beacon light on tower
            const beacon = new THREE.PointLight(0xff2200, 3.0, 40, 2);
            beacon.position.y = 36.5;
            tGroup.add(beacon);
            const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8),
                new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: 0xff0000, emissiveIntensity: 2.0 }));
            beaconMesh.position.y = 36.5;
            tGroup.add(beaconMesh);

            this.scene.add(tGroup);

            // Hangar — large curved metal building
            const hangarMat = new THREE.MeshStandardMaterial({ color: 0x484e54, roughness: 0.65, metalness: 0.45 });
            const hangar = new THREE.Mesh(new THREE.BoxGeometry(66, 24, 48), hangarMat);
            hangar.position.set(ap.x + 65, 12.3, ap.z + 44);
            hangar.castShadow = true; hangar.receiveShadow = true;
            this.scene.add(hangar);
            // Hangar curved roof
            const hangarRoofGeo = new THREE.CylinderGeometry(24, 24, 68, 20, 1, false, 0, Math.PI);
            const hangarRoof = new THREE.Mesh(hangarRoofGeo, hangarMat);
            hangarRoof.rotation.z = Math.PI / 2;
            hangarRoof.position.set(ap.x + 65, 24, ap.z + 44);
            this.scene.add(hangarRoof);

            // Wind sock pole
            const wsGeo = new THREE.CylinderGeometry(0.18, 0.18, 10, 6);
            const wsMat = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8, roughness: 0.2 });
            const ws = new THREE.Mesh(wsGeo, wsMat);
            ws.position.set(ap.x + 10, 5.3, ap.z - 50);
            this.scene.add(ws);
            const sock = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.5, 8, 1, true),
                new THREE.MeshStandardMaterial({ color: 0xdd4400, roughness: 0.8, side: THREE.DoubleSide }));
            sock.position.set(ap.x + 10, 11.5, ap.z - 50);
            sock.rotation.z = Math.PI / 2;
            this.scene.add(sock);

            // Physics bodies
            if (this.physicsWorld && typeof CANNON !== 'undefined') {
                const tb = new CANNON.Body({ mass: 0 });
                tb.addShape(new CANNON.Box(new CANNON.Vec3(8, 14, 8)));
                tb.position.set(ap.x + 42, 14.3, ap.z - 65);
                this.physicsWorld.addBody(tb);

                const hb = new CANNON.Body({ mass: 0 });
                hb.addShape(new CANNON.Box(new CANNON.Vec3(33, 12, 24)));
                hb.position.set(ap.x + 65, 12.3, ap.z + 44);
                this.physicsWorld.addBody(hb);
            }
        }

        /* =========================================================================
         * 12. QUERY METHODS
         * ========================================================================= */

        /**
         * Returns building object if position is within radius
         * @param {THREE.Vector3|Object} position
         * @param {number} [radius=15]
         * @returns {Object|null}
         */
        getBuildingAt(position, radius = 15) {
            if (!position) return null;
            const px = position.x || 0, pz = position.z || 0;
            for (const b of this.buildings) {
                if (Math.hypot(px - b.position.x, pz - b.position.z) <= radius) return b;
            }
            return null;
        }

        /**
         * Finds the closest shop building
         * @param {THREE.Vector3|Object} position
         * @returns {Object|null}
         */
        getNearestShop(position) {
            if (!position) return null;
            const px = position.x || 0, pz = position.z || 0;
            let closest = null, minDist = Infinity;
            for (const b of this.buildings) {
                if (!b.isShop) continue;
                const d = Math.hypot(px - b.position.x, pz - b.position.z);
                if (d < minDist) { minDist = d; closest = b; }
            }
            return closest;
        }

        /**
         * Finds closest building within radius
         * @param {THREE.Vector3|Object} position
         * @param {number} [radius=1000]
         * @returns {Object|null}
         */
        getNearestBuilding(position, radius = 1000) {
            if (!position) return null;
            const px = position.x || 0, pz = position.z || 0;
            let closest = null, minDist = radius;
            for (const b of this.buildings) {
                const d = Math.hypot(px - b.position.x, pz - b.position.z);
                if (d < minDist) { minDist = d; closest = b; }
            }
            return closest;
        }

        /* =========================================================================
         * 13. RUNTIME UPDATE
         * ========================================================================= */

        /**
         * Update animated elements (water, ghost particles, mansion glow pulsing)
         * @param {number} deltaTime
         */
        update(deltaTime) {
            const dt   = Math.min(deltaTime || 0.016, 0.1);
            const time = Date.now() * 0.001;

            // Ocean gentle wave
            if (this.water) {
                this.water.position.y = -0.5 + Math.sin(time * 0.75) * 0.10;
                // Subtle water normal animation via UV offset isn't possible here without shader,
                // so we animate the whole water mesh's roughness slightly for shimmer
                if (this.water.material) {
                    this.water.material.roughness = 0.06 + Math.abs(Math.sin(time * 1.3)) * 0.06;
                }
            }

            // Ghost particles — swirling vortex around mansion
            if (this.ghostParticles && this.ghostParticlePositions) {
                const pos    = this.ghostParticlePositions;
                const speeds = this.ghostParticleSpeeds;
                const count  = this.ghostParticleCount;
                const mPos   = window.CONFIG.MANSION_POS || { x: 0, z: -400 };
                const mY     = this.getTerrainHeightAt(mPos.x, mPos.z);

                for (let i = 0; i < count; i++) {
                    const idx = i * 3;
                    // Upward drift
                    pos[idx + 1] += speeds[i] * dt * 2.8;
                    // Swirl
                    const dx = pos[idx + 0] - mPos.x;
                    const dz = pos[idx + 2] - mPos.z;
                    const swirl = 0.016 * dt * 32;
                    pos[idx + 0] += -dz * swirl;
                    pos[idx + 2] +=  dx * swirl;
                    // Respawn
                    if (pos[idx + 1] > mY + 42) {
                        pos[idx + 1] = mY + 2 + rng() * 4;
                        pos[idx + 0] = mPos.x + (rng() - 0.5) * 80;
                        pos[idx + 2] = mPos.z + (rng() - 0.5) * 80;
                    }
                }
                this.ghostParticles.geometry.attributes.position.needsUpdate = true;
            }

            // Mansion entrance light pulsing
            if (this.mansionLight) {
                this.mansionLight.intensity = 2.2 + Math.sin(time * 1.9) * 0.7 + Math.sin(time * 4.3) * 0.2;
            }
        }
    }

    // Expose class globally
    window.WorldManager = WorldManager;
})();
