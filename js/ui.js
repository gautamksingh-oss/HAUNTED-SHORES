/* ================================================================
   HAUNTED SHORES — Victorian Horror Open World (London, 1901)
   ui.js — Complete Victorian UI & HUD Management System
   ================================================================ */

(function () {
    'use strict';

    class UIManager {
        constructor() {
            // Internal state
            this.currentMoney = 500;
            this.targetMoney = 500;
            this.moneyAnimId = null;

            this.currentWanted = 0;
            this.wantedBlinkTimer = null;

            this.activeNotifications = [];
            this.maxNotifications = 5;

            this.bannerTimeout = null;
            this.tooltipEl = null;

            this.faderEl = null;
            this.bloodFlashEl = null;

            this.shakeEndTime = 0;
            this.shakeIntensity = 0;

            this.currentSanityLevel = 0;
            this.isDrunk = false;
            this.drunkTimer = 0;

            this.lastLocationName = '';

            // Cache Canvas 2D contexts
            this.minimapCanvas = document.getElementById('minimap');
            this.minimapCtx = this.minimapCanvas ? this.minimapCanvas.getContext('2d') : null;

            this.worldMapCanvas = document.getElementById('worldMapCanvas');
            this.worldMapCtx = this.worldMapCanvas ? this.worldMapCanvas.getContext('2d') : null;

            // Initialize helper overlays
            this.initHelperOverlays();

            // Setup all UI buttons and event listeners
            this.bindAllButtons();
            this.bindKeyboardShortcuts();

            // Attach to global Game
            if (window.Game) {
                window.Game.uiManager = this;
            }
        }

        // ── DYNAMIC OVERLAY CREATION ─────────────────────────────────

        initHelperOverlays() {
            // Fullscreen Screen Fader (for fade in / fade out)
            if (!document.getElementById('screenFadeOverlay')) {
                const fader = document.createElement('div');
                fader.id = 'screenFadeOverlay';
                fader.style.position = 'fixed';
                fader.style.inset = '0';
                fader.style.backgroundColor = '#000000';
                fader.style.opacity = '0';
                fader.style.pointerEvents = 'none';
                fader.style.zIndex = '9999';
                fader.style.transition = 'opacity 0.5s ease';
                document.body.appendChild(fader);
                this.faderEl = fader;
            } else {
                this.faderEl = document.getElementById('screenFadeOverlay');
            }

            // Fullscreen Blood Damage Flash
            if (!document.getElementById('bloodFlashOverlay')) {
                const flash = document.createElement('div');
                flash.id = 'bloodFlashOverlay';
                flash.style.position = 'fixed';
                flash.style.inset = '0';
                flash.style.background = 'radial-gradient(ellipse at center, rgba(139,26,26,0.2) 20%, rgba(139,26,26,0.85) 100%)';
                flash.style.opacity = '0';
                flash.style.pointerEvents = 'none';
                flash.style.zIndex = '200';
                flash.style.transition = 'opacity 0.25s ease-out';
                document.body.appendChild(flash);
                this.bloodFlashEl = flash;
            } else {
                this.bloodFlashEl = document.getElementById('bloodFlashOverlay');
            }

            // Generic Tooltip Element
            if (!document.getElementById('genericTooltip')) {
                const tip = document.createElement('div');
                tip.id = 'genericTooltip';
                tip.style.position = 'fixed';
                tip.style.display = 'none';
                tip.style.zIndex = '1200';
                tip.style.pointerEvents = 'none';
                tip.style.background = 'rgba(13, 10, 6, 0.96)';
                tip.style.border = '1px solid rgba(201, 168, 76, 0.6)';
                tip.style.padding = '8px 12px';
                tip.style.fontSize = '0.75rem';
                tip.style.color = '#e8e0c8';
                tip.style.fontFamily = "'Cinzel', serif";
                tip.style.boxShadow = '0 4px 20px rgba(0,0,0,0.8)';
                tip.style.borderRadius = '2px';
                document.body.appendChild(tip);
                this.tooltipEl = tip;
            } else {
                this.tooltipEl = document.getElementById('genericTooltip');
            }
        }

        // ── CORE HUD UPDATES (Called every frame) ─────────────────────

        updateHealthBar(value, max = 100) {
            const pct = Math.max(0, Math.min(100, (value / max) * 100));
            const fill = document.getElementById('healthFill');
            const val = document.getElementById('healthVal');
            if (fill) fill.style.width = `${pct}%`;
            if (val) val.textContent = Math.round(value);

            // Pulsing critical warning if health < 25
            if (fill) {
                if (pct < 25) {
                    fill.style.boxShadow = '0 0 12px #cc3333';
                } else {
                    fill.style.boxShadow = '0 0 6px var(--blood)';
                }
            }
        }

        updateStaminaBar(value, max = 100) {
            const pct = Math.max(0, Math.min(100, (value / max) * 100));
            const fill = document.getElementById('staminaFill');
            const val = document.getElementById('staminaVal');
            if (fill) fill.style.width = `${pct}%`;
            if (val) val.textContent = Math.round(value);
        }

        updateSanityBar(value, max = 100) {
            const pct = Math.max(0, Math.min(100, (value / max) * 100));
            const fill = document.getElementById('sanityFill');
            const val = document.getElementById('sanityVal');
            if (fill) fill.style.width = `${pct}%`;
            if (val) val.textContent = Math.round(value);

            // Trigger visual sanity horror effects based on threshold
            if (value >= 75) {
                this.triggerSanityEffect(0);
            } else if (value >= 50) {
                this.triggerSanityEffect(1);
            } else if (value >= 25) {
                this.triggerSanityEffect(2);
            } else {
                this.triggerSanityEffect(3);
            }
        }

        updateHungerBar(value, max = 100) {
            const pct = Math.max(0, Math.min(100, (value / max) * 100));
            const fill = document.getElementById('hungerFill');
            const val = document.getElementById('hungerVal');
            if (fill) fill.style.width = `${pct}%`;
            if (val) val.textContent = Math.round(value);
        }

        // Smooth Count-Up Animation for Pounds (£)
        updateMoney(amount) {
            this.targetMoney = Math.max(0, Math.round(amount));

            if (this.moneyAnimId) cancelAnimationFrame(this.moneyAnimId);

            const moneyEl = document.getElementById('moneyAmt');
            if (!moneyEl) return;

            const animate = () => {
                const diff = this.targetMoney - this.currentMoney;
                if (Math.abs(diff) <= 1) {
                    this.currentMoney = this.targetMoney;
                    moneyEl.textContent = this.currentMoney;
                    return;
                }

                // Step count based on difference size
                const step = diff * 0.15;
                this.currentMoney += step;
                moneyEl.textContent = Math.round(this.currentMoney);
                this.moneyAnimId = requestAnimationFrame(animate);
            };

            this.moneyAnimId = requestAnimationFrame(animate);
        }

        // Wanted Stars (1 to 5)
        updateWanted(level) {
            this.currentWanted = Math.max(0, Math.min(5, Math.floor(level)));

            const stars = [
                document.getElementById('s1'),
                document.getElementById('s2'),
                document.getElementById('s3'),
                document.getElementById('s4'),
                document.getElementById('s5')
            ];

            // Clear blinking timer
            if (this.wantedBlinkTimer) {
                clearInterval(this.wantedBlinkTimer);
                this.wantedBlinkTimer = null;
            }

            if (this.currentWanted === 5) {
                // Level 5: Maximum Scotland Yard Manhunt — all stars red and flashing!
                stars.forEach(s => {
                    if (s) {
                        s.classList.add('active', 'red');
                    }
                });

                let blinkState = false;
                this.wantedBlinkTimer = setInterval(() => {
                    blinkState = !blinkState;
                    stars.forEach(s => {
                        if (s) {
                            s.style.opacity = blinkState ? '1' : '0.2';
                        }
                    });
                }, 300);

            } else {
                // Normal wanted levels (1 to 4)
                stars.forEach((s, idx) => {
                    if (!s) return;
                    s.style.opacity = '1';
                    s.classList.remove('red');

                    if (idx < this.currentWanted) {
                        s.classList.add('active');
                        s.textContent = '★';
                    } else {
                        s.classList.remove('active');
                        s.textContent = '☆';
                    }
                });
            }
        }

        // Clock & Day/Night HUD Update
        updateClock(timeString, dayNum = 1, isDay = true) {
            const timeEl = document.getElementById('clockTime');
            const dayEl = document.getElementById('clockDay');
            const iconEl = document.getElementById('clockIcon');

            if (timeEl) timeEl.textContent = timeString || '12:00';
            if (dayEl) dayEl.textContent = `Day ${dayNum}`;

            if (iconEl) {
                // Parse hour for dawn/dusk iconography
                let hour = 12;
                if (timeString && timeString.includes(':')) {
                    hour = parseInt(timeString.split(':')[0], 10);
                }

                if (hour >= 5 && hour < 8) {
                    iconEl.textContent = '🌅'; // Dawn
                } else if (isDay && hour >= 8 && hour < 19) {
                    iconEl.textContent = '☀';  // Day
                } else {
                    iconEl.textContent = '🌙';  // Night
                }
            }
        }

        // Weapon & Ammo HUD
        updateWeapon(weaponId, ammo) {
            const iconEl = document.getElementById('weaponIcon');
            const nameEl = document.getElementById('weaponName');
            const ammoEl = document.getElementById('ammoDisplay');

            let itemData = null;
            if (window.Game?.inventoryManager?.getItemData) {
                itemData = window.Game.inventoryManager.getItemData(weaponId);
            }

            const icon = itemData?.icon || (weaponId === 'fists' ? '👊' : '🗡️');
            const name = itemData?.name ? itemData.name.toUpperCase() : (weaponId || 'FISTS').toUpperCase();

            if (iconEl) iconEl.textContent = icon;
            if (nameEl) nameEl.textContent = name;

            if (ammoEl) {
                if (ammo === Infinity || ammo === undefined || ammo === null || weaponId === 'fists' || weaponId === 'knife' || weaponId === 'cursed_blade') {
                    ammoEl.textContent = '∞';
                } else {
                    ammoEl.textContent = ammo;
                }
            }
        }

        // Interaction Prompt ("E Interact")
        showInteractionPrompt(text) {
            const prompt = document.getElementById('interactionPrompt');
            const promptText = document.getElementById('promptText');
            if (prompt) prompt.classList.remove('hidden');
            if (promptText) promptText.textContent = text || 'Interact';
        }

        hideInteractionPrompt() {
            const prompt = document.getElementById('interactionPrompt');
            if (prompt) prompt.classList.add('hidden');
        }

        // Vehicle HUD (Carriage, Train, Horseless Carriage)
        showVehicleHUD(speed, health, vehicleType = 'Carriage') {
            const vHUD = document.getElementById('vehicleHUD');
            const speedEl = document.getElementById('speedDisplay');
            const fillEl = document.getElementById('vehicleHealthFill');
            const typeEl = document.getElementById('vehicleType');

            if (vHUD) vHUD.classList.remove('hidden');
            if (speedEl) speedEl.textContent = `${Math.round(speed || 0)} MPH`;

            const hPct = Math.max(0, Math.min(100, health || 100));
            if (fillEl) fillEl.style.width = `${hPct}%`;

            if (typeEl) {
                const lower = (vehicleType || '').toLowerCase();
                if (lower.includes('train') || lower.includes('steam')) typeEl.textContent = '🚂';
                else if (lower.includes('carriage') || lower.includes('horse')) typeEl.textContent = '🐎';
                else if (lower.includes('boat') || lower.includes('barge')) typeEl.textContent = '⛵';
                else typeEl.textContent = '🚗';
            }
        }

        hideVehicleHUD() {
            const vHUD = document.getElementById('vehicleHUD');
            if (vHUD) vHUD.classList.add('hidden');
        }

        // Mission HUD (Bottom-Center)
        updateMissionHUD(act, name, objective, progress = 0) {
            const actEl = document.getElementById('missionAct');
            const nameEl = document.getElementById('missionNameHUD');
            const objEl = document.getElementById('missionObjHUD');
            const progEl = document.getElementById('missionProgFill');

            if (actEl) actEl.textContent = act || 'ACT I';
            if (nameEl) nameEl.textContent = name || 'Case Assignment';
            if (objEl) objEl.textContent = objective || 'Awaiting orders…';

            const pct = Math.max(0, Math.min(100, progress));
            if (progEl) progEl.style.width = `${pct}%`;
        }

        showMissionHUD() {
            const mHUD = document.getElementById('missionHUD');
            if (mHUD) mHUD.classList.remove('hidden');
        }

        hideMissionHUD() {
            const mHUD = document.getElementById('missionHUD');
            if (mHUD) mHUD.classList.add('hidden');
        }

        // ── NOTIFICATIONS SYSTEM ─────────────────────────────────────

        showNotification(text, type = 'info', duration = 3000) {
            const container = document.getElementById('notifications');
            if (!container) return;

            // Enforce max 5 visible notifications
            while (container.children.length >= this.maxNotifications) {
                container.removeChild(container.firstChild);
            }

            const notif = document.createElement('div');
            notif.className = `notif ${type}`;
            notif.textContent = text;

            container.appendChild(notif);

            // Audio cue based on notification type
            if (window.Game?.audioManager?.playSound) {
                if (type === 'danger') window.Game.audioManager.playSound('notif_danger');
                else if (type === 'horror') window.Game.audioManager.playSound('whisper');
                else window.Game.audioManager.playSound('notif');
            }

            // Auto removal after duration
            setTimeout(() => {
                if (notif.parentNode === container) {
                    container.removeChild(notif);
                }
            }, duration);
        }

        // ── LOCATION BANNER ──────────────────────────────────────────

        showLocationBanner(name, subtitle = 'Grimshore Island · London 1901') {
            if (name === this.lastLocationName) return;
            this.lastLocationName = name;

            const banner = document.getElementById('locationBanner');
            const nameEl = document.getElementById('locName');
            const subEl = document.getElementById('locSub');

            if (!banner) return;

            if (nameEl) nameEl.textContent = name;
            if (subEl) subEl.textContent = subtitle;

            banner.classList.remove('hidden');

            if (this.bannerTimeout) clearTimeout(this.bannerTimeout);

            this.bannerTimeout = setTimeout(() => {
                banner.classList.add('hidden');
            }, 4000);
        }

        // ── MINIMAP RENDERING ────────────────────────────────────────

        updateMinimap(playerPos, rotation, npcs = [], vehicles = [], buildings = [], ghosts = []) {
            if (!this.minimapCanvas || !this.minimapCtx) return;

            const ctx = this.minimapCtx;
            const w = this.minimapCanvas.width;   // 180
            const h = this.minimapCanvas.height;  // 180
            const cx = w / 2; // 90
            const cy = h / 2; // 90
            const r = cx;     // 90
            const scale = 0.25; // 1 pixel = 4 world units (scale = 1/4)

            const px = playerPos ? playerPos.x : 0;
            const pz = playerPos ? playerPos.z : 600;

            // Player yaw angle
            let yaw = 0;
            if (rotation !== undefined && rotation !== null) {
                yaw = typeof rotation === 'number' ? rotation : (rotation.y || 0);
            }

            ctx.save();
            ctx.clearRect(0, 0, w, h);

            // Circular clip mask for minimap panel
            ctx.beginPath();
            ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
            ctx.clip();

            // 1. Dark Base Background
            ctx.fillStyle = '#0d0b08';
            ctx.fillRect(0, 0, w, h);

            // 2. Terrain Zones relative to player
            // City zone (south, z between 200 and 900)
            const cityScreenY = cy + (200 - pz) * scale;
            const cityScreenH = (900 - 200) * scale;
            ctx.fillStyle = '#1c1914';
            ctx.fillRect(0, cityScreenY, w, cityScreenH);

            // Jungle zone (center-north, z between -600 and -100)
            const jungleScreenY = cy + (-600 - pz) * scale;
            const jungleScreenH = (-100 - (-600)) * scale;
            ctx.fillStyle = '#112211';
            ctx.fillRect(0, jungleScreenY, w, jungleScreenH);

            // Beach zone (north, z < -700)
            const beachScreenY = cy + (-1000 - pz) * scale;
            const beachScreenH = (-700 - (-1000)) * scale;
            ctx.fillStyle = '#5c4d30';
            ctx.fillRect(0, beachScreenY, w, beachScreenH);

            // Ocean water (far edges)
            if (pz > 900 || pz < -900 || px > 900 || px < -900) {
                ctx.fillStyle = 'rgba(10, 24, 42, 0.6)';
                ctx.fillRect(0, 0, w, h);
            }

            // 3. Roads (Victorian Streets & Avenues)
            ctx.strokeStyle = '#2d2820';
            ctx.lineWidth = 4;
            ctx.beginPath();
            // North-South main thoroughfare (x = 0)
            const road1X = cx + (0 - px) * scale;
            ctx.moveTo(road1X, 0);
            ctx.lineTo(road1X, h);
            // East-West main street (z = 600, City Center)
            const road2Y = cy + (600 - pz) * scale;
            ctx.moveTo(0, road2Y);
            ctx.lineTo(w, road2Y);
            // East-West Station street (z = 450)
            const road3Y = cy + (450 - pz) * scale;
            ctx.moveTo(0, road3Y);
            ctx.lineTo(w, road3Y);
            ctx.stroke();

            // 4. Buildings (Tiny Gray Squares)
            const bList = (buildings && buildings.length > 0) ? buildings : (window.Game?.world?.buildings || []);
            ctx.fillStyle = '#443c33';
            ctx.strokeStyle = '#5a5044';
            ctx.lineWidth = 1;

            if (bList.length > 0) {
                bList.forEach(b => {
                    const bx = b.position ? b.position.x : (b.x || 0);
                    const bz = b.position ? b.position.z : (b.z || 0);
                    const bw = (b.width || 20) * scale;
                    const bd = (b.depth || 20) * scale;

                    const sx = cx + (bx - px) * scale - bw / 2;
                    const sy = cy + (bz - pz) * scale - bd / 2;

                    // Frustum cull outside minimap circle
                    if (Math.hypot(sx - cx, sy - cy) < r + 20) {
                        ctx.fillRect(sx, sy, bw, bd);
                        ctx.strokeRect(sx, sy, bw, bd);
                    }
                });
            } else {
                // Procedural default city grid squares if mesh list empty
                const gridSpacing = 40;
                for (let gx = -200; gx <= 200; gx += gridSpacing) {
                    for (let gz = 400; gz <= 800; gz += gridSpacing) {
                        const sx = cx + (gx - px) * scale;
                        const sy = cy + (gz - pz) * scale;
                        if (Math.hypot(sx - cx, sy - cy) < r) {
                            ctx.fillRect(sx - 3, sy - 3, 6, 6);
                        }
                    }
                }
            }

            // 5. Vehicles (Yellow Dots)
            const vList = (vehicles && vehicles.length > 0) ? vehicles : (window.Game?.vehicles || []);
            ctx.fillStyle = '#ffd700';
            vList.forEach(v => {
                const vx = v.position ? v.position.x : (v.mesh ? v.mesh.position.x : 0);
                const vz = v.position ? v.position.z : (v.mesh ? v.mesh.position.z : 0);
                const sx = cx + (vx - px) * scale;
                const sy = cy + (vz - pz) * scale;
                if (Math.hypot(sx - cx, sy - cy) < r) {
                    ctx.beginPath();
                    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            });

            // 6. NPCs (White, Police=Blue, Gang=Red)
            const nList = (npcs && npcs.length > 0) ? npcs : (window.Game?.npcs || []);
            nList.forEach(n => {
                const nx = n.position ? n.position.x : (n.mesh ? n.mesh.position.x : 0);
                const nz = n.position ? n.position.z : (n.mesh ? n.mesh.position.z : 0);
                const sx = cx + (nx - px) * scale;
                const sy = cy + (nz - pz) * scale;

                if (Math.hypot(sx - cx, sy - cy) < r) {
                    ctx.beginPath();
                    if (n.type === 'police' || n.isPolice) {
                        ctx.fillStyle = '#3388ff'; // Police Blue
                    } else if (n.type === 'gang' || n.isHostile) {
                        ctx.fillStyle = '#ee3333'; // Gang Red
                    } else {
                        ctx.fillStyle = '#e0d8c0'; // Civilian White
                    }
                    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            });

            // 7. Ghosts (Purple dots, ONLY VISIBLE WHEN SANITY < 50)
            const playerSanity = window.Game?.player?.stats?.sanity ?? 100;
            if (playerSanity < 50) {
                const gList = (ghosts && ghosts.length > 0) ? ghosts : (window.Game?.ghosts || []);
                ctx.fillStyle = '#c844ff';
                gList.forEach(g => {
                    const gx = g.position ? g.position.x : (g.mesh ? g.mesh.position.x : 0);
                    const gz = g.position ? g.position.z : (g.mesh ? g.mesh.position.z : 0);
                    const sx = cx + (gx - px) * scale;
                    const sy = cy + (gz - pz) * scale;

                    if (Math.hypot(sx - cx, sy - cy) < r) {
                        ctx.shadowColor = '#c844ff';
                        ctx.shadowBlur = 6;
                        ctx.beginPath();
                        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.shadowBlur = 0;
                    }
                });
            }

            // 8. Mission Objective Marker (Blinking Gold Pulse)
            const activeMission = window.Game?.missionManager?.currentMission;
            if (activeMission && activeMission.targetPos) {
                const mx = activeMission.targetPos.x;
                const mz = activeMission.targetPos.z;
                const sx = cx + (mx - px) * scale;
                const sy = cy + (mz - pz) * scale;

                const blink = (Math.sin(Date.now() * 0.008) + 1) * 0.5;
                ctx.fillStyle = '#ffd700';
                ctx.beginPath();
                ctx.arc(sx, sy, 3 + blink * 2, 0, Math.PI * 2);
                ctx.fill();
            }

            // 9. Player Marker (Center Gold Dot + Directional Arrow)
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(yaw);

            // Direction arrow
            ctx.fillStyle = '#c9a84c';
            ctx.beginPath();
            ctx.moveTo(0, -7);
            ctx.lineTo(4, 5);
            ctx.lineTo(0, 2);
            ctx.lineTo(-4, 5);
            ctx.closePath();
            ctx.fill();

            // Center core
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();

            // Minimap circular border rim
            ctx.restore();
            ctx.strokeStyle = 'rgba(201, 168, 76, 0.4)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
            ctx.stroke();
        }

        // ── WORLD MAP CANVAS (750x550 Overview) ──────────────────────

        drawWorldMap() {
            if (!this.worldMapCanvas || !this.worldMapCtx) return;

            const ctx = this.worldMapCtx;
            const w = this.worldMapCanvas.width;  // 750
            const h = this.worldMapCanvas.height; // 550

            ctx.save();
            ctx.clearRect(0, 0, w, h);

            // World coordinates (-1000 to +1000 in X and Z)
            const margin = 20;
            const mapW = w - margin * 2;
            const mapH = h - margin * 2;

            const toMapX = (wx) => margin + ((wx + 1000) / 2000) * mapW;
            const toMapY = (wz) => margin + ((wz + 1000) / 2000) * mapH;

            // 1. Ocean Background
            ctx.fillStyle = '#0a1424';
            ctx.fillRect(0, 0, w, h);

            // Ocean parchment grid lines
            ctx.strokeStyle = 'rgba(201, 168, 76, 0.05)';
            ctx.lineWidth = 1;
            for (let x = 0; x < w; x += 50) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
            }
            for (let y = 0; y < h; y += 50) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
            }

            // 2. Grimshore Island Landmass Outline
            ctx.fillStyle = '#4a3d24'; // Sandy coastline
            ctx.beginPath();
            ctx.ellipse(w / 2, h / 2, mapW * 0.44, mapH * 0.44, 0, 0, Math.PI * 2);
            ctx.fill();

            // Main Landmass Body
            ctx.fillStyle = '#1e1c18';
            ctx.beginPath();
            ctx.ellipse(w / 2, h / 2, mapW * 0.41, mapH * 0.41, 0, 0, Math.PI * 2);
            ctx.fill();

            // 3. Terrain Regions
            // City Zone (South, Z: 200 to 900)
            ctx.fillStyle = '#2b2721';
            ctx.fillRect(toMapX(-450), toMapY(200), (900 / 2000) * mapW, (700 / 2000) * mapH);

            // City Street Grid lines
            ctx.strokeStyle = 'rgba(201, 168, 76, 0.15)';
            ctx.lineWidth = 1;
            for (let gx = -400; gx <= 400; gx += 100) {
                ctx.beginPath();
                ctx.moveTo(toMapX(gx), toMapY(200));
                ctx.lineTo(toMapX(gx), toMapY(900));
                ctx.stroke();
            }
            for (let gz = 250; gz <= 850; gz += 100) {
                ctx.beginPath();
                ctx.moveTo(toMapX(-450), toMapY(gz));
                ctx.lineTo(toMapX(450), toMapY(gz));
                ctx.stroke();
            }

            // Dark Jungle / Blackwood Forest (Center-North, Z: -600 to 0)
            ctx.fillStyle = '#142516';
            ctx.beginPath();
            ctx.ellipse(toMapX(0), toMapY(-300), mapW * 0.28, mapH * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();

            // North Coast Sandy Dunes (Z: -900 to -650)
            ctx.fillStyle = '#6e5d3b';
            ctx.fillRect(toMapX(-500), toMapY(-900), (1000 / 2000) * mapW, (250 / 2000) * mapH);

            // 4. Main Arterial Roads
            ctx.strokeStyle = '#3e372d';
            ctx.lineWidth = 3;
            ctx.beginPath();
            // City Spine Road
            ctx.moveTo(toMapX(0), toMapY(900));
            ctx.lineTo(toMapX(0), toMapY(-800));
            // Airport Spur
            ctx.lineTo(toMapX(-700), toMapY(-600));
            // Railway Spur
            ctx.moveTo(toMapX(0), toMapY(500));
            ctx.lineTo(toMapX(300), toMapY(500));
            ctx.stroke();

            // 5. Key Victorian Locations & Landmarks
            const locations = [
                { name: 'City Center & Guildhall', icon: '🏛️', x: 0, z: 600, type: 'city' },
                { name: 'Haunted Blackwood Mansion', icon: '🏰', x: 0, z: -400, type: 'mansion' },
                { name: 'Grimshore Central Station', icon: '🚂', x: 300, z: 500, type: 'station' },
                { name: 'Grimshore Gaol', icon: '⛓️', x: -250, z: 450, type: 'jail' },
                { name: 'St. Jude\'s Infirmary', icon: '🏥', x: 200, z: 350, type: 'hospital' },
                { name: 'Royal Victoria Docks', icon: '⚓', x: 100, z: 850, type: 'docks' },
                { name: 'Smugglers\' Aerodrome', icon: '🛩️', x: -700, z: -600, type: 'airport' },
                { name: 'Grimshore Cemetery', icon: '⛪', x: -350, z: -150, type: 'cemetery' },
                { name: 'Arsenal & Sons Gunsmith', icon: '🗡️', x: -150, z: 650, type: 'shop' },
                { name: 'The Grimshore Arms (Tavern)', icon: '🍻', x: 50, z: 550, type: 'shop' },
                { name: 'Midnight Black Market', icon: '🌙', x: -100, z: 300, type: 'black_market' },
                { name: 'Griffith Savile Row Tailor', icon: '🎩', x: -50, z: 700, type: 'shop' },
                { name: 'Grimshore Gymnasium', icon: '🥊', x: 150, z: 600, type: 'shop' }
            ];

            ctx.font = '10px "IM Fell English", serif';
            locations.forEach(loc => {
                const lx = toMapX(loc.x);
                const ly = toMapY(loc.z);

                // Marker dot
                ctx.fillStyle = '#c9a84c';
                ctx.beginPath();
                ctx.arc(lx, ly, 4, 0, Math.PI * 2);
                ctx.fill();

                // Icon and label
                ctx.fillStyle = '#e8e0c8';
                ctx.textAlign = 'center';
                ctx.fillText(`${loc.icon} ${loc.name}`, lx, ly - 8);

                // Checkmark if cleared/completed
                const completedMissions = window.Game?.player?.stats?.completedMissions || [];
                if (completedMissions.includes(loc.type) || (loc.type === 'mansion' && completedMissions.length >= 100)) {
                    ctx.fillStyle = '#4acc4a';
                    ctx.fillText('✔', lx + 12, ly + 2);
                }
            });

            // 6. Active Mission Objective Marker (Yellow Pulsing)
            const activeMission = window.Game?.missionManager?.currentMission;
            if (activeMission && activeMission.targetPos) {
                const mx = toMapX(activeMission.targetPos.x);
                const my = toMapY(activeMission.targetPos.z);

                const pulse = (Math.sin(Date.now() * 0.005) + 1) * 0.5;

                ctx.strokeStyle = 'rgba(255, 215, 0, 0.8)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(mx, my, 8 + pulse * 6, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = '#ffd700';
                ctx.beginPath();
                ctx.arc(mx, my, 5, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#ffd700';
                ctx.font = 'bold 11px "Cinzel", serif';
                ctx.textAlign = 'center';
                ctx.fillText('★ OBJECTIVE', mx, my + 18);
            }

            // 7. Player Position (Red Pulsing Dot with "YOU" Label)
            const playerPos = window.Game?.player?.mesh ? window.Game.player.mesh.position : { x: 0, z: 600 };
            const px = toMapX(playerPos.x);
            const py = toMapY(playerPos.z);

            const pPulse = (Math.sin(Date.now() * 0.007) + 1) * 0.5;

            ctx.strokeStyle = 'rgba(238, 51, 51, 0.7)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, py, 6 + pPulse * 5, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#ee3333';
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ff6666';
            ctx.font = 'bold 10px "Cinzel", serif';
            ctx.textAlign = 'center';
            ctx.fillText('YOU', px, py + 14);

            // 8. Victorian Map Frame & Compass Rose
            ctx.strokeStyle = 'rgba(201, 168, 76, 0.4)';
            ctx.lineWidth = 2;
            ctx.strokeRect(margin, margin, mapW, mapH);

            // Compass Rose in Top-Right corner
            const compassX = w - 60;
            const compassY = 60;
            ctx.strokeStyle = '#c9a84c';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(compassX, compassY, 20, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = '#c9a84c';
            ctx.font = 'bold 11px "Cinzel", serif';
            ctx.textAlign = 'center';
            ctx.fillText('N', compassX, compassY - 24);
            ctx.fillText('S', compassX, compassY + 32);
            ctx.fillText('E', compassX + 28, compassY + 4);
            ctx.fillText('W', compassX - 28, compassY + 4);

            ctx.restore();
        }

        // ── SCREEN TRANSITIONS ───────────────────────────────────────

        fadeIn(duration = 500) {
            return new Promise((resolve) => {
                if (!this.faderEl) this.initHelperOverlays();
                this.faderEl.style.transition = `opacity ${duration}ms ease`;
                this.faderEl.style.opacity = '1';
                setTimeout(resolve, duration);
            });
        }

        fadeOut(duration = 500) {
            return new Promise((resolve) => {
                if (!this.faderEl) this.initHelperOverlays();
                this.faderEl.style.transition = `opacity ${duration}ms ease`;
                this.faderEl.style.opacity = '0';
                setTimeout(resolve, duration);
            });
        }

        // ── PAUSE MENU SYSTEM ────────────────────────────────────────

        openPause() {
            const pauseMenu = document.getElementById('pauseMenu');
            if (!pauseMenu) return;

            pauseMenu.classList.remove('hidden');

            if (document.exitPointerLock) {
                document.exitPointerLock();
            }
            if (window.Game) {
                window.Game.isPointerLocked = false;
                window.Game.state = 'paused';
            }
        }

        closePause() {
            const pauseMenu = document.getElementById('pauseMenu');
            if (!pauseMenu) return;

            pauseMenu.classList.add('hidden');

            const canvas = document.getElementById('gameCanvas');
            if (canvas && window.Game?.state === 'paused') {
                window.Game.state = 'playing';
                canvas.requestPointerLock?.();
            }
        }

        togglePause() {
            const pauseMenu = document.getElementById('pauseMenu');
            if (!pauseMenu) return;

            if (pauseMenu.classList.contains('hidden')) {
                this.openPause();
            } else {
                this.closePause();
            }
        }

        // ── HORROR & PSYCHOLOGICAL EFFECTS ───────────────────────────

        // Red Full-Screen Flash (damage taken)
        triggerBloodFlash() {
            if (!this.bloodFlashEl) this.initHelperOverlays();
            this.bloodFlashEl.style.opacity = '1';

            setTimeout(() => {
                if (this.bloodFlashEl) {
                    this.bloodFlashEl.style.opacity = '0';
                }
            }, 300);
        }

        // Screen Shake Effect
        triggerScreenShake(intensity = 10, duration = 300) {
            this.shakeIntensity = intensity;
            this.shakeEndTime = performance.now() + duration;

            const canvas = document.getElementById('gameCanvas');
            if (!canvas) return;

            const shakeStep = () => {
                const now = performance.now();
                if (now < this.shakeEndTime) {
                    const progress = (this.shakeEndTime - now) / duration;
                    const currentMag = this.shakeIntensity * progress;
                    const rx = (Math.random() - 0.5) * 2 * currentMag;
                    const ry = (Math.random() - 0.5) * 2 * currentMag;
                    canvas.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
                    requestAnimationFrame(shakeStep);
                } else {
                    canvas.style.transform = 'none';
                }
            };

            shakeStep();
        }

        // Sanity Visual Filters (0 = normal, 1 = blur, 2 = desaturate+vignette, 3 = severe distortion)
        triggerSanityEffect(level) {
            if (level === this.currentSanityLevel) return;
            this.currentSanityLevel = level;

            const canvas = document.getElementById('gameCanvas');
            const vignette = document.getElementById('horrorVignette');

            if (!canvas) return;

            switch (level) {
                case 0:
                    // Normal
                    canvas.style.filter = 'none';
                    if (vignette) vignette.classList.add('hidden');
                    break;
                case 1:
                    // Mild sanity loss (slight blur)
                    canvas.style.filter = 'blur(0.8px) contrast(105%)';
                    if (vignette) vignette.classList.add('hidden');
                    break;
                case 2:
                    // Moderate sanity loss (desaturated + purple horror vignette)
                    canvas.style.filter = 'grayscale(45%) contrast(120%) blur(1.5px)';
                    if (vignette) vignette.classList.remove('hidden');
                    break;
                case 3:
                    // Severe psychological madness (chromatic distortion, intense vignette)
                    canvas.style.filter = 'grayscale(70%) contrast(140%) blur(2.5px) hue-rotate(80deg)';
                    if (vignette) vignette.classList.remove('hidden');
                    break;
            }
        }

        // Camera Sway Drunk Effect (Gin)
        triggerDrunkEffect(active) {
            this.isDrunk = active;
            if (active) {
                this.drunkTimer = performance.now() + 20000; // 20s drunk effect
            }
        }

        // ── TOOLTIP SYSTEM ───────────────────────────────────────────

        showTooltip(x, y, text) {
            if (!this.tooltipEl) this.initHelperOverlays();
            this.tooltipEl.textContent = text;
            this.tooltipEl.style.display = 'block';
            this.tooltipEl.style.left = `${x + 14}px`;
            this.tooltipEl.style.top = `${y + 14}px`;
        }

        hideTooltip() {
            if (this.tooltipEl) {
                this.tooltipEl.style.display = 'none';
            }
        }

        // ── BUTTON & DOM WIRING ──────────────────────────────────────

        bindAllButtons() {
            // --- MAIN MENU BUTTONS ---
            const newGameBtn = document.getElementById('newGameBtn');
            if (newGameBtn) {
                newGameBtn.addEventListener('click', () => {
                    this.startNewGame();
                });
            }

            const loadGameBtn = document.getElementById('loadGameBtn');
            if (loadGameBtn) {
                loadGameBtn.addEventListener('click', () => {
                    if (window.Game?.saveManager?.loadGame) {
                        window.Game.saveManager.loadGame();
                    } else {
                        this.showNotification('No saved case file found.', 'info');
                    }
                });
            }

            const settingsBtn = document.getElementById('settingsBtn');
            if (settingsBtn) {
                settingsBtn.addEventListener('click', () => {
                    this.openScreen('settingsMenu');
                });
            }

            const settingsBackBtn = document.getElementById('settingsBackBtn');
            if (settingsBackBtn) {
                settingsBackBtn.addEventListener('click', () => {
                    document.getElementById('settingsMenu')?.classList.add('hidden');
                    if (window.Game?.state === 'paused') {
                        document.getElementById('pauseMenu')?.classList.remove('hidden');
                    } else {
                        document.getElementById('mainMenu')?.classList.remove('hidden');
                    }
                });
            }

            // --- PAUSE MENU BUTTONS ---
            const resumeBtn = document.getElementById('resumeBtn');
            if (resumeBtn) {
                resumeBtn.addEventListener('click', () => {
                    this.closePause();
                });
            }

            const pauseMapBtn = document.getElementById('pauseMapBtn');
            if (pauseMapBtn) {
                pauseMapBtn.addEventListener('click', () => {
                    this.openScreen('worldMap');
                    this.drawWorldMap();
                });
            }

            const pauseInvBtn = document.getElementById('pauseInvBtn');
            if (pauseInvBtn) {
                pauseInvBtn.addEventListener('click', () => {
                    this.openScreen('inventoryScreen');
                    window.Game?.inventoryManager?.renderInventoryUI();
                });
            }

            const pauseMissBtn = document.getElementById('pauseMissBtn');
            if (pauseMissBtn) {
                pauseMissBtn.addEventListener('click', () => {
                    this.openScreen('missionsScreen');
                    this.renderMissionsScreen();
                });
            }

            const pauseSaveBtn = document.getElementById('pauseSaveBtn');
            if (pauseSaveBtn) {
                pauseSaveBtn.addEventListener('click', () => {
                    if (window.Game?.saveManager?.saveGame) {
                        window.Game.saveManager.saveGame();
                        this.showNotification('Case file saved successfully.', 'success');
                    } else {
                        this.showNotification('Game progress noted.', 'info');
                    }
                });
            }

            const pauseMainBtn = document.getElementById('pauseMainBtn');
            if (pauseMainBtn) {
                pauseMainBtn.addEventListener('click', () => {
                    this.returnToMainMenu();
                });
            }

            // --- CLOSE BUTTONS FOR MODAL PANELS ---
            const closeMapBtn = document.getElementById('closeMapBtn');
            if (closeMapBtn) {
                closeMapBtn.addEventListener('click', () => {
                    document.getElementById('worldMap')?.classList.add('hidden');
                    this.resumeGamePointer();
                });
            }

            const closeInvBtn = document.getElementById('closeInvBtn');
            if (closeInvBtn) {
                closeInvBtn.addEventListener('click', () => {
                    document.getElementById('inventoryScreen')?.classList.add('hidden');
                    this.resumeGamePointer();
                });
            }

            const closeShopBtn = document.getElementById('closeShopBtn');
            if (closeShopBtn) {
                closeShopBtn.addEventListener('click', () => {
                    document.getElementById('shopScreen')?.classList.add('hidden');
                    this.resumeGamePointer();
                });
            }

            const closeMissBtn = document.getElementById('closeMissBtn');
            if (closeMissBtn) {
                closeMissBtn.addEventListener('click', () => {
                    document.getElementById('missionsScreen')?.classList.add('hidden');
                    this.resumeGamePointer();
                });
            }

            // --- JAIL SCREEN BUTTONS ---
            const jailEscapeBtn = document.getElementById('jailEscapeBtn');
            if (jailEscapeBtn) {
                jailEscapeBtn.addEventListener('click', () => {
                    if (window.Game?.inventoryManager?.attemptJailEscape) {
                        window.Game.inventoryManager.attemptJailEscape();
                    }
                });
            }

            const jailBribeBtn = document.getElementById('jailBribeBtn');
            if (jailBribeBtn) {
                jailBribeBtn.addEventListener('click', () => {
                    if (window.Game?.inventoryManager?.bribeJailGuard) {
                        window.Game.inventoryManager.bribeJailGuard();
                    }
                });
            }

            const jailWaitBtn = document.getElementById('jailWaitBtn');
            if (jailWaitBtn) {
                jailWaitBtn.addEventListener('click', () => {
                    this.serveJailTime();
                });
            }

            // --- HOSPITAL SCREEN BUTTONS ---
            const hospPayBtn = document.getElementById('hospPayBtn');
            if (hospPayBtn) {
                hospPayBtn.addEventListener('click', () => {
                    this.payHospitalBill();
                });
            }

            const hospEscapeBtn = document.getElementById('hospEscapeBtn');
            if (hospEscapeBtn) {
                hospEscapeBtn.addEventListener('click', () => {
                    this.escapeHospital();
                });
            }

            // --- MISSION COMPLETE BUTTON ---
            const completeContinueBtn = document.getElementById('completeContinueBtn');
            if (completeContinueBtn) {
                completeContinueBtn.addEventListener('click', () => {
                    document.getElementById('missionComplete')?.classList.add('hidden');
                    this.resumeGamePointer();
                });
            }

            // --- GAME OVER BUTTONS ---
            const respawnBtn = document.getElementById('respawnBtn');
            if (respawnBtn) {
                respawnBtn.addEventListener('click', () => {
                    this.respawnPlayer();
                });
            }

            const gameOverMenuBtn = document.getElementById('gameOverMenuBtn');
            if (gameOverMenuBtn) {
                gameOverMenuBtn.addEventListener('click', () => {
                    this.returnToMainMenu();
                });
            }

            // --- VICTORY SCREEN BUTTON ---
            const victoryMenuBtn = document.getElementById('victoryMenuBtn');
            if (victoryMenuBtn) {
                victoryMenuBtn.addEventListener('click', () => {
                    document.getElementById('victoryScreen')?.classList.add('hidden');
                    this.returnToMainMenu();
                });
            }

            // --- SETTINGS CONTROLS WIRING ---
            this.bindSettingsControls();
        }

        bindSettingsControls() {
            const gQ = document.getElementById('graphicsQuality');
            if (gQ) {
                gQ.addEventListener('change', (e) => {
                    if (window.Game && window.Game.settings) {
                        window.Game.settings.graphicsQuality = e.target.value;
                        if (typeof window.Game.applyGraphicsSettings === 'function') window.Game.applyGraphicsSettings();
                    }
                });
            }

            const sQ = document.getElementById('shadowQuality');
            if (sQ) {
                sQ.addEventListener('change', (e) => {
                    if (window.Game && window.Game.settings) {
                        window.Game.settings.shadowQuality = e.target.value;
                        if (typeof window.Game.applyGraphicsSettings === 'function') window.Game.applyGraphicsSettings();
                    }
                });
            }

            const fD = document.getElementById('fogDensity');
            if (fD) {
                fD.addEventListener('change', (e) => {
                    if (window.Game?.settings) window.Game.settings.fogDensity = e.target.value;
                    if (window.Game?.scene?.fog) {
                        const densities = { low: 0.0015, medium: 0.003, high: 0.006 };
                        window.Game.scene.fog.density = densities[e.target.value] || 0.003;
                    }
                });
            }

            const mV = document.getElementById('masterVolume');
            if (mV) {
                mV.addEventListener('input', (e) => {
                    const vol = parseInt(e.target.value, 10);
                    if (window.Game?.settings) window.Game.settings.masterVolume = vol;
                    if (window.Game?.audioManager?.setMasterVolume) {
                        window.Game.audioManager.setMasterVolume(vol / 100);
                    }
                });
            }

            const mS = document.getElementById('mouseSensitivity');
            if (mS) {
                mS.addEventListener('input', (e) => {
                    if (window.Game?.settings) window.Game.settings.mouseSensitivity = parseInt(e.target.value, 10);
                });
            }
        }

        // ── KEYBOARD SHORTCUTS ───────────────────────────────────────

        bindKeyboardShortcuts() {
            window.addEventListener('keydown', (e) => {
                // Esc: Pause Menu
                if (e.key === 'Escape' || e.code === 'Escape') {
                    // Check if other modal open
                    const screens = ['worldMap', 'inventoryScreen', 'shopScreen', 'missionsScreen', 'settingsMenu'];
                    let modalClosed = false;

                    for (const sid of screens) {
                        const el = document.getElementById(sid);
                        if (el && !el.classList.contains('hidden')) {
                            el.classList.add('hidden');
                            modalClosed = true;
                        }
                    }

                    if (modalClosed) {
                        this.resumeGamePointer();
                        return;
                    }

                    if (window.Game?.state === 'playing') {
                        this.openPause();
                    } else if (window.Game?.state === 'paused') {
                        this.closePause();
                    }
                }

                // M: World Map
                if (e.key === 'm' || e.key === 'M') {
                    if (window.Game?.state === 'playing') {
                        const mapScreen = document.getElementById('worldMap');
                        if (mapScreen) {
                            if (mapScreen.classList.contains('hidden')) {
                                this.openScreen('worldMap');
                                this.drawWorldMap();
                            } else {
                                mapScreen.classList.add('hidden');
                                this.resumeGamePointer();
                            }
                        }
                    }
                }
            });
        }

        // ── SCREEN MANAGEMENT HELPERS ────────────────────────────────

        openScreen(screenId) {
            const allScreens = [
                'mainMenu', 'settingsMenu', 'pauseMenu', 'worldMap',
                'inventoryScreen', 'shopScreen', 'missionsScreen',
                'jailScreen', 'hospitalScreen', 'missionComplete',
                'gameOver', 'victoryScreen'
            ];

            allScreens.forEach(id => {
                const el = document.getElementById(id);
                if (el && id !== screenId) el.classList.add('hidden');
            });

            const target = document.getElementById(screenId);
            if (target) target.classList.remove('hidden');

            if (document.exitPointerLock) {
                document.exitPointerLock();
            }
            if (window.Game) window.Game.isPointerLocked = false;
        }

        resumeGamePointer() {
            const canvas = document.getElementById('gameCanvas');
            if (canvas && window.Game?.state === 'playing') {
                canvas.requestPointerLock?.();
                window.Game.isPointerLocked = true;
            }
        }

        startNewGame() {
            document.getElementById('mainMenu')?.classList.add('hidden');
            document.getElementById('hud')?.classList.remove('hidden');
            document.getElementById('keyHints')?.classList.remove('hidden');

            if (window.Game) {
                window.Game.state = 'playing';
            }

            this.showLocationBanner('GRIMSHORE ISLAND', 'Victorian London · 1901');
            this.showNotification('Welcome to Grimshore. Investigate the mysteries and survive.', 'info', 4000);
            this.resumeGamePointer();
        }

        returnToMainMenu() {
            const allScreens = [
                'pauseMenu', 'worldMap', 'inventoryScreen', 'shopScreen',
                'missionsScreen', 'jailScreen', 'hospitalScreen',
                'missionComplete', 'gameOver', 'victoryScreen', 'settingsMenu'
            ];

            allScreens.forEach(id => document.getElementById(id)?.classList.add('hidden'));

            document.getElementById('hud')?.classList.add('hidden');
            document.getElementById('keyHints')?.classList.add('hidden');
            document.getElementById('mainMenu')?.classList.remove('hidden');

            if (window.Game) {
                window.Game.state = 'menu';
            }

            if (document.exitPointerLock) {
                document.exitPointerLock();
            }
        }

        // ── JAIL & HOSPITAL SPECIAL ACTIONS ──────────────────────────

        serveJailTime() {
            const resultEl = document.getElementById('jailResult');
            if (resultEl) resultEl.textContent = 'You served 6 months hard labor in Grimshore Gaol. Released without a penny.';

            const stats = window.Game?.player?.stats;
            if (stats) {
                stats.wantedLevel = 0;
                stats.isArrested = false;
                stats.hunger = 30;
                this.updateWanted(0);
            }

            setTimeout(() => {
                document.getElementById('jailScreen')?.classList.add('hidden');
                this.showNotification('Discharged from Grimshore Gaol. Your record is clean.', 'info');
                this.resumeGamePointer();
            }, 1200);
        }

        payHospitalBill() {
            const stats = window.Game?.player?.stats;
            const resEl = document.getElementById('hospResult');
            const money = stats?.money || 0;

            if (money >= 150) {
                stats.money -= 150;
                stats.health = 100;
                stats.isHospitalized = false;

                this.updateMoney(stats.money);
                this.updateHealthBar(100, 100);

                if (resEl) resEl.textContent = 'Bill of £150 settled. Dr. Grimshaw discharges you in full health.';
                this.showNotification('Discharged from infirmary with clean bill of health.', 'success');

                setTimeout(() => {
                    document.getElementById('hospitalScreen')?.classList.add('hidden');
                    this.resumeGamePointer();
                }, 1000);
            } else {
                if (resEl) resEl.textContent = 'Insufficient funds to settle the surgeon\'s fee (£150)!';
                this.showNotification('Cannot afford medical bill (£150 needed).', 'danger');
            }
        }

        escapeHospital() {
            const stats = window.Game?.player?.stats;
            if (stats) {
                stats.health = 50;
                stats.isHospitalized = false;
                stats.wantedLevel = Math.max(1, (stats.wantedLevel || 0) + 1);
                this.updateHealthBar(50, 100);
                this.updateWanted(stats.wantedLevel);
            }

            const resEl = document.getElementById('hospResult');
            if (resEl) resEl.textContent = 'You slipped through the back ward window into the Thames fog!';
            this.showNotification('Escaped the infirmary! Wanted level increased by 1.', 'danger');

            setTimeout(() => {
                document.getElementById('hospitalScreen')?.classList.add('hidden');
                this.resumeGamePointer();
            }, 1000);
        }

        respawnPlayer() {
            document.getElementById('gameOver')?.classList.add('hidden');

            const player = window.Game?.player;
            if (player?.stats) {
                player.stats.health = 100;
                player.stats.hunger = 80;
                player.stats.sanity = 75;
                player.stats.money = Math.max(0, (player.stats.money || 0) - 50); // £50 respawn cost

                this.updateHealthBar(100, 100);
                this.updateHungerBar(80, 100);
                this.updateSanityBar(75, 100);
                this.updateMoney(player.stats.money);
            }

            // Reposition player to safe city location
            if (player?.mesh?.position) {
                player.mesh.position.set(0, 5, 600); // City Center
            }

            if (window.Game) {
                window.Game.state = 'playing';
            }

            this.showNotification('You awakened by the church steps, cold and shaken.', 'info', 4000);
            this.resumeGamePointer();
        }

        renderMissionsScreen() {
            const missionManager = window.Game?.missionManager;
            if (missionManager && typeof missionManager.openMissionsScreen === 'function') {
                missionManager.openMissionsScreen();
                return;
            }

            const listEl = document.getElementById('missionActList');
            const detailEl = document.getElementById('missionDetail');
            if (!listEl) return;

            listEl.innerHTML = '';

            const mManager = window.Game?.missionManager;
            const curMission = mManager?.currentMission;
            const completed = window.Game?.player?.stats?.completedMissions || [];

            const acts = [
                { name: 'ACT I: FOG & SHADOWS', missions: ['Case 1: The Butcher\'s Debt', 'Case 2: Night Patrol', 'Case 3: Whispers at the Docks'] },
                { name: 'ACT II: THE OCCULT UNDERWORLD', missions: ['Case 4: The Smuggler\'s Run', 'Case 5: Crypt of St. Jude', 'Case 6: Black Market Secrets'] },
                { name: 'ACT III: THE HAUNTED MANSION', missions: ['Case 7: Gates of Blackwood', 'Case 8: The Ghost Overlord'] }
            ];

            acts.forEach((act, actIdx) => {
                const actHeader = document.createElement('div');
                actHeader.className = 'mission-act-header';
                actHeader.textContent = act.name;
                listEl.appendChild(actHeader);

                act.missions.forEach((mTitle, mIdx) => {
                    const row = document.createElement('div');
                    row.className = 'mission-list-item';

                    const isDone = completed.includes(mTitle) || (actIdx === 0 && mIdx === 0 && completed.length > 0);
                    const isActive = curMission && curMission.name === mTitle;

                    if (isDone) {
                        row.classList.add('completed');
                        row.innerHTML = `<span>✔ ${mTitle}</span> <span>[COMPLETED]</span>`;
                    } else if (isActive) {
                        row.classList.add('active');
                        row.innerHTML = `<span>★ ${mTitle}</span> <span>[ACTIVE]</span>`;
                    } else {
                        row.innerHTML = `<span>○ ${mTitle}</span> <span>[AVAILABLE]</span>`;
                    }

                    row.addEventListener('click', () => {
                        if (detailEl) {
                            detailEl.innerHTML = `
                                <div style="font-family:'Cinzel', serif; font-size:1rem; color:#c9a84c; margin-bottom:6px;">${mTitle}</div>
                                <div style="color:#a09070; font-style:italic;">Metropolitan Constabulary dossier: Investigate disturbances and gather clues.</div>
                                <div style="margin-top:8px; color:#e8e0c8;">Status: ${isDone ? '<span style="color:#4acc4a">Solved</span>' : (isActive ? '<span style="color:#c9a84c">In Progress</span>' : 'Open Case')}</div>
                            `;
                        }
                    });

                    listEl.appendChild(row);
                });
            });
        }

        // ── FRAME UPDATE (Hooked into Game Loop) ──────────────────────

        update(deltaTime) {
            const player = window.Game?.player;
            const stats = player?.stats;

            if (stats) {
                this.updateHealthBar(stats.health || 0, 100);
                this.updateStaminaBar(stats.stamina || 0, 100);
                this.updateSanityBar(stats.sanity || 0, 100);
                this.updateHungerBar(stats.hunger || 0, 100);
                this.updateWanted(stats.wantedLevel || 0);

                if (stats.isInVehicle && stats.currentVehicle) {
                    const v = stats.currentVehicle;
                    this.showVehicleHUD(v.speed || 0, v.health || 100, v.type || 'Carriage');
                } else {
                    this.hideVehicleHUD();
                }
            }

            // Minimap update
            if (this.minimapCanvas && player?.mesh) {
                const pos = player.mesh.position;
                const rot = player.mesh.rotation.y;
                this.updateMinimap(pos, rot, window.Game?.npcs, window.Game?.vehicles, window.Game?.world?.buildings, window.Game?.ghosts);
            }

            // Drunk Sway
            if (this.isDrunk) {
                if (performance.now() > this.drunkTimer) {
                    this.isDrunk = false;
                } else if (window.Game?.camera) {
                    const t = performance.now() * 0.002;
                    window.Game.camera.rotation.z = Math.sin(t) * 0.015;
                }
            }
        }
    }

    // Expose UIManager class globally
    window.UIManager = UIManager;

    // Auto-instantiate if window.Game is ready
    if (window.Game && !window.Game.uiManager) {
        window.Game.uiManager = new UIManager();
    }
})();
