/**
 * HAUNTED SHORES — Victorian London 1901
 * js/daynight.js — Day/Night Cycle & Atmosphere Manager
 */

(function () {
    'use strict';

    class DayNightManager {
        /**
         * @param {THREE.Scene} scene
         * @param {THREE.WebGLRenderer} renderer
         */
        constructor(scene, renderer) {
            this.scene = scene;
            this.renderer = renderer;

            // Full 12-minute day/night cycle (720 seconds)
            this.duration = (window.CONFIG && window.CONFIG.DAY_NIGHT_DURATION) ? window.CONFIG.DAY_NIGHT_DURATION : 720;
            
            // Start at 0 seconds (06:00 Dawn)
            this.currentTime = 0;
            this.dayCount = 1;

            // Phase flags
            this.isDay = false;
            this.isDusk = false;
            this.isDawn = true;
            this.isDarkNight = false;
            this.isNight = false;

            // Callbacks
            this.onDayStart = null;
            this.onNightStart = null;
            this._prevWasDay = false;

            // Managed lights & elements
            this.streetLights = [];
            this.ambientLight = null;
            this.sunLight = null;
            this.sunTarget = null;
            this.moonLight = null;

            // Fog & sky state
            this.currentSkyColor = new THREE.Color(0xff7733);
            this.currentFogDensity = 0.003;
            this.skyTopTint = new THREE.Color(0x263344);
            this.skyHorizonTint = new THREE.Color(0x65594f);
            this.skyBottomTint = new THREE.Color(0x15141a);

            // DOM cached elements
            this.clockTimeEl = document.getElementById('clockTime');
            this.clockDayEl = document.getElementById('clockDay');
            this.clockIconEl = document.getElementById('clockIcon');

            // Sanity & Ghost factors
            this.ghostActivityMultiplier = 0.0;
            this.sanityDrainRate = 0.0;

            // Mansion location for sanity drain check
            this.mansionPos = (window.CONFIG && window.CONFIG.MANSION_POS) 
                ? new THREE.Vector3(window.CONFIG.MANSION_POS.x, 0, window.CONFIG.MANSION_POS.z) 
                : new THREE.Vector3(0, 0, -400);

            // Initialize lights and atmosphere
            this._initLights();
            this._initAtmosphere();

            // Initial state evaluation
            this._evaluatePhase(true);

            // Attach to global Game object if available
            if (window.Game) {
                window.Game.dayNightManager = this;
            }
        }

        /**
         * Set up ambient, sun, and moon lights
         */
        _initLights() {
            // Hemisphere light — always-on sky/ground tone, ensures world is NEVER pure black
            this.hemiLight = new THREE.HemisphereLight(0xddeeff, 0x443311, 0.65);
            this.scene.add(this.hemiLight);

            // Ambient light: base daytime 0.5, drops to 0.06 at night
            this.ambientLight = new THREE.AmbientLight(0xffeedd, 0.5);
            this.scene.add(this.ambientLight);

            // Directional celestial light (Sun / Moon)
            this.sunLight = new THREE.DirectionalLight(0xfff2d0, 1.2);
            this.sunLight.position.set(100, 180, 100);
            this.sunLight.castShadow = true;
            this.sunLight.shadow.mapSize.width = 2048;
            this.sunLight.shadow.mapSize.height = 2048;
            this.sunLight.shadow.camera.near = 10;
            this.sunLight.shadow.camera.far = 1800;

            const shadowDist = 320;
            this.sunLight.shadow.camera.left = -shadowDist;
            this.sunLight.shadow.camera.right = shadowDist;
            this.sunLight.shadow.camera.top = shadowDist;
            this.sunLight.shadow.camera.bottom = -shadowDist;
            this.sunLight.shadow.bias = -0.0004;

            this.sunTarget = new THREE.Object3D();
            this.sunTarget.position.set(0, 0, 600);
            this.scene.add(this.sunTarget);
            this.sunLight.target = this.sunTarget;

            this.scene.add(this.sunLight);
        }

        /**
         * Set up initial scene fog & clear color
         */
        _initAtmosphere() {
            // Day density 0.003 (#c8c0a0), Night density 0.012 (#0d0808)
            this.scene.fog = new THREE.FogExp2(0xc8c0a0, 0.003);
            if (this.renderer) {
                this.renderer.setClearColor(0xc8c0a0, 1.0);
            }
        }

        /**
         * Register a street lamp point light to be automatically managed
         * @param {THREE.PointLight} light
         */
        registerStreetLight(light) {
            if (light && !this.streetLights.includes(light)) {
                this.streetLights.push(light);
                // Set initial gas lamp state
                light.color.setHex(0xffcc44);
                light.visible = (this.isDusk || this.isDarkNight);
            }
        }

        /**
         * Returns current time string formatted as HH:MM (e.g. '14:30')
         * 0s = 06:00, 180s = 12:00, 360s = 18:00, 540s = 00:00, 720s = 06:00
         */
        getTimeString() {
            // 720 seconds represents a 24-hour cycle (1440 game minutes)
            // Each real second = 2 game minutes
            // Cycle starts at 06:00 (360 minutes past midnight)
            const cycleMinutes = (this.currentTime / this.duration) * 1440;
            const totalMinutes = (cycleMinutes + 360) % 1440;

            const hours = Math.floor(totalMinutes / 60);
            const minutes = Math.floor(totalMinutes % 60);

            const hh = hours < 10 ? '0' + hours : '' + hours;
            const mm = minutes < 10 ? '0' + minutes : '' + minutes;
            return `${hh}:${mm}`;
        }

        /**
         * Returns current day number (1-indexed)
         */
        getDayNumber() {
            return this.dayCount;
        }

        /**
         * Returns current ghost activity multiplier (0.0 at full day, 1.0 at deep night)
         */
        getGhostActivityMultiplier() {
            return this.ghostActivityMultiplier;
        }

        /**
         * Returns sanity drain rate per second based on time of day and player position
         * Rate: 0 during day, 0.5/s at night, 2.0/s near mansion at night
         * @param {THREE.Vector3|Object} playerPos
         */
        getSanityDrainRate(playerPos) {
            // Day / Dawn has no natural sanity drain
            if (this.isDay || this.isDawn) {
                return 0.0;
            }

            // During dusk or night, base drain is 0.5/s
            let drain = 0.5;

            // If near Haunted Mansion (< 180 units) at night, drain increases to 2.0/s
            if (playerPos) {
                const px = playerPos.x || 0;
                const pz = playerPos.z || 0;
                const distToMansion = Math.hypot(px - this.mansionPos.x, pz - this.mansionPos.z);
                if (distToMansion < 180) {
                    const factor = 1.0 - (distToMansion / 180);
                    drain = 0.5 + (1.5 * factor); // Scales smoothly from 0.5 up to 2.0
                }
            }

            return drain;
        }

        /**
         * Advance time and update all lights, fog, celestial bodies, and UI
         * @param {number} deltaTime - delta time in seconds
         */
        update(deltaTime) {
            const dt = Math.min(deltaTime || 0.016, 0.1);

            // Advance cycle
            this.currentTime += dt;
            if (this.currentTime >= this.duration) {
                this.currentTime = this.currentTime % this.duration;
                this.dayCount++;

                if (window.Game && window.Game.player && window.Game.player.stats) {
                    window.Game.player.stats.daysSurvived = this.dayCount;
                }
            }

            // Sync streetlights from window.Game.world if newly populated
            if (window.Game && window.Game.world && window.Game.world.streetlights) {
                if (this.streetLights.length < window.Game.world.streetlights.length) {
                    for (let i = 0; i < window.Game.world.streetlights.length; i++) {
                        this.registerStreetLight(window.Game.world.streetlights[i]);
                    }
                }
            }

            // Evaluate current phase and trigger callbacks
            this._evaluatePhase(false);

            // Update sky color, fog, and lighting
            this._updateAtmosphere(dt);

            // Update street lamps flicker & visibility
            this._updateStreetLights();

            // Update HUD elements
            this._updateHUD();
        }

        /**
         * Evaluate current day/night phase and trigger onDayStart / onNightStart
         */
        _evaluatePhase(forceNotify) {
            const t = this.currentTime;

            // Dawn: 0 - 180s
            // Day: 180 - 360s
            // Dusk: 360 - 540s
            // Night: 540 - 720s
            this.isDawn = (t >= 0 && t < 180);
            this.isDay = (t >= 180 && t < 360);
            this.isDusk = (t >= 360 && t < 540);
            this.isDarkNight = (t >= 540 && t < 720);

            // Broad Day vs Night division
            // Daytime: 0 to 360 (Dawn + Day)
            // Nighttime: 360 to 720 (Dusk + Dark Night)
            const currentlyDay = (t < 360);
            this.isNight = !currentlyDay;

            // Calculate ghost activity multiplier
            if (t >= 180 && t < 360) {
                // Day: 0.0
                this.ghostActivityMultiplier = 0.0;
            } else if (t >= 360 && t < 540) {
                // Dusk: ramp up from 0.0 to 1.0
                this.ghostActivityMultiplier = (t - 360) / 180;
            } else if (t >= 540 && t < 720) {
                // Deep Night: 1.0
                this.ghostActivityMultiplier = 1.0;
            } else {
                // Dawn: ramp down from 1.0 to 0.0
                this.ghostActivityMultiplier = 1.0 - (t / 180);
            }

            // State change notifications
            if (forceNotify || (currentlyDay !== this._prevWasDay)) {
                if (currentlyDay) {
                    if (typeof this.onDayStart === 'function') {
                        this.onDayStart(this.dayCount);
                    }
                } else {
                    if (typeof this.onNightStart === 'function') {
                        this.onNightStart(this.dayCount);
                    }
                }
                this._prevWasDay = currentlyDay;
            }
        }

        /**
         * Computes interpolated sky color across the 4 day/night phases:
         * Dawn (0-180s): orange/pink sky #ff7733
         * Day (180-360s): Victorian foggy blue-gray #c8c0a0
         * Dusk (360-540s): deep orange #cc4400
         * Night (540-720s): near-black purple #0d0808
         */
        _calculateSkyColor() {
            const t = this.currentTime;
            const cDawn = new THREE.Color(0xff7733);
            const cDay = new THREE.Color(0xc8c0a0);
            const cDusk = new THREE.Color(0xcc4400);
            const cNight = new THREE.Color(0x0d0808);

            const result = new THREE.Color();

            if (t < 180) {
                // Dawn: blends from Night to Dawn, then to Day
                const alpha = t / 180;
                if (alpha < 0.5) {
                    result.copy(cNight).lerp(cDawn, alpha * 2.0);
                } else {
                    result.copy(cDawn).lerp(cDay, (alpha - 0.5) * 2.0);
                }
            } else if (t < 360) {
                // Day: stays Victorian foggy blue-gray with subtle daylight breathing
                const alpha = (t - 180) / 180;
                result.copy(cDay);
                // Very subtle variation
                if (alpha < 0.5) {
                    result.lerp(new THREE.Color(0xd2cbb0), alpha * 0.4);
                } else {
                    result.lerp(new THREE.Color(0xc8c0a0), (alpha - 0.5) * 0.4);
                }
            } else if (t < 540) {
                // Dusk: blends from Day to deep orange, then to Night
                const alpha = (t - 360) / 180;
                if (alpha < 0.5) {
                    result.copy(cDay).lerp(cDusk, alpha * 2.0);
                } else {
                    result.copy(cDusk).lerp(cNight, (alpha - 0.5) * 2.0);
                }
            } else {
                // Night: near-black purple #0d0808
                const alpha = (t - 540) / 180;
                if (alpha > 0.8) {
                    // Late night preparing for dawn
                    result.copy(cNight).lerp(cDawn, (alpha - 0.8) * 5.0 * 0.3);
                } else {
                    result.copy(cNight);
                }
            }

            return result;
        }

        /**
         * Update sky colors, fog, ambient and directional lights
         */
        _updateAtmosphere(dt) {
            const t = this.currentTime;
            this.currentSkyColor = this._calculateSkyColor();

            // Set renderer clear color and scene background
            if (this.renderer) {
                this.renderer.setClearColor(this.currentSkyColor, 1.0);
            }
            if (this.scene.background) {
                this.scene.background.copy(this.currentSkyColor);
            } else {
                this.scene.background = this.currentSkyColor.clone();
            }
            const worldManager = window.Game && window.Game.worldManager;
            const skyUniforms = worldManager && worldManager.skyMaterial
                ? worldManager.skyMaterial.uniforms
                : null;
            if (skyUniforms) {
                skyUniforms.topColor.value.copy(this.currentSkyColor)
                    .lerp(this.skyTopTint, 0.58);
                skyUniforms.horizonColor.value.copy(this.currentSkyColor)
                    .lerp(this.skyHorizonTint, 0.42);
                skyUniforms.bottomColor.value.copy(this.currentSkyColor)
                    .lerp(this.skyBottomTint, 0.75);
            }

            // Interpolate Fog:
            // Day density: 0.003, color: #c8c0a0
            // Night density: 0.012, color: #0d0808
            // Calculate day-to-night weight (0.0 = full day, 1.0 = deep night)
            let nightFactor = 0.0;
            if (t >= 180 && t < 360) {
                nightFactor = 0.0;
            } else if (t >= 360 && t < 540) {
                nightFactor = (t - 360) / 180;
            } else if (t >= 540 && t < 720) {
                nightFactor = 1.0;
            } else {
                nightFactor = 1.0 - (t / 180);
            }

            this.currentFogDensity = 0.003 + (0.012 - 0.003) * nightFactor;
            if (this.scene.fog) {
                this.scene.fog.color.copy(this.currentSkyColor);
                this.scene.fog.density = this.currentFogDensity;
            }

            // Ambient light intensity: day = 0.6, night = 0.08
            const ambientIntensity = 0.6 - (0.6 - 0.08) * nightFactor;
            if (this.ambientLight) {
                this.ambientLight.intensity = ambientIntensity;
                // Tint ambient light: warm at day, cold purple-blue at night
                const ambientColor = new THREE.Color(0xfff2e0).lerp(new THREE.Color(0x334466), nightFactor);
                this.ambientLight.color.copy(ambientColor);
            }

            // Directional celestial light (Sun/Moon)
            // Day intensity = 1.0, night intensity = 0.15
            // Moon color = #8899cc
            // Sun color = #fff2d0
            // Calculate orbital position:
            // 0s (06:00) = East horizon
            // 180s (12:00) = Overhead zenith
            // 360s (18:00) = West horizon
            // 540s (00:00) = Nadir / Moon zenith
            const orbitProgress = (t / this.duration) * Math.PI * 2; // 0 to 2PI
            // Offset so at 0s sun rises in East (angle = 0)
            const sunAngle = orbitProgress;

            const orbitRadius = 900;
            let celestialX = Math.cos(sunAngle) * orbitRadius;
            let celestialY = Math.sin(sunAngle) * orbitRadius;
            let celestialZ = 600 + Math.sin(sunAngle * 0.5) * 200;

            // If player exists, anchor celestial light relative to player position
            let centerX = 0;
            let centerZ = 600;
            if (window.Game && window.Game.player && window.Game.player.mesh) {
                centerX = window.Game.player.mesh.position.x;
                centerZ = window.Game.player.mesh.position.z;
            }

            if (this.sunTarget) {
                this.sunTarget.position.set(centerX, 0, centerZ);
            }

            if (this.sunLight) {
                const isSunAboveHorizon = (celestialY >= -50);

                if (isSunAboveHorizon) {
                    // Daytime Sun
                    this.sunLight.position.set(
                        centerX + celestialX,
                        Math.max(80, celestialY),
                        centerZ + celestialZ - 600
                    );

                    // Sun color blends: dawn orange -> midday warm white -> dusk deep red
                    const sunColor = new THREE.Color(0xfff2d0);
                    if (t < 180) {
                        sunColor.copy(new THREE.Color(0xff8844)).lerp(new THREE.Color(0xfff2d0), t / 180);
                    } else if (t >= 360 && t < 540) {
                        sunColor.copy(new THREE.Color(0xfff2d0)).lerp(new THREE.Color(0xff4411), (t - 360) / 180);
                    }

                    // Intensity scales with elevation (up to 1.0)
                    const elevation = Math.max(0.1, Math.min(1.0, celestialY / 600));
                    this.sunLight.intensity = Math.max(0.2, elevation * 1.0);
                    this.sunLight.color.copy(sunColor);
                } else {
                    // Nighttime Moon (opposite celestial position)
                    const moonX = -celestialX;
                    const moonY = Math.max(120, -celestialY * 0.85);
                    const moonZ = -celestialZ + 1200;

                    this.sunLight.position.set(centerX + moonX, moonY, centerZ + moonZ - 600);
                    this.sunLight.intensity = 0.15;
                    this.sunLight.color.setHex(0x8899cc);
                }
            }
        }

        /**
         * Update Victorian gas streetlamps:
         * Toggle on at night/dusk, off at day. Gas-lamp yellow #ffcc44 with subtle flicker.
         */
        _updateStreetLights() {
            const shouldBeLit = (this.isDusk || this.isDarkNight);
            const now = Date.now() * 0.005;

            for (let i = 0; i < this.streetLights.length; i++) {
                const light = this.streetLights[i];
                if (!light) continue;

                if (shouldBeLit) {
                    light.visible = true;
                    // Victorian gas lamp organic flicker
                    const seed = (light.id || i) * 1.7;
                    const flicker = 0.92 + (Math.sin(now + seed) * 0.05) + ((Math.sin(now * 3.1 + seed * 2) * 0.5 + 0.5) * 0.06);
                    light.intensity = 1.3 * flicker;
                    light.color.setHex(0xffcc44);
                } else {
                    light.visible = false;
                    light.intensity = 0.0;
                }
            }
        }

        /**
         * Update Clock Panel HUD: #clockTime, #clockDay, #clockIcon (☀ day, 🌙 night)
         */
        _updateHUD() {
            // Lazy lookup in case DOM wasn't ready at construction
            if (!this.clockTimeEl) this.clockTimeEl = document.getElementById('clockTime');
            if (!this.clockDayEl) this.clockDayEl = document.getElementById('clockDay');
            if (!this.clockIconEl) this.clockIconEl = document.getElementById('clockIcon');

            const timeStr = this.getTimeString();
            if (this.clockTimeEl && this.clockTimeEl.textContent !== timeStr) {
                this.clockTimeEl.textContent = timeStr;
            }

            const dayStr = `Day ${this.dayCount}`;
            if (this.clockDayEl && this.clockDayEl.textContent !== dayStr) {
                this.clockDayEl.textContent = dayStr;
            }

            if (this.clockIconEl) {
                // ☀ during day/dawn, 🌙 during dusk/night
                const icon = (this.isDay || this.isDawn) ? '☀' : '🌙';
                if (this.clockIconEl.textContent !== icon) {
                    this.clockIconEl.textContent = icon;
                }
            }
        }
    }

    // Expose class globally
    window.DayNightManager = DayNightManager;
})();
