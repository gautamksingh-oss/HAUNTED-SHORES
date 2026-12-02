/* ================================================================
   HAUNTED SHORES — London, 1901
   Audio Manager (AudioManager)
   Procedural Sound Effects, Ambient Soundscapes & Victorian Horror Music
   Pure Web Audio API — No External Audio Assets Required
================================================================ */

(function () {
    'use strict';

    class AudioManager {
        constructor() {
            this.ctx = null;
            this.masterGain = null;
            this.ambientGain = null;
            this.sfxGain = null;
            this.musicGain = null;
            this.reverbNode = null;
            this.reverbGain = null;

            this.masterVolume = 0.7;
            this.ambientVolume = 0.6;
            this.sfxVolume = 0.8;
            this.musicVolume = 0.55;
            this.isMuted = false;

            // Ambient system state
            this.currentAmbient = null;
            this.targetAmbient = null;
            this.activeAmbientSources = [];
            this.ambientFadeTimer = null;

            // Music system state
            this.currentMusic = null;
            this.musicLoopTimer = null;
            this.musicActiveOscs = [];
            this.musicStep = 0;

            // Continuous vehicle engine handles
            this.activeCarEngine = null;
            this.activeBicycle = null;
            this.activePropeller = null;

            // Heartbeat loop state
            this.heartbeatTimer = null;
            this.isHeartbeatPlaying = false;

            // Cached noise buffers
            this._noiseBuffer = null;
            this._distortionCurve = null;

            this.initialized = false;
            this.init();
        }

        /* ── INITIALIZATION & CONTEXT MANAGEMENT ───────────────────── */

        init() {
            // Lazy or eager setup
            const setupAudio = () => {
                if (!this.ctx) {
                    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                    if (!AudioContextClass) {
                        console.warn('Web Audio API is not supported in this browser.');
                        return;
                    }
                    this.ctx = new AudioContextClass();
                    this.setupNodes();
                    this.initialized = true;
                }
                if (this.ctx && this.ctx.state === 'suspended') {
                    this.ctx.resume();
                }
            };

            // Setup on user interaction to comply with autoplay policy
            const unlockEvents = ['click', 'keydown', 'mousedown', 'touchstart'];
            const onFirstInteraction = () => {
                setupAudio();
                unlockEvents.forEach(evt => window.removeEventListener(evt, onFirstInteraction));
            };
            unlockEvents.forEach(evt => window.addEventListener(evt, onFirstInteraction, { passive: true }));

            // Try direct setup if context is allowed right away
            try {
                setupAudio();
            } catch (e) {
                // Autoplay blocked; will unlock on first event
            }
        }

        ensureContext() {
            if (!this.ctx) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (AudioContextClass) {
                    this.ctx = new AudioContextClass();
                    this.setupNodes();
                    this.initialized = true;
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            return this.ctx !== null;
        }

        setupNodes() {
            if (!this.ctx) return;

            // Master Output
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
            this.masterGain.connect(this.ctx.destination);

            // Channel Gains
            this.ambientGain = this.ctx.createGain();
            this.ambientGain.gain.setValueAtTime(this.ambientVolume, this.ctx.currentTime);
            this.ambientGain.connect(this.masterGain);

            this.sfxGain = this.ctx.createGain();
            this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
            this.sfxGain.connect(this.masterGain);

            this.musicGain = this.ctx.createGain();
            this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
            this.musicGain.connect(this.masterGain);

            // Reverb System (ConvolverNode)
            this.reverbNode = this.ctx.createConvolver();
            this.reverbGain = this.ctx.createGain();
            this.reverbGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

            const reverbBuffer = this.createReverbBuffer(2.6, 2.2);
            if (reverbBuffer) {
                this.reverbNode.buffer = reverbBuffer;
            }
            this.reverbNode.connect(this.reverbGain);
            this.reverbGain.connect(this.sfxGain);
        }

        setMasterVolume(vol) {
            this.masterVolume = Math.max(0, Math.min(1, vol));
            if (this.masterGain && this.ctx) {
                this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime, 0.05);
            }
        }

        setAmbientVolume(vol) {
            this.ambientVolume = Math.max(0, Math.min(1, vol));
            if (this.ambientGain && this.ctx) {
                this.ambientGain.gain.setTargetAtTime(this.ambientVolume, this.ctx.currentTime, 0.05);
            }
        }

        setSfxVolume(vol) {
            this.sfxVolume = Math.max(0, Math.min(1, vol));
            if (this.sfxGain && this.ctx) {
                this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
            }
        }

        setMusicVolume(vol) {
            this.musicVolume = Math.max(0, Math.min(1, vol));
            if (this.musicGain && this.ctx) {
                this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.05);
            }
        }

        toggleMute() {
            this.isMuted = !this.isMuted;
            if (this.masterGain && this.ctx) {
                this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime, 0.05);
            }
            return this.isMuted;
        }

        /* ── REVERB & DSP HELPERS ──────────────────────────────────── */

        createReverbBuffer(duration = 2.5, decay = 2.0) {
            if (!this.ctx) return null;
            const sampleRate = this.ctx.sampleRate;
            const length = Math.floor(sampleRate * duration);
            const impulse = this.ctx.createBuffer(2, length, sampleRate);
            const left = impulse.getChannelData(0);
            const right = impulse.getChannelData(1);

            for (let i = 0; i < length; i++) {
                const n = i / length;
                const factor = Math.exp(-n * decay);
                // Stereo decorrelation with random impulses
                left[i] = (Math.random() * 2 - 1) * factor;
                right[i] = (Math.random() * 2 - 1) * factor;
            }
            return impulse;
        }

        getNoiseBuffer(seconds = 2.0) {
            if (!this.ctx) return null;
            if (this._noiseBuffer) return this._noiseBuffer;

            const sampleRate = this.ctx.sampleRate;
            const buffer = this.ctx.createBuffer(1, Math.floor(sampleRate * seconds), sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < data.length; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            this._noiseBuffer = buffer;
            return this._noiseBuffer;
        }

        getDistortionCurve(amount = 50) {
            if (this._distortionCurve) return this._distortionCurve;
            const n_samples = 44100;
            const curve = new Float32Array(n_samples);
            const deg = Math.PI / 180;
            for (let i = 0; i < n_samples; ++i) {
                const x = (i * 2) / n_samples - 1;
                curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
            }
            this._distortionCurve = curve;
            return curve;
        }

        connectReverb(sourceNode, sendGain = 0.4) {
            if (!this.ctx || !this.reverbNode) return;
            const send = this.ctx.createGain();
            send.gain.setValueAtTime(sendGain, this.ctx.currentTime);
            sourceNode.connect(send);
            send.connect(this.reverbNode);
        }

        /* ── SOUND EFFECTS (PROCEDURAL) ────────────────────────────── */

        // 1. Footstep on various surfaces
        playFootstep(surface = 'stone') {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;
            const pitchVar = 0.85 + Math.random() * 0.3;

            const gain = this.ctx.createGain();
            gain.connect(this.sfxGain);

            if (surface === 'stone') {
                // Click noise + low subtle impact
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.5);

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(2400 * pitchVar, t);
                filter.Q.setValueAtTime(3.5, t);

                gain.gain.setValueAtTime(0.3, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

                noise.connect(filter);
                filter.connect(gain);
                noise.start(t);
                noise.stop(t + 0.05);

                // Low stone tap
                const osc = this.ctx.createOscillator();
                const oscGain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(120 * pitchVar, t);
                osc.frequency.exponentialRampToValueAtTime(40, t + 0.05);
                oscGain.gain.setValueAtTime(0.2, t);
                oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

                osc.connect(oscGain);
                oscGain.connect(this.sfxGain);
                osc.start(t);
                osc.stop(t + 0.05);

            } else if (surface === 'grass') {
                // Soft thud and rustle
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.5);

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(450 * pitchVar, t);

                gain.gain.setValueAtTime(0.25, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

                noise.connect(filter);
                filter.connect(gain);
                noise.start(t);
                noise.stop(t + 0.09);

            } else {
                // Sand / Gravel: muffled crunch
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.5);

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(800 * pitchVar, t);
                filter.Q.setValueAtTime(1.8, t);

                gain.gain.setValueAtTime(0.05, t);
                gain.gain.linearRampToValueAtTime(0.25, t + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

                noise.connect(filter);
                filter.connect(gain);
                noise.start(t);
                noise.stop(t + 0.1);
            }
        }

        // 2. Gunshots
        playGunshot(type = 'pistol') {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            if (type === 'pistol') {
                // Sharp pop (sawtooth burst + high noise)
                const osc = this.ctx.createOscillator();
                const oscGain = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(850, t);
                osc.frequency.exponentialRampToValueAtTime(60, t + 0.12);

                oscGain.gain.setValueAtTime(0.65, t);
                oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

                osc.connect(oscGain);
                oscGain.connect(this.sfxGain);
                this.connectReverb(oscGain, 0.3);

                osc.start(t);
                osc.stop(t + 0.14);

                // Noise crack
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.5);
                const nFilter = this.ctx.createBiquadFilter();
                nFilter.type = 'highpass';
                nFilter.frequency.setValueAtTime(1400, t);

                const nGain = this.ctx.createGain();
                nGain.gain.setValueAtTime(0.5, t);
                nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

                noise.connect(nFilter);
                nFilter.connect(nGain);
                nGain.connect(this.sfxGain);

                noise.start(t);
                noise.stop(t + 0.08);

            } else if (type === 'shotgun') {
                // Deep boom (multiple oscillators + heavy noise)
                const osc1 = this.ctx.createOscillator();
                const osc2 = this.ctx.createOscillator();
                const oscGain = this.ctx.createGain();

                osc1.type = 'sawtooth';
                osc1.frequency.setValueAtTime(160, t);
                osc1.frequency.exponentialRampToValueAtTime(30, t + 0.45);

                osc2.type = 'square';
                osc2.frequency.setValueAtTime(75, t);
                osc2.frequency.exponentialRampToValueAtTime(25, t + 0.45);

                oscGain.gain.setValueAtTime(0.9, t);
                oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

                osc1.connect(oscGain);
                osc2.connect(oscGain);
                oscGain.connect(this.sfxGain);
                this.connectReverb(oscGain, 0.55);

                osc1.start(t);
                osc2.start(t);
                osc1.stop(t + 0.52);
                osc2.stop(t + 0.52);

                // Heavy sub boom noise
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(1.0);
                const nFilter = this.ctx.createBiquadFilter();
                nFilter.type = 'lowpass';
                nFilter.frequency.setValueAtTime(900, t);

                const nGain = this.ctx.createGain();
                nGain.gain.setValueAtTime(0.85, t);
                nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

                noise.connect(nFilter);
                nFilter.connect(nGain);
                nGain.connect(this.sfxGain);
                noise.start(t);
                noise.stop(t + 0.42);

            } else {
                // Rifle: crack + slapback echo
                const osc = this.ctx.createOscillator();
                const oscGain = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(1100, t);
                osc.frequency.exponentialRampToValueAtTime(50, t + 0.16);

                oscGain.gain.setValueAtTime(0.8, t);
                oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

                osc.connect(oscGain);
                oscGain.connect(this.sfxGain);
                this.connectReverb(oscGain, 0.5);

                osc.start(t);
                osc.stop(t + 0.18);

                // Supersonic snap
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.5);
                const nFilter = this.ctx.createBiquadFilter();
                nFilter.type = 'bandpass';
                nFilter.frequency.setValueAtTime(3200, t);
                nFilter.Q.setValueAtTime(3, t);

                const nGain = this.ctx.createGain();
                nGain.gain.setValueAtTime(0.65, t);
                nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

                noise.connect(nFilter);
                nFilter.connect(nGain);
                nGain.connect(this.sfxGain);
                noise.start(t);
                noise.stop(t + 0.06);

                // Echo slapback 140ms later
                setTimeout(() => {
                    if (!this.ctx) return;
                    const te = this.ctx.currentTime;
                    const echoOsc = this.ctx.createOscillator();
                    const echoGain = this.ctx.createGain();
                    echoOsc.type = 'sine';
                    echoOsc.frequency.setValueAtTime(300, te);
                    echoOsc.frequency.exponentialRampToValueAtTime(80, te + 0.18);
                    echoGain.gain.setValueAtTime(0.25, te);
                    echoGain.gain.exponentialRampToValueAtTime(0.001, te + 0.2);

                    echoOsc.connect(echoGain);
                    echoGain.connect(this.sfxGain);
                    this.connectReverb(echoGain, 0.6);
                    echoOsc.start(te);
                    echoOsc.stop(te + 0.22);
                }, 140);
            }
        }

        // 3. Melee attack
        playMelee(hit = true) {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            if (hit) {
                // Punch/thud sound (noise burst + punch transient)
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.5);
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(300, t);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.65, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.sfxGain);

                noise.start(t);
                noise.stop(t + 0.15);

                // Low thud punch
                const osc = this.ctx.createOscillator();
                const oscGain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(180, t);
                osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);

                oscGain.gain.setValueAtTime(0.5, t);
                oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

                osc.connect(oscGain);
                oscGain.connect(this.sfxGain);
                osc.start(t);
                osc.stop(t + 0.14);
            } else {
                // Whoosh sound for miss
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.5);
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(550, t);
                filter.frequency.exponentialRampToValueAtTime(180, t + 0.18);
                filter.Q.setValueAtTime(2.0, t);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.05, t);
                gain.gain.linearRampToValueAtTime(0.3, t + 0.06);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.sfxGain);

                noise.start(t);
                noise.stop(t + 0.2);
            }
        }

        // 4. Reload sequence
        playReload() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // Mechanical click 1: Cylinder open (t + 0s)
            const click1 = (time) => {
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(2200, time);
                osc.frequency.exponentialRampToValueAtTime(800, time + 0.03);
                g.gain.setValueAtTime(0.3, time);
                g.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
                osc.connect(g);
                g.connect(this.sfxGain);
                osc.start(time);
                osc.stop(time + 0.05);
            };

            // Mechanical click 2: Bullet insert (t + 0.2s)
            const click2 = (time) => {
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(1600, time);
                osc.frequency.setValueAtTime(2800, time + 0.02);
                g.gain.setValueAtTime(0.35, time);
                g.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
                osc.connect(g);
                g.connect(this.sfxGain);
                osc.start(time);
                osc.stop(time + 0.06);
            };

            // Mechanical click 3: Hammer lock / cylinder snap (t + 0.42s)
            const click3 = (time) => {
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(1800, time);
                osc.frequency.exponentialRampToValueAtTime(300, time + 0.06);
                g.gain.setValueAtTime(0.45, time);
                g.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
                osc.connect(g);
                g.connect(this.sfxGain);
                this.connectReverb(g, 0.2);
                osc.start(time);
                osc.stop(time + 0.08);
            };

            click1(t);
            click2(t + 0.2);
            click3(t + 0.42);
        }

        // 5. Pickup item chime
        playPickup() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc1 = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(880, t);
            osc1.frequency.exponentialRampToValueAtTime(1200, t + 0.12);

            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(1760, t);
            osc2.frequency.exponentialRampToValueAtTime(2400, t + 0.12);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.35, t + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.35);

            osc1.start(t);
            osc2.start(t);
            osc1.stop(t + 0.48);
            osc2.stop(t + 0.48);
        }

        // 6. Interact door creak
        playInteract() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(180, t);
            osc.frequency.linearRampToValueAtTime(320, t + 0.25);
            osc.frequency.linearRampToValueAtTime(160, t + 0.6);

            // Modulate with subtle LFO for creakiness
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(15, t);
            lfoGain.gain.setValueAtTime(30, t);
            lfo.connect(osc.frequency);

            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(500, t);
            filter.Q.setValueAtTime(3.0, t);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.3, t + 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.4);

            lfo.start(t);
            osc.start(t);
            lfo.stop(t + 0.68);
            osc.stop(t + 0.68);
        }

        // 7. Police whistle
        playAlert() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const playWhistleBurst = (startTime, duration) => {
                const osc1 = this.ctx.createOscillator();
                const osc2 = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                // Distinct two-tone Victorian Metropolitan Police whistle
                osc1.type = 'sine';
                osc1.frequency.setValueAtTime(2400, startTime);
                osc2.type = 'sine';
                osc2.frequency.setValueAtTime(2650, startTime);

                // Tremolo LFO for piercing trill
                const lfo = this.ctx.createOscillator();
                const lfoGain = this.ctx.createGain();
                lfo.type = 'sine';
                lfo.frequency.setValueAtTime(18, startTime);
                lfoGain.gain.setValueAtTime(0.15, startTime);

                lfo.connect(gain.gain);

                gain.gain.setValueAtTime(0.01, startTime);
                gain.gain.linearRampToValueAtTime(0.4, startTime + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(this.sfxGain);
                this.connectReverb(gain, 0.45);

                lfo.start(startTime);
                osc1.start(startTime);
                osc2.start(startTime);
                lfo.stop(startTime + duration + 0.02);
                osc1.stop(startTime + duration + 0.02);
                osc2.stop(startTime + duration + 0.02);
            };

            // Two distinct shrill blasts
            playWhistleBurst(t, 0.22);
            playWhistleBurst(t + 0.28, 0.38);
        }

        // 8. Horse clop pattern for carriage
        playHorseClop() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const clop = (time, freq, gainVal) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, time);
                osc.frequency.exponentialRampToValueAtTime(50, time + 0.04);

                gain.gain.setValueAtTime(gainVal, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(time);
                osc.stop(time + 0.06);

                // Shoe click
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.2);
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(950, time);
                filter.Q.setValueAtTime(3.5, time);

                const nGain = this.ctx.createGain();
                nGain.gain.setValueAtTime(0.25, time);
                nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

                noise.connect(filter);
                filter.connect(nGain);
                nGain.connect(this.sfxGain);
                noise.start(time);
                noise.stop(time + 0.05);
            };

            // Rhythmic pair: clop-clop
            clop(t, 200, 0.35);
            clop(t + 0.12, 160, 0.3);
        }

        // 9. Steam engine chuff & low rumble
        playSteamEngine() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // Low rumble
            const osc = this.ctx.createOscillator();
            const oscGain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(45, t);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(140, t);

            oscGain.gain.setValueAtTime(0.3, t);
            oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

            osc.connect(filter);
            filter.connect(oscGain);
            oscGain.connect(this.sfxGain);

            osc.start(t);
            osc.stop(t + 0.85);

            // 4 rhythmic steam puffs
            for (let i = 0; i < 4; i++) {
                const pt = t + i * 0.2;
                const puff = this.ctx.createBufferSource();
                puff.buffer = this.getNoiseBuffer(0.3);
                const pFilter = this.ctx.createBiquadFilter();
                pFilter.type = 'lowpass';
                pFilter.frequency.setValueAtTime(650, pt);

                const pGain = this.ctx.createGain();
                pGain.gain.setValueAtTime(0.35, pt);
                pGain.gain.exponentialRampToValueAtTime(0.001, pt + 0.12);

                puff.connect(pFilter);
                pFilter.connect(pGain);
                pGain.connect(this.sfxGain);
                puff.start(pt);
                puff.stop(pt + 0.14);
            }
        }

        // 10. Car engine continuous driving sound
        playCarEngine(speedRatio = 0.5) {
            if (!this.ensureContext()) return;

            // If already active, adjust parameters
            if (this.activeCarEngine) {
                const targetFreq = 45 + Math.min(1, Math.max(0, speedRatio)) * 120;
                this.activeCarEngine.osc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
                this.activeCarEngine.filter.frequency.setTargetAtTime(200 + speedRatio * 600, this.ctx.currentTime, 0.1);
                return;
            }

            // Start continuous engine sound
            const t = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(55, t);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(300, t);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.28, t + 0.2);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(t);

            this.activeCarEngine = {
                osc,
                gain,
                filter,
                setSpeed: (spd) => {
                    if (!this.ctx) return;
                    const f = 45 + Math.min(1, Math.max(0, spd)) * 130;
                    osc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.1);
                    filter.frequency.setTargetAtTime(200 + spd * 700, this.ctx.currentTime, 0.1);
                },
                stop: () => {
                    if (!this.ctx) return;
                    gain.gain.setTargetAtTime(0.001, this.ctx.currentTime, 0.15);
                    setTimeout(() => {
                        try { osc.stop(); osc.disconnect(); } catch (e) {}
                    }, 200);
                    this.activeCarEngine = null;
                }
            };
        }

        stopCarEngine() {
            if (this.activeCarEngine) {
                this.activeCarEngine.stop();
            }
        }

        // 11. Bicycle ride whirring
        playBicycleRide() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(260, t);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.12, t + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(t);
            osc.stop(t + 0.55);

            // Chain tick sequence
            for (let i = 0; i < 6; i++) {
                const tickTime = t + i * 0.08;
                const noise = this.ctx.createBufferSource();
                noise.buffer = this.getNoiseBuffer(0.1);
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'highpass';
                filter.frequency.setValueAtTime(3000, tickTime);

                const nGain = this.ctx.createGain();
                nGain.gain.setValueAtTime(0.08, tickTime);
                nGain.gain.exponentialRampToValueAtTime(0.001, tickTime + 0.03);

                noise.connect(filter);
                filter.connect(nGain);
                nGain.connect(this.sfxGain);
                noise.start(tickTime);
                noise.stop(tickTime + 0.04);
            }
        }

        // 12. Biplane propeller with Doppler
        playBiplanePropeller() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            osc.type = 'sawtooth';
            // Doppler frequency slide
            osc.frequency.setValueAtTime(145, t);
            osc.frequency.linearRampToValueAtTime(160, t + 0.6);
            osc.frequency.exponentialRampToValueAtTime(105, t + 2.2);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(500, t);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.4, t + 0.6);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 2.4);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(t);
            osc.stop(t + 2.5);
        }

        // 13. Ghost howl with vibrato and reverb
        playGhostHowl() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(220, t);
            osc.frequency.linearRampToValueAtTime(160, t + 0.8);
            osc.frequency.linearRampToValueAtTime(280, t + 1.8);
            osc.frequency.exponentialRampToValueAtTime(140, t + 2.8);

            // Vibrato LFO
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(4.5, t);
            lfoGain.gain.setValueAtTime(24, t);
            lfo.connect(osc.frequency);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.45, t + 0.8);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 2.9);

            osc.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.7);

            lfo.start(t);
            osc.start(t);
            lfo.stop(t + 3.0);
            osc.stop(t + 3.0);
        }

        // 14. Werewolf roar
        playWerewolfRoar() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(95, t);
            osc.frequency.linearRampToValueAtTime(140, t + 0.4);
            osc.frequency.exponentialRampToValueAtTime(48, t + 1.4);

            // Throaty AM flutter
            const am = this.ctx.createOscillator();
            const amGain = this.ctx.createGain();
            am.type = 'sine';
            am.frequency.setValueAtTime(32, t);
            amGain.gain.setValueAtTime(0.2, t);
            am.connect(gain.gain);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(600, t);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.65, t + 0.3);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 1.5);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.5);

            am.start(t);
            osc.start(t);
            am.stop(t + 1.55);
            osc.stop(t + 1.55);
        }

        // 15. Vampire hiss
        playVampireHiss() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const noise = this.ctx.createBufferSource();
            noise.buffer = this.getNoiseBuffer(1.0);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(3600, t);
            filter.frequency.exponentialRampToValueAtTime(1800, t + 0.8);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.55, t + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.4);

            noise.start(t);
            noise.stop(t + 0.9);
        }

        // 16. Demon roar (deep distorted oscillator)
        playDemonRoar() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc1 = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const shaper = this.ctx.createWaveShaper();
            shaper.curve = this.getDistortionCurve(60);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(320, t);
            filter.frequency.exponentialRampToValueAtTime(60, t + 1.8);

            const gain = this.ctx.createGain();

            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(42, t);
            osc1.frequency.linearRampToValueAtTime(65, t + 0.4);
            osc1.frequency.exponentialRampToValueAtTime(30, t + 1.7);

            osc2.type = 'square';
            osc2.frequency.setValueAtTime(54, t);
            osc2.frequency.exponentialRampToValueAtTime(28, t + 1.7);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.8, t + 0.25);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);

            osc1.connect(shaper);
            osc2.connect(shaper);
            shaper.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.6);

            osc1.start(t);
            osc2.start(t);
            osc1.stop(t + 1.85);
            osc2.stop(t + 1.85);
        }

        // 17. Banshee scream (200Hz -> 4000Hz sweep)
        playBansheeScream() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(200, t);
            osc.frequency.exponentialRampToValueAtTime(4200, t + 1.4);

            // Shivering tremolo
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(22, t);
            lfoGain.gain.setValueAtTime(0.2, t);
            lfo.connect(gain.gain);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.75, t + 0.4);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 1.7);

            osc.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.75);

            lfo.start(t);
            osc.start(t);
            lfo.stop(t + 1.75);
            osc.stop(t + 1.75);
        }

        // 18. Sanity drain (subtle distortion, reverse echo)
        playSanityDrain() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // Eerie tritone intervals (dissonant)
            const osc1 = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(311, t); // Eb4
            osc1.frequency.linearRampToValueAtTime(320, t + 1.2);

            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(440, t); // A4 (diminished 5th tritone)
            osc2.frequency.linearRampToValueAtTime(430, t + 1.2);

            // Reverse swell envelope
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.exponentialRampToValueAtTime(0.35, t + 1.1);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 1.35);

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.6);

            osc1.start(t);
            osc2.start(t);
            osc1.stop(t + 1.4);
            osc2.stop(t + 1.4);
        }

        // 19. Player death (descending frequency sweep)
        playDeath() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(300, t);
            osc.frequency.exponentialRampToValueAtTime(35, t + 2.2);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(500, t);
            filter.frequency.exponentialRampToValueAtTime(80, t + 2.2);

            gain.gain.setValueAtTime(0.01, t);
            gain.gain.linearRampToValueAtTime(0.65, t + 0.2);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 2.4);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);
            this.connectReverb(gain, 0.65);

            osc.start(t);
            osc.stop(t + 2.5);
        }

        // 20. Victory chord progression (C E G C)
        playVictory() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // Notes: C4 (261.6), E4 (329.6), G4 (392.0), C5 (523.3)
            const notes = [261.63, 329.63, 392.00, 523.25];

            notes.forEach((freq, idx) => {
                const noteTime = t + idx * 0.22;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, noteTime);

                gain.gain.setValueAtTime(0.01, noteTime);
                gain.gain.linearRampToValueAtTime(0.4, noteTime + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 1.4);

                osc.connect(gain);
                gain.connect(this.sfxGain);
                this.connectReverb(gain, 0.45);

                osc.start(noteTime);
                osc.stop(noteTime + 1.5);
            });
        }

        // 21. Mission complete fanfare (C -> E -> G -> high C)
        playMissionComplete() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;
            const notes = [
                { f: 261.63, d: 0.16 },
                { f: 329.63, d: 0.16 },
                { f: 392.00, d: 0.20 },
                { f: 523.25, d: 0.80 }
            ];

            let curr = t;
            notes.forEach((item) => {
                const osc1 = this.ctx.createOscillator();
                const osc2 = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc1.type = 'sine';
                osc1.frequency.setValueAtTime(item.f, curr);
                osc2.type = 'triangle';
                osc2.frequency.setValueAtTime(item.f * 2, curr);

                gain.gain.setValueAtTime(0.01, curr);
                gain.gain.linearRampToValueAtTime(0.4, curr + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, curr + item.d);

                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(this.sfxGain);
                this.connectReverb(gain, 0.4);

                osc1.start(curr);
                osc2.start(curr);
                osc1.stop(curr + item.d + 0.05);
                osc2.stop(curr + item.d + 0.05);

                curr += item.d * 0.85;
            });
        }

        // 22. Cash register ka-ching
        playMoneyPickup() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // Mechanical register click
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.getNoiseBuffer(0.2);
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(2200, t);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.3, t);
            nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

            noise.connect(filter);
            filter.connect(nGain);
            nGain.connect(this.sfxGain);
            noise.start(t);
            noise.stop(t + 0.05);

            // Twin bell chimes (B5 -> E6)
            const chime = (freq, time, dur) => {
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, time);

                g.gain.setValueAtTime(0.01, time);
                g.gain.linearRampToValueAtTime(0.4, time + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, time + dur);

                osc.connect(g);
                g.connect(this.sfxGain);
                this.connectReverb(g, 0.35);

                osc.start(time);
                osc.stop(time + dur + 0.02);
            };

            chime(987.77, t + 0.03, 0.35);
            chime(1318.51, t + 0.12, 0.55);
        }

        // 23. Heartbeat thump (increases with low health)
        playHeartbeat(bpm = 70) {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            const thump = (time, freq, gainVal, dur) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, time);
                osc.frequency.exponentialRampToValueAtTime(35, time + dur);

                gain.gain.setValueAtTime(0.01, time);
                gain.gain.linearRampToValueAtTime(gainVal, time + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(time);
                osc.stop(time + dur + 0.02);
            };

            // Double lub-dub thump
            thump(t, 60, 0.45, 0.08);
            thump(t + 0.13, 50, 0.35, 0.10);
        }

        // 28. Explosion (low boom + crackle)
        playExplosion() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // Sub-bass sine drop
            const osc = this.ctx.createOscillator();
            const oscGain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(130, t);
            osc.frequency.exponentialRampToValueAtTime(28, t + 1.2);

            oscGain.gain.setValueAtTime(0.9, t);
            oscGain.gain.exponentialRampToValueAtTime(0.001, t + 1.3);

            osc.connect(oscGain);
            oscGain.connect(this.sfxGain);
            this.connectReverb(oscGain, 0.6);

            osc.start(t);
            osc.stop(t + 1.35);

            // Distorted noise blast
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.getNoiseBuffer(2.0);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(800, t);
            filter.frequency.exponentialRampToValueAtTime(100, t + 1.6);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.8, t);
            nGain.gain.exponentialRampToValueAtTime(0.001, t + 1.6);

            noise.connect(filter);
            filter.connect(nGain);
            nGain.connect(this.sfxGain);

            noise.start(t);
            noise.stop(t + 1.7);
        }

        // 29. Thunder (rumble + crack)
        playThunder() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // Initial crack
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.getNoiseBuffer(4.0);

            const crackFilter = this.ctx.createBiquadFilter();
            crackFilter.type = 'highpass';
            crackFilter.frequency.setValueAtTime(1200, t);

            const crackGain = this.ctx.createGain();
            crackGain.gain.setValueAtTime(0.55, t);
            crackGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

            noise.connect(crackFilter);
            crackFilter.connect(crackGain);
            crackGain.connect(this.sfxGain);

            // Rolling thunder rumble
            const rumbleNoise = this.ctx.createBufferSource();
            rumbleNoise.buffer = this.getNoiseBuffer(4.0);

            const rumbleFilter = this.ctx.createBiquadFilter();
            rumbleFilter.type = 'lowpass';
            rumbleFilter.frequency.setValueAtTime(80, t);

            const rumbleGain = this.ctx.createGain();
            rumbleGain.gain.setValueAtTime(0.01, t);
            rumbleGain.gain.linearRampToValueAtTime(0.65, t + 0.3);
            rumbleGain.gain.linearRampToValueAtTime(0.4, t + 1.2);
            rumbleGain.gain.linearRampToValueAtTime(0.5, t + 2.0);
            rumbleGain.gain.exponentialRampToValueAtTime(0.001, t + 3.8);

            rumbleNoise.connect(rumbleFilter);
            rumbleFilter.connect(rumbleGain);
            rumbleGain.connect(this.sfxGain);
            this.connectReverb(rumbleGain, 0.6);

            noise.start(t);
            noise.stop(t + 0.2);
            rumbleNoise.start(t);
            rumbleNoise.stop(t + 4.0);
        }

        // 30. Church bell (220Hz + long decay)
        playChurchBell() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // Base 220Hz with bell partials
            const partials = [
                { f: 220.0, g: 0.5 },
                { f: 440.0, g: 0.25 },
                { f: 587.33, g: 0.2 }, // Minor third overtone
                { f: 880.0, g: 0.12 }
            ];

            partials.forEach(p => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(p.f, t);

                gain.gain.setValueAtTime(0.01, t);
                gain.gain.linearRampToValueAtTime(p.g, t + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 3.8);

                osc.connect(gain);
                gain.connect(this.sfxGain);
                this.connectReverb(gain, 0.5);

                osc.start(t);
                osc.stop(t + 4.0);
            });
        }

        // 31. Ambulance bell (rapid bell ringing)
        playAmbulanceBell() {
            if (!this.ensureContext()) return;
            const t = this.ctx.currentTime;

            // 4 rapid sharp rings
            for (let i = 0; i < 4; i++) {
                const ringTime = t + i * 0.13;
                const osc1 = this.ctx.createOscillator();
                const osc2 = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc1.type = 'sine';
                osc1.frequency.setValueAtTime(1250, ringTime);
                osc2.type = 'sine';
                osc2.frequency.setValueAtTime(1950, ringTime);

                gain.gain.setValueAtTime(0.01, ringTime);
                gain.gain.linearRampToValueAtTime(0.35, ringTime + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, ringTime + 0.22);

                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(this.sfxGain);
                this.connectReverb(gain, 0.3);

                osc1.start(ringTime);
                osc2.start(ringTime);
                osc1.stop(ringTime + 0.24);
                osc2.stop(ringTime + 0.24);
            }
        }

        /* ── AMBIENT SYSTEM ────────────────────────────────────────── */

        // 24. City ambient: distant traffic, horse hooves, murmur
        createAmbientCitySources(ambientSubGain) {
            const t = this.ctx.currentTime;

            // 1. Urban low rumble
            const osc = this.ctx.createOscillator();
            const oscGain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(48, t);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(120, t);

            oscGain.gain.setValueAtTime(0.12, t);
            osc.connect(filter);
            filter.connect(oscGain);
            oscGain.connect(ambientSubGain);
            osc.start();

            // 2. Distant murmur noise
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.getNoiseBuffer(3.0);
            noise.loop = true;

            const nFilter = this.ctx.createBiquadFilter();
            nFilter.type = 'bandpass';
            nFilter.frequency.setValueAtTime(380, t);
            nFilter.Q.setValueAtTime(1.2, t);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.15, t);

            noise.connect(nFilter);
            nFilter.connect(nGain);
            nGain.connect(ambientSubGain);
            noise.start();

            return [osc, noise];
        }

        // 25. Jungle / Cursed Forest ambient: night insects, wind
        createAmbientJungleSources(ambientSubGain) {
            const t = this.ctx.currentTime;

            // 1. Wind (filtered undulating noise)
            const wind = this.ctx.createBufferSource();
            wind.buffer = this.getNoiseBuffer(3.0);
            wind.loop = true;

            const wFilter = this.ctx.createBiquadFilter();
            wFilter.type = 'bandpass';
            wFilter.frequency.setValueAtTime(420, t);
            wFilter.Q.setValueAtTime(2.0, t);

            // Modulate filter for howling wind
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(0.15, t);
            lfoGain.gain.setValueAtTime(180, t);
            lfo.connect(wFilter.frequency);

            const wGain = this.ctx.createGain();
            wGain.gain.setValueAtTime(0.2, t);

            wind.connect(wFilter);
            wFilter.connect(wGain);
            wGain.connect(ambientSubGain);

            lfo.start();
            wind.start();

            // 2. Insects / crickets high frequency oscillation
            const crickets = this.ctx.createOscillator();
            const cGain = this.ctx.createGain();
            crickets.type = 'sine';
            crickets.frequency.setValueAtTime(5400, t);

            const cLfo = this.ctx.createOscillator();
            const cLfoGain = this.ctx.createGain();
            cLfo.type = 'square';
            cLfo.frequency.setValueAtTime(14, t);
            cLfoGain.gain.setValueAtTime(0.04, t);

            cLfo.connect(cGain.gain);
            cGain.gain.setValueAtTime(0.04, t);

            crickets.connect(cGain);
            cGain.connect(ambientSubGain);

            cLfo.start();
            crickets.start();

            return [wind, lfo, crickets, cLfo];
        }

        // 26. Mansion ambient: deep rumble, creepy dissonance
        createAmbientMansionSources(ambientSubGain) {
            const t = this.ctx.currentTime;

            // Sub-bass drone (haunted mansion)
            const osc = this.ctx.createOscillator();
            const oscGain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(38, t);

            oscGain.gain.setValueAtTime(0.25, t);
            osc.connect(oscGain);
            oscGain.connect(ambientSubGain);
            osc.start();

            // Eerie hollow air resonance
            const air = this.ctx.createBufferSource();
            air.buffer = this.getNoiseBuffer(3.0);
            air.loop = true;

            const aFilter = this.ctx.createBiquadFilter();
            aFilter.type = 'bandpass';
            aFilter.frequency.setValueAtTime(220, t);
            aFilter.Q.setValueAtTime(5.0, t);

            const aGain = this.ctx.createGain();
            aGain.gain.setValueAtTime(0.18, t);

            air.connect(aFilter);
            aFilter.connect(aGain);
            aGain.connect(ambientSubGain);
            air.start();

            return [osc, air];
        }

        // 27. Night ambient: wind howl, church bell distance
        createAmbientNightSources(ambientSubGain) {
            const t = this.ctx.currentTime;

            const wind = this.ctx.createBufferSource();
            wind.buffer = this.getNoiseBuffer(3.0);
            wind.loop = true;

            const wFilter = this.ctx.createBiquadFilter();
            wFilter.type = 'bandpass';
            wFilter.frequency.setValueAtTime(320, t);
            wFilter.Q.setValueAtTime(2.5, t);

            const wGain = this.ctx.createGain();
            wGain.gain.setValueAtTime(0.22, t);

            wind.connect(wFilter);
            wFilter.connect(wGain);
            wGain.connect(ambientSubGain);
            wind.start();

            return [wind];
        }

        // Beach ambient: rolling waves
        createAmbientBeachSources(ambientSubGain) {
            const t = this.ctx.currentTime;

            const wave = this.ctx.createBufferSource();
            wave.buffer = this.getNoiseBuffer(3.0);
            wave.loop = true;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(400, t);

            // Modulate filter and gain to simulate ocean waves
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(0.12, t); // ~8 second wave period
            lfoGain.gain.setValueAtTime(300, t);
            lfo.connect(filter.frequency);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.2, t);

            wave.connect(filter);
            filter.connect(gain);
            gain.connect(ambientSubGain);

            lfo.start();
            wave.start();

            return [wave, lfo];
        }

        playAmbientCity() { this.setAmbient('city'); }
        playAmbientJungle() { this.setAmbient('jungle'); }
        playAmbientMansion() { this.setAmbient('mansion'); }
        playAmbientNight() { this.setAmbient('night'); }

        setAmbient(zone = 'city') {
            if (!this.ensureContext()) return;
            if (this.currentAmbient === zone) return;

            const t = this.ctx.currentTime;
            this.targetAmbient = zone;

            // Create new sub-gain for the incoming ambient
            const newSubGain = this.ctx.createGain();
            newSubGain.gain.setValueAtTime(0.0001, t);
            newSubGain.gain.exponentialRampToValueAtTime(1.0, t + 2.0); // 2 second smooth crossfade
            newSubGain.connect(this.ambientGain);

            let newSources = [];
            switch (zone) {
                case 'city':
                    newSources = this.createAmbientCitySources(newSubGain);
                    break;
                case 'jungle':
                    newSources = this.createAmbientJungleSources(newSubGain);
                    break;
                case 'mansion':
                    newSources = this.createAmbientMansionSources(newSubGain);
                    break;
                case 'beach':
                    newSources = this.createAmbientBeachSources(newSubGain);
                    break;
                case 'night':
                default:
                    newSources = this.createAmbientNightSources(newSubGain);
                    break;
            }

            // Crossfade out old active ambient
            if (this.activeAmbientSources.length > 0) {
                const oldGain = this.activeAmbientGain;
                const oldSources = this.activeAmbientSources;
                if (oldGain) {
                    oldGain.gain.setValueAtTime(oldGain.gain.value, t);
                    oldGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
                }
                setTimeout(() => {
                    oldSources.forEach(s => {
                        try { s.stop(); s.disconnect(); } catch (e) {}
                    });
                    if (oldGain) {
                        try { oldGain.disconnect(); } catch (e) {}
                    }
                }, 2100);
            }

            this.activeAmbientGain = newSubGain;
            this.activeAmbientSources = newSources;
            this.currentAmbient = zone;
        }

        /* ── MUSIC SYSTEM (PROCEDURAL VICTORIAN HORROR) ───────────── */

        // Helper: Play a single piano-like synthetic bell/note
        playPianoTone(freq, time, dur = 1.0, gainVal = 0.3) {
            if (!this.ctx) return;
            const osc1 = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(freq, time);

            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(freq * 2, time);

            gain.gain.setValueAtTime(0.01, time);
            gain.gain.linearRampToValueAtTime(gainVal, time + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(this.musicGain);
            this.connectReverb(gain, 0.45);

            osc1.start(time);
            osc2.start(time);
            osc1.stop(time + dur + 0.05);
            osc2.stop(time + dur + 0.05);

            this.musicActiveOscs.push(osc1, osc2);
        }

        // Theme Music: Eerie minor piano arpeggio (A3-C4-E4-A4, slow 60 BPM)
        playThemeMusic() {
            if (!this.ensureContext()) return;
            this.stopMusic();
            this.currentMusic = 'theme';

            // A minor arpeggio sequence
            const sequence = [
                { f: 220.00, d: 1.0 }, // A3
                { f: 261.63, d: 1.0 }, // C4
                { f: 329.63, d: 1.0 }, // E4
                { f: 440.00, d: 1.0 }, // A4
                { f: 415.30, d: 1.0 }, // G#4 (eerie harmonic minor)
                { f: 329.63, d: 1.0 }, // E4
                { f: 261.63, d: 1.0 }, // C4
                { f: 246.94, d: 1.0 }  // B3
            ];

            this.musicStep = 0;
            const loopDuration = sequence.length * 1000; // 8 seconds per loop at 60bpm

            const scheduleMelody = () => {
                if (this.currentMusic !== 'theme' || !this.ctx) return;
                const baseTime = this.ctx.currentTime;

                sequence.forEach((note, i) => {
                    this.playPianoTone(note.f, baseTime + i * 1.0, 1.4, 0.28);
                });

                this.musicLoopTimer = setTimeout(scheduleMelody, loopDuration);
            };

            scheduleMelody();
        }

        // Action Music: Fast tempo (130 BPM), dissonant chords for combat
        playActionMusic() {
            if (!this.ensureContext()) return;
            this.stopMusic();
            this.currentMusic = 'action';

            const beatSec = 60 / 130; // ~0.46s
            // Driving staccato bassline + dissonant horror stabs
            const bassNotes = [73.42, 73.42, 87.31, 98.00, 103.83, 98.00, 87.31, 73.42]; // D2 diminished run
            const chordNotes = [293.66, 349.23, 415.30]; // D minor / diminished tritone

            this.musicStep = 0;
            const loopDuration = bassNotes.length * beatSec * 1000;

            const scheduleAction = () => {
                if (this.currentMusic !== 'action' || !this.ctx) return;
                const baseTime = this.ctx.currentTime;

                bassNotes.forEach((f, i) => {
                    const t = baseTime + i * beatSec;
                    // Staccato bass hit
                    const osc = this.ctx.createOscillator();
                    const g = this.ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(f, t);

                    g.gain.setValueAtTime(0.35, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + beatSec * 0.8);

                    osc.connect(g);
                    g.connect(this.musicGain);
                    osc.start(t);
                    osc.stop(t + beatSec * 0.85);
                    this.musicActiveOscs.push(osc);

                    // Add dissonant chord stabs on beat 1 and 5
                    if (i === 0 || i === 4) {
                        chordNotes.forEach(cf => {
                            this.playPianoTone(cf, t, beatSec * 1.5, 0.25);
                        });
                    }
                });

                this.musicLoopTimer = setTimeout(scheduleAction, loopDuration);
            };

            scheduleAction();
        }

        // Horror Music: Very slow deep bass + random high tones for mansion
        playHorrorMusic() {
            if (!this.ensureContext()) return;
            this.stopMusic();
            this.currentMusic = 'horror';

            const scheduleHorror = () => {
                if (this.currentMusic !== 'horror' || !this.ctx) return;
                const t = this.ctx.currentTime;

                // 1. Deep bass drone (C2 65.4Hz or Eb2 77.8Hz)
                const bassOsc = this.ctx.createOscillator();
                const bassGain = this.ctx.createGain();
                bassOsc.type = 'sine';
                bassOsc.frequency.setValueAtTime(Math.random() > 0.5 ? 65.41 : 77.78, t);

                bassGain.gain.setValueAtTime(0.01, t);
                bassGain.gain.linearRampToValueAtTime(0.35, t + 1.5);
                bassGain.gain.exponentialRampToValueAtTime(0.001, t + 4.8);

                bassOsc.connect(bassGain);
                bassGain.connect(this.musicGain);
                this.connectReverb(bassGain, 0.6);

                bassOsc.start(t);
                bassOsc.stop(t + 5.0);
                this.musicActiveOscs.push(bassOsc);

                // 2. High ethereal creepy chime (random tritone interval)
                const highPitches = [739.99, 830.61, 987.77, 1046.50, 1174.66]; // F#5, G#5, B5, C6, D6
                const pickPitch = highPitches[Math.floor(Math.random() * highPitches.length)];
                this.playPianoTone(pickPitch, t + 1.2 + Math.random() * 1.5, 2.2, 0.22);

                this.musicLoopTimer = setTimeout(scheduleHorror, 4500 + Math.random() * 2000);
            };

            scheduleHorror();
        }

        stopMusic() {
            if (this.musicLoopTimer) {
                clearTimeout(this.musicLoopTimer);
                this.musicLoopTimer = null;
            }
            if (this.musicGain && this.ctx) {
                this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, this.ctx.currentTime);
                this.musicGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 1.2);
                setTimeout(() => {
                    this.musicActiveOscs.forEach(o => {
                        try { o.stop(); o.disconnect(); } catch (e) {}
                    });
                    this.musicActiveOscs = [];
                    if (this.musicGain && this.ctx) {
                        this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
                    }
                }, 1300);
            }
            this.currentMusic = null;
        }

        /* ── POSITION-BASED AUDIO ──────────────────────────────────── */

        playPositional(soundName, listenerPos, sourcePos, maxDistance = 65) {
            if (!this.ensureContext() || !sourcePos) return;

            // Default listenerPos to Game.player.mesh.position or Game.camera.position if not provided
            let lPos = listenerPos;
            if (!lPos && window.Game) {
                if (window.Game.player && window.Game.player.mesh) {
                    lPos = window.Game.player.mesh.position;
                } else if (window.Game.camera) {
                    lPos = window.Game.camera.position;
                }
            }
            if (!lPos) lPos = { x: 0, y: 0, z: 0 };

            const dx = sourcePos.x - lPos.x;
            const dy = (sourcePos.y || 0) - (lPos.y || 0);
            const dz = sourcePos.z - lPos.z;
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

            if (distance > maxDistance) return; // Out of auditory range

            // Attenuate volume smoothly based on distance
            const distanceRatio = Math.max(0, 1 - (distance / maxDistance));
            const calculatedVolume = distanceRatio * distanceRatio; // Inverse square feel

            // Calculate simple stereo pan based on relative X
            const panVal = Math.max(-1, Math.min(1, dx / (maxDistance * 0.4)));

            // Temporarily attenuate sfxGain for this sound or route through spatial panner
            const origSfx = this.sfxVolume;
            this.sfxGain.gain.setValueAtTime(origSfx * calculatedVolume, this.ctx.currentTime);

            // Execute sound
            if (typeof this[soundName] === 'function') {
                this[soundName]();
            }

            // Restore sfx gain
            setTimeout(() => {
                if (this.sfxGain && this.ctx) {
                    this.sfxGain.gain.setTargetAtTime(origSfx, this.ctx.currentTime, 0.05);
                }
            }, 80);
        }
    }

    // Attach to global window
    window.AudioManager = AudioManager;

    // Attach to window.Game if already created
    if (window.Game) {
        window.Game.audioManager = new AudioManager();
    }
})();
