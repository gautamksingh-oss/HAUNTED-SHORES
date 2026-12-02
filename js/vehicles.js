/* ===================================================================
   HAUNTED SHORES — Victorian London 1901 Open World Horror Game
   File: js/vehicles.js
   Module: VehicleManager & Vehicle Systems
   =================================================================== */

(function () {
    'use strict';

    // Global configuration defaults if not yet initialized
    const CONFIG = window.CONFIG || {
        MAP_SIZE: 2000,
        CITY_CENTER: { x: 0, z: 600 },
        JUNGLE_CENTER: { x: 0, z: -200 },
        MANSION_POS: { x: 0, z: -400 },
        BEACH_NORTH_Z: -800,
        AIRPORT_POS: { x: -700, z: -600 },
        RAILWAY_STATION_POS: { x: 300, z: 265 }
    };

    // Shared Materials Palette for Victorian 1901 Vehicles
    const VehicleMaterials = {
        woodDark: new THREE.MeshStandardMaterial({ color: 0x3a2314, roughness: 0.85, metalness: 0.1 }),
        woodPolished: new THREE.MeshStandardMaterial({ color: 0x4d2a15, roughness: 0.45, metalness: 0.15 }),
        woodMahogany: new THREE.MeshStandardMaterial({ color: 0x612513, roughness: 0.5, metalness: 0.1 }),
        woodTeak: new THREE.MeshStandardMaterial({ color: 0x54361b, roughness: 0.65, metalness: 0.1 }),
        metalBlack: new THREE.MeshStandardMaterial({ color: 0x1f1f21, roughness: 0.55, metalness: 0.75 }),
        metalDarkIron: new THREE.MeshStandardMaterial({ color: 0x2b2b2e, roughness: 0.65, metalness: 0.85 }),
        brass: new THREE.MeshStandardMaterial({ color: 0xc9a84c, roughness: 0.35, metalness: 0.9 }),
        copper: new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.4, metalness: 0.85 }),
        rubberBlack: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9, metalness: 0.05 }),
        leatherBlack: new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.6, metalness: 0.1 }),
        glassLamp: new THREE.MeshBasicMaterial({ color: 0xffe899 }),
        glassWindow: new THREE.MeshStandardMaterial({ color: 0xa8c4c8, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.65 }),
        tramCream: new THREE.MeshStandardMaterial({ color: 0xf2ebd4, roughness: 0.6, metalness: 0.1 }),
        tramGreen: new THREE.MeshStandardMaterial({ color: 0x1f4422, roughness: 0.6, metalness: 0.2 }),
        vermilionRed: new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.5, metalness: 0.2 }),
        canvasLinen: new THREE.MeshStandardMaterial({ color: 0xd8caa8, roughness: 0.9, metalness: 0.05 }),
        horseChestnut: new THREE.MeshStandardMaterial({ color: 0x4a2412, roughness: 0.8, metalness: 0.05 }),
        horseBlack: new THREE.MeshStandardMaterial({ color: 0x1a1817, roughness: 0.8, metalness: 0.05 }),
        harnessLeather: new THREE.MeshStandardMaterial({ color: 0x120d09, roughness: 0.7, metalness: 0.2 }),
        coal: new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.95, metalness: 0.1 }),
        charred: new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.95, metalness: 0.05 })
    };

    const HorseModelCache = {
        gltf: null,
        pending: [],
        loading: false
    };

    function applyHorseModel(horse, gltf) {
        if (!horse || !gltf || !gltf.scene) return;

        const model = THREE.SkeletonUtils && THREE.SkeletonUtils.clone
            ? THREE.SkeletonUtils.clone(gltf.scene)
            : gltf.scene.clone(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        if (!Number.isFinite(size.y) || size.y <= 0) {
            console.error('Horse model has invalid dimensions; keeping procedural horse.');
            return;
        }

        const scale = 2.2 / size.y;
        const center = bounds.getCenter(new THREE.Vector3());
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        model.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        horse.children.slice().forEach(child => horse.remove(child));
        horse.add(model);
        horse.userData.legs = [];
        if (gltf.animations && gltf.animations.length) {
            const mixer = new THREE.AnimationMixer(model);
            mixer.clipAction(gltf.animations[0]).play();
            horse.userData.mixer = mixer;
        }
    }

    function requestHorseModel(horse) {
        if (HorseModelCache.gltf) {
            applyHorseModel(horse, HorseModelCache.gltf);
            return;
        }
        if (typeof THREE.GLTFLoader !== 'function') {
            console.error('GLTFLoader unavailable; keeping procedural horse.');
            return;
        }

        HorseModelCache.pending.push(horse);
        if (HorseModelCache.loading) return;

        HorseModelCache.loading = true;
        new THREE.GLTFLoader().load(
            'assets/models/vehicles/Horse.glb',
            gltf => {
                HorseModelCache.gltf = gltf;
                HorseModelCache.loading = false;
                HorseModelCache.pending.splice(0).forEach(pendingHorse => {
                    applyHorseModel(pendingHorse, gltf);
                });
            },
            undefined,
            error => {
                HorseModelCache.loading = false;
                HorseModelCache.pending.length = 0;
                console.warn('Free horse model could not be loaded; using procedural horses.', error);
            }
        );
    }

    // Helper: Create Cylinder Wheel with Spokes
    function createWheel(radius, width, rimMaterial, rubberMaterial) {
        const wheelGroup = new THREE.Group();
        const tyreGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
        tyreGeo.rotateZ(Math.PI / 2);
        const tyre = new THREE.Mesh(tyreGeo, rubberMaterial || VehicleMaterials.rubberBlack);
        tyre.castShadow = true;
        tyre.receiveShadow = true;
        wheelGroup.add(tyre);

        // Center hubcap
        const hubGeo = new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, width * 1.15, 12);
        hubGeo.rotateZ(Math.PI / 2);
        const hub = new THREE.Mesh(hubGeo, rimMaterial || VehicleMaterials.brass);
        wheelGroup.add(hub);

        // Spokes
        const spokeCount = 8;
        const spokeGeo = new THREE.CylinderGeometry(0.02, 0.02, radius * 1.8, 6);
        for (let i = 0; i < spokeCount; i++) {
            const spoke = new THREE.Mesh(spokeGeo, rimMaterial || VehicleMaterials.woodDark);
            spoke.rotation.x = (i * Math.PI) / spokeCount;
            wheelGroup.add(spoke);
        }

        wheelGroup.userData.radius = radius;
        return wheelGroup;
    }

    // Helper: Create Victorian Lantern (Brass + Glowing Lens)
    function createLantern(scale) {
        scale = scale || 1.0;
        const group = new THREE.Group();
        const housingGeo = new THREE.BoxGeometry(0.35 * scale, 0.45 * scale, 0.35 * scale);
        const housing = new THREE.Mesh(housingGeo, VehicleMaterials.brass);
        group.add(housing);

        const lensGeo = new THREE.CylinderGeometry(0.12 * scale, 0.12 * scale, 0.05 * scale, 12);
        lensGeo.rotateX(Math.PI / 2);
        lensGeo.translate(0, 0, 0.18 * scale);
        const lens = new THREE.Mesh(lensGeo, VehicleMaterials.glassLamp);
        group.add(lens);

        const chimneyGeo = new THREE.ConeGeometry(0.12 * scale, 0.2 * scale, 8);
        chimneyGeo.translate(0, 0.32 * scale, 0);
        const chimney = new THREE.Mesh(chimneyGeo, VehicleMaterials.brass);
        group.add(chimney);

        return group;
    }

    // Helper: Create Animated Victorian Horse Model
    function createHorseModel(colorMat) {
        const horse = new THREE.Group();
        const mat = colorMat || VehicleMaterials.horseChestnut;

        // Torso
        const bodyGeo = new THREE.BoxGeometry(0.9, 0.9, 1.8);
        const body = new THREE.Mesh(bodyGeo, mat);
        body.position.set(0, 1.25, 0);
        body.castShadow = true;
        horse.add(body);

        // Neck and Head
        const neckGeo = new THREE.BoxGeometry(0.45, 0.9, 0.6);
        neckGeo.rotateX(-Math.PI / 5);
        const neck = new THREE.Mesh(neckGeo, mat);
        neck.position.set(0, 1.8, 0.9);
        horse.add(neck);

        const headGeo = new THREE.BoxGeometry(0.4, 0.5, 0.7);
        const head = new THREE.Mesh(headGeo, mat);
        head.position.set(0, 2.05, 1.3);
        horse.add(head);

        // Muzzle
        const muzzleGeo = new THREE.BoxGeometry(0.32, 0.35, 0.4);
        const muzzle = new THREE.Mesh(muzzleGeo, VehicleMaterials.harnessLeather);
        muzzle.position.set(0, 1.9, 1.65);
        horse.add(muzzle);

        // Ears
        const earGeo = new THREE.ConeGeometry(0.08, 0.2, 4);
        const leftEar = new THREE.Mesh(earGeo, mat);
        leftEar.position.set(0.14, 2.38, 1.15);
        const rightEar = leftEar.clone();
        rightEar.position.x = -0.14;
        horse.add(leftEar);
        horse.add(rightEar);

        // Legs (pivoting for stride animation)
        const legGeo = new THREE.BoxGeometry(0.22, 1.0, 0.22);
        legGeo.translate(0, -0.5, 0);

        const frontLeft = new THREE.Mesh(legGeo, mat);
        frontLeft.position.set(0.32, 1.0, 0.65);
        frontLeft.castShadow = true;

        const frontRight = new THREE.Mesh(legGeo, mat);
        frontRight.position.set(-0.32, 1.0, 0.65);
        frontRight.castShadow = true;

        const backLeft = new THREE.Mesh(legGeo, mat);
        backLeft.position.set(0.32, 1.0, -0.65);
        backLeft.castShadow = true;

        const backRight = new THREE.Mesh(legGeo, mat);
        backRight.position.set(-0.32, 1.0, -0.65);
        backRight.castShadow = true;

        horse.add(frontLeft);
        horse.add(frontRight);
        horse.add(backLeft);
        horse.add(backRight);

        // Tail
        const tailGeo = new THREE.CylinderGeometry(0.06, 0.12, 0.9, 6);
        tailGeo.rotateX(Math.PI / 6);
        tailGeo.translate(0, -0.35, -0.2);
        const tail = new THREE.Mesh(tailGeo, VehicleMaterials.metalBlack);
        tail.position.set(0, 1.5, -0.9);
        horse.add(tail);

        horse.userData = {
            legs: [frontLeft, backRight, frontRight, backLeft],
            walkPhase: Math.random() * Math.PI * 2
        };

        requestHorseModel(horse);
        return horse;
    }

    /* ===================================================================
       VEHICLE 3D MESH GENERATORS
       =================================================================== */

    // 1. CAR: 1901 Automobile / Horseless Carriage
    function createAutomobileMesh() {
        const root = new THREE.Group();
        const wheels = [];

        // Main Chassis & Body
        const bodyGeo = new THREE.BoxGeometry(1.6, 0.8, 2.8);
        const body = new THREE.Mesh(bodyGeo, VehicleMaterials.woodMahogany);
        body.position.set(0, 0.9, 0);
        body.castShadow = true;
        root.add(body);

        // Engine Bonnet / Hood
        const hoodGeo = new THREE.BoxGeometry(1.2, 0.65, 1.2);
        const hood = new THREE.Mesh(hoodGeo, VehicleMaterials.metalBlack);
        hood.position.set(0, 1.0, 1.1);
        hood.castShadow = true;
        root.add(hood);

        // Radiator Grille (Brass front)
        const radGeo = new THREE.BoxGeometry(1.0, 0.6, 0.15);
        const rad = new THREE.Mesh(radGeo, VehicleMaterials.brass);
        rad.position.set(0, 1.0, 1.75);
        root.add(rad);

        // Twin Front Lanterns
        const leftLamp = createLantern(0.9);
        leftLamp.position.set(0.65, 1.15, 1.6);
        const rightLamp = createLantern(0.9);
        rightLamp.position.set(-0.65, 1.15, 1.6);
        root.add(leftLamp);
        root.add(rightLamp);

        // Seats (Tufted Leather Bench)
        const seatBaseGeo = new THREE.BoxGeometry(1.3, 0.35, 0.8);
        const seatBase = new THREE.Mesh(seatBaseGeo, VehicleMaterials.leatherBlack);
        seatBase.position.set(0, 1.25, -0.2);
        root.add(seatBase);

        const seatBackGeo = new THREE.BoxGeometry(1.3, 0.65, 0.2);
        const seatBack = new THREE.Mesh(seatBackGeo, VehicleMaterials.leatherBlack);
        seatBack.position.set(0, 1.65, -0.55);
        root.add(seatBack);

        // Steering Column & Wheel
        const colGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.85);
        colGeo.rotateX(-Math.PI / 4);
        const column = new THREE.Mesh(colGeo, VehicleMaterials.brass);
        column.position.set(0.35, 1.45, 0.3);
        root.add(column);

        const wheelRimGeo = new THREE.TorusGeometry(0.2, 0.03, 8, 16);
        wheelRimGeo.rotateX(-Math.PI / 4);
        const steerWheel = new THREE.Mesh(wheelRimGeo, VehicleMaterials.woodDark);
        steerWheel.position.set(0.35, 1.75, 0.05);
        root.add(steerWheel);

        // Bulb Horn
        const hornGeo = new THREE.ConeGeometry(0.12, 0.35, 8);
        hornGeo.rotateX(Math.PI / 2);
        const horn = new THREE.Mesh(hornGeo, VehicleMaterials.brass);
        horn.position.set(0.85, 1.3, 0.2);
        root.add(horn);

        // Fenders / Mudguards
        const fenderMat = VehicleMaterials.metalBlack;
        const fenderGeo = new THREE.BoxGeometry(0.35, 0.08, 3.2);
        const leftFender = new THREE.Mesh(fenderGeo, fenderMat);
        leftFender.position.set(0.95, 0.7, 0);
        const rightFender = new THREE.Mesh(fenderGeo, fenderMat);
        rightFender.position.set(-0.95, 0.7, 0);
        root.add(leftFender);
        root.add(rightFender);

        // 4 Wheels
        const wRadius = 0.45;
        const wWidth = 0.18;
        const wPositions = [
            { x: 0.95, y: wRadius, z: 1.0, isFront: true },
            { x: -0.95, y: wRadius, z: 1.0, isFront: true },
            { x: 0.95, y: wRadius, z: -0.9, isFront: false },
            { x: -0.95, y: wRadius, z: -0.9, isFront: false }
        ];

        wPositions.forEach((pos) => {
            const w = createWheel(wRadius, wWidth, VehicleMaterials.brass, VehicleMaterials.rubberBlack);
            w.position.set(pos.x, pos.y, pos.z);
            root.add(w);
            wheels.push({ mesh: w, isFront: pos.isFront, radius: wRadius });
        });

        root.userData.wheels = wheels;
        return root;
    }

    // 2. BIKE: Victorian Safety Bicycle
    function createBicycleMesh() {
        const root = new THREE.Group();
        const wheels = [];

        // Frame Tubes (Diamond frame)
        const frameMat = VehicleMaterials.metalDarkIron;
        const tubeGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8);

        // Bottom horizontal / top tube
        const topTube = new THREE.Mesh(tubeGeo, frameMat);
        topTube.rotation.z = Math.PI / 2;
        topTube.position.set(0, 0.95, 0);
        root.add(topTube);

        // Down tube
        const downTube = new THREE.Mesh(tubeGeo, frameMat);
        downTube.rotation.x = Math.PI / 4;
        downTube.position.set(0, 0.65, 0.25);
        root.add(downTube);

        // Seat tube
        const seatTube = new THREE.Mesh(tubeGeo, frameMat);
        seatTube.position.set(0, 0.75, -0.35);
        root.add(seatTube);

        // Handlebars & Fork
        const forkGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8);
        forkGeo.rotateX(-Math.PI / 12);
        const fork = new THREE.Mesh(forkGeo, frameMat);
        fork.position.set(0, 0.75, 0.6);
        root.add(fork);

        const barGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8);
        barGeo.rotateZ(Math.PI / 2);
        const bar = new THREE.Mesh(barGeo, VehicleMaterials.brass);
        bar.position.set(0, 1.15, 0.55);
        root.add(bar);

        // Leather Saddle
        const saddleGeo = new THREE.BoxGeometry(0.25, 0.08, 0.35);
        const saddle = new THREE.Mesh(saddleGeo, VehicleMaterials.leatherBlack);
        saddle.position.set(0, 1.05, -0.35);
        root.add(saddle);

        // Small Brass Oil Lamp
        const lamp = createLantern(0.5);
        lamp.position.set(0, 1.25, 0.65);
        root.add(lamp);

        // Wheels (Front & Rear)
        const wRadius = 0.5;
        const wWidth = 0.06;

        const frontWheel = createWheel(wRadius, wWidth, VehicleMaterials.metalDarkIron, VehicleMaterials.rubberBlack);
        frontWheel.position.set(0, wRadius, 0.8);
        root.add(frontWheel);
        wheels.push({ mesh: frontWheel, isFront: true, radius: wRadius });

        const rearWheel = createWheel(wRadius, wWidth, VehicleMaterials.metalDarkIron, VehicleMaterials.rubberBlack);
        rearWheel.position.set(0, wRadius, -0.8);
        root.add(rearWheel);
        wheels.push({ mesh: rearWheel, isFront: false, radius: wRadius });

        root.userData.wheels = wheels;
        return root;
    }

    // 3. BUS: London Horse-Drawn Double-Decker Omnibus
    function createOmnibusMesh() {
        const root = new THREE.Group();
        const wheels = [];

        // Lower Saloon (Dark brown / mahogany body with gold trim)
        const lowerGeo = new THREE.BoxGeometry(2.2, 1.8, 5.0);
        const lower = new THREE.Mesh(lowerGeo, VehicleMaterials.woodMahogany);
        lower.position.set(0, 1.5, 0);
        lower.castShadow = true;
        root.add(lower);

        // Gold Trim Line along waistline
        const trimGeo = new THREE.BoxGeometry(2.25, 0.12, 5.05);
        const trim = new THREE.Mesh(trimGeo, VehicleMaterials.brass);
        trim.position.set(0, 1.5, 0);
        root.add(trim);

        // Windows (Glazed panels along sides)
        const winGeo = new THREE.BoxGeometry(2.28, 0.6, 4.2);
        const win = new THREE.Mesh(winGeo, VehicleMaterials.glassWindow);
        win.position.set(0, 1.7, 0);
        root.add(win);

        // Upper Open-Air Deck
        const upperFloorGeo = new THREE.BoxGeometry(2.1, 0.2, 4.8);
        const upperFloor = new THREE.Mesh(upperFloorGeo, VehicleMaterials.woodDark);
        upperFloor.position.set(0, 2.5, 0);
        root.add(upperFloor);

        // Side Advertising Boards ("PEARS SOAP" / "BOVRIL")
        const adBoardGeo = new THREE.BoxGeometry(2.25, 0.6, 4.6);
        const adBoard = new THREE.Mesh(adBoardGeo, VehicleMaterials.vermilionRed);
        adBoard.position.set(0, 2.9, 0);
        root.add(adBoard);

        // Brass Railing along upper deck
        const railGeo = new THREE.BoxGeometry(2.15, 0.08, 4.7);
        const rail = new THREE.Mesh(railGeo, VehicleMaterials.brass);
        rail.position.set(0, 3.25, 0);
        root.add(rail);

        // Upper deck seats (knifeboard garden benches)
        const benchGeo = new THREE.BoxGeometry(1.6, 0.45, 0.35);
        for (let bz = -1.8; bz <= 1.8; bz += 0.9) {
            const bench = new THREE.Mesh(benchGeo, VehicleMaterials.woodTeak);
            bench.position.set(0, 2.8, bz);
            root.add(bench);
        }

        // Spiral rear staircase suggestion
        const stairGeo = new THREE.CylinderGeometry(0.35, 0.35, 1.4, 8);
        const stair = new THREE.Mesh(stairGeo, VehicleMaterials.metalBlack);
        stair.position.set(0.8, 1.6, -2.55);
        root.add(stair);

        // Front Driver High Box Seat
        const driverBoxGeo = new THREE.BoxGeometry(1.4, 0.7, 0.8);
        const driverBox = new THREE.Mesh(driverBoxGeo, VehicleMaterials.leatherBlack);
        driverBox.position.set(0, 2.2, 2.7);
        root.add(driverBox);

        // Front Carriage Lanterns
        const lampL = createLantern(1.1);
        lampL.position.set(1.15, 2.4, 2.6);
        const lampR = createLantern(1.1);
        lampR.position.set(-1.15, 2.4, 2.6);
        root.add(lampL);
        root.add(lampR);

        // 4 Heavy Carriage Wheels (front smaller, rear larger)
        const frontRadius = 0.55;
        const rearRadius = 0.75;
        const wWidth = 0.22;

        const wConfigs = [
            { x: 1.25, y: frontRadius, z: 1.6, r: frontRadius, isFront: true },
            { x: -1.25, y: frontRadius, z: 1.6, r: frontRadius, isFront: true },
            { x: 1.25, y: rearRadius, z: -1.6, r: rearRadius, isFront: false },
            { x: -1.25, y: rearRadius, z: -1.6, r: rearRadius, isFront: false }
        ];

        wConfigs.forEach((cfg) => {
            const w = createWheel(cfg.r, wWidth, VehicleMaterials.brass, VehicleMaterials.metalDarkIron);
            w.position.set(cfg.x, cfg.y, cfg.z);
            root.add(w);
            wheels.push({ mesh: w, isFront: cfg.isFront, radius: cfg.r });
        });

        // Hitch Tongue & 2 Draught Horses
        const hitchGeo = new THREE.BoxGeometry(0.15, 0.12, 4.0);
        const hitch = new THREE.Mesh(hitchGeo, VehicleMaterials.woodDark);
        hitch.position.set(0, 0.6, 4.2);
        root.add(hitch);

        const horseLeft = createHorseModel(VehicleMaterials.horseBlack);
        horseLeft.position.set(0.65, 0, 4.4);
        root.add(horseLeft);

        const horseRight = createHorseModel(VehicleMaterials.horseChestnut);
        horseRight.position.set(-0.65, 0, 4.4);
        root.add(horseRight);

        root.userData.wheels = wheels;
        root.userData.horses = [horseLeft, horseRight];
        return root;
    }

    // 4. TRUCK: 1901 Thornycroft Steam Wagon
    function createSteamTruckMesh() {
        const root = new THREE.Group();
        const wheels = [];

        // Heavy Iron Chassis Frame
        const chassisGeo = new THREE.BoxGeometry(2.3, 0.45, 6.2);
        const chassis = new THREE.Mesh(chassisGeo, VehicleMaterials.metalDarkIron);
        chassis.position.set(0, 0.75, 0);
        chassis.castShadow = true;
        root.add(chassis);

        // Enclosed Driver's Cab
        const cabGeo = new THREE.BoxGeometry(2.2, 1.8, 1.8);
        const cab = new THREE.Mesh(cabGeo, VehicleMaterials.metalBlack);
        cab.position.set(0, 1.85, 1.8);
        cab.castShadow = true;
        root.add(cab);

        // Cab Windows
        const cabWinGeo = new THREE.BoxGeometry(2.25, 0.6, 1.2);
        const cabWin = new THREE.Mesh(cabWinGeo, VehicleMaterials.glassWindow);
        cabWin.position.set(0, 2.05, 1.8);
        root.add(cabWin);

        // Vertical Cylindrical Steam Boiler at front of cab
        const boilerGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.9, 16);
        const boiler = new THREE.Mesh(boilerGeo, VehicleMaterials.metalBlack);
        boiler.position.set(0, 1.9, 2.9);
        root.add(boiler);

        // Brass Boiler Bands
        const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 6, 16), VehicleMaterials.brass);
        band1.rotation.x = Math.PI / 2;
        band1.position.set(0, 2.3, 2.9);
        root.add(band1);

        const band2 = band1.clone();
        band2.position.y = 1.5;
        root.add(band2);

        // Tall Copper-Topped Smokestack
        const stackGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.2, 12);
        const stack = new THREE.Mesh(stackGeo, VehicleMaterials.copper);
        stack.position.set(0, 3.3, 2.9);
        root.add(stack);

        // Wooden Ribbed Cargo Box Bed
        const bedGeo = new THREE.BoxGeometry(2.3, 1.3, 3.8);
        const bed = new THREE.Mesh(bedGeo, VehicleMaterials.woodDark);
        bed.position.set(0, 1.6, -1.0);
        bed.castShadow = true;
        root.add(bed);

        // Coal Bunker underneath
        const bunkerGeo = new THREE.BoxGeometry(1.6, 0.6, 1.2);
        const bunker = new THREE.Mesh(bunkerGeo, VehicleMaterials.metalDarkIron);
        bunker.position.set(0, 0.9, 0.4);
        root.add(bunker);

        // Heavy Cast Steel Wheels (Dual rears)
        const wRadius = 0.6;
        const wWidth = 0.28;
        const wPositions = [
            { x: 1.25, y: wRadius, z: 2.1, isFront: true },
            { x: -1.25, y: wRadius, z: 2.1, isFront: true },
            { x: 1.25, y: wRadius, z: -1.2, isFront: false },
            { x: -1.25, y: wRadius, z: -1.2, isFront: false }
        ];

        wPositions.forEach((pos) => {
            const w = createWheel(wRadius, wWidth, VehicleMaterials.metalDarkIron, VehicleMaterials.metalBlack);
            w.position.set(pos.x, pos.y, pos.z);
            root.add(w);
            wheels.push({ mesh: w, isFront: pos.isFront, radius: wRadius });
        });

        // Headlamps
        const lampL = createLantern(0.9);
        lampL.position.set(0.9, 1.4, 3.1);
        const lampR = createLantern(0.9);
        lampR.position.set(-0.9, 1.4, 3.1);
        root.add(lampL);
        root.add(lampR);

        root.userData.wheels = wheels;
        root.userData.smokestackPos = new THREE.Vector3(0, 3.9, 2.9);
        return root;
    }

    // 5. TRAM: London County Council 1901 Electric Street Tram
    function createTramMesh() {
        const root = new THREE.Group();
        const wheels = [];

        // Lower body (Brunswick green)
        const lowerGeo = new THREE.BoxGeometry(2.2, 1.4, 7.8);
        const lower = new THREE.Mesh(lowerGeo, VehicleMaterials.tramGreen);
        lower.position.set(0, 1.2, 0);
        lower.castShadow = true;
        root.add(lower);

        // Upper body (Victorian cream with arched windows)
        const upperGeo = new THREE.BoxGeometry(2.1, 1.5, 7.6);
        const upper = new THREE.Mesh(upperGeo, VehicleMaterials.tramCream);
        upper.position.set(0, 2.55, 0);
        root.add(upper);

        // Windows running along sides
        const winGeo = new THREE.BoxGeometry(2.15, 0.75, 6.6);
        const win = new THREE.Mesh(winGeo, VehicleMaterials.glassWindow);
        win.position.set(0, 2.65, 0);
        root.add(win);

        // Clerestory curved roof
        const roofGeo = new THREE.CylinderGeometry(1.2, 1.2, 7.6, 12, 1, false, 0, Math.PI);
        roofGeo.rotateZ(Math.PI / 2);
        roofGeo.rotateY(Math.PI / 2);
        const roof = new THREE.Mesh(roofGeo, VehicleMaterials.tramCream);
        roof.position.set(0, 3.3, 0);
        root.add(roof);

        // Overhead Trolley Pole with swivel wheel
        const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.8);
        poleGeo.rotateX(Math.PI / 3);
        const pole = new THREE.Mesh(poleGeo, VehicleMaterials.brass);
        pole.position.set(0, 4.4, -0.6);
        root.add(pole);

        // Driving Platforms at both ends
        const platGeo = new THREE.BoxGeometry(1.9, 1.1, 0.8);
        const platFront = new THREE.Mesh(platGeo, VehicleMaterials.metalBlack);
        platFront.position.set(0, 1.1, 4.1);
        const platRear = new THREE.Mesh(platGeo, VehicleMaterials.metalBlack);
        platRear.position.set(0, 1.1, -4.1);
        root.add(platFront);
        root.add(platRear);

        // Destination Boards ("HOLBORN & ALDWYCH")
        const destGeo = new THREE.BoxGeometry(1.5, 0.35, 0.1);
        const destFront = new THREE.Mesh(destGeo, VehicleMaterials.vermilionRed);
        destFront.position.set(0, 3.1, 3.9);
        const destRear = new THREE.Mesh(destGeo, VehicleMaterials.vermilionRed);
        destRear.position.set(0, 3.1, -3.9);
        root.add(destFront);
        root.add(destRear);

        // Steel Bogies and 4 Flanged Wheels
        const wRadius = 0.45;
        const wWidth = 0.15;
        const wPositions = [
            { x: 0.95, y: wRadius, z: 2.2 },
            { x: -0.95, y: wRadius, z: 2.2 },
            { x: 0.95, y: wRadius, z: -2.2 },
            { x: -0.95, y: wRadius, z: -2.2 }
        ];

        wPositions.forEach((pos) => {
            const w = createWheel(wRadius, wWidth, VehicleMaterials.metalDarkIron, VehicleMaterials.metalDarkIron);
            w.position.set(pos.x, pos.y, pos.z);
            root.add(w);
            wheels.push({ mesh: w, isFront: false, radius: wRadius });
        });

        // Center Headlamps
        const lampF = createLantern(0.9);
        lampF.position.set(0, 1.8, 4.3);
        const lampB = createLantern(0.9);
        lampB.position.set(0, 1.8, -4.3);
        lampB.rotation.y = Math.PI;
        root.add(lampF);
        root.add(lampB);

        root.userData.wheels = wheels;
        return root;
    }

    // 6. TRAIN: Great Western 4-4-0 Steam Express + Tender + 3 Carriages
    function createTrainMesh() {
        const trainGroup = new THREE.Group();
        const wheels = [];

        // --- LOCOMOTIVE ---
        const loco = new THREE.Group();

        // Main Cylindrical Boiler
        const boilerGeo = new THREE.CylinderGeometry(0.9, 0.9, 5.0, 16);
        boilerGeo.rotateX(Math.PI / 2);
        const boiler = new THREE.Mesh(boilerGeo, VehicleMaterials.metalBlack);
        boiler.position.set(0, 1.85, 0.8);
        boiler.castShadow = true;
        loco.add(boiler);

        // Polished Brass Boiler Bands
        for (let bz = -1.2; bz <= 2.2; bz += 0.8) {
            const band = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.03, 6, 16), VehicleMaterials.brass);
            band.position.set(0, 1.85, bz);
            loco.add(band);
        }

        // Copper-Capped Smokestack
        const stackGeo = new THREE.CylinderGeometry(0.24, 0.28, 1.2, 12);
        const stack = new THREE.Mesh(stackGeo, VehicleMaterials.copper);
        stack.position.set(0, 3.1, 2.6);
        loco.add(stack);

        // Brass Steam Dome & Safety Valve Bonnet
        const domeGeo = new THREE.SphereGeometry(0.4, 12, 12);
        const dome = new THREE.Mesh(domeGeo, VehicleMaterials.brass);
        dome.position.set(0, 2.75, 1.2);
        loco.add(dome);

        const valveGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.5, 8);
        const valve = new THREE.Mesh(valveGeo, VehicleMaterials.brass);
        valve.position.set(0, 2.8, -0.4);
        loco.add(valve);

        // Front Buffer Beam (Vermilion Red) & Buffers
        const beamGeo = new THREE.BoxGeometry(2.4, 0.45, 0.25);
        const beam = new THREE.Mesh(beamGeo, VehicleMaterials.vermilionRed);
        beam.position.set(0, 0.9, 3.4);
        loco.add(beam);

        const buffGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.35, 8);
        buffGeo.rotateX(Math.PI / 2);
        const buffL = new THREE.Mesh(buffGeo, VehicleMaterials.metalDarkIron);
        buffL.position.set(0.85, 0.9, 3.65);
        const buffR = buffL.clone();
        buffR.position.x = -0.85;
        loco.add(buffL);
        loco.add(buffR);

        // Front Headlamp
        const headlamp = createLantern(1.3);
        headlamp.position.set(0, 1.5, 3.45);
        loco.add(headlamp);

        // Driver Cab
        const cabGeo = new THREE.BoxGeometry(2.3, 2.1, 1.8);
        const cab = new THREE.Mesh(cabGeo, VehicleMaterials.metalBlack);
        cab.position.set(0, 2.05, -1.8);
        cab.castShadow = true;
        loco.add(cab);

        // Cab Windows
        const cabWinGeo = new THREE.BoxGeometry(2.35, 0.7, 0.9);
        const cabWin = new THREE.Mesh(cabWinGeo, VehicleMaterials.glassWindow);
        cabWin.position.set(0, 2.2, -1.8);
        loco.add(cabWin);

        // Driving Wheels (4 Large 1.1m wheels)
        const dRadius = 0.9;
        const dWidth = 0.18;
        const drivePositions = [
            { x: 1.1, y: dRadius, z: -0.6 },
            { x: -1.1, y: dRadius, z: -0.6 },
            { x: 1.1, y: dRadius, z: 0.9 },
            { x: -1.1, y: dRadius, z: 0.9 }
        ];

        drivePositions.forEach((pos) => {
            const w = createWheel(dRadius, dWidth, VehicleMaterials.brass, VehicleMaterials.metalDarkIron);
            w.position.set(pos.x, pos.y, pos.z);
            loco.add(w);
            wheels.push({ mesh: w, isFront: false, radius: dRadius });
        });

        // Front Bogie Wheels (4 smaller 0.5m wheels)
        const bRadius = 0.45;
        const bPositions = [
            { x: 1.0, y: bRadius, z: 2.3 },
            { x: -1.0, y: bRadius, z: 2.3 },
            { x: 1.0, y: bRadius, z: 3.1 },
            { x: -1.0, y: bRadius, z: 3.1 }
        ];

        bPositions.forEach((pos) => {
            const w = createWheel(bRadius, 0.15, VehicleMaterials.metalDarkIron, VehicleMaterials.metalDarkIron);
            w.position.set(pos.x, pos.y, pos.z);
            loco.add(w);
            wheels.push({ mesh: w, isFront: false, radius: bRadius });
        });

        trainGroup.add(loco);

        // --- TENDER (Coal Car) ---
        const tender = new THREE.Group();
        const tenderBodyGeo = new THREE.BoxGeometry(2.2, 1.4, 3.2);
        const tenderBody = new THREE.Mesh(tenderBodyGeo, VehicleMaterials.metalBlack);
        tenderBody.position.set(0, 1.4, -4.5);
        tender.add(tenderBody);

        // Coal pile
        const coalGeo = new THREE.BoxGeometry(1.9, 0.5, 2.8);
        const coal = new THREE.Mesh(coalGeo, VehicleMaterials.coal);
        coal.position.set(0, 2.2, -4.5);
        tender.add(coal);

        // Tender wheels (6 wheels)
        for (let tz = -3.5; tz >= -5.5; tz -= 1.0) {
            const twL = createWheel(0.48, 0.15, VehicleMaterials.metalDarkIron, VehicleMaterials.metalDarkIron);
            twL.position.set(1.0, 0.48, tz);
            tender.add(twL);
            wheels.push({ mesh: twL, isFront: false, radius: 0.48 });

            const twR = createWheel(0.48, 0.15, VehicleMaterials.metalDarkIron, VehicleMaterials.metalDarkIron);
            twR.position.set(-1.0, 0.48, tz);
            tender.add(twR);
            wheels.push({ mesh: twR, isFront: false, radius: 0.48 });
        }

        trainGroup.add(tender);

        // --- 3 PASSENGER CARRIAGES ---
        const carriageLength = 5.8;
        const carriageGap = 0.5;

        for (let c = 0; c < 3; c++) {
            const carriage = new THREE.Group();
            const cz = -7.0 - (c + 1) * (carriageLength + carriageGap);

            // Teak wood passenger coach
            const cGeo = new THREE.BoxGeometry(2.3, 1.9, carriageLength);
            const cMesh = new THREE.Mesh(cGeo, VehicleMaterials.woodTeak);
            cMesh.position.set(0, 1.8, cz);
            cMesh.castShadow = true;
            carriage.add(cMesh);

            // Cream arched clerestory roof
            const cRoofGeo = new THREE.CylinderGeometry(1.25, 1.25, carriageLength, 12, 1, false, 0, Math.PI);
            cRoofGeo.rotateZ(Math.PI / 2);
            cRoofGeo.rotateY(Math.PI / 2);
            const cRoof = new THREE.Mesh(cRoofGeo, VehicleMaterials.tramCream);
            cRoof.position.set(0, 2.8, cz);
            carriage.add(cRoof);

            // Windows row
            const winRowGeo = new THREE.BoxGeometry(2.35, 0.65, carriageLength - 0.8);
            const winRow = new THREE.Mesh(winRowGeo, VehicleMaterials.glassWindow);
            winRow.position.set(0, 2.0, cz);
            carriage.add(winRow);

            // Carriage wheels (Front and Rear bogies)
            const bogieZOffsets = [cz + 1.8, cz - 1.8];
            bogieZOffsets.forEach((bz) => {
                const cwL = createWheel(0.48, 0.15, VehicleMaterials.metalDarkIron, VehicleMaterials.metalDarkIron);
                cwL.position.set(1.05, 0.48, bz);
                carriage.add(cwL);
                wheels.push({ mesh: cwL, isFront: false, radius: 0.48 });

                const cwR = createWheel(0.48, 0.15, VehicleMaterials.metalDarkIron, VehicleMaterials.metalDarkIron);
                cwR.position.set(-1.05, 0.48, bz);
                carriage.add(cwR);
                wheels.push({ mesh: cwR, isFront: false, radius: 0.48 });
            });

            trainGroup.add(carriage);
        }

        trainGroup.userData.wheels = wheels;
        trainGroup.userData.smokestackPos = new THREE.Vector3(0, 3.7, 2.6);
        return trainGroup;
    }

    // 7. PLANE: 1901 Pioneer Biplane
    function createBiplaneMesh() {
        const root = new THREE.Group();

        // Fuselage Body (Light spruce box truss)
        const fuseGeo = new THREE.BoxGeometry(0.9, 0.8, 4.8);
        const fuse = new THREE.Mesh(fuseGeo, VehicleMaterials.canvasLinen);
        fuse.position.set(0, 1.0, 0);
        fuse.castShadow = true;
        root.add(fuse);

        // Cockpit Opening & Wooden Seat
        const seatGeo = new THREE.BoxGeometry(0.6, 0.35, 0.5);
        const seat = new THREE.Mesh(seatGeo, VehicleMaterials.leatherBlack);
        seat.position.set(0, 1.25, 0.2);
        root.add(seat);

        // Dual Wings (Top and Bottom wings with spruce struts)
        const wingSpan = 7.6;
        const wingChord = 1.3;
        const wingGeo = new THREE.BoxGeometry(wingSpan, 0.08, wingChord);

        const bottomWing = new THREE.Mesh(wingGeo, VehicleMaterials.canvasLinen);
        bottomWing.position.set(0, 0.8, 0.8);
        bottomWing.castShadow = true;
        root.add(bottomWing);

        const topWing = new THREE.Mesh(wingGeo, VehicleMaterials.canvasLinen);
        topWing.position.set(0, 2.1, 0.8);
        topWing.castShadow = true;
        root.add(topWing);

        // Interplane Wing Struts (Vertical wooden posts)
        const strutGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6);
        const strutX = [-3.2, -1.6, 1.6, 3.2];
        const strutZ = [0.4, 1.2];

        strutX.forEach((sx) => {
            strutZ.forEach((sz) => {
                const strut = new THREE.Mesh(strutGeo, VehicleMaterials.woodTeak);
                strut.position.set(sx, 1.45, sz);
                root.add(strut);
            });
        });

        // Tail Assembly (Elevators and Twin Rudder fins)
        const tailHorizGeo = new THREE.BoxGeometry(2.6, 0.06, 0.9);
        const tailHoriz = new THREE.Mesh(tailHorizGeo, VehicleMaterials.canvasLinen);
        tailHoriz.position.set(0, 1.2, -2.4);
        root.add(tailHoriz);

        const rudderGeo = new THREE.BoxGeometry(0.06, 0.9, 0.8);
        const rudderLeft = new THREE.Mesh(rudderGeo, VehicleMaterials.canvasLinen);
        rudderLeft.position.set(0.8, 1.6, -2.4);
        const rudderRight = rudderLeft.clone();
        rudderRight.position.x = -0.8;
        root.add(rudderLeft);
        root.add(rudderRight);

        // Front Engine Block & Rotating Propeller
        const engineGeo = new THREE.CylinderGeometry(0.35, 0.45, 0.6, 8);
        engineGeo.rotateX(Math.PI / 2);
        const engine = new THREE.Mesh(engineGeo, VehicleMaterials.metalDarkIron);
        engine.position.set(0, 1.0, 2.6);
        root.add(engine);

        // Propeller Hub & 2 Blades
        const propGroup = new THREE.Group();
        const hubGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.18, 12);
        hubGeo.rotateX(Math.PI / 2);
        const hub = new THREE.Mesh(hubGeo, VehicleMaterials.brass);
        propGroup.add(hub);

        const bladeGeo = new THREE.BoxGeometry(1.8, 0.14, 0.03);
        const blade = new THREE.Mesh(bladeGeo, VehicleMaterials.woodMahogany);
        propGroup.add(blade);

        propGroup.position.set(0, 1.0, 2.95);
        root.add(propGroup);

        // Wheeled Undercarriage
        const wRadius = 0.35;
        const leftWheel = createWheel(wRadius, 0.08, VehicleMaterials.metalDarkIron, VehicleMaterials.rubberBlack);
        leftWheel.position.set(0.9, wRadius, 0.8);
        root.add(leftWheel);

        const rightWheel = createWheel(wRadius, 0.08, VehicleMaterials.metalDarkIron, VehicleMaterials.rubberBlack);
        rightWheel.position.set(-0.9, wRadius, 0.8);
        root.add(rightWheel);

        const tailSkidGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6);
        tailSkidGeo.rotateX(Math.PI / 4);
        const tailSkid = new THREE.Mesh(tailSkidGeo, VehicleMaterials.woodDark);
        tailSkid.position.set(0, 0.35, -2.2);
        root.add(tailSkid);

        root.userData.propeller = propGroup;
        root.userData.wheels = [
            { mesh: leftWheel, isFront: true, radius: wRadius },
            { mesh: rightWheel, isFront: true, radius: wRadius }
        ];

        return root;
    }

    // 8. CARRIAGE: Victorian Hansom / Brougham Carriage
    function createCarriageMesh() {
        const root = new THREE.Group();
        const wheels = [];

        // Dark Brown Polished Carriage Cabin
        const cabGeo = new THREE.BoxGeometry(1.8, 1.5, 2.2);
        const cab = new THREE.Mesh(cabGeo, VehicleMaterials.woodDark);
        cab.position.set(0, 1.4, 0);
        cab.castShadow = true;
        root.add(cab);

        // Curved Vaulted Roof
        const roofGeo = new THREE.CylinderGeometry(1.0, 1.0, 2.2, 12, 1, false, 0, Math.PI);
        roofGeo.rotateZ(Math.PI / 2);
        roofGeo.rotateY(Math.PI / 2);
        const roof = new THREE.Mesh(roofGeo, VehicleMaterials.metalBlack);
        roof.position.set(0, 2.15, 0);
        root.add(roof);

        // Side Glass Windows (Oval / Bevelled look)
        const winGeo = new THREE.BoxGeometry(1.85, 0.55, 1.1);
        const win = new THREE.Mesh(winGeo, VehicleMaterials.glassWindow);
        win.position.set(0, 1.6, 0);
        root.add(win);

        // Rear Driver Perch Seat
        const perchGeo = new THREE.BoxGeometry(0.8, 0.5, 0.6);
        const perch = new THREE.Mesh(perchGeo, VehicleMaterials.leatherBlack);
        perch.position.set(0, 2.1, -1.35);
        root.add(perch);

        // Brass Carriage Side Lanterns
        const lampL = createLantern(0.85);
        lampL.position.set(1.0, 1.7, 0.6);
        const lampR = createLantern(0.85);
        lampR.position.set(-1.0, 1.7, 0.6);
        root.add(lampL);
        root.add(lampR);

        // 4 Wooden Spoke Wheels (Rear larger, front smaller)
        const frontR = 0.45;
        const rearR = 0.65;
        const wWidth = 0.12;

        const wConfigs = [
            { x: 1.05, y: frontR, z: 0.9, r: frontR, isFront: true },
            { x: -1.05, y: frontR, z: 0.9, r: frontR, isFront: true },
            { x: 1.1, y: rearR, z: -0.9, r: rearR, isFront: false },
            { x: -1.1, y: rearR, z: -0.9, r: rearR, isFront: false }
        ];

        wConfigs.forEach((cfg) => {
            const w = createWheel(cfg.r, wWidth, VehicleMaterials.brass, VehicleMaterials.woodDark);
            w.position.set(cfg.x, cfg.y, cfg.z);
            root.add(w);
            wheels.push({ mesh: w, isFront: cfg.isFront, radius: cfg.r });
        });

        // Wooden Hitch Shaft & Harnessed Chestnut Horse
        const shaftGeo = new THREE.BoxGeometry(0.12, 0.1, 2.6);
        const shaft = new THREE.Mesh(shaftGeo, VehicleMaterials.woodDark);
        shaft.position.set(0, 0.75, 2.4);
        root.add(shaft);

        const horse = createHorseModel(VehicleMaterials.horseChestnut);
        horse.position.set(0, 0, 3.0);
        root.add(horse);

        root.userData.wheels = wheels;
        root.userData.horses = [horse];
        return root;
    }

    /* ===================================================================
       VEHICLE CLASS (Single Vehicle Instance)
       =================================================================== */

    class Vehicle {
        constructor(id, type, x, y, z, options = {}) {
            this.id = id;
            this.type = type;
            this.name = this.getFriendlyName(type);
            this.options = options;

            // Health & Durability
            this.maxHealth = this.getMaxHealthForType(type);
            this.health = this.maxHealth;
            this.isDestroyed = false;
            this.lastCollisionDamageAt = 0;

            // Speed & Mechanics
            this.speed = 0; // current MPH
            this.velocity = new THREE.Vector3();
            this.angularVelocity = 0;
            this.steerAngle = 0;
            this.maxSpeed = this.getMaxSpeedForType(type);
            this.acceleration = this.getAccelerationForType(type);
            this.handling = this.getHandlingForType(type);

            // Driving & Passenger State
            this.isOccupied = false;
            this.isPlayerDriving = false;
            this.occupant = null;

            // Rails
            this.isOnRails = type === 'tram' || type === 'train';
            this.railProgress = 0;
            this.railDirection = 1;
            this.railSpeed = 0;

            // Aircraft (Biplane)
            this.isAircraft = type === 'biplane';
            this.altitude = y;
            this.pitch = 0;
            this.roll = 0;
            this.yaw = 0;
            this.throttle = 0;

            // Visual Components
            this.mesh = this.createMeshForType(type);
            this.mesh.position.set(x, y, z);
            if (options.rotationY) {
                this.mesh.rotation.y = options.rotationY;
            }

            // Physics Body (CANNON)
            this.physicsBody = this.createPhysicsBody(x, y, z);

            // Particles for Smoke & Fire
            this.smokeParticles = null;
            this.fireParticles = null;
            this.initDamageParticles();

            // AI Navigation (for NPC-driven vehicles)
            this.isNPC = !!options.isNPC;
            this.targetWaypoint = null;
            this.waypointIndex = 0;
            this.aiBrakeTimer = 0;

            // Add to Three.js scene
            if (window.Game && window.Game.scene) {
                window.Game.scene.add(this.mesh);
            }
        }

        getFriendlyName(type) {
            const names = {
                automobile: '1901 Motor Car',
                bicycle: 'Safety Bicycle',
                omnibus: 'Horse-Drawn Omnibus',
                steam_truck: 'Thornycroft Steam Wagon',
                tram: 'City Tramway Car',
                train: 'Great Western Express',
                biplane: 'Pioneer Biplane',
                horse_carriage: 'Victorian Hansom Carriage'
            };
            return names[type] || 'Victorian Vehicle';
        }

        getMaxHealthForType(type) {
            const hp = {
                automobile: 260,
                bicycle: 70,
                omnibus: 380,
                steam_truck: 480,
                tram: 600,
                train: 1200,
                biplane: 140,
                horse_carriage: 180
            };
            return hp[type] || 200;
        }

        getMaxSpeedForType(type) {
            // Speed in MPH
            const speeds = {
                automobile: 30,
                bicycle: 15,
                omnibus: 10,
                steam_truck: 20,
                tram: 12,
                train: 25,
                biplane: 60,
                horse_carriage: 8
            };
            return speeds[type] || 15;
        }

        getAccelerationForType(type) {
            const accel = {
                automobile: 18,
                bicycle: 14,
                omnibus: 8,
                steam_truck: 10,
                tram: 10,
                train: 12,
                biplane: 26,
                horse_carriage: 8
            };
            return accel[type] || 12;
        }

        getHandlingForType(type) {
            const hand = {
                automobile: 2.2,
                bicycle: 3.5,
                omnibus: 1.1,
                steam_truck: 1.3,
                tram: 0.0,
                train: 0.0,
                biplane: 2.0,
                horse_carriage: 1.6
            };
            return hand[type] || 1.8;
        }

        createMeshForType(type) {
            switch (type) {
                case 'automobile': return createAutomobileMesh();
                case 'bicycle': return createBicycleMesh();
                case 'omnibus': return createOmnibusMesh();
                case 'steam_truck': return createSteamTruckMesh();
                case 'tram': return createTramMesh();
                case 'train': return createTrainMesh();
                case 'biplane': return createBiplaneMesh();
                case 'horse_carriage':
                default:
                    return createCarriageMesh();
            }
        }

        createPhysicsBody(x, y, z) {
            if (!window.CANNON || !window.Game || !window.Game.physicsWorld) {
                return null;
            }

            const CANNON = window.CANNON;
            let halfExtents = new CANNON.Vec3(1.0, 0.8, 1.8);
            let mass = 1200;

            switch (this.type) {
                case 'bicycle':
                    halfExtents = new CANNON.Vec3(0.4, 0.6, 0.9);
                    mass = 85;
                    break;
                case 'automobile':
                    halfExtents = new CANNON.Vec3(1.0, 0.7, 1.6);
                    mass = 1200;
                    break;
                case 'horse_carriage':
                    halfExtents = new CANNON.Vec3(1.1, 0.9, 2.2);
                    mass = 800;
                    break;
                case 'omnibus':
                    halfExtents = new CANNON.Vec3(1.3, 1.6, 3.2);
                    mass = 2800;
                    break;
                case 'steam_truck':
                    halfExtents = new CANNON.Vec3(1.3, 1.4, 3.1);
                    mass = 3600;
                    break;
                case 'tram':
                    halfExtents = new CANNON.Vec3(1.2, 1.6, 4.0);
                    mass = 6000;
                    break;
                case 'train':
                    halfExtents = new CANNON.Vec3(1.6, 2.0, 12.0);
                    mass = 18000;
                    break;
                case 'biplane':
                    halfExtents = new CANNON.Vec3(3.8, 1.1, 2.4);
                    mass = 700;
                    break;
            }

            const shape = new CANNON.Box(halfExtents);
            const body = new CANNON.Body({ mass: this.isOnRails ? 0 : mass });
            body.addShape(shape);
            body.position.set(x, y, z);
            body.linearDamping = 0.15;
            body.angularDamping = 0.5;
            body.updateMassProperties();

            if (this.options.rotationY) {
                body.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), this.options.rotationY);
            }

            // Collision damage listener
            body.addEventListener('collide', (event) => {
                const relativeVel = event.contact ? event.contact.getImpactVelocityAlongNormal() : 0;
                const now = performance.now();
                if (this.isPlayerDriving && Math.abs(relativeVel) > 6.0 &&
                    now - this.lastCollisionDamageAt >= 750) {
                    this.lastCollisionDamageAt = now;
                    const dmg = Math.floor(Math.abs(relativeVel) * 4.5);
                    this.takeDamage(dmg);
                }
            });

            window.Game.physicsWorld.addBody(body);
            return body;
        }

        initDamageParticles() {
            // Lightweight Three.js Point Cloud for smoke and fire puffs
            const count = 25;
            const smokeGeo = new THREE.BufferGeometry();
            const smokePos = new Float32Array(count * 3);
            for (let i = 0; i < count * 3; i++) smokePos[i] = 0;
            smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));

            const smokeMat = new THREE.PointsMaterial({
                color: 0x444444,
                size: 0.7,
                transparent: true,
                opacity: 0.0
            });
            this.smokeParticles = new THREE.Points(smokeGeo, smokeMat);
            this.mesh.add(this.smokeParticles);

            const fireGeo = new THREE.BufferGeometry();
            const firePos = new Float32Array(count * 3);
            for (let i = 0; i < count * 3; i++) firePos[i] = 0;
            fireGeo.setAttribute('position', new THREE.BufferAttribute(firePos, 3));

            const fireMat = new THREE.PointsMaterial({
                color: 0xff6600,
                size: 0.8,
                transparent: true,
                opacity: 0.0
            });
            this.fireParticles = new THREE.Points(fireGeo, fireMat);
            this.mesh.add(this.fireParticles);
        }

        takeDamage(amount) {
            if (this.isDestroyed) return;

            this.health = Math.max(0, this.health - amount);

            if (window.Game && window.Game.audioManager && window.Game.audioManager.playSound) {
                window.Game.audioManager.playSound('crash', 0.6);
            }

            // Update Vehicle HUD if player is driving
            if (this.isPlayerDriving) {
                this.updateHUD();
            }

            // Destruction triggered at 0 HP
            if (this.health <= 0) {
                this.explode();
            }
        }

        explode() {
            this.isDestroyed = true;
            this.health = 0;

            const vehicleManager = window.Game && window.Game.vehicleManager;
            if (vehicleManager && vehicleManager.playerVehicle === this) {
                vehicleManager.exitPlayerVehicle();
            }

            // Flash effect / blackened charred material
            this.mesh.traverse((child) => {
                if (child.isMesh) {
                    child.material = VehicleMaterials.charred;
                }
            });

            // Sound
            if (window.Game && window.Game.audioManager && window.Game.audioManager.playSound) {
                window.Game.audioManager.playSound('explosion', 0.9);
            }
        }

        updateHUD() {
            const speedDisplay = document.getElementById('speedDisplay');
            if (speedDisplay) {
                speedDisplay.innerText = `${Math.round(Math.abs(this.speed))} MPH`;
            }

            const fill = document.getElementById('vehicleHealthFill');
            if (fill) {
                const pct = Math.max(0, Math.min(100, (this.health / this.maxHealth) * 100));
                fill.style.width = `${pct}%`;
                if (pct < 25) {
                    fill.style.background = '#cc2222';
                } else if (pct < 50) {
                    fill.style.background = '#d48817';
                } else {
                    fill.style.background = 'linear-gradient(90deg, #2a7a2a, #4acc4a)';
                }
            }

            const typeDisplay = document.getElementById('vehicleType');
            if (typeDisplay) {
                const icons = {
                    automobile: '🚗',
                    bicycle: '🚲',
                    omnibus: '🚌',
                    steam_truck: '🚚',
                    tram: '🚋',
                    train: '🚂',
                    biplane: '✈',
                    horse_carriage: '🐎'
                };
                typeDisplay.innerText = icons[this.type] || '🚂';
            }
        }

        updateParticles(deltaTime) {
            if (!this.smokeParticles || !this.fireParticles) return;

            // Show smoke at < 50% health
            const needsSmoke = this.health < this.maxHealth * 0.5;
            this.smokeParticles.material.opacity = needsSmoke ? 0.65 : 0.0;

            // Show fire at < 20% health
            const needsFire = this.health < this.maxHealth * 0.2 && !this.isDestroyed;
            this.fireParticles.material.opacity = needsFire ? 0.85 : 0.0;

            if (needsSmoke || needsFire) {
                const sPos = this.smokeParticles.geometry.attributes.position.array;
                const fPos = this.fireParticles.geometry.attributes.position.array;
                for (let i = 0; i < sPos.length; i += 3) {
                    sPos[i + 1] += deltaTime * 2.0;
                    if (sPos[i + 1] > 2.5) {
                        sPos[i] = (Math.random() - 0.5) * 0.6;
                        sPos[i + 1] = 1.0;
                        sPos[i + 2] = (Math.random() - 0.5) * 0.6;
                    }

                    fPos[i + 1] += deltaTime * 3.0;
                    if (fPos[i + 1] > 1.8) {
                        fPos[i] = (Math.random() - 0.5) * 0.4;
                        fPos[i + 1] = 0.8;
                        fPos[i + 2] = (Math.random() - 0.5) * 0.4;
                    }
                }
                this.smokeParticles.geometry.attributes.position.needsUpdate = true;
                this.fireParticles.geometry.attributes.position.needsUpdate = true;
            }
        }

        updateWheelsAndHorses(deltaTime) {
            const forwardSpeed = this.speed * 0.44704; // convert mph to m/s

            // Rotate wheels
            if (this.mesh.userData && this.mesh.userData.wheels) {
                this.mesh.userData.wheels.forEach((w) => {
                    const rotSpeed = forwardSpeed / (w.radius || 0.5);
                    w.mesh.rotation.x += rotSpeed * deltaTime;

                    // Front wheel steering angle
                    if (w.isFront) {
                        w.mesh.rotation.y = this.steerAngle;
                    }
                });
            }

            // Animate Horses legs
            if (this.mesh.userData && this.mesh.userData.horses && Math.abs(forwardSpeed) > 0.1) {
                this.mesh.userData.horses.forEach((horse) => {
                    if (horse.userData.mixer) {
                        horse.userData.mixer.timeScale = Math.min(1.5, Math.abs(forwardSpeed) / 2);
                        horse.userData.mixer.update(deltaTime);
                    }
                    horse.userData.walkPhase = (horse.userData.walkPhase || 0) + forwardSpeed * deltaTime * 5.0;
                    const phase = horse.userData.walkPhase;
                    const legs = horse.userData.legs || [];
                    if (legs.length === 4) {
                        legs[0].rotation.x = Math.sin(phase) * 0.55;
                        legs[1].rotation.x = -Math.sin(phase) * 0.55;
                        legs[2].rotation.x = Math.cos(phase) * 0.55;
                        legs[3].rotation.x = -Math.cos(phase) * 0.55;
                    }
                });
            }

            // Rotate Airplane Propeller
            if (this.isAircraft && this.mesh.userData.propeller) {
                const propSpeed = 15.0 + this.speed * 0.8;
                this.mesh.userData.propeller.rotation.z += propSpeed * deltaTime;
            }
        }
    }

    /* ===================================================================
       VEHICLE MANAGER CLASS
       =================================================================== */

    class VehicleManager {
        constructor() {
            this.vehicles = [];
            this.playerVehicle = null;

            // Rail waypoints stay within the physical tracks and clear the city.
            this.trainWaypoints = [
                { x: -875, z: 315 },
                { x: -500, z: 315 },
                { x: -100, z: 315 },
                { x: 300, z: 315 },
                { x: 650, z: 315 },
                { x: 875, z: 315 }
            ];

            // Tram follows its own clear corridor beyond the east edge of the city.
            this.tramWaypoints = [
                { x: 330, z: 355 },
                { x: 330, z: 450 },
                { x: 330, z: 550 },
                { x: 330, z: 650 },
                { x: 330, z: 750 },
                { x: 330, z: 845 }
            ];

            this.roadNodes = [];
            this.roadGraphBuilt = false;
            this.occupiedRoadNodes = new Set();
            this._vehicleRaycaster = new THREE.Raycaster();
            this._vehicleObstacles = [];

        }

        spawnVehicle(type, x, y, z, options = {}) {
            const id = 'veh_' + Math.random().toString(36).substring(2, 9);
            const vehicle = new Vehicle(id, type, x, y, z, options);
            this.vehicles.push(vehicle);

            if (window.Game) {
                window.Game.vehicles = this.vehicles;
            }

            return vehicle;
        }

        spawnNPCVehicles() {
            // Spawn 15 carriages, 5 automobiles, 2 omnibuses patrolling city roads
            const spawnCarriageLocations = [
                { x: -250, z: 500, rot: 0 }, { x: -100, z: 520, rot: Math.PI / 2 },
                { x: 80, z: 480, rot: Math.PI }, { x: 220, z: 510, rot: -Math.PI / 2 },
                { x: -300, z: 620, rot: 0 }, { x: -80, z: 640, rot: Math.PI },
                { x: 120, z: 610, rot: Math.PI / 2 }, { x: 280, z: 630, rot: -Math.PI / 2 },
                { x: -220, z: 720, rot: 0 }, { x: -50, z: 740, rot: Math.PI / 2 },
                { x: 70, z: 730, rot: Math.PI }, { x: 240, z: 760, rot: -Math.PI / 2 },
                { x: -180, z: 880, rot: Math.PI / 2 }, { x: 150, z: 890, rot: -Math.PI / 2 },
                { x: 30, z: 560, rot: 0 }
            ];

            spawnCarriageLocations.forEach((loc) => {
                const v = this.spawnVehicle('horse_carriage', loc.x, 1.0, loc.z, { isNPC: true, rotationY: loc.rot });
                v.speed = 6.0;
                this.placeNPCOnRoad(v, loc.x, loc.z);
            });

            const spawnAutoLocations = [
                { x: -150, z: 580, rot: 0 },
                { x: 180, z: 570, rot: Math.PI },
                { x: -280, z: 680, rot: Math.PI / 2 },
                { x: 90, z: 710, rot: -Math.PI / 2 },
                { x: -30, z: 820, rot: 0 }
            ];

            spawnAutoLocations.forEach((loc) => {
                const v = this.spawnVehicle('automobile', loc.x, 1.0, loc.z, { isNPC: true, rotationY: loc.rot });
                v.speed = 14.0;
                this.placeNPCOnRoad(v, loc.x, loc.z);
            });

            const spawnBusLocations = [
                { x: -120, z: 460, rot: Math.PI / 2 },
                { x: 160, z: 740, rot: -Math.PI / 2 }
            ];

            spawnBusLocations.forEach((loc) => {
                const v = this.spawnVehicle('omnibus', loc.x, 1.5, loc.z, { isNPC: true, rotationY: loc.rot });
                v.speed = 8.0;
                this.placeNPCOnRoad(v, loc.x, loc.z);
            });
        }

        buildRoadNetwork() {
            if (this.roadGraphBuilt) return;

            const world = window.Game && window.Game.worldManager;
            const obstacles = [];
            const seen = new Set();
            const addObstacle = (object) => {
                if (!object || seen.has(object)) return;
                seen.add(object);
                const bounds = new THREE.Box3().setFromObject(object);
                if (!bounds.isEmpty()) obstacles.push(bounds);
            };

            if (world) {
                world.cameraObstacles.forEach(addObstacle);
                world.buildings.forEach(building => addObstacle(building.mesh));
            }

            const pointIsClear = (x, z) => {
                const footprint = new THREE.Box3(
                    new THREE.Vector3(x - 3.5, -2, z - 3.5),
                    new THREE.Vector3(x + 3.5, 8, z + 3.5)
                );
                return !obstacles.some(bounds => bounds.intersectsBox(footprint));
            };
            const segmentIsClear = (a, b) => {
                const corridor = new THREE.Box3(
                    new THREE.Vector3(Math.min(a.x, b.x) - 3.5, -2, Math.min(a.z, b.z) - 3.5),
                    new THREE.Vector3(Math.max(a.x, b.x) + 3.5, 8, Math.max(a.z, b.z) + 3.5)
                );
                return !obstacles.some(bounds => bounds.intersectsBox(corridor));
            };

            const xCoordinates = [-240, -180, -120, -60, 0, 60, 120, 180, 240];
            const zCoordinates = [420, 480, 540, 600, 660, 720, 780];
            const nodesByKey = new Map();
            xCoordinates.forEach(x => zCoordinates.forEach(z => {
                if (!pointIsClear(x, z)) return;
                const node = { x, z, key: x + ',' + z, neighbors: [] };
                this.roadNodes.push(node);
                nodesByKey.set(node.key, node);
            }));

            this.roadNodes.forEach(node => {
                [[60, 0], [-60, 0], [0, 60], [0, -60]].forEach(([dx, dz]) => {
                    const neighbor = nodesByKey.get((node.x + dx) + ',' + (node.z + dz));
                    if (neighbor && segmentIsClear(node, neighbor)) {
                        node.neighbors.push(neighbor);
                    }
                });
            });

            this.roadNodes = this.roadNodes.filter(node => node.neighbors.length > 0);
            this._vehicleObstacles = Array.from(seen);
            this.roadGraphBuilt = true;
        }

        placeNPCOnRoad(vehicle, spawnX, spawnZ) {
            this.buildRoadNetwork();
            const available = this.roadNodes
                .filter(node => !this.occupiedRoadNodes.has(node.key))
                .sort((a, b) =>
                    Math.hypot(a.x - spawnX, a.z - spawnZ) -
                    Math.hypot(b.x - spawnX, b.z - spawnZ)
                );
            const node = available[0];
            if (!node) {
                console.warn('[VehicleManager] No clear city road node available for NPC traffic.');
                vehicle.speed = 0;
                return;
            }

            this.occupiedRoadNodes.add(node.key);
            vehicle.roadNode = node;
            vehicle.roadPreviousNode = null;
            vehicle.mesh.position.x = node.x;
            vehicle.mesh.position.z = node.z;
            vehicle.mesh.position.y = window.Game.worldManager.getTerrainHeightAt(node.x, node.z) + 0.5;
            if (vehicle.physicsBody) {
                vehicle.physicsBody.position.copy(vehicle.mesh.position);
                vehicle.physicsBody.aabbNeedsUpdate = true;
            }
            this.advanceNPCWaypoint(vehicle);
        }

        advanceNPCWaypoint(vehicle) {
            const node = vehicle.roadNode;
            if (!node || !node.neighbors.length) {
                vehicle.targetWaypoint = null;
                return;
            }

            let options = node.neighbors.filter(neighbor => neighbor !== vehicle.roadPreviousNode);
            if (!options.length) options = node.neighbors;
            vehicle.targetWaypoint = options[Math.floor(Math.random() * options.length)];
        }

        spawnAllVehicles() {
            // Player-accessible vehicles at Victorian key locations
            // 1. Motor Car near City Hall
            this.spawnVehicle('automobile', 45, 1.0, 620, { rotationY: 0 });

            // 2. Motor Car near Mansion Gate
            this.spawnVehicle('automobile', 35, 1.0, -320, { rotationY: Math.PI });

            // 3. Bicycles scattered
            this.spawnVehicle('bicycle', -40, 0.8, 640, { rotationY: 0.4 });
            this.spawnVehicle('bicycle', 180, 0.8, 520, { rotationY: -1.2 });
            this.spawnVehicle('bicycle', -240, 0.8, 710, { rotationY: 2.1 });
            this.spawnVehicle('bicycle', 20, 0.8, -150, { rotationY: 0 });

            // 4. Omnibus at Railway Station
            this.spawnVehicle('omnibus', 320, 1.5, 520, { rotationY: Math.PI / 2 });

            // 5. Steam Truck at London Docks
            this.spawnVehicle('steam_truck', -300, 1.2, 750, { rotationY: -Math.PI / 2 });

            // 6. Steam Express Train on the clear railway (z=315)
            const train = this.spawnVehicle('train', 300, 1.6, 315, { rotationY: Math.PI / 2 });
            train.railProgress = 3;

            // 7. Tram on its clear track east of the city
            const tram = this.spawnVehicle('tram', 330, 1.4, 750, { rotationY: Math.PI });
            tram.railProgress = 4;

            // 8. Pioneer Biplane at Airport
            this.spawnVehicle('biplane', CONFIG.AIRPORT_POS.x, 1.2, CONFIG.AIRPORT_POS.z, { rotationY: 0 });

            // 9. Extra Hansom Carriage on the west-side city road.
            this.spawnVehicle('horse_carriage', -60, 1.2, 600, { rotationY: 0 });

            // 10. Spawn NPC Traffic
            this.spawnNPCVehicles();
        }

        handleInteraction() {
            if (this.playerVehicle) {
                // Exit current vehicle
                this.exitPlayerVehicle();
            } else if (window.Game && window.Game.nearbyVehicle) {
                // Enter nearby vehicle
                this.enterPlayerVehicle(window.Game.nearbyVehicle);
            }
        }

        enterPlayerVehicle(vehicle) {
            if (!vehicle || vehicle.isDestroyed || !window.Game || !window.Game.player) return;

            this.playerVehicle = vehicle;
            vehicle.isOccupied = true;
            vehicle.isPlayerDriving = true;
            vehicle.isNPC = false;
            vehicle.occupant = window.Game.player;

            const player = window.Game.player;
            if (player.stats) {
                player.stats.isInVehicle = true;
                player.stats.currentVehicle = vehicle;
            }

            // Keep the player visible and attach them to the driver's seat.
            if (player.mesh) {
                vehicle.mesh.add(player.mesh);
                player.mesh.visible = true;
                player.mesh.scale.set(1, 1, 1);
                player.mesh.rotation.set(0, 0, 0);
                const driverSeats = {
                    automobile: [0, 1.2, -0.2],
                    bicycle: [0, 1.08, -0.35],
                    horse_carriage: [0, 2.38, -1.35],
                    omnibus: [0, 2.55, 2.7],
                    steam_truck: [0, 2.0, 1.0],
                    tram: [0, 1.65, 4.1],
                    train: [0, 3.15, -1.8],
                    biplane: [0, 0.9, 0.2]
                };
                const seat = driverSeats[vehicle.type] || [0, 1.2, 0];
                player.mesh.position.set(seat[0], seat[1], seat[2]);
            }

            // Disable player cannon physics body while inside vehicle
            if (player.body) {
                player.body.sleep();
            }

            // Align the camera and physics state immediately on boarding.
            if (vehicle.physicsBody) {
                vehicle.physicsBody.position.copy(vehicle.mesh.position);
                vehicle.physicsBody.quaternion.copy(vehicle.mesh.quaternion);
            }
            this.updateCameraFollow(vehicle, 1);

            // Show HUD
            const vHUD = document.getElementById('vehicleHUD');
            if (vHUD) {
                vHUD.classList.remove('hidden');
            }

            vehicle.updateHUD();

            if (window.Game.audioManager && window.Game.audioManager.playSound) {
                window.Game.audioManager.playSound('vehicle_start', 0.8);
            }

            // Update interaction prompt
            const prompt = document.getElementById('interactionPrompt');
            const promptText = document.getElementById('promptText');
            if (prompt && promptText) {
                promptText.innerText = 'Exit Vehicle';
            }
        }

        exitPlayerVehicle() {
            if (!this.playerVehicle || !window.Game || !window.Game.player) return;

            const vehicle = this.playerVehicle;
            vehicle.isOccupied = false;
            vehicle.isPlayerDriving = false;
            vehicle.occupant = null;
            vehicle.speed = 0;

            const player = window.Game.player;
            if (player.stats) {
                player.stats.isInVehicle = false;
                player.stats.currentVehicle = null;
            }

            // Reposition player safely beside vehicle
            const exitOffset = new THREE.Vector3(2.5, 0.5, 0).applyQuaternion(vehicle.mesh.quaternion);
            const exitPos = vehicle.mesh.position.clone().add(exitOffset);

            if (player.mesh) {
                if (window.Game.scene) {
                    window.Game.scene.attach(player.mesh);
                } else {
                    vehicle.mesh.remove(player.mesh);
                }
                player.mesh.visible = true;
                player.mesh.position.copy(exitPos);
            }

            if (player.body) {
                player.body.wakeUp();
                player.body.position.set(exitPos.x, exitPos.y + 1.0, exitPos.z);
                player.body.velocity.set(0, 0, 0);
            }

            // Hide Vehicle HUD
            const vHUD = document.getElementById('vehicleHUD');
            if (vHUD) {
                vHUD.classList.add('hidden');
            }

            this.playerVehicle = null;

            if (window.Game.audioManager && window.Game.audioManager.playSound) {
                window.Game.audioManager.playSound('door_close', 0.7);
            }
        }

        driveUpdate(deltaTime) {
            const v = this.playerVehicle;
            if (!v || v.isDestroyed || !window.Game) return;

            const keys = window.Game.keys || {};
            const isW = keys['KeyW'] || keys['w'] || keys['ArrowUp'];
            const isS = keys['KeyS'] || keys['s'] || keys['ArrowDown'];
            const isA = keys['KeyA'] || keys['a'] || keys['ArrowLeft'];
            const isD = keys['KeyD'] || keys['d'] || keys['ArrowRight'];
            const isSpace = keys['Space'] || keys[' '];
            const isShift = keys['ShiftLeft'] || keys['ShiftRight'];

            // 1. Rail Vehicles Driving (Train & Tram)
            if (v.isOnRails) {
                const waypoints = v.type === 'tram' ? this.tramWaypoints : this.trainWaypoints;
                if (isW) {
                    v.speed = Math.min(v.maxSpeed, v.speed + v.acceleration * deltaTime);
                } else if (isS) {
                    v.speed = Math.max(-v.maxSpeed * 0.4, v.speed - v.acceleration * 1.5 * deltaTime);
                } else {
                    v.speed *= Math.max(0, 1.0 - deltaTime * 0.8);
                }

                this.updateRailVehicleMovement(v, waypoints, deltaTime);
                v.updateHUD();
                this.updateCameraFollow(v, deltaTime);
                return;
            }

            // 2. Biplane Flight Model
            if (v.isAircraft) {
                // Throttle control
                if (isSpace) {
                    v.throttle = Math.min(1.0, v.throttle + deltaTime * 0.5);
                } else if (isShift) {
                    v.throttle = Math.max(0.0, v.throttle - deltaTime * 0.5);
                }

                // Airspeed proportional to throttle
                const targetSpeed = v.throttle * v.maxSpeed;
                v.speed = THREE.MathUtils.lerp(v.speed, targetSpeed, deltaTime * 2.0);

                // Pitch (W / S)
                if (isW) {
                    v.pitch = Math.max(-Math.PI / 4, v.pitch - deltaTime * 1.2);
                } else if (isS) {
                    v.pitch = Math.min(Math.PI / 4, v.pitch + deltaTime * 1.2);
                } else {
                    v.pitch *= Math.max(0, 1.0 - deltaTime * 2.0);
                }

                // Roll & Yaw (A / D)
                if (isA) {
                    v.roll = Math.min(Math.PI / 3, v.roll + deltaTime * 1.5);
                    v.yaw += deltaTime * 1.0;
                } else if (isD) {
                    v.roll = Math.max(-Math.PI / 3, v.roll - deltaTime * 1.5);
                    v.yaw -= deltaTime * 1.0;
                } else {
                    v.roll *= Math.max(0, 1.0 - deltaTime * 3.0);
                }

                // Lift vs Gravity
                const forwardDir = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(v.pitch, v.yaw, v.roll));
                const lift = Math.max(0, (v.speed / 20.0) * 9.8);
                const gravity = 9.8;
                const verticalVel = (lift - gravity) * 0.4 + (v.pitch * v.speed * 0.3);

                v.mesh.rotation.set(v.pitch, v.yaw, v.roll);
                v.mesh.position.addScaledVector(forwardDir, v.speed * 0.44704 * deltaTime);
                v.mesh.position.y = Math.max(1.2, v.mesh.position.y + verticalVel * deltaTime);

                if (v.physicsBody) {
                    v.physicsBody.position.copy(v.mesh.position);
                    v.physicsBody.quaternion.copy(v.mesh.quaternion);
                }

                v.updateHUD();
                return;
            }

            // 3. Ground Vehicles (Automobile, Bicycle, Carriage, Omnibus, Truck)
            // Acceleration & Braking
            if (isW) {
                v.speed = Math.min(v.maxSpeed, v.speed + v.acceleration * deltaTime);
            } else if (isS) {
                if (v.speed > 1.0) {
                    v.speed = Math.max(0, v.speed - v.acceleration * 2.2 * deltaTime); // Braking
                } else {
                    v.speed = Math.max(-v.maxSpeed * 0.4, v.speed - v.acceleration * deltaTime); // Reverse
                }
            } else {
                // Natural deceleration friction
                v.speed *= Math.max(0, 1.0 - deltaTime * 1.2);
            }

            if (isSpace) {
                // Handbrake
                v.speed *= Math.max(0, 1.0 - deltaTime * 4.5);
            }

            // Steering
            const steerFactor = (v.speed / v.maxSpeed);
            if (isA) {
                v.steerAngle = Math.min(0.55, v.steerAngle + deltaTime * 2.5);
                v.mesh.rotation.y += v.handling * steerFactor * deltaTime * 1.8;
            } else if (isD) {
                v.steerAngle = Math.max(-0.55, v.steerAngle - deltaTime * 2.5);
                v.mesh.rotation.y -= v.handling * steerFactor * deltaTime * 1.8;
            } else {
                v.steerAngle *= Math.max(0, 1.0 - deltaTime * 5.0);
            }

            // Bicycle tilt lean on turns
            if (v.type === 'bicycle') {
                const targetLean = -v.steerAngle * Math.min(1.0, Math.abs(v.speed) / 8.0) * 0.6;
                v.mesh.rotation.z = THREE.MathUtils.lerp(v.mesh.rotation.z, targetLean, deltaTime * 8.0);
            }

            // Move forward along vehicle heading
            const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), v.mesh.rotation.y);
            const moveStep = forward.multiplyScalar(v.speed * 0.44704 * deltaTime);
            const movementDirection = moveStep.lengthSq() > 0
                ? moveStep.clone().normalize()
                : forward;
            const clearance = v.type === 'omnibus' || v.type === 'steam_truck' ? 3.8 : 2.4;
            this._vehicleRaycaster.set(
                new THREE.Vector3(v.mesh.position.x, v.mesh.position.y + 0.6, v.mesh.position.z),
                movementDirection
            );
            this._vehicleRaycaster.near = 0.2;
            this._vehicleRaycaster.far = clearance + moveStep.length();
            const hits = this._vehicleObstacles.length
                ? this._vehicleRaycaster.intersectObjects(this._vehicleObstacles, true)
                : [];
            if (hits.length && hits[0].distance < this._vehicleRaycaster.far) {
                v.speed = 0;
            } else {
                v.mesh.position.add(moveStep);
            }

            // Ground clamping
            v.mesh.position.y = Math.max(0.8, v.mesh.position.y);

            // Synchronize physics body
            if (v.physicsBody) {
                v.physicsBody.position.copy(v.mesh.position);
                v.physicsBody.quaternion.copy(v.mesh.quaternion);
            }

            v.updateHUD();

            // Third-person Driving Camera Follow
            this.updateCameraFollow(v, deltaTime);
        }

        updateCameraFollow(vehicle, deltaTime) {
            if (!window.Game || !window.Game.camera) return;

            const cam = window.Game.camera;
            const rearDist = vehicle.type === 'biplane' ? 12.0 : (vehicle.type === 'omnibus' ? 10.0 : 7.0);
            const height = vehicle.type === 'biplane' ? 4.0 : 3.2;

            const camOffset = new THREE.Vector3(0, height, -rearDist).applyQuaternion(vehicle.mesh.quaternion);
            const targetCamPos = vehicle.mesh.position.clone().add(camOffset);

            cam.position.lerp(targetCamPos, deltaTime * 6.0);
            cam.lookAt(vehicle.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
        }

        updateRailVehicleMovement(vehicle, waypoints, deltaTime) {
            if (!waypoints || waypoints.length < 2) return;

            const totalSegments = waypoints.length - 1;
            const speedFactor = (vehicle.speed * 0.44704) / 100.0;
            vehicle.railProgress += speedFactor * vehicle.railDirection * deltaTime;

            // Ping-pong at ends of line
            if (vehicle.railProgress >= totalSegments) {
                vehicle.railProgress = totalSegments;
                vehicle.railDirection = -1;
            } else if (vehicle.railProgress <= 0) {
                vehicle.railProgress = 0;
                vehicle.railDirection = 1;
            }

            const segIndex = Math.min(totalSegments - 1, Math.floor(vehicle.railProgress));
            const segAlpha = vehicle.railProgress - segIndex;

            const pA = waypoints[segIndex];
            const pB = waypoints[segIndex + 1];

            const x = THREE.MathUtils.lerp(pA.x, pB.x, segAlpha);
            const z = THREE.MathUtils.lerp(pA.z, pB.z, segAlpha);

            vehicle.mesh.position.x = x;
            vehicle.mesh.position.z = z;

            // Orient towards track tangent
            const dx = pB.x - pA.x;
            const dz = pB.z - pA.z;
            const angle = Math.atan2(dx, dz) + (vehicle.railDirection < 0 ? Math.PI : 0);
            vehicle.mesh.rotation.y = angle;

            if (vehicle.physicsBody) {
                vehicle.physicsBody.position.copy(vehicle.mesh.position);
                vehicle.physicsBody.quaternion.copy(vehicle.mesh.quaternion);
            }
        }

        updateNPCDriving(vehicle, deltaTime) {
            if (vehicle.isDestroyed || !vehicle.isNPC) return;
            if (!vehicle.roadNode) {
                this.placeNPCOnRoad(vehicle, vehicle.mesh.position.x, vehicle.mesh.position.z);
                if (!vehicle.roadNode) return;
            }

            let wp = vehicle.targetWaypoint;
            if (!wp) {
                this.advanceNPCWaypoint(vehicle);
                wp = vehicle.targetWaypoint;
            }
            if (!wp) return;

            let dx = wp.x - vehicle.mesh.position.x;
            let dz = wp.z - vehicle.mesh.position.z;
            let dist = Math.hypot(dx, dz);
            if (dist < 1.5) {
                vehicle.roadPreviousNode = vehicle.roadNode;
                vehicle.roadNode = wp;
                this.advanceNPCWaypoint(vehicle);
                wp = vehicle.targetWaypoint;
                if (!wp) return;
                dx = wp.x - vehicle.mesh.position.x;
                dz = wp.z - vehicle.mesh.position.z;
                dist = Math.hypot(dx, dz);
            }

            const axisX = Math.abs(dx) >= Math.abs(dz);
            const direction = axisX
                ? new THREE.Vector3(Math.sign(dx), 0, 0)
                : new THREE.Vector3(0, 0, Math.sign(dz));
            vehicle.mesh.rotation.y = Math.atan2(direction.x, direction.z);

            let shouldSlow = false;
            if (window.Game && window.Game.player && window.Game.player.mesh) {
                const pPos = window.Game.player.mesh.position;
                const distToPlayer = vehicle.mesh.position.distanceTo(pPos);
                shouldSlow = distToPlayer < 9.0;
            }

            if (!shouldSlow) {
                shouldSlow = this.vehicles.some(other =>
                    other !== vehicle &&
                    !other.isDestroyed &&
                    !other.isOnRails &&
                    Math.hypot(
                        other.mesh.position.x - vehicle.mesh.position.x,
                        other.mesh.position.z - vehicle.mesh.position.z
                    ) < 6
                );
            }

            const targetSpeed = shouldSlow ? 0 : vehicle.maxSpeed * 0.55;
            vehicle.speed = THREE.MathUtils.lerp(vehicle.speed, targetSpeed, deltaTime * 2.0);

            const step = Math.min(dist, vehicle.speed * 0.44704 * deltaTime);
            if (axisX) vehicle.mesh.position.x += direction.x * step;
            else vehicle.mesh.position.z += direction.z * step;
            vehicle.mesh.position.y = window.Game.worldManager.getTerrainHeightAt(
                vehicle.mesh.position.x, vehicle.mesh.position.z
            ) + 0.5;

            if (vehicle.physicsBody) {
                vehicle.physicsBody.position.copy(vehicle.mesh.position);
                vehicle.physicsBody.quaternion.copy(vehicle.mesh.quaternion);
                vehicle.physicsBody.aabbNeedsUpdate = true;
            }
        }

        checkNearbyVehicles() {
            if (!window.Game || !window.Game.player || !window.Game.player.mesh) return;

            if (this.playerVehicle) {
                window.Game.nearbyVehicle = null;
                return;
            }

            const pPos = window.Game.player.mesh.position;
            let closest = null;
            let minDist = 9.0;

            this.vehicles.forEach((v) => {
                if (v.isDestroyed || v.isOccupied) return;
                const d = v.mesh.position.distanceTo(pPos);
                if (d < minDist) {
                    minDist = d;
                    closest = v;
                }
            });

            window.Game.nearbyVehicle = closest;

            // Update interaction prompt in UI
            const prompt = document.getElementById('interactionPrompt');
            const promptText = document.getElementById('promptText');
            if (prompt && promptText) {
                if (closest) {
                    promptText.innerText = `Drive ${closest.name}`;
                    prompt.classList.remove('hidden');
                } else if (!window.Game.nearbyShop && !window.Game.nearbyBuilding) {
                    prompt.classList.add('hidden');
                }
            }
        }

        update(deltaTime) {
            deltaTime = Math.min(deltaTime || 0.016, 0.1);

            // 1. Update Player Driving
            if (this.playerVehicle) {
                this.driveUpdate(deltaTime);
            }

            // 2. Update All Vehicles (Physics, Wheels, Horses, Particles, NPC AI)
            this.vehicles.forEach((v) => {
                if (v.isOccupied && v.isPlayerDriving) {
                    // Handled in driveUpdate
                } else if (v.isOnRails) {
                    // Automated rail movement
                    v.speed = v.maxSpeed * 0.6;
                    const waypoints = v.type === 'tram' ? this.tramWaypoints : this.trainWaypoints;
                    this.updateRailVehicleMovement(v, waypoints, deltaTime);
                } else if (v.isNPC) {
                    this.updateNPCDriving(v, deltaTime);
                }

                v.updateWheelsAndHorses(deltaTime);
                v.updateParticles(deltaTime);
            });

            // 3. Check for Nearby Vehicles
            this.checkNearbyVehicles();
        }
    }

    // Expose globally on window
    window.Vehicle = Vehicle;
    window.VehicleManager = VehicleManager;

    // Attach to Game global if already present
    if (window.Game) {
        window.Game.vehicleManager = new VehicleManager();
        window.Game.vehicles = window.Game.vehicleManager.vehicles;
    }
})();
