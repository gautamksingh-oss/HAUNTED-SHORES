/* ===================================================================
   HAUNTED SHORES — Victorian London 1901 Open World Horror
   UTILS — Math, Physics, Canvas Textures, UI & General Utilities
   =================================================================== */

(function () {
    'use strict';

    const GameUtils = {
        /**
         * Linear interpolation between a and b by factor t.
         * @param {number} a
         * @param {number} b
         * @param {number} t (0.0 to 1.0)
         * @returns {number}
         */
        lerp: function (a, b, t) {
            return a + (b - a) * t;
        },

        /**
         * Clamp a value between min and max bounds.
         * @param {number} val
         * @param {number} min
         * @param {number} max
         * @returns {number}
         */
        clamp: function (val, min, max) {
            return Math.max(min, Math.min(max, val));
        },

        /**
         * Calculate Euclidean distance on horizontal 2D plane (ignoring Y).
         * Supports {x, z}, {x, y, z}, THREE.Vector3, and CANNON.Vec3 objects.
         * @param {{x:number, z?:number, y?:number}} a
         * @param {{x:number, z?:number, y?:number}} b
         * @returns {number}
         */
        distance2D: function (a, b) {
            if (!a || !b) return 0;
            const ax = a.x || 0;
            const az = (a.z !== undefined) ? a.z : (a.y || 0);
            const bx = b.x || 0;
            const bz = (b.z !== undefined) ? b.z : (b.y || 0);
            const dx = bx - ax;
            const dz = bz - az;
            return Math.hypot(dx, dz);
        },

        /**
         * Calculate full 3D Euclidean distance between two points.
         * @param {{x:number, y?:number, z?:number}} a
         * @param {{x:number, y?:number, z?:number}} b
         * @returns {number}
         */
        distance3D: function (a, b) {
            if (!a || !b) return 0;
            const dx = (b.x || 0) - (a.x || 0);
            const dy = (b.y || 0) - (a.y || 0);
            const dz = (b.z !== undefined ? b.z : 0) - (a.z !== undefined ? a.z : 0);
            return Math.hypot(dx, dy, dz);
        },

        /**
         * Return random floating point number in range [min, max).
         * @param {number} min
         * @param {number} max
         * @returns {number}
         */
        randomBetween: function (min, max) {
            return min + Math.random() * (max - min);
        },

        /**
         * Return random integer in range [min, max] inclusive.
         * @param {number} min
         * @param {number} max
         * @returns {number}
         */
        randomInt: function (min, max) {
            return Math.floor(min + Math.random() * (max - min + 1));
        },

        /**
         * Pick a random item from an array.
         * @param {Array} array
         * @returns {*}
         */
        randomChoice: function (array) {
            if (!array || array.length === 0) return null;
            return array[Math.floor(Math.random() * array.length)];
        },

        /**
         * Generate a uniformly distributed random point within a circular radius.
         * @param {number} cx Center X
         * @param {number} cz Center Z
         * @param {number} radius Outer circle radius
         * @returns {{x:number, z:number}}
         */
        randomPointInRadius: function (cx, cz, radius) {
            const angle = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * radius;
            return {
                x: cx + Math.cos(angle) * r,
                z: cz + Math.sin(angle) * r
            };
        },

        /**
         * Calculate horizontal 2D angle (in radians) from point A to point B on XZ plane.
         * Useful for steering vehicles, facing NPCs toward target, etc.
         * @param {{x:number, z?:number, y?:number}} a
         * @param {{x:number, z?:number, y?:number}} b
         * @returns {number} Angle in radians
         */
        angleBetween: function (a, b) {
            if (!a || !b) return 0;
            const ax = a.x || 0;
            const az = (a.z !== undefined) ? a.z : (a.y || 0);
            const bx = b.x || 0;
            const bz = (b.z !== undefined) ? b.z : (b.y || 0);
            return Math.atan2(bx - ax, bz - az);
        },

        /**
         * Normalize an angle to [-PI, PI] range.
         * @param {number} angle Angle in radians
         * @returns {number}
         */
        normalizeAngle: function (angle) {
            let a = angle % (Math.PI * 2);
            if (a > Math.PI) a -= Math.PI * 2;
            if (a < -Math.PI) a += Math.PI * 2;
            return a;
        },

        /**
         * Convert Cannon-es Vec3 to Three.js Vector3.
         * @param {CANNON.Vec3|{x:number, y:number, z:number}} v
         * @returns {THREE.Vector3}
         */
        vec3ToThree: function (v) {
            if (!v) {
                return (typeof THREE !== 'undefined' && THREE.Vector3)
                    ? new THREE.Vector3(0, 0, 0)
                    : { x: 0, y: 0, z: 0 };
            }
            if (typeof THREE !== 'undefined' && THREE.Vector3) {
                return new THREE.Vector3(v.x || 0, v.y || 0, v.z || 0);
            }
            return { x: v.x || 0, y: v.y || 0, z: v.z || 0 };
        },

        /**
         * Convert Three.js Vector3 to Cannon-es Vec3.
         * @param {THREE.Vector3|{x:number, y:number, z:number}} v
         * @returns {CANNON.Vec3}
         */
        threeToVec3: function (v) {
            if (!v) {
                return (typeof CANNON !== 'undefined' && CANNON.Vec3)
                    ? new CANNON.Vec3(0, 0, 0)
                    : { x: 0, y: 0, z: 0 };
            }
            if (typeof CANNON !== 'undefined' && CANNON.Vec3) {
                return new CANNON.Vec3(v.x || 0, v.y || 0, v.z || 0);
            }
            return { x: v.x || 0, y: v.y || 0, z: v.z || 0 };
        },

        /**
         * Creates a dynamic canvas texture for ground, cobblestone, or roads.
         * @param {string} [color='#38322a'] Base surface color
         * @param {string} [gridColor='#1f1a14'] Mortar or seam line color
         * @param {number} [gridSize=32] Spacing between grid lines in pixels
         * @returns {THREE.CanvasTexture}
         */
        createTexture: function (color, gridColor, gridSize) {
            color = color || '#38322a';
            gridColor = gridColor || '#1f1a14';
            gridSize = gridSize || 32;

            const size = 512;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            // Base fill
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, size, size);

            // Subtle dark London grime & gravel speckling
            ctx.fillStyle = 'rgba(10, 8, 5, 0.12)';
            for (let i = 0; i < 3500; i++) {
                const rx = Math.random() * size;
                const ry = Math.random() * size;
                const rs = Math.random() * 2.5 + 1;
                ctx.fillRect(rx, ry, rs, rs);
            }

            // Lighter grit flecks
            ctx.fillStyle = 'rgba(230, 210, 180, 0.05)';
            for (let j = 0; j < 1500; j++) {
                const lx = Math.random() * size;
                const ly = Math.random() * size;
                ctx.fillRect(lx, ly, 1.5, 1.5);
            }

            // Cobblestone / road block seams
            ctx.strokeStyle = gridColor;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            for (let x = 0; x <= size; x += gridSize) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, size);
            }
            for (let y = 0; y <= size; y += gridSize) {
                ctx.moveTo(0, y);
                ctx.lineTo(size, y);
            }
            ctx.stroke();

            // Create and configure Three.js CanvasTexture
            if (typeof THREE !== 'undefined' && THREE.CanvasTexture) {
                const texture = new THREE.CanvasTexture(canvas);
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                texture.repeat.set(4, 4);
                texture.needsUpdate = true;
                return texture;
            }
            return canvas;
        },

        /**
         * Creates an authentic Victorian building wall texture with arched windows,
         * brickwork, soot weathering, and glowing amber/yellow window panes.
         * @param {string} [wallColor='#423528'] Brick / masonry base color
         * @param {string} [windowColor='#e6b042'] Window illumination color
         * @returns {THREE.CanvasTexture}
         */
        createVictorianBuildingTexture: function (wallColor, windowColor) {
            wallColor = wallColor || '#423528';
            windowColor = windowColor || '#e6b042';

            const size = 512;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            // Wall base
            ctx.fillStyle = wallColor;
            ctx.fillRect(0, 0, size, size);

            // Brick courses (horizontal & staggered vertical seams)
            const brickHeight = 16;
            const brickWidth = 32;
            ctx.strokeStyle = 'rgba(25, 20, 15, 0.45)';
            ctx.lineWidth = 1.5;

            ctx.beginPath();
            let row = 0;
            for (let y = 0; y <= size; y += brickHeight) {
                ctx.moveTo(0, y);
                ctx.lineTo(size, y);
                const offset = (row % 2 === 0) ? 0 : brickWidth / 2;
                for (let x = offset; x <= size; x += brickWidth) {
                    ctx.moveTo(x, y);
                    ctx.lineTo(x, y + brickHeight);
                }
                row++;
            }
            ctx.stroke();

            // Coal soot and rain weathering stains
            const sootGrad = ctx.createLinearGradient(0, 0, 0, size);
            sootGrad.addColorStop(0, 'rgba(15, 12, 8, 0.4)');
            sootGrad.addColorStop(0.5, 'rgba(25, 20, 15, 0.1)');
            sootGrad.addColorStop(1, 'rgba(10, 8, 5, 0.5)');
            ctx.fillStyle = sootGrad;
            ctx.fillRect(0, 0, size, size);

            // Render Victorian Windows in regular architectural grid
            const floors = 4;
            const cols = 4;
            const winWidth = 44;
            const winHeight = 64;
            const marginX = (size - cols * winWidth) / (cols + 1);
            const marginY = (size - floors * winHeight) / (floors + 1);

            for (let f = 0; f < floors; f++) {
                const winY = marginY + f * (winHeight + marginY);
                for (let c = 0; c < cols; c++) {
                    const winX = marginX + c * (winWidth + marginX);

                    // Stone arch lintel / cornice above window
                    ctx.fillStyle = 'rgba(30, 24, 18, 0.9)';
                    ctx.fillRect(winX - 4, winY - 6, winWidth + 8, 6);

                    // Stone sill below window
                    ctx.fillStyle = 'rgba(50, 42, 32, 0.95)';
                    ctx.fillRect(winX - 6, winY + winHeight, winWidth + 12, 8);

                    // Window dark recessed surround
                    ctx.fillStyle = '#15100a';
                    ctx.fillRect(winX - 2, winY - 2, winWidth + 4, winHeight + 4);

                    // Window glass interior
                    const isLit = Math.random() > 0.35; // Some windows lit, some dark
                    if (isLit) {
                        const glowGrad = ctx.createRadialGradient(
                            winX + winWidth / 2, winY + winHeight / 2, 4,
                            winX + winWidth / 2, winY + winHeight / 2, winWidth
                        );
                        glowGrad.addColorStop(0, '#fff4d0');
                        glowGrad.addColorStop(0.4, windowColor);
                        glowGrad.addColorStop(1, '#825018');
                        ctx.fillStyle = glowGrad;
                    } else {
                        ctx.fillStyle = '#0f1214'; // Dark night reflection
                    }
                    ctx.fillRect(winX, winY, winWidth, winHeight);

                    // Arch curve at top of window
                    ctx.fillStyle = '#15100a';
                    ctx.beginPath();
                    ctx.arc(winX + winWidth / 2, winY + 12, winWidth / 2 - 2, Math.PI, 0, false);
                    ctx.stroke();

                    // Wooden muntin bars (Victorian 6-pane cross grid)
                    ctx.strokeStyle = '#1b140d';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    // Vertical center mullion
                    ctx.moveTo(winX + winWidth / 2, winY);
                    ctx.lineTo(winX + winWidth / 2, winY + winHeight);
                    // Horizontal transoms
                    ctx.moveTo(winX, winY + winHeight * 0.33);
                    ctx.lineTo(winX + winWidth, winY + winHeight * 0.33);
                    ctx.moveTo(winX, winY + winHeight * 0.66);
                    ctx.lineTo(winX + winWidth, winY + winHeight * 0.66);
                    ctx.stroke();
                }
            }

            // Create CanvasTexture
            if (typeof THREE !== 'undefined' && THREE.CanvasTexture) {
                const texture = new THREE.CanvasTexture(canvas);
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                texture.needsUpdate = true;
                return texture;
            }
            return canvas;
        },

        /**
         * Format currency into British Victorian Pounds string: '£X,XXX'.
         * @param {number} amount
         * @returns {string} E.g. '£1,250'
         */
        formatMoney: function (amount) {
            const val = Math.floor(Math.max(0, Number(amount) || 0));
            return '£' + val.toLocaleString('en-GB');
        },

        /**
         * Converts game seconds into 24-hour time string in HH:MM format.
         * If seconds <= DAY_NIGHT_DURATION, maps the cycle fraction into 24h clock.
         * Otherwise formats raw elapsed seconds.
         * @param {number} seconds
         * @returns {string} E.g. '18:45'
         */
        formatTime: function (seconds) {
            if (typeof seconds !== 'number' || isNaN(seconds)) return '00:00';
            const cycleDuration = (window.CONFIG && window.CONFIG.DAY_NIGHT_DURATION)
                ? window.CONFIG.DAY_NIGHT_DURATION
                : 720;

            let hours = 0;
            let minutes = 0;

            if (seconds >= 0 && seconds <= cycleDuration && cycleDuration !== 86400) {
                // Map the 0-720 cycle into 24 hours (1440 minutes)
                const ratio = ((seconds % cycleDuration) + cycleDuration) % cycleDuration / cycleDuration;
                const totalMinutes = Math.floor(ratio * 1440);
                hours = Math.floor(totalMinutes / 60) % 24;
                minutes = totalMinutes % 60;
            } else {
                hours = Math.floor(seconds / 3600) % 24;
                minutes = Math.floor((seconds % 3600) / 60);
            }

            const hh = String(hours).padStart(2, '0');
            const mm = String(minutes).padStart(2, '0');
            return `${hh}:${mm}`;
        },

        /**
         * Quadratic ease in-out curve (smooth acceleration and deceleration).
         * @param {number} t Normalized time factor (0.0 to 1.0)
         * @returns {number}
         */
        easeInOut: function (t) {
            t = Math.max(0, Math.min(1, t));
            return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        },

        /**
         * Unhide an element by removing CSS 'hidden' class and clearing display:none.
         * @param {string|HTMLElement} id Element ID string or HTMLElement reference
         * @returns {HTMLElement|null}
         */
        showElement: function (id) {
            const el = (typeof id === 'string') ? document.getElementById(id) : id;
            if (el) {
                el.classList.remove('hidden');
                if (el.style.display === 'none') {
                    el.style.display = '';
                }
            }
            return el;
        },

        /**
         * Hide an element by adding CSS 'hidden' class.
         * @param {string|HTMLElement} id Element ID string or HTMLElement reference
         * @returns {HTMLElement|null}
         */
        hideElement: function (id) {
            const el = (typeof id === 'string') ? document.getElementById(id) : id;
            if (el) {
                el.classList.add('hidden');
            }
            return el;
        },

        /**
         * Toggle 'hidden' class on an element.
         * @param {string|HTMLElement} id Element ID string or HTMLElement reference
         * @returns {boolean} True if element is now visible (does not have hidden class)
         */
        toggleElement: function (id) {
            const el = (typeof id === 'string') ? document.getElementById(id) : id;
            if (el) {
                el.classList.toggle('hidden');
                return !el.classList.contains('hidden');
            }
            return false;
        }
    };

    // Attach to window object
    if (typeof window !== 'undefined') {
        window.GameUtils = GameUtils;
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = GameUtils;
    }
})();
