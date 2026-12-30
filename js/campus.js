/*
 * BIL Qostanay — 3D campus.
 * Buildings come from the beta model (3d_bil_lyceum_model); this file adds the
 * real-time sky (sun position over Qostanay), seasons, weather and the visitor UI.
 * Axes: +X = east, -Z = north, 1 unit = 1 metre.
 */
(function () {
'use strict';

const QOSTANAY = { lat: 53.2198, lon: 63.6354, tz: 'Asia/Qostanay' };
// Compass bearing of the model's -Z axis ("back" of the campus). From the satellite photo: the avenue (+X) runs to ~31°.
const MODEL_UP_BEARING = 301;

let scene, camera, renderer, controls, container;
let barrierArm, gateLeaves, isBarrierOpen = false;
let sunFocus = null, sunLight, ambientLight, hemiLight, moonLight;
const windowMaterials = [];
const streetLights = [];
const deciduousCrowns = [];
const snowOnly = [];
const objectGroups = {};
const mats = {};

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Camera fly-to: only active right after a preset is chosen, so it never fights the user's drag.
let flying = false;
const flyAim = new THREE.Vector3();
const targetCamPos = new THREE.Vector3(0, 85, 120);
const targetCamLook = new THREE.Vector3(0, 4, 0);

const campusConfig = {
    block1: {
        name: "1. Бірінші корпус (48.85м × 18.90м, Спортзал)",
        posX: -63.75,
        posZ: -6.45,
        rotY: 0,
        width: 48.85,
        depth: 18.9,
        height: 10.8,
        default: { posX: -63.75, posZ: -6.45, rotY: 0 }
    },
    entrance: {
        name: "2. Басты кіреберіс",
        posX: -45,
        posZ: 3,
        rotY: 0,
        width: 11,
        depth: 4,
        height: 4.8,
        default: { posX: -45, posZ: 3, rotY: 0 }
    },
    addition: {
        name: "3. Қосымша корпус (15×17.6м)",
        posX: -31.825,
        posZ: -9.6,
        rotY: 0,
        width: 15,
        depth: 17.6,
        height: 8.2,
        default: { posX: -31.825, posZ: -9.6, rotY: 0 }
    },
    block2: {
        name: "4. Екінші корпус (12.65×55.4м, 4 қабат)",
        posX: -18,
        posZ: -7.5,
        rotY: 0,
        width: 12.65,
        depth: 55.4,
        height: 15.5,
        default: { posX: -18, posZ: -7.5, rotY: 0 }
    },
    dormitory: {
        name: "5. Жатақхана (78×16м, 5 қабат)",
        posX: 44,
        posZ: 12,
        rotY: 0,
        width: 78,
        depth: 16,
        height: 15.2,
        default: { posX: 44, posZ: 12, rotY: 0 }
    },
    football: {
        name: "6. Футбол алаңы (40×20м)",
        posX: 35.5,
        posZ: -20.5,
        rotY: 0,
        width: 40,
        depth: 20,
        height: 2.2,
        default: { posX: 35.5, posZ: -20.5, rotY: 0 }
    },
    workout: {
        name: "7. ТРЕНАЖЕР аймағы (10×20м)",
        posX: 6,
        posZ: -21.5,
        rotY: 0,
        width: 10,
        depth: 20,
        height: 2.6,
        default: { posX: 6, posZ: -21.5, rotY: 0 }
    },
    basketball: {
        name: "8. Баскетбол алаңы (28м × 15м)",
        posX: 24,
        posZ: -47.5,
        rotY: 0,
        width: 28,
        depth: 15,
        height: 3.5,
        default: { posX: 24, posZ: -47.5, rotY: 0 }
    },
    volleyball: {
        name: "9. Волейбол алаңы (18м × 9м)",
        posX: 52,
        posZ: -47.5,
        rotY: 0,
        width: 18,
        depth: 9,
        height: 3.5,
        default: { posX: 52, posZ: -47.5, rotY: 0 }
    },
    warehouse: {
        name: "10. Арқа қойма ғимараты (44м × 14м)",
        posX: -63,
        posZ: -39,
        rotY: 0,
        width: 44,
        depth: 14,
        height: 6.5,
        default: { posX: -63, posZ: -39, rotY: 0 }
    },
    oct_gazebo: {
        name: "11. Сегіз қырлы беседка (Саябақ)",
        posX: -73.5,
        posZ: 22,
        rotY: 0,
        width: 7.5,
        depth: 7.5,
        height: 4.2,
        default: { posX: -73.5, posZ: 22, rotY: 0 }
    },
    rect_gazebo: {
        name: "12. Төртбұрышты күрке (Алаң мен жатақхана артындағы жол арасы)",
        posX: 17.1,
        posZ: -4.7,
        rotY: 0,
        width: 2.8,
        depth: 2.9,
        height: 2.9,
        default: { posX: 17.1, posZ: -4.7, rotY: 0 }
    },
    sign: {
        name: "13. «I ❤ BIL» 3D стеласы",
        posX: -53.5,
        posZ: 18,
        rotY: 90,
        width: 7.5,
        depth: 2.0,
        height: 2.6,
        default: { posX: -53.5, posZ: 18, rotY: 90 }
    },
    kpp: {
        name: "14. КПП күзет үйшігі және шлагбаум",
        posX: -54.5,
        posZ: 41,
        rotY: 0,
        width: 4.0,
        depth: 4.0,
        height: 4.8,
        default: { posX: -54.5, posZ: 41, rotY: 0 }
    }
};

function createMaterials() {
    // Grounds & Pavements
    mats.grass = new THREE.MeshStandardMaterial({ color: 0x2e6b3e, roughness: 0.9, metalness: 0.05 });
    mats.footballTurf = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    mats.tartanWorkout = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.7 });
    mats.asphalt = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });
    mats.highwayAsphalt = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    mats.concrete = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.6 });
    mats.curb = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, roughness: 0.5 });
    mats.plazaTile = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });

    // Sports courts materials
    mats.basketballCourt = new THREE.MeshStandardMaterial({ color: 0x75685c, roughness: 0.95 }); // old, faded asphalt
    mats.basketballKey = new THREE.MeshStandardMaterial({ color: 0x6f7f95, roughness: 0.95 });   // faded key
    mats.volleyballCourt = new THREE.MeshStandardMaterial({ color: 0x6d7570, roughness: 0.95 });  // old asphalt court

    // Cladding & Architecture
    mats.graphiteBlack = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.2 });
    mats.slateGrey = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.15 });
    mats.brightOrange = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.15 });
    mats.yellowCanopy = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.1 });
    mats.beigeCanopy = new THREE.MeshStandardMaterial({ color: 0xd6c9a8, roughness: 0.5 });
    mats.signLetter = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, emissive: 0x000000 });
    mats.signHeart = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, emissive: 0x000000 });
    mats.signBase = new THREE.MeshStandardMaterial({ color: 0x1f3d2b, roughness: 0.6 });
    mats.whiteTrim = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    mats.flatRoof = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
    mats.warehouseRoof = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.3 }); // Corrugated metal
    mats.warehouseDoor = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.4 });
    
    // Hipped Red Tile Roof
    mats.redHippedRoof = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.42, metalness: 0.12 });

    // Dormitory walls & plinth
    mats.dormRoof = new THREE.MeshStandardMaterial({ color: 0x6e2a33, roughness: 0.5, metalness: 0.1 });
    mats.dormWall = new THREE.MeshStandardMaterial({ color: 0xe3cd9c, roughness: 0.65 });
    mats.porchBand = new THREE.MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.5 });
    mats.porchGlass = new THREE.MeshStandardMaterial({ color: 0x24343a, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.6 });
    mats.dormPlinth = new THREE.MeshStandardMaterial({ color: 0x5c1c22, roughness: 0.55 });

    // Gazebos Wood & Roof
    mats.gazeboWood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    mats.gazeboFloor = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.7 });
    mats.gazeboRoof = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.5 });

    // Window Materials (Ultra-realistic: Depth, Reflection, Blinds)
    mats.windowSill = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25 });
    mats.blindsInterior = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.6 }); // Horizontal blinds
    mats.glass = new THREE.MeshStandardMaterial({
        color: 0x4f86b5,
        metalness: 0.35,
        roughness: 0.12,
        emissive: 0x000000
    });
    mats.glassLit = mats.glass.clone();
    mats.glassLitCool = mats.glass.clone();
    windowMaterials.push(mats.glass, mats.glassLit, mats.glassLitCool);

    mats.gymGlass = new THREE.MeshStandardMaterial({
        color: 0x5b93c4,
        metalness: 0.35,
        roughness: 0.1,
        emissive: 0x000000
    });
    mats.gymGlassLit = mats.gymGlass.clone();
    windowMaterials.push(mats.gymGlass, mats.gymGlassLit);

    // КПП & Details
    const siding = document.createElement('canvas');
    siding.width = 4; siding.height = 32;
    const sg = siding.getContext('2d');
    sg.fillStyle = '#fff'; sg.fillRect(0, 0, 4, 32);
    sg.fillStyle = '#b9bcc0'; sg.fillRect(0, 28, 4, 4);
    const sidingTex = new THREE.CanvasTexture(siding);
    sidingTex.wrapS = sidingTex.wrapT = THREE.RepeatWrapping;
    sidingTex.repeat.set(1, 16);
    sidingTex.anisotropy = 4;
    mats.kppWall = new THREE.MeshStandardMaterial({ color: 0xf3f1ea, map: sidingTex, roughness: 0.5 });
    mats.kppPlinth = new THREE.MeshStandardMaterial({ color: 0x4a7ba6, roughness: 0.8 });
    mats.kppBlueRoof = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.2 });
    mats.bushGreen = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
    mats.treeTrunk = new THREE.MeshStandardMaterial({ color: 0x5b4a3c, roughness: 0.9 });
    mats.birchTrunk = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    mats.treeLeaves = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });
    mats.pineLeaves = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.75 });
    mats.metalFence = new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.8, roughness: 0.2 });
    mats.pitchFence = new THREE.MeshStandardMaterial({ color: 0x1f5a41, roughness: 0.6 });
    mats.chainlinkFence = new THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true, transparent: true, opacity: 0.4 });
    mats.sportsYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.3 });

    // Seasonal-only materials
    mats.outerGrass = new THREE.MeshStandardMaterial({ color: 0x1f4b2c, roughness: 0.95 });
    mats.snow = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

    mats.lampHead = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, emissive: 0x000000 });
    mats.headlight = new THREE.MeshStandardMaterial({ color: 0xfefce8, emissive: 0x000000 });
    mats.taillight = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0x000000 });
    mats.nbRoof = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, vertexColors: true });
    mats.cloud = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92, depthWrite: false });

    // Vehicles
    mats.roomWall = new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.8 });      // the dormitory's; the school's are in schoolMats
    mats.roomFloor = new THREE.MeshStandardMaterial({ color: 0xd9c4a0, roughness: 0.7 });
    mats.carSilver = new THREE.MeshStandardMaterial({ color: 0xc0c4ca, metalness: 0.7, roughness: 0.3 });
    mats.carBlue = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.6, roughness: 0.3 });
    mats.carBeige = new THREE.MeshStandardMaterial({ color: 0xcdbb94, metalness: 0.4, roughness: 0.35 });
    mats.carRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.6, roughness: 0.25 });
    mats.carWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.3, roughness: 0.3 });
    mats.carGlass = carParts.window = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.6, roughness: 0.15 });
    mats.carDark = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.25 });

    // Facades get their own copies, so the panel pattern stays off cars and gym machines
    mats.panelBlack = mats.graphiteBlack.clone();
    mats.panelOrange = mats.brightOrange.clone();
    mats.panelGrey = mats.slateGrey.clone();
    mats.warehouseWall = mats.slateGrey.clone();
    Object.entries(SURFACES).forEach(([kind, keys]) => keys.forEach(k => surface(mats[k], kind)));
}

// Effects can be compared or switched off from the address: ?off=textures
const FX_OFF = (new URLSearchParams(location.search).get('off') || '').split(',');
const SURFACES = {
    asphalt: ['asphalt', 'basketballCourt', 'volleyballCourt'],
    concrete: ['concrete'],
    ground: ['grass', 'outerGrass', 'footballTurf', 'tartanWorkout'],
    roof: ['flatRoof', 'redHippedRoof', 'dormRoof', 'warehouseRoof', 'nbRoof'],
    panel: ['panelBlack', 'panelOrange', 'panelGrey'],
    siding: ['dormWall', 'dormPlinth'],
    ribbed: ['porchBand'],
    plaster: ['warehouseWall']
};
const surface = (mat, kind) => { if (!FX_OFF.includes('textures')) BILSurfaces.apply(mat, kind, !FX_OFF.includes('relief')); };

// =========================================================================
// 1. TERRITORY BASE & CORRECT SATELLITE ROADWAYS
// =========================================================================
// Roads and footpaths are traced from the user's road plan (tools/road-plan.png, 4.5 px/m)
// by tools/plan_ground.py into two masks laid on the ground 1:1.
const AVENUE_E = 222; // Kurgan street: the avenue's northern half ends here
const PLAN_GROUND = { x0: -106.56, x1: 100.56, z0: -58.06, z1: 95.28 };

function buildTerritoryAndRoadways() {
    // Campus ground inside the fence: x -105.5..100, z -56.5..44.6
    const terr = new THREE.Mesh(new THREE.PlaneGeometry(205.5, 101.1), mats.grass);
    terr.rotation.x = -Math.PI / 2;
    terr.position.set(-2.75, 0, -5.95);
    terr.receiveShadow = true;
    scene.add(terr);

    const outer = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), mats.outerGrass);
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = -0.01;
    outer.receiveShadow = true;
    scene.add(outer);

    // Lawns are the lowest layer: drawn first and without depth, so rounding on these huge planes can never hide the roads
    [outer, terr].forEach((m, i) => { m.renderOrder = i - 2; m.material.depthWrite = false; });

    const flat = (mat, x1, x2, z1, z2, y = 0.02) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
        m.receiveShadow = true;
        scene.add(m);
        return m;
    };

    // The plan itself: asphalt where it draws roads, concrete where it draws footpaths and pavements
    const G = PLAN_GROUND, loader = new THREE.TextureLoader();
    [[ROOT + 'images/ground-road.png', 'asphalt', 0.02], [ROOT + 'images/ground-walk.png', 'concrete', 0.03]].forEach(([src, kind, y]) => {
        const m = mats[kind].clone();
        surface(m, kind);          // clone() does not copy the shader patch
        m.alphaMap = loader.load(src);
        m.alphaTest = 0.5;
        flat(m, G.x0, G.x1, G.z0, G.z1, y);
    });

    // The avenue continues past the plan's edges, with the same cross-section.
    // East of Kurgan street only the southern carriageway goes on.
    for (const [xa, xb] of [[-650, G.x0], [G.x1, AVENUE_E]]) {
        flat(mats.asphalt, xa, xb, 57.7, 59.7);   // bus lane
        flat(mats.asphalt, xa, xb, 60.8, 71.7);   // westbound
    }
    for (const [xa, xb] of [[-650, G.x0], [G.x1, 550]]) {
        flat(mats.asphalt, xa, xb, 76.4, 84.6);   // eastbound
        flat(mats.concrete, xa, xb, 85, 87.5);    // far pavement
    }
    flat(mats.asphalt, G.x1, AVENUE_E, 49.3, 53.1);    // service road east of the campus
    flat(mats.concrete, G.x1, AVENUE_E, 47.3, 48.9);

    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let x = -375; x < 375; x += 8) {
        if (x > 44 && x < 58) continue;            // zebra crossing (drawn on the plan)
        for (const lz of x < AVENUE_E - 8 ? [64.4, 68.1, 80.5] : [80.5]) flat(whiteLineMat, x, x + 4.5, lz - 0.12, lz + 0.12, 0.05);
    }

    // kerbs of the yard and the road behind the dormitory
    [[10.4, 10.55, -11.5, -2.2], [10.4, 99.5, -2.35, -2.2], [-0.5, 10.55, -11.55, -11.4], [6.5, 99.5, 0.9, 1.05]].forEach(([xa, xb, za, zb]) => {
        const kerb = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, 0.12, zb - za), mats.concrete);
        kerb.position.set((xa + xb) / 2, 0.06, (za + zb) / 2);
        scene.add(kerb);
    });

    buildBusStop(-8.6, 49.6);
}

function buildBusStop(x, z) {
    const g = new THREE.Group();
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6, 0.15, 1.8), mats.kppBlueRoof);
    roof.position.y = 2.6;
    const back = new THREE.Mesh(new THREE.BoxGeometry(6, 2.1, 0.08), mats.glass);
    back.position.set(0, 1.3, -0.8);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 0.45), mats.whiteTrim);
    bench.position.set(0, 0.5, -0.5);
    g.add(roof, back, bench);
    for (const px of [-2.9, 2.9]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), mats.metalFence);
        post.position.set(px, 1.3, -0.8);
        g.add(post);
    }
    g.traverse(o => { o.castShadow = true; });
    g.position.set(x, 0, z);
    scene.add(g);
}

function createCurb(x, y, z, w, d) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), mats.curb);
    curb.position.set(x, y, z);
    scene.add(curb);
}

// =========================================================================
// BUILD ALL INTERACTIVE OBJECTS
// =========================================================================
// Phones: a building's windows, sills and panels are thousands of small meshes, and each costs a draw call. Those of one
// material are joined into pieces of one floor by 8 m, small enough to be skipped off screen and to fly in on tour.html.
function joinSmallParts(group) {
    group.updateMatrixWorld(true);
    const home = group.matrixWorld.clone().invert(), box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3(), sets = new Map();
    const moves = o => { for (; o !== group; o = o.parent) if (o.name || !o.visible || snowOnly.includes(o)) return true; return false; };   // doors are found by name
    group.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.children.length || Array.isArray(o.material) || !o.geometry.attributes.uv || moves(o)) return;
        box.setFromObject(o).getSize(size); box.getCenter(mid);
        if (size.y > 4 || Math.max(size.x, size.z) > 10) return;       // walls and roofs stay as they are
        const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, Math.floor(mid.x / 8), Math.floor(mid.y / 3.6), Math.floor(mid.z / 8)].join();
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(o);
    });
    sets.forEach(list => {
        if (list.length < 2) return;
        const parts = list.map(o => {
            const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
            return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(home, o.matrixWorld));
        });
        const joined = new THREE.BufferGeometry();
        for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2]]) {
            const all = new Float32Array(parts.reduce((sum, g) => sum + g.attributes[name].array.length, 0));
            let at = 0;
            parts.forEach(g => { all.set(g.attributes[name].array, at); at += g.attributes[name].array.length; });
            joined.setAttribute(name, new THREE.BufferAttribute(all, n));
        }
        joined.computeBoundingBox();
        joined.boundingBox.getCenter(mid);
        joined.translate(-mid.x, -mid.y, -mid.z);
        const { material, castShadow, receiveShadow, renderOrder } = list[0], mesh = new THREE.Mesh(joined, material);
        Object.assign(mesh, { castShadow, receiveShadow, renderOrder });
        mesh.position.copy(mid);
        list.forEach(o => o.parent.remove(o));
        group.add(mesh);
    });
}

function buildAllInteractiveObjects() {
    objectGroups['block1'] = createBlock1Group();
    applyConfigToGroup('block1');
    scene.add(objectGroups['block1']);

    objectGroups['entrance'] = createEntranceGroup();
    applyConfigToGroup('entrance');
    scene.add(objectGroups['entrance']);

    objectGroups['addition'] = createAdditionGroup();
    applyConfigToGroup('addition');
    scene.add(objectGroups['addition']);

    objectGroups['block2'] = createBlock2Group();
    applyConfigToGroup('block2');
    scene.add(objectGroups['block2']);

    objectGroups['dormitory'] = createDormitoryGroup();
    applyConfigToGroup('dormitory');
    scene.add(objectGroups['dormitory']);

    objectGroups['football'] = createFootballGroup();
    applyConfigToGroup('football');
    scene.add(objectGroups['football']);

    objectGroups['workout'] = createWorkoutGroup();
    applyConfigToGroup('workout');
    scene.add(objectGroups['workout']);

    // NEW: Basketball Court
    objectGroups['basketball'] = createBasketballGroup();
    applyConfigToGroup('basketball');
    scene.add(objectGroups['basketball']);

    // NEW: Volleyball Court
    objectGroups['volleyball'] = createVolleyballGroup();
    applyConfigToGroup('volleyball');
    scene.add(objectGroups['volleyball']);

    // NEW: Rear Warehouse
    objectGroups['warehouse'] = createWarehouseGroup();
    applyConfigToGroup('warehouse');
    scene.add(objectGroups['warehouse']);

    // UPGRADED: Octagonal Gazebo in Park
    objectGroups['oct_gazebo'] = createOctagonalGazeboGroup();
    applyConfigToGroup('oct_gazebo');
    scene.add(objectGroups['oct_gazebo']);

    // UPGRADED: Rectangular Gazebo
    objectGroups['rect_gazebo'] = createRectangularGazeboGroup();
    applyConfigToGroup('rect_gazebo');
    scene.add(objectGroups['rect_gazebo']);

    // "I Love BIL" Sign
    objectGroups['sign'] = createSignGroup();
    applyConfigToGroup('sign');
    scene.add(objectGroups['sign']);

    // КПП Guardhouse
    objectGroups['kpp'] = createKPPGroup();
    applyConfigToGroup('kpp');
    scene.add(objectGroups['kpp']);
    if (BIL_PHONE) ['block1', 'addition', 'block2', 'dormitory'].forEach(k => joinSmallParts(objectGroups[k]));
}

function applyConfigToGroup(key) {
    const cfg = campusConfig[key];
    const grp = objectGroups[key];
    if (!grp || !cfg) return;
    grp.position.set(cfg.posX, 0, cfg.posZ);
    grp.rotation.y = THREE.MathUtils.degToRad(cfg.rotY || 0);
    grp.userData = { key: key, name: cfg.name };
}

// =========================================================================
// REALISTIC WINDOW CREATION (WITH RECESSED DEPTH, SILLS, SASHES, BLINDS)
// =========================================================================
function createClassWindow(group, x, y, z, width, height, orientation) {
    const win = new THREE.Group();

    // 1. Outer frame: four bars around the opening (a solid box here used to hide the glass)
    addFrame(win, width, height, 0.09, 0.2);

    // 2. Window Sill (Отлив подоконника)
    const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, 0.08, 0.28), mats.windowSill);
    sill.position.set(0, -height / 2 - 0.04, 0.05);
    sill.rotation.x = 0.1; // Slanted drainage
    win.add(sill);

    // 3. Realistic Glass Plane (recessed into facade)
    const glass = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), pickGlass(group));
    glass.position.z = -0.04;
    win.add(glass);

    // 4. Horizontal Transom (Фрамуга - top horizontal division as in 2026-08-28 18.43.30.jpg)
    const transomY = height * 0.22;
    const transom = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.12), mats.whiteTrim);
    transom.position.set(0, transomY, 0);
    win.add(transom);

    // 5. Vertical Mullion (dividing bottom part into fixed pane & casement)
    const mullionH = height * 0.65;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, mullionH, 0.12), mats.whiteTrim);
    mullion.position.set(-width * 0.15, -height * 0.14, 0);
    win.add(mullion);

    // 6. Horizontal Blinds (Жалюзи behind the glass for realistic interior look!)
    for (let b = 0; b < 6; b++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(width * 0.95, 0.03, 0.04), mats.blindsInterior);
        slat.position.set(0, height * 0.4 - b * (height * 0.14), -0.08);
        win.add(slat);
    }

    win.position.set(x, y, z);
    if (orientation === 'side_west') win.rotation.y = -Math.PI / 2;
    else if (orientation === 'side_east') win.rotation.y = Math.PI / 2;
    else if (orientation === 'back') win.rotation.y = Math.PI;

    group.add(win);
}

function addFrame(win, width, height, t, depth) {
    for (const sy of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(width + 2 * t, t, depth), mats.whiteTrim);
        bar.position.y = sy * (height + t) / 2;
        win.add(bar);
    }
    for (const sx of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(t, height, depth), mats.whiteTrim);
        bar.position.x = sx * (width + t) / 2;
        win.add(bar);
    }
}

function createGymPanoramicWindow(group, x, y, z, width, height) {
    const win = new THREE.Group();

    // Heavy outer steel frame (bars only, so the glass stays visible)
    addFrame(win, width, height, 0.1, 0.28);

    // Lower Sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.1, 0.32), mats.windowSill);
    sill.position.set(0, -height / 2 - 0.05, 0.06);
    sill.rotation.x = 0.12;
    win.add(sill);

    // Glass pane
    const glass = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.1), Math.random() < 0.5 ? mats.gymGlass : mats.gymGlassLit);
    win.add(glass);

    // Four columns; a low row on top and in the middle, and two narrow sashes that open at the bottom
    const bar = (w, h, bx, by) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), mats.whiteTrim);
        m.position.set(bx, by, 0);
        win.add(m);
    };
    for (const k of [-1, 0, 1]) bar(0.09, height, k * width / 4, 0);
    for (const k of [0.36, 0.01, -0.16]) bar(width, 0.09, 0, k * height);
    for (const k of [-1, 1]) bar(0.07, height * 0.34, k * width * 0.17, -height * 0.33);

    win.position.set(x, y, z);
    group.add(win);
}

// windows and back doors where the floor plans have them (js/floors.js); y = middle of the windows on each floor
function createPlanFacade(grp, k, y) {
    const { width: w, depth: d } = campusConfig[k];
    y.forEach((wy, i) => {
        const plan = ((window.BIL_FLOORS || {})[i + 1] || {})[k] || { windows: [], doors: [] };
        plan.windows.forEach(([x, z, ww, wd, side]) => {
            const xc = x + ww / 2;
            if (side === 'S' && k === 'block1' && i === 1) createGymPanoramicWindow(grp, xc, 7.3, d / 2 + 0.08, ww, 4.4);     // gym and assembly hall
            else if (side === 'S') createClassWindow(grp, xc, wy, d / 2 + 0.08, ww, 1.9, 'front');
            else if (side === 'N') createClassWindow(grp, xc, wy, -d / 2 - 0.08, ww, 1.9, 'back');
            else if (side === 'W') createClassWindow(grp, -w / 2 - 0.08, wy, z + wd / 2, wd, 1.9, 'side_west');
        });
        plan.doors.filter(([, z]) => z < -d / 2 + 0.05).forEach(([x, , ww]) => {
            [[mats.concrete, 0.09, 0.6, 2, 0.18, 1.2], [mats.whiteTrim, 1.33, 0.1, 1.5, 2.3, 0.12], [mats.slateGrey, 1.28, 0.17, 1.25, 2.15, 0.06]].forEach(([mat, py, out, bw, bh, bd]) => {
                const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
                m.position.set(x + ww / 2, py, -d / 2 - out);
                grp.add(m);
            });
        });
    });
}

// =========================================================================
// 2. BLOCK 1 (50x20m, 2 floors Gym/Hall)
// =========================================================================
function createBlock1Group() {
    const grp = new THREE.Group();
    const { width: w, depth: d, height: h } = campusConfig.block1;

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.panelBlack);
    base.position.y = h / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    grp.add(base);

    // as on the photos of the front: graphite plinth and cornice, orange between them
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 8.8, d + 0.1), mats.panelOrange);
    band.position.y = 5.3;
    grp.add(band);

    createPlanFacade(grp, 'block1', [2.3, 7.5]);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.4, d + 0.4), mats.flatRoof);
    parapet.position.y = h + 0.2;
    grp.add(parapet);

    for (let i = 0; i < 4; i++) {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 1.6), mats.slateGrey);
        vent.position.set(-16 + i * 11, h + 0.6, 0);
        grp.add(vent);
    }

    return grp;
}

// =========================================================================
// 3. ENTRANCE
// =========================================================================
function createEntranceGroup() {
    const grp = new THREE.Group();
    const w = 12, d = 4;

    // Three wide steps across the whole entrance
    for (let k = 0; k < 3; k++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(w + 1 - k * 0.4, 0.17, d + 0.6 - k * 0.9), mats.concrete);
        step.position.set(0, 0.085 + k * 0.17, (d + 0.6 - k * 0.9) / 2);
        step.receiveShadow = true;
        grp.add(step);
    }

    // Beige canopy with the school name: Kazakh on the left, English on the right
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), mats.beigeCanopy);
    canopy.position.set(0, 3.9, d / 2);
    canopy.castShadow = true;
    grp.add(canopy);
    createCanopySign(grp, 3.9, d + 0.02, w, 0.9);

    for (const cx of [-w / 2 + 0.3, -0.6, w / 2 - 0.3]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.45, 0.45), mats.whiteTrim);
        col.position.set(cx, 1.72, d - 0.35);
        col.castShadow = true;
        grp.add(col);
    }

    // White plastic glazing on the left: solid panels below, glass above. The door stands where the floor plan has it (DOORWAY).
    const box = (bw, bh, bd, mat, x, y, z, into = grp) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
        m.position.set(x, y, z);
        into.add(m);
    };
    const x0 = -5.5, x1 = -0.83, y0 = 0.51, top = 3.45, panel = 0.8, transom = 2.85;
    const wide = [-3.74, -2.94];                                   // the leaf that opens
    for (const [a, b] of [[x0, wide[0]], [wide[1], x1]]) {
        box(b - a, panel, 0.12, mats.whiteTrim, (a + b) / 2, y0 + panel / 2, 0.1);
        box(b - a, transom - y0 - panel, 0.06, mats.glassLit, (a + b) / 2, (transom + y0 + panel) / 2, 0.1);
        box(b - a, 0.08, 0.16, mats.whiteTrim, (a + b) / 2, y0 + panel, 0.1);
    }
    box(wide[1] - wide[0], transom - y0, 0.02, mats.slateGrey, (wide[0] + wide[1]) / 2, (transom + y0) / 2, 0.07);
    box(x1 - x0, top - transom, 0.06, mats.glassLit, (x0 + x1) / 2, (top + transom) / 2, 0.1);
    for (const y of [transom, top - 0.04]) box(x1 - x0, 0.08, 0.16, mats.whiteTrim, (x0 + x1) / 2, y, 0.1);
    const door = new THREE.Group();
    door.name = 'main-door';
    door.position.set(wide[1], 0, 0.2);
    grp.add(door);
    for (const x of [x0, -4.22, -2.88, -1.85, x1]) box(0.09, top - y0, 0.16, mats.whiteTrim, x, (top + y0) / 2, 0.1);
    // a narrow and a wide leaf: frame, solid lower part, glass above, handles
    for (const [a, b, handle, into] of [[-4.16, -3.76, -3.84, grp], [wide[0] - wide[1], 0, -0.72, door]]) {
        const m = (a + b) / 2, lw = b - a, z = into === door ? 0 : 0.2;
        for (const x of [a + 0.045, b - 0.045]) box(0.09, transom - y0, 0.1, mats.whiteTrim, x, (transom + y0) / 2, z, into);
        for (const y of [y0 + panel, transom - 0.09]) box(lw, 0.11, 0.1, mats.whiteTrim, m, y, z, into);
        box(lw, panel, 0.08, mats.whiteTrim, m, y0 + panel / 2, z, into);
        if (into === door) box(lw, transom - y0 - panel, 0.03, mats.glassLit, m, (transom + y0 + panel) / 2, z, into);
        box(0.035, 0.32, 0.06, mats.slateGrey, handle, y0 + 1.1, z + 0.08, into);
    }
    // the white blind wall on the right
    box(4.95, top - y0, 0.15, mats.whiteTrim, 2.13, (top + y0) / 2, 0.1);

    // Orange frame with a graphite panel, rising just above the roof line
    const pOut = new THREE.Mesh(new THREE.BoxGeometry(5.8, 7.2, 0.5), mats.panelOrange);
    const pIn = new THREE.Mesh(new THREE.BoxGeometry(4.3, 6.0, 0.6), mats.panelBlack);
    pOut.position.set(3.0, 8.0, 0.25);
    pIn.position.set(3.0, 7.9, 0.25);
    grp.add(pOut, pIn);

    // Kazakhstan flag on a short wall bracket by the big hall window
    const bracket = new THREE.Group();
    bracket.position.set(-3.2, 5.4, 0.05);
    bracket.rotation.x = Math.PI / 5;              // leans out from the wall
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4), mats.whiteTrim);
    pole.position.y = 1.2;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mats.yellowCanopy);
    finial.position.y = 2.42;
    flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75, 12, 1), new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(0.77, 1.97, 0);              // hoist (the ornament) along the pole, top at the finial
    flag.userData.base = flag.geometry.attributes.position.array.slice();
    bracket.add(pole, finial, flag);
    grp.add(bracket);

    return grp;
}

let flag = null;
function flagTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#00afca'; x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#fec50c';
    x.beginPath(); x.arc(128, 58, 22, 0, Math.PI * 2); x.fill();
    for (let i = 0; i < 32; i++) {
        const a = i / 32 * Math.PI * 2;
        x.beginPath(); x.moveTo(128 + Math.cos(a) * 26, 58 + Math.sin(a) * 26);
        x.lineTo(128 + Math.cos(a + 0.08) * 36, 58 + Math.sin(a + 0.08) * 36);
        x.lineTo(128 + Math.cos(a - 0.08) * 36, 58 + Math.sin(a - 0.08) * 36); x.fill();
    }
    x.fillRect(110, 96, 36, 6);
    x.fillRect(14, 8, 10, 112);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    return t;
}

// =========================================================================
// 4. ADDITION (size from campusConfig)
// =========================================================================
function createAdditionGroup() {
    const grp = new THREE.Group();
    const { width: w, depth: d, height: h } = campusConfig.addition;

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.panelBlack);
    base.position.y = h / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    grp.add(base);

    // an orange stripe along the windows of each floor, as on the photo of the entrance
    const floors = [2.2, 5.8];
    floors.forEach(y => {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 1.4, d + 0.1), mats.panelOrange);
        band.position.y = y;
        grp.add(band);
    });
    createPlanFacade(grp, 'addition', floors);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), mats.flatRoof);
    parapet.position.y = h + 0.18;
    grp.add(parapet);

    return grp;
}

// =========================================================================
// 5. BLOCK 2 (12.65x55.4m, 4 floors, Hipped Roof & Exact IMG_4103 End Facade)
// =========================================================================
function createBlock2Group() {
    const grp = new THREE.Group();
    const { width: w, depth: d, height: h } = campusConfig.block2;

    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.panelBlack);
    base.position.y = h / 2;
    base.castShadow = true;
    base.receiveShadow = true;
    grp.add(base);

    for (let fl = 0; fl < 4; fl++) {
        const stripeY = 2.2 + fl * 3.6;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 2.5, d + 0.12), mats.panelOrange);
        stripe.position.y = stripeY;
        stripe.castShadow = true;
        grp.add(stripe);

    }

    // South end wall accent (IMG_4103 match)
    const southEndAccent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.74, 0.25), mats.panelOrange);
    southEndAccent.position.set(w * 0.08, h * 0.52, d / 2 + 0.12);
    grp.add(southEndAccent);

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, h), mats.whiteTrim);
    pipe.position.set(w / 2 - 0.2, h / 2, d / 2 + 0.18);
    grp.add(pipe);

    const roofGeo = createHippedRoofGeometry(w + 0.8, 4.2, d + 0.8, 4.5);
    const roof = new THREE.Mesh(roofGeo, mats.redHippedRoof);
    roof.position.y = h;
    roof.castShadow = true;
    grp.add(roof);

    // windows where the floor plans have them (js/floors.js), so the facade matches the rooms view
    for (let fl = 0; fl < 4; fl++) {
        const wy = 2.2 + fl * 3.6;
        const planned = (((window.BIL_FLOORS || {})[fl + 1] || {}).block2 || {}).windows || [];
        planned.forEach(([x, z, ww, wd, side]) => {
            const zc = z + wd / 2;
            if (side === 'W' && fl < 2 && zc > -11 && zc < 7) return;   // behind the connecting block
            if (side === 'W') createClassWindow(grp, -w/2 - 0.08, wy, zc, Math.min(wd, 2.4), 2.0, 'side_west');
            if (side === 'E') createClassWindow(grp, w/2 + 0.08, wy, zc, Math.min(wd, 2.4), 2.0, 'side_east');
        });
    }

    return grp;
}

// =========================================================================
// 6. DORMITORY (78x16m, 5 floors, Hipped Roof & Maroon/Beige Cladding)
// =========================================================================
const DORM_PORCH = { x: 45.4, w: 11.1, d: 5.7 };   // from the photo of the entrance: under the 11th wide window
const DORM_BACK_DOORS = BILDorm.stairs.map(x => +(44 + x).toFixed(2));     // world x: at the two stairwells of the plan (js/dormitory.js)
const DORM_STEPS = { x0: -0.2, x1: 3, h: 0.87, n: 5, tread: 0.3, landing: 1.3 };   // inside the porch, up to the ground floor; x from the middle of the building
function createDormitoryGroup() {
    const grp = new THREE.Group();
    // sizes, rows and columns measured on the photo from the avenue (length 78 m given)
    const w = 78, d = 16, h = 15.2, PLINTH = 3.5;
    const part = (mat, x, y, z, bw, bh, bd) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; grp.add(m); return m; };
    part(mats.dormWall, 0, h / 2, 0, w, h, d);
    part(mats.dormPlinth, 0, PLINTH / 2, 0, w + 0.1, PLINTH, d + 0.1);

    // hipped roof with a small white gable and two vents at each end
    const RISE = 3.2, HIP = 4.8, hl = w / 2 + 0.4, hw = d / 2 + 0.4, GX = 3;
    const roof = new THREE.Mesh(createHippedRoofGeometryEW(w + 0.8, RISE, d + 0.8, HIP), mats.dormRoof);
    roof.position.y = h;
    roof.castShadow = true;
    grp.add(roof);
    const facet = (mat, pts) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, mat);
        m.position.y = h;
        grp.add(m);
    };
    [-1, 1].forEach(k => {
        const x = k * (hl - GX), y = RISE * GX / HIP, z = hw * (1 - y / RISE), top = [x, RISE, 0], end = [k * (hl - HIP), RISE, 0];
        const flip = list => (k < 0 ? list : [list[0], list[2], list[1]]);
        facet(mats.whiteTrim, flip([top, [x, y, -z], [x, y, z]]));
        facet(mats.dormRoof, flip([top, [x, y, z], end]));
        facet(mats.dormRoof, flip([top, end, [x, y, -z]]));
        [-3.4, 3.4].forEach(vz => part(mats.dormRoof, k * (hl - 4.8), h + 2.3, vz, 1.1, 1.3, 1.1));
    });
    // white eaves and downpipes after every third window
    [-1, 1].forEach(k => {
        part(mats.whiteTrim, 0, h - 0.05, k * hw, w + 0.8, 0.14, 0.12);
        part(mats.whiteTrim, k * hl, h - 0.05, 0, 0.12, 0.14, d + 0.8);
        for (let i = 0; i < 7; i++) part(mats.whiteTrim, -28.65 + i * 9.48, h / 2, k * (d / 2 + 0.12), 0.1, h, 0.1);
        [-1, 1].forEach(m => part(mats.dormPlinth, m * (w / 2 - 0.05), h / 2, k * (d / 2 + 0.05), 0.16, h, 0.16));
    });

    // wide white frame; in the wide ones a narrow casement with a small pane above it stands between two fixed panes
    const dormWindow = (x, y, z, ww, turn) => {
        const win = new THREE.Group(), H = 1.2;
        const bar = (mat, bx, by, bz, bw, bh, bd) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); m.position.set(bx, by, bz); win.add(m); };
        addFrame(win, ww, H, 0.15, 0.2);
        bar(pickGlass(), 0, 0, 0.04, ww, H, 0.04);
        const m0 = ww > 1.5 ? -0.13 * ww : -0.5 * ww, m1 = ww > 1.5 ? 0.16 * ww : 0.5 * ww;
        if (ww > 1.5) [m0, m1].forEach(mx => bar(mats.whiteTrim, mx, 0, 0.07, 0.07, H, 0.06));
        bar(mats.whiteTrim, (m0 + m1) / 2, H * 0.17, 0.07, m1 - m0, 0.07, 0.06);
        win.position.set(x, y, z);
        win.rotation.y = turn;
        grp.add(win);
    };
    // the windows of the floor plans (js/dormitory.js)
    for (let f = 1; f <= BILDorm.floors; f++) {
        const wy = 2.32 + (f - 1) * 2.76, { N, S, W, E } = BILDorm.windows(f);
        S.forEach(([x, ww]) => dormWindow(x, wy, d / 2, ww, 0));
        N.forEach(([x, ww]) => dormWindow(x, wy, -d / 2, ww, Math.PI));
        W.forEach(([z, ww]) => dormWindow(-w / 2, wy, z, ww, -Math.PI / 2));
        E.forEach(([z, ww]) => dormWindow(w / 2, wy, z, ww, Math.PI / 2));
    }

    // rear entrances: door, step and a flat canopy on two posts
    DORM_BACK_DOORS.forEach(wx => {
        const x = wx - campusConfig.dormitory.posX, z = -d / 2;
        part(mats.concrete, x, 0.09, z - 1.05, 3.2, 0.18, 2.1);
        part(mats.whiteTrim, x, 1.33, z - 0.1, 1.5, 2.3, 0.12);
        part(mats.slateGrey, x, 1.28, z - 0.17, 1.25, 2.15, 0.06);
        part(mats.whiteTrim, x, 2.85, z - 1.1, 3.4, 0.16, 2.2);
        [-1.4, 1.4].forEach(a => part(mats.metalFence, x + a, 1.45, z - 2.04, 0.09, 2.7, 0.09));
    });

    // main entrance, measured on its photo: a glazed porch between red walls under a deep white ribbed band
    const px = DORM_PORCH.x - campusConfig.dormitory.posX, { w: pw, d: pd } = DORM_PORCH, z0 = d / 2, z1 = d / 2 + pd, TOP = 3.3;
    part(mats.concrete, px, 0.03, z0 + pd / 2, pw, 0.06, pd);
    part(mats.concrete, px - 0.65, 0.05, z1 + 0.35, 8.9, 0.1, 0.7);
    [-1, 1].forEach(k => {
        part(mats.dormPlinth, px + k * (pw / 2 - 0.05), TOP / 2, z0 + pd / 2, 0.1, TOP, pd);
        part(mats.dormPlinth, px + k * (pw / 2 - 0.25), TOP / 2, z1 - 0.05, 0.4, TOP, 0.1);
        part(mats.whiteTrim, px + k * (pw / 2), TOP / 2, z1, 0.09, TOP, 0.09);
        part(mats.whiteTrim, px + k * 4.95, TOP / 2, z1, 0.22, TOP, 0.12);
    });
    part(mats.porchBand, px, TOP + 0.52, z0 + (pd + 0.35) / 2, pw + 0.6, 1.04, pd + 0.35);
    part(mats.whiteTrim, px, TOP + 1.05, z0 + (pd + 0.35) / 2, pw + 0.66, 0.06, pd + 0.41);
    part(mats.dormRoof, px, TOP + 1.07, z0 + pd / 2, pw + 0.3, 0.06, pd - 0.1);
    // the middle door is a leaf of its own: the walk page opens it (startWalk)
    const leaf = new THREE.Group(), LEAF = [-1.07, -0.17];
    leaf.name = 'dorm-door';
    leaf.position.set(px + LEAF[0], 0, z1);
    grp.add(leaf);
    const leafPart = (...a) => { const m = part(...a); m.position.x -= leaf.position.x; m.position.z -= z1; leaf.add(m); return m; };
    const glass = (add, a, b, y0, y1) => { add(mats.porchGlass, px + (a + b) / 2, (y0 + y1) / 2, z1 - 0.02, b - a, y1 - y0, 0.02).castShadow = false; };
    glass(part, -4.85, LEAF[0], 0.05, TOP - 0.05); glass(part, LEAF[1], 4.85, 0.05, TOP - 0.05);
    glass(part, ...LEAF, 2.2, TOP - 0.05); glass(leafPart, ...LEAF, 0.05, 2.2);
    // [x from the middle, width] of the posts, then the bars at the bottom, the middle, above the doors and on top
    [[-3.5, 0.08], [-2.5, 0.08], [-1.79, 0.15], [-1.13, 0.08], [-0.12, 0.08], [1.46, 0.46], [2.74, 0.08], [3.85, 0.08]].forEach(([x, bw]) => part(mats.whiteTrim, px + x, TOP / 2, z1 + 0.01, bw, TOP, 0.1));
    [2.25, TOP - 0.05].forEach(y => part(mats.whiteTrim, px, y, z1, 9.7, 0.08, 0.08));
    [0.06, 0.76].forEach(y => {
        [[-4.85, LEAF[0]], [LEAF[1], 4.85]].forEach(([a, b]) => part(mats.whiteTrim, px + (a + b) / 2, y, z1, b - a, 0.08, 0.08));
        leafPart(mats.whiteTrim, px + (LEAF[0] + LEAF[1]) / 2, y, z1, LEAF[1] - LEAF[0], 0.08, 0.08);
    });
    [[-3.0, part], [-0.62, leafPart]].forEach(([x, add]) => {       // two doors: a frame of their own and a handle
        [-0.45, 0.45].forEach(k => add(mats.whiteTrim, px + x + k, 1.12, z1 + 0.04, 0.1, 2.16, 0.07));
        [0.1, 2.17].forEach(y => add(mats.whiteTrim, px + x, y, z1 + 0.04, 0.9, 0.1, 0.07));
        add(mats.whiteTrim, px + x - 0.36, 1.05, z1 + 0.13, 0.04, 0.36, 0.05);
    });
    // the way from the porch into the building: steps between two rails up to the door of the ground floor
    const st = DORM_STEPS, sw = st.x1 - st.x0, sm = (st.x0 + st.x1) / 2;
    for (let i = 0; i < st.n; i++) part(mats.concrete, sm, st.h * (i + 0.5) / st.n, z0 + (st.landing + st.tread * (st.n - 1 - i)) / 2, sw, st.h / st.n, st.landing + st.tread * (st.n - 1 - i));
    [st.x0, st.x1].forEach(x => { part(mats.whiteTrim, x, st.h + 0.9, z0 + st.landing / 2, 0.05, 0.05, st.landing); [0.05, st.landing].forEach(z => part(mats.whiteTrim, x, st.h + 0.45, z0 + z, 0.05, 0.9, 0.05)); });
    const [dx, dw] = BILDorm.door;
    part(mats.whiteTrim, dx + dw / 2, st.h + 1.05, z0 + 0.08, dw + 0.1, 2.1, 0.08);
    part(mats.slateGrey, dx + dw / 2, st.h + 1.02, z0 + 0.13, dw - 0.15, 1.95, 0.06);

    return grp;
}

// =========================================================================
// 7. FOOTBALL FIELD (40x20m)
// =========================================================================
function createFootballGroup() {
    const grp = new THREE.Group();
    const w = 40, d = 20;

    const turf = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, d + 2), mats.footballTurf);
    turf.rotation.x = -Math.PI / 2;
    turf.position.y = 0.03;
    turf.receiveShadow = true;
    grp.add(turf);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    function addFLine(x1, z1, x2, z2) {
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.sqrt(dx * dx + dz * dz);
        const ang = Math.atan2(dx, dz);
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.22, len), lineMat);
        line.rotation.x = -Math.PI / 2;
        line.rotation.z = -ang;
        line.position.set((x1 + x2) / 2, 0.04, (z1 + z2) / 2);
        grp.add(line);
    }

    const hw = w / 2, hd = d / 2;
    addFLine(-hw, -hd, hw, -hd);
    addFLine(-hw, hd, hw, hd);
    addFLine(-hw, -hd, -hw, hd);
    addFLine(hw, -hd, hw, hd);
    addFLine(0, -hd, 0, hd);

    const cRing = new THREE.Mesh(new THREE.RingGeometry(3.5, 3.75, 24), lineMat);
    cRing.rotation.x = -Math.PI / 2;
    cRing.position.y = 0.04;
    grp.add(cRing);

    createFootballGoal(grp, -hw, 0, 0, Math.PI / 2);
    createFootballGoal(grp, hw, 0, 0, -Math.PI / 2);
    createSportsFence(grp, w + 1, d + 3, 4);

    return grp;
}

// =========================================================================
// 8. WORKOUT ZONE (10x20m)
// =========================================================================
function createWorkoutGroup() {
    const grp = new THREE.Group();
    const w = 10, d = 20;

    const tartan = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.tartanWorkout);
    tartan.rotation.x = -Math.PI / 2;
    tartan.position.y = 0.03;
    tartan.receiveShadow = true;
    grp.add(tartan);

    buildWorkoutBars(grp, -2.5, 0, -4);
    buildWorkoutBars(grp, 2.5, 0, 4);
    buildOutdoorGymMachines(grp, 0, 0, 0);

    return grp;
}

// =========================================================================
// 9. NEW: BASKETBALL COURT (28m x 15m)
// =========================================================================
function createBasketballGroup() {
    const grp = new THREE.Group();
    const w = 28, d = 15;

    // Terracotta Sports Surface
    const court = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, d + 2), mats.basketballCourt);
    court.rotation.x = -Math.PI / 2;
    court.position.y = 0.03;
    court.receiveShadow = true;
    grp.add(court);

    // Blue Keys
    const keyL = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.9), mats.basketballKey);
    keyL.rotation.x = -Math.PI / 2;
    keyL.position.set(-w/2 + 2.9, 0.035, 0);
    grp.add(keyL);

    const keyR = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.9), mats.basketballKey);
    keyR.rotation.x = -Math.PI / 2;
    keyR.position.set(w/2 - 2.9, 0.035, 0);
    grp.add(keyR);

    // White Court Markings
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    function addBLine(x1, z1, x2, z2) {
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.sqrt(dx * dx + dz * dz);
        const ang = Math.atan2(dx, dz);
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, len), lineMat);
        line.rotation.x = -Math.PI / 2;
        line.rotation.z = -ang;
        line.position.set((x1 + x2) / 2, 0.04, (z1 + z2) / 2);
        grp.add(line);
    }

    const hw = w / 2, hd = d / 2;
    addBLine(-hw, -hd, hw, -hd);
    addBLine(-hw, hd, hw, hd);
    addBLine(-hw, -hd, -hw, hd);
    addBLine(hw, -hd, hw, hd);
    addBLine(0, -hd, 0, hd); // Half-court

    // Center circle
    const cRing = new THREE.Mesh(new THREE.RingGeometry(1.8, 1.95, 24), lineMat);
    cRing.rotation.x = -Math.PI / 2;
    cRing.position.y = 0.04;
    grp.add(cRing);

    // 2 Pro Basketball Hoops
    createBasketballHoop(grp, -hw + 1.2, 0, 0, Math.PI / 2);
    createBasketballHoop(grp, hw - 1.2, 0, 0, -Math.PI / 2);

    // High Chainlink Fence enclosure

    return grp;
}

function createBasketballHoop(group, x, y, z, rotY) {
    const hoop = new THREE.Group();
    
    // Heavy black steel post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.8), mats.metalFence);
    post.position.set(0, 1.9, -0.6);
    hoop.add(post);

    // Arm extension
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.8), mats.metalFence);
    arm.position.set(0, 3.4, -0.2);
    hoop.add(arm);

    // Clear Acrylic Backboard
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.06), mats.whiteTrim);
    board.position.set(0, 3.3, 0.15);
    hoop.add(board);

    // Target Square
    const target = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.07), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    target.position.set(0, 3.2, 0.15);
    hoop.add(target);

    // Orange Rim & Net
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 16), new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.6 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 3.05, 0.45);
    hoop.add(rim);

    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.15, 0.4, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
    net.position.set(0, 2.85, 0.45);
    hoop.add(net);

    hoop.position.set(x, y, z);
    hoop.rotation.y = rotY;
    group.add(hoop);
}

// =========================================================================
// 10. NEW: VOLLEYBALL COURT (18m x 9m)
// =========================================================================
function createVolleyballGroup() {
    const grp = new THREE.Group();
    const w = 18, d = 9;

    const court = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, d + 2), mats.volleyballCourt);
    court.rotation.x = -Math.PI / 2;
    court.position.y = 0.03;
    court.receiveShadow = true;
    grp.add(court);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    function addVLine(x1, z1, x2, z2) {
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.sqrt(dx * dx + dz * dz);
        const ang = Math.atan2(dx, dz);
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.15, len), lineMat);
        line.rotation.x = -Math.PI / 2;
        line.rotation.z = -ang;
        line.position.set((x1 + x2) / 2, 0.04, (z1 + z2) / 2);
        grp.add(line);
    }

    const hw = w / 2, hd = d / 2;
    addVLine(-hw, -hd, hw, -hd);
    addVLine(-hw, hd, hw, hd);
    addVLine(-hw, -hd, -hw, hd);
    addVLine(hw, -hd, hw, hd);
    addVLine(0, -hd, 0, hd); // Center line

    // 3-meter Attack Lines
    addVLine(-3, -hd, -3, hd);
    addVLine(3, -hd, 3, hd);

    // Volleyball Net & Posts
    for (let side of [-hd - 0.5, hd + 0.5]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8), mats.sportsYellow);
        post.position.set(0, 1.4, side);
        grp.add(post);
    }

    const vNet = new THREE.Mesh(new THREE.PlaneGeometry(d + 1, 1.0), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
    vNet.position.set(0, 2.0, 0);
    vNet.rotation.y = Math.PI / 2;
    grp.add(vNet);

    const topBand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, d + 1), mats.whiteTrim);
    topBand.position.set(0, 2.45, 0);
    grp.add(topBand);


    return grp;
}

const PITCH_GATE = -6;       // the gate in the pitch fence, metres from the middle of its south side
function createSportsFence(group, width, depth, height) {
    const hw = width / 2, hd = depth / 2;
    const postGeo = new THREE.CylinderGeometry(0.06, 0.06, height);
    
    // Fence posts around perimeter
    for (let x = -hw; x <= hw; x += 4) {
        for (let z of [-hd, hd]) {
            const p = new THREE.Mesh(postGeo, mats.pitchFence);
            p.position.set(x, height / 2, z);
            group.add(p);
        }
    }
    for (let z = -hd; z <= hd; z += 4) {
        for (let x of [-hw, hw]) {
            const p = new THREE.Mesh(postGeo, mats.pitchFence);
            p.position.set(x, height / 2, z);
            group.add(p);
        }
    }

    // Wire mesh walls
    const mesh1 = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mats.chainlinkFence);
    mesh1.position.set(0, height / 2, -hd);
    group.add(mesh1);

    // the south side has the gate; every side has a rail at the top and in the middle
    for (const [x0, x1] of [[-hw, PITCH_GATE - 1.2], [PITCH_GATE + 1.2, hw]]) {
        const mesh2 = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, height), mats.chainlinkFence);
        mesh2.position.set((x0 + x1) / 2, height / 2, hd);
        group.add(mesh2);
    }
    const rail = (x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.pitchFence); m.position.set(x, y, z); group.add(m); };
    [-1.2, 1.2].forEach(a => rail(PITCH_GATE + a, height / 2, hd, 0.1, height, 0.1));
    rail(0, height, hd, width, 0.06, 0.06);
    rail((-hw + PITCH_GATE - 1.2) / 2, height / 2, hd, hw + PITCH_GATE - 1.2, 0.06, 0.06);
    rail((hw + PITCH_GATE + 1.2) / 2, height / 2, hd, hw - PITCH_GATE - 1.2, 0.06, 0.06);
    [height / 2, height].forEach(y => { rail(0, y, -hd, width, 0.06, 0.06); [-hw, hw].forEach(x => rail(x, y, 0, 0.06, 0.06, depth)); });

    const mesh3 = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), mats.chainlinkFence);
    mesh3.position.set(-hw, height / 2, 0);
    mesh3.rotation.y = Math.PI / 2;
    group.add(mesh3);

    const mesh4 = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), mats.chainlinkFence);
    mesh4.position.set(hw, height / 2, 0);
    mesh4.rotation.y = Math.PI / 2;
    group.add(mesh4);
}

// =========================================================================
// 11. NEW: REAR WAREHOUSE / STORAGE BUILDING (44m x 14m, Height 6.5m)
// =========================================================================
function createWarehouseGroup() {
    const grp = new THREE.Group();
    const w = 44, d = 14, h = 6.2;

    // Industrial Siding Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.warehouseWall);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    // Gabled Metal Roof
    const roofGeo = createGabledRoofGeometryEW(w + 0.8, 2.5, d + 0.8);
    const roof = new THREE.Mesh(roofGeo, mats.warehouseRoof);
    roof.position.y = h;
    roof.castShadow = true;
    grp.add(roof);

    // Large Industrial Roll-up Cargo Doors on front (South side)
    for (let dx of [-12, 12]) {
        const door = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4.0, 0.15), mats.warehouseDoor);
        door.position.set(dx, 2.0, d / 2 + 0.08);
        grp.add(door);

        // Door frame
        const frame = new THREE.Mesh(new THREE.BoxGeometry(4.8, 4.2, 0.2), mats.whiteTrim);
        frame.position.set(dx, 2.1, d / 2 + 0.05);
        grp.add(frame);
    }

    // Small upper warehouse windows
    for (let x = -w/2 + 4; x <= w/2 - 4; x += 5.5) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.1), mats.glass);
        win.position.set(x, 4.8, d / 2 + 0.08);
        grp.add(win);
    }

    // Concrete Loading Apron in front
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(36, 6), mats.concrete);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, 0.02, d / 2 + 3);
    apron.receiveShadow = true;
    grp.add(apron);

    return grp;
}

// =========================================================================
// 12. UPGRADED: OCTAGONAL GAZEBO (IN PARK WITH NATURAL TIMBER & BENCHES)
// =========================================================================
function createOctagonalGazeboGroup() {
    const grp = new THREE.Group();
    const radius = 3.6, height = 2.8;

    // Octagonal Concrete Foundation
    const base = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.5, radius + 0.6, 0.35, 8), mats.concrete);
    base.position.y = 0.175;
    base.receiveShadow = true;
    grp.add(base);

    // Timber Decking
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.4, radius + 0.4, 0.05, 8), mats.gazeboFloor);
    deck.position.y = 0.375;
    grp.add(deck);

    // 8 Heavy Timber Posts with Top Brackets
    const postGeo = new THREE.CylinderGeometry(0.12, 0.12, height);
    for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const px = Math.cos(ang) * (radius - 0.2);
        const pz = Math.sin(ang) * (radius - 0.2);
        const pillar = new THREE.Mesh(postGeo, mats.gazeboWood);
        pillar.position.set(px, height / 2 + 0.35, pz);
        pillar.castShadow = true;
        grp.add(pillar);

        // Corner bracket
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.4), mats.gazeboWood);
        bracket.position.set(px * 0.9, height + 0.15, pz * 0.9);
        grp.add(bracket);
    }

    // Decorative X-braced Railings around 7 sides
    for (let i = 0; i < 7; i++) {
        const a1 = (i / 8) * Math.PI * 2, a2 = ((i + 1) / 8) * Math.PI * 2;
        const x1 = Math.cos(a1) * (radius - 0.2), z1 = Math.sin(a1) * (radius - 0.2);
        const x2 = Math.cos(a2) * (radius - 0.2), z2 = Math.sin(a2) * (radius - 0.2);
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.sqrt(dx * dx + dz * dz);
        const ang = Math.atan2(dx, dz);

        const topRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.1), mats.gazeboWood);
        topRail.position.set((x1 + x2) / 2, 0.9, (z1 + z2) / 2);
        topRail.rotation.y = -ang + Math.PI / 2;
        grp.add(topRail);

        // X-Bracing
        const brace1 = new THREE.Mesh(new THREE.BoxGeometry(len * 0.95, 0.05, 0.05), mats.gazeboWood);
        brace1.position.set((x1 + x2) / 2, 0.6, (z1 + z2) / 2);
        brace1.rotation.y = -ang + Math.PI / 2;
        brace1.rotation.z = 0.3;
        grp.add(brace1);

        const brace2 = new THREE.Mesh(new THREE.BoxGeometry(len * 0.95, 0.05, 0.05), mats.gazeboWood);
        brace2.position.set((x1 + x2) / 2, 0.6, (z1 + z2) / 2);
        brace2.rotation.y = -ang + Math.PI / 2;
        brace2.rotation.z = -0.3;
        grp.add(brace2);

        // Built-in perimeter bench
        const bench = new THREE.Mesh(new THREE.BoxGeometry(len - 0.1, 0.08, 0.42), mats.gazeboWood);
        bench.position.set((x1 + x2) / 2 * 0.88, 0.5, (z1 + z2) / 2 * 0.88);
        bench.rotation.y = -ang + Math.PI / 2;
        grp.add(bench);
    }

    // Central Octagonal Table
    const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.7, 8), mats.gazeboWood);
    tableBase.position.y = 0.7;
    grp.add(tableBase);

    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.08, 8), mats.gazeboWood);
    tableTop.position.y = 1.05;
    grp.add(tableTop);

    // Two-Tiered Pavilion Roof
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(radius + 0.6, 1.8, 8), mats.gazeboRoof);
    roof1.position.y = height + 1.25;
    roof1.castShadow = true;
    grp.add(roof1);

    const roofCap = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.8, 8), mats.brightOrange);
    roofCap.position.y = height + 2.3;
    grp.add(roofCap);

    // Connecting walkway to main arrival courtyard

    return grp;
}

// =========================================================================
// 13. SMALL SQUARE GAZEBO BETWEEN THE PITCH AND THE ROAD BEHIND THE DORMITORY
// =========================================================================
function createRectangularGazeboGroup() {
    const grp = new THREE.Group();
    const w = 2.8, d = 2.9, h = 2.0, x1 = w / 2 - 0.05, z1 = d / 2 - 0.05;
    const bar = (x, y, z, bw, bh, bd, rx = 0, rz = 0) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mats.gazeboWood);
        m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true;
        grp.add(m);
    };
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), mats.gazeboFloor);
    base.position.y = 0.06;
    base.receiveShadow = true;
    grp.add(base);

    [-z1, -0.5, 0.5, z1].forEach(z => bar(-x1, h / 2, z, 0.1, h, 0.1));        // the entry is in the middle of the west side
    [-z1, 0, z1].forEach(z => bar(x1, h / 2, z, 0.1, h, 0.1));
    [-z1, z1].forEach(z => { bar(0, h, z, w, 0.1, 0.1); bar(0, 0.95, z, w, 0.07, 0.07); });
    [-x1, x1].forEach(x => bar(x, h, 0, 0.1, 0.1, d));
    bar(x1, 0.95, 0, 0.07, 0.07, d);
    // crossed boards under the rails, a bench along the three closed sides
    const cross = Math.atan2(0.75, w), side = Math.atan2(0.75, z1), front = Math.atan2(0.75, z1 - 0.5);
    [-cross, cross].forEach(a => [-z1, z1].forEach(z => bar(0, 0.55, z, Math.hypot(0.75, w - 0.1), 0.06, 0.04, 0, a)));
    [-side, side].forEach(a => [-z1 / 2, z1 / 2].forEach(z => bar(x1, 0.55, z, 0.04, 0.06, Math.hypot(0.75, z1), a)));
    [-1, 1].forEach(k => {
        const z = k * (z1 + 0.5) / 2;
        bar(-x1, 0.95, z, 0.07, 0.07, z1 - 0.5);
        [-front, front].forEach(a => bar(-x1, 0.55, z, 0.04, 0.06, Math.hypot(0.75, z1 - 0.5), a));
        bar(0.1, 0.48, k * (z1 - 0.25), w - 0.5, 0.06, 0.35);
    });
    bar(x1 - 0.25, 0.48, 0, 0.35, 0.06, d - 0.9);

    const roof = new THREE.Mesh(createHippedRoofGeometryEW(w + 0.5, 0.8, d + 0.5, 1.4), mats.gazeboRoof);
    roof.position.y = h + 0.05;
    roof.castShadow = true;
    grp.add(roof);

    return grp;
}

// =========================================================================
// 14. "I LOVE BIL" SIGN
// =========================================================================
function createSignGroup() {
    const grp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.5, 1.4), mats.signBase);
    base.position.y = 0.25;
    base.receiveShadow = true;
    grp.add(base);

    const ext = { depth: 0.4, bevelEnabled: false };
    const poly = pts => { const sh = new THREE.Shape(); sh.moveTo(pts[0], pts[1]); for (let k = 2; k < pts.length; k += 2) sh.lineTo(pts[k], pts[k + 1]); return sh; };
    const letterI = () => poly([-0.42,0, 0.42,0, 0.42,0.24, 0.2,0.24, 0.2,1.76, 0.42,1.76, 0.42,2, -0.42,2, -0.42,1.76, -0.2,1.76, -0.2,0.24, -0.42,0.24]);
    const letterL = () => poly([-0.15,0, 1.25,0, 1.25,0.62, 1.05,0.42, 0.55,0.42, 0.55,1.76, 0.75,1.76, 0.75,2, -0.15,2, -0.15,1.76, 0.1,1.76, 0.1,0.24, -0.15,0.24]);
    const letterB = () => {
        const sh = new THREE.Shape();
        sh.moveTo(-0.15, 0); sh.lineTo(0.75, 0); sh.absarc(0.75, 0.52, 0.52, -Math.PI / 2, Math.PI / 2, false);
        sh.lineTo(0.7, 1.04); sh.absarc(0.7, 1.52, 0.48, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(-0.15, 2);
        sh.lineTo(-0.15, 1.76); sh.lineTo(0.1, 1.76); sh.lineTo(0.1, 0.24); sh.lineTo(-0.15, 0.24); sh.lineTo(-0.15, 0);
        for (const [cy, r] of [[0.52, 0.24], [1.52, 0.22]]) {
            const h = new THREE.Path();
            h.moveTo(0.52, cy - r); h.lineTo(0.72, cy - r); h.absarc(0.72, cy, r, -Math.PI / 2, Math.PI / 2, false); h.lineTo(0.52, cy + r); h.lineTo(0.52, cy - r);
            sh.holes.push(h);
        }
        return sh;
    };
    [[letterI(), -3.4], [letterB(), -0.25], [letterI(), 1.55], [letterL(), 2.45]].forEach(([shape, x]) => {
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, ext), mats.signLetter);
        m.position.set(x, 0.5, -0.2);
        m.castShadow = true;
        grp.add(m);
    });

    const hs = new THREE.Shape();
    hs.moveTo(0, -0.95);
    hs.bezierCurveTo(-0.3, -0.6, -1.0, -0.2, -1.0, 0.35);
    hs.bezierCurveTo(-1.0, 0.85, -0.35, 1.05, 0, 0.6);
    hs.bezierCurveTo(0.35, 1.05, 1.0, 0.85, 1.0, 0.35);
    hs.bezierCurveTo(1.0, -0.2, 0.3, -0.6, 0, -0.95);
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.45, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), mats.signHeart);
    heart.position.set(-1.75, 1.55, -0.22);
    heart.castShadow = true;
    grp.add(heart);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load(ROOT + 'images/logo.png'), transparent: true }));
    logo.position.set(-1.75, 1.6, 0.3);
    grp.add(logo);

    return grp;
}

// =========================================================================
// 15. КПП GUARDHOUSE & BARRIER
// =========================================================================
// Raised passage along the gate side of the guardhouse, measured from its middle: from the wicket up two steps,
// through the turnstile, past the door and down two steps into the yard (the way down is a guess, no photo of it)
const KPP_STEPS = { x0: 2, x1: 3.6, z0: -1.4, z1: 1.7, tread: 0.3, h: 0.51, turnstile: 1.3 };
const KPP_BARRIER = [4.2, 4.8];
function createKPPGroup() {
    const grp = new THREE.Group();
    const kw = 4.0, kh = 3.2, kd = 4.0;

    const box = (w, h, d, mat, x, y, z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        grp.add(m);
        return m;
    };
    box(kw, kh, kd, mats.kppWall, 0, kh / 2, 0);
    box(kw + 0.08, KPP_STEPS.h, kd + 0.08, mats.kppPlinth, 0, KPP_STEPS.h / 2, 0);

    // hipped roof, longer on the gate side: it covers the raised passage
    const kRoof = new THREE.Mesh(createHippedRoofGeometryEW(6.6, 1.7, 5, 2.4), mats.kppBlueRoof);
    kRoof.position.set(0.8, kh, 0);
    kRoof.castShadow = true;
    grp.add(kRoof);

    for (const [ang, x, z] of [[0, 0, kd / 2], [-Math.PI / 2, -kw / 2, 0]]) {
        const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.45), mats.whiteTrim);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.25), mats.glass);
        frame.rotation.y = win.rotation.y = ang;
        frame.position.set(x + Math.sign(x) * 0.01, 1.85, z + Math.sign(z) * 0.01);
        win.position.set(x + Math.sign(x) * 0.02, 1.85, z + Math.sign(z) * 0.02);
        grp.add(frame, win);
    }

    const { x0, x1, z0, z1, tread, h, turnstile } = KPP_STEPS;
    box(0.06, 2.1, 0.95, mats.slateGrey, x0 + 0.02, h + 1.05, -0.8);
    box(0.02, 1.3, 1.4, mats.whiteTrim, x0 + 0.01, 1.95, 0.9);
    box(0.02, 1.1, 1.2, mats.glass, x0 + 0.02, 1.95, 0.9);

    const mid = (x0 + x1) / 2, drop = h * 2 / 3;
    box(x1 - x0, h, z1 - z0, mats.concrete, mid, h / 2, (z0 + z1) / 2);
    for (const up of [0.5, 0.95]) box(0.05, 0.05, z1 - z0, mats.whiteTrim, x1, h + up, (z0 + z1) / 2);
    for (const [e, s] of [[z1, 1], [z0, -1]]) {
        for (let k = 1; k <= 2; k++) box(x1 - x0, h * (3 - k) / 3, tread, mats.concrete, mid, h * (3 - k) / 6, e + s * tread * (k - 0.5));
        for (const up of [0.5, 0.95]) box(0.05, 0.05, Math.hypot(tread * 2, drop), mats.whiteTrim, x1, h + up - drop / 2, e + s * tread).rotation.x = s * Math.atan2(drop, tread * 2);
        box(0.06, kh - h, 0.06, mats.whiteTrim, x1, (kh + h) / 2, e);      // posts under the canopy
        box(0.05, h - drop + 0.95, 0.05, mats.whiteTrim, x1, (h - drop + 0.95) / 2, e + s * tread * 2);
    }

    // tripod turnstile at the top of the steps, on the left as one comes in; a short rail closes the gap on the right
    const steel = mats.whiteTrim.clone();
    steel.color.set(0xaab2ba);
    steel.metalness = 0.7;
    box(0.3, 1.0, 0.5, steel, x0 + 0.25, h + 0.5, turnstile);
    box(0.2, 0.05, 0.05, steel, x1 - 0.1, h + 0.9, turnstile);
    for (const [ax, ay, az] of [[1, 0, 0], [0.3, -0.75, 0.6], [0.3, -0.75, -0.6]]) {     // one arm across the way, two hanging
        const to = new THREE.Vector3(ax, ay, az).normalize(), L = 0.6;
        box(L, 0.045, 0.045, steel, x0 + 0.4 + to.x * L / 2, h + 0.9 + to.y * L / 2, turnstile + to.z * L / 2).quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), to);
    }

    // the barrier stands outside the vehicle gate, on the street side
    const [bx, bz] = KPP_BARRIER;
    box(0.45, 1.15, 0.45, mats.metalFence, bx, 0.575, bz);

    barrierArm = new THREE.Group();
    barrierArm.position.set(bx, 1.0, bz);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.16, 0.1), mats.whiteTrim);
    arm.position.set(2.7, 0, 0);
    arm.castShadow = true;

    for (let s = 0; s < 5; s++) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.12), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        stripe.position.set(-1.9 + s * 0.95, 0, 0);
        arm.add(stripe);
    }

    barrierArm.add(arm);
    grp.add(barrierArm);

    return grp;
}

// =========================================================================
// HIPPED ROOF GEOMETRIES
// =========================================================================
function createHippedRoofGeometry(width, height, depth, hipSetback) {
    const geom = new THREE.BufferGeometry();
    const hw = width / 2, hd = depth / 2;
    const ridgeHalf = Math.max(1, hd - hipSetback);

    const vertices = new Float32Array([
        -hw, 0, hd,   hw, 0, hd,   0, height, ridgeHalf,
        hw, 0, -hd,  -hw, 0, -hd,  0, height, -ridgeHalf,
        -hw, 0, -hd, -hw, 0, hd,   0, height, ridgeHalf,
        -hw, 0, -hd,  0, height, ridgeHalf, 0, height, -ridgeHalf,
         hw, 0, hd,   hw, 0, -hd,  0, height, -ridgeHalf,
         hw, 0, hd,   0, height, -ridgeHalf, 0, height, ridgeHalf,
        -hw, 0, hd,  -hw, 0, -hd,  hw, 0, -hd,
        -hw, 0, hd,   hw, 0, -hd,  hw, 0, hd
    ]);

    geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geom.computeVertexNormals();
    return geom;
}

function createHippedRoofGeometryEW(length, height, width, hipSetback) {
    const geom = new THREE.BufferGeometry();
    const hl = length / 2, hw = width / 2;
    const ridgeHalf = Math.max(1, hl - hipSetback);

    const vertices = new Float32Array([
        -hl, 0, -hw,  -hl, 0, hw,  -ridgeHalf, height, 0,
         hl, 0,  hw,   hl, 0, -hw,  ridgeHalf, height, 0,
        -hl, 0,  hw,   hl, 0,  hw,  ridgeHalf, height, 0,
        -hl, 0,  hw,   ridgeHalf, height, 0, -ridgeHalf, height, 0,
         hl, 0, -hw,  -hl, 0, -hw,  -ridgeHalf, height, 0,
         hl, 0, -hw,  -ridgeHalf, height, 0, ridgeHalf, height, 0,
        -hl, 0,  hw,  -hl, 0, -hw,   hl, 0, -hw,
        -hl, 0,  hw,   hl, 0, -hw,   hl, 0,  hw
    ]);

    geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geom.computeVertexNormals();
    return geom;
}

function createGabledRoofGeometryEW(length, height, width) {
    const geom = new THREE.BufferGeometry();
    const hl = length / 2, hw = width / 2;

    const vertices = new Float32Array([
        -hl, 0, -hw,  -hl, 0, hw,  -hl, height, 0,
         hl, 0,  hw,   hl, 0, -hw,   hl, height, 0,
        -hl, 0,  hw,   hl, 0,  hw,  -hl, height, 0,
         hl, 0,  hw,   hl, height, 0, -hl, height, 0,
         hl, 0, -hw,  -hl, 0, -hw,   hl, height, 0,
        -hl, 0, -hw,  -hl, height, 0,  hl, height, 0,
        -hl, 0,  hw,  -hl, 0, -hw,   hl, 0, -hw,
        -hl, 0,  hw,   hl, 0, -hw,   hl, 0,  hw
    ]);

    geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geom.computeVertexNormals();
    return geom;
}

function createFootballGoal(group, x, y, z, rotY) {
    const goal = new THREE.Group();
    const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.2);

    const p1 = new THREE.Mesh(postGeo, mats.whiteTrim);
    p1.position.set(-2.2, 1.1, 0);
    goal.add(p1);

    const p2 = new THREE.Mesh(postGeo, mats.whiteTrim);
    p2.position.set(2.2, 1.1, 0);
    goal.add(p2);

    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4), mats.whiteTrim);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, 2.2, 0);
    goal.add(cross);

    const netMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, wireframe: true, transparent: true, opacity: 0.35 });
    const net = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 1.5), netMat);
    net.position.set(0, 1.1, -0.75);
    goal.add(net);

    goal.position.set(x, y, z);
    goal.rotation.y = rotY;
    group.add(goal);
}

function buildWorkoutBars(group, x, y, z) {
    const workout = new THREE.Group();
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.6);

    for (let px of [-1.4, 0, 1.4]) {
        const pole = new THREE.Mesh(poleGeo, mats.sportsYellow);
        pole.position.set(px, 1.3, 0);
        workout.add(pole);
    }

    const barGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.4);
    const b1 = new THREE.Mesh(barGeo, mats.metalFence);
    b1.rotation.z = Math.PI / 2;
    b1.position.set(-0.7, 2.4, 0);
    workout.add(b1);

    const b2 = new THREE.Mesh(barGeo, mats.metalFence);
    b2.rotation.z = Math.PI / 2;
    b2.position.set(0.7, 2.1, 0);
    workout.add(b2);

    workout.position.set(x, y, z);
    group.add(workout);
}

function buildOutdoorGymMachines(group, x, y, z) {
    const gym = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 1.8), mats.slateGrey);
    base.position.y = 0.1;
    gym.add(base);

    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5), mats.sportsYellow);
    upright.position.set(0, 0.85, 0);
    gym.add(upright);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), mats.brightOrange);
    seat.position.set(0, 0.6, 0.5);
    gym.add(seat);

    gym.position.set(x, y, z);
    group.add(gym);
}

function createWalkwaySegment(x1, z1, x2, z2, width, mat = mats.concrete) {
    const dx = x2 - x1, dz = z2 - z1;
    const length = Math.sqrt(dx * dx + dz * dz);
    const angle = Math.atan2(dx, dz);

    const path = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
    path.rotation.x = -Math.PI / 2;
    path.rotation.z = -angle;
    path.position.set((x1 + x2) / 2, mat === mats.concrete ? 0.035 : 0.016, (z1 + z2) / 2);
    path.receiveShadow = true;
    scene.add(path);
}

// Ribbed front of the canopy with solid letters on it (js/letters.js); at night the letters shine and light the canopy behind them
function createCanopySign(group, y, z, width, height) {
    const lines = [['БІЛІМ-ИННОВАЦИЯ', -3.1, 0.2], ['ЛИЦЕЙІ', -3.1, -0.21], ['BILIM-INNOVATION', 2.55, 0.2], ['HIGH SCHOOL', 2.55, -0.21]];
    const canvases = ['#d6c9a8', '#000000'].map(fill => {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 77;
        const g = c.getContext('2d');
        g.fillStyle = fill; g.fillRect(0, 0, 1024, 77);
        return [c, g];
    });
    const [[ribs, rg], [glow, gg]] = canvases, k = 1024 / width;
    rg.fillStyle = '#bfb18d';
    for (let i = 0; i < 1024; i += 9) rg.fillRect(i, 0, 1.5, 77);
    gg.shadowColor = '#5b86ff'; gg.shadowBlur = 16; gg.fillStyle = '#3560e0';

    mats.signFace = new THREE.MeshStandardMaterial({ color: 0x0f3a9c, roughness: 0.6 });
    mats.signSide = new THREE.MeshStandardMaterial({ color: 0xd9c795, roughness: 0.5 });
    const font = new THREE.FontLoader().parse(window.BIL_LETTERS);
    let narrow = 0;
    lines.forEach(([text, cx, dy]) => {
        const geo = new THREE.TextGeometry(text, { font, size: 0.4, height: 0.1, curveSegments: 3 });
        geo.computeBoundingBox();
        const b = geo.boundingBox, len = b.max.x - b.min.x;
        narrow = narrow || 3.4 / len;                  // the first line is 3.4 m long, the others keep its letter width
        geo.translate(-(b.min.x + b.max.x) / 2, -0.146, 0);
        geo.scale(narrow, 1, 1);
        const m = new THREE.Mesh(geo, [mats.signFace, mats.signSide]);
        m.position.set(cx, y + dy, z + 0.02);
        m.castShadow = true;
        group.add(m);
        gg.fillRect((cx + width / 2 - len * narrow / 2) * k, 38.5 - dy * k - 9, len * narrow * k, 18);
    });
    const [map, emissiveMap] = [ribs, glow].map(c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; });
    mats.canopyText = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0x000000, roughness: 0.6 });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mats.canopyText);
    plate.position.set(0, y, z);
    group.add(plate);
}

// =========================================================================
// PERIMETER FENCE & FLORA
// =========================================================================
function buildFenceAndPerimeter() {
    const minX = -105.5, maxX = 100, minZ = -56.5, maxZ = 44.6, H = 2.0, STEP = 2.5;
    // One panel = 2.5 m, as on the photo of the gate: bars, rails, crossed tips and a hanging arc, drawn once and repeated
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.strokeStyle = g.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) g.fillRect(i * 16 + 6, 24, 4, 232);
    for (const y of [24, 52, 226]) g.fillRect(0, y, 256, 6);
    g.lineWidth = 4;
    g.beginPath();
    for (let x = -16; x < 256; x += 32) { g.moveTo(x, 26); g.lineTo(x + 32, 2); g.moveTo(x + 32, 26); g.lineTo(x, 2); }
    g.moveTo(0, 70); g.quadraticCurveTo(128, 190, 256, 70);
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearFilter; // mipmaps would blur the thin bars away at a distance
    tex.generateMipmaps = false;
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x3d444b, map: tex, alphaMap: tex, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.5 });
    const posts = [];   // [x, z, radius]: round metal posts with a gold ball on top

    function addFenceRun(x1, z1, x2, z2) {
        const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
        const t = tex.clone();
        t.needsUpdate = true;
        t.minFilter = THREE.LinearFilter;
        t.generateMipmaps = false;
        t.repeat.set(Math.round(len / STEP), 1);
        const m = panelMat.clone();
        m.map = m.alphaMap = t;
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, H), m);
        panel.position.set((x1 + x2) / 2, H / 2, (z1 + z2) / 2);
        panel.rotation.y = -Math.atan2(dz, dx);
        panel.castShadow = true;
        scene.add(panel);
        const n = Math.round(len / STEP);
        for (let i = 0; i <= n; i++) posts.push([x1 + dx * i / n, z1 + dz * i / n, 0.07]);
    }

    addFenceRun(minX, minZ, maxX, minZ);
    addFenceRun(minX, minZ, minX, maxZ);
    addFenceRun(maxX, minZ, maxX, maxZ);
    // Front: three gates. West - lorries only, open; main - wicket for people (open) and a
    // vehicle gate of two leaves that is usually shut and opens with the barrier; dormitory - people only, always shut.
    addFenceRun(-99.9, maxZ, -52.4, maxZ);
    addFenceRun(-44.4, maxZ, 46.3, maxZ);
    addFenceRun(47.7, maxZ, maxX, maxZ);
    [-105.5, -99.9, -52.4, -50.9, -44.4, 46.3, 47.7].forEach(x => posts.push([x, maxZ, 0.1]));
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3a4046, metalness: 0.4, roughness: 0.5 });
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.6, roughness: 0.35 });
    const at = new THREE.Matrix4();
    for (const [geo, mat, y] of [[new THREE.CylinderGeometry(1, 1, H + 0.2, 10), postMat, (H + 0.2) / 2], [new THREE.SphereGeometry(1.1, 10, 8), ballMat, H + 0.26]]) {
        const mesh = new THREE.InstancedMesh(geo, mat, posts.length);
        posts.forEach(([x, z, r], i) => mesh.setMatrixAt(i, at.makeScale(r, geo.type === 'SphereGeometry' ? r : 1, r).setPosition(x, y, z)));
        mesh.frustumCulled = false;     // r128 would cull all posts by the box of the first one
        mesh.castShadow = true;
        scene.add(mesh);
    }
    const leaf = (hx, len, angle) => {          // gate leaf hinged at (hx, maxZ), turned by angle from closed
        const t = tex.clone(); t.needsUpdate = true; t.repeat.set(len / STEP, 1);
        t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
        const m = panelMat.clone(); m.map = m.alphaMap = t;
        const pivot = new THREE.Group();
        pivot.position.set(hx, 0, maxZ);
        pivot.rotation.y = angle;
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(len), H), m);
        panel.position.set(len / 2, H / 2 + 0.05, 0);
        const stile = new THREE.Mesh(new THREE.BoxGeometry(0.07, H, 0.07), postMat);     // frame at the free end
        stile.position.set(len - Math.sign(len) * 0.05, H / 2 + 0.05, 0);
        pivot.add(panel, stile);
        scene.add(pivot);
        return pivot;
    };
    leaf(-105.3, 2.7, Math.PI / 2);   // west gate, both leaves swung open inwards
    leaf(-100.1, -2.7, -Math.PI / 2);
    leaf(-52.3, 1.3, Math.PI / 2);    // main wicket, open
    gateLeaves = [leaf(-50.9, 3.25, 0), leaf(-44.4, -3.25, 0)];   // main vehicle gate
    leaf(46.3, 1.4, 0);               // dormitory wicket, shut
}

function buildCampusTreesAndFlora() {
    // Trees as drawn on the road plan (printed by tools/plan_ground.py); pines along the gate road and by the avenue
    const planTrees = [[-64.3,-22.7],[-80.4,-22.7],[-48.0,-22.7],[-7.3,-15.6],[-8.2,-11.6],[-7.3,-7.5],[-68.3,4.7],[-64.2,4.7],[-60.1,4.7],[-56.1,4.6],[-94.8,9.3],[-75.3,16.8],[-98.7,18.9],[-79.4,18.9],[-79.4,24.0],[-56.0,24.9],[-72.3,26.0],[-76.4,27.1],[-99.2,27.1],[-56.1,29.0],[-30.6,32.1],[-56.0,33.1],[-83.4,40.3],[-68.3,40.3],[-34.7,41.3]];
    planTrees.forEach(([x, z]) => {
        const type = z > 38 || (x > -57 && x < -55) ? 'pine' : (x > -9 && x < -7) ? 'birch' : 'deciduous';
        createRealisticTree(x, 0, z, type, z > 4 && z < 6 ? 0.45 : 1);           // small ones by the front wall: big crowns would grow into the gym
    });
    // In front of block 2 and the dormitory, from the satellite photo and the photo from the avenue
    [[-2.5,30.1],[-1.3,34.2],[-8.2,34.4],[-13.9,35.9],[-18.9,36.3],[-30.2,31.6],[-29.0,36.1],[1.2,26.9],[10.4,29.9],[13.2,33.8],[11.9,38.1],[-30.2,41.5],[-25.8,41.6],[-22.1,41.7],[-17.6,41.8],[-13.2,41.9],[-8.2,42.0],[-3.8,42.1]].forEach(([x, z]) => createRealisticTree(x, 0, z, 'pine', 1.2));
    [[-26.1,45.9],[-21.7,45.9],[-17.0,45.9],[4.4,45.9],[9.1,45.9],[13.5,45.9],[18.5,45.9],[22.6,45.9],[27.0,45.9],[31.4,45.9],[34.9,45.9]].forEach(([x, z]) => createRealisticTree(x, 0, z, 'pine', 0.45));
    [[-6.3,25.1],[8.8,25.8],[27.7,25.8],[32.1,27.6],[28.9,33.0],[33.9,34.8],[30.2,40.7],[56.6,31.0],[56.6,35.9],[61.6,37.6],[69.2,37.3],[75.5,36.3],[66.7,41.6],[75.5,41.2],[61.6,42.0]].forEach(([x, z]) => createRealisticTree(x, 0, z, 'deciduous', 1.4));
    // young birches on the far side of the avenue
    [[-24, 89.4], [-16.3, 90.2], [-11.5, 89.4], [6, 90.5]].forEach(([x, z]) => createRealisticTree(x, 0, z, 'birch', 0.5));
    for (let x = -148; x < 200; x += 35) createAvenueLamp(x, 74);
    // Grove behind block 2 (satellite photo; the plan leaves it out)
    [[-30, -40], [-24, -44], [-18, -40], [-13, -45], [-28, -47], [-20, -48], [-15, -38]].forEach(([x, z]) => createRealisticTree(x, 0, z, 'deciduous'));

    // Behind the school, from the photo out of the 4th floor window (tall old trees) ...
    [[4.4, -12.9], [6.7, -12.7], [8.3, -12.5], [8.5, -14.7], [10.5, -14.6], [34.6, -4.8], [36.9, -4.4], [49.3, -5.1], [62, -5.2], [66, -7]].forEach(([x, z]) => createRealisticTree(x, 0, z, 'deciduous', 1.4));
    createRealisticTree(12, 0, -5.6, 'deciduous');
    // ... and the grove north of the pitch and by block 2, from the satellite photo
    [[-5.4, -33], [-5, -25.7], [-1.5, -29.5], [-6, -20.5], [-1.5, -16.5], [3, -35], [9, -36.5], [15, -35], [21, -36.8], [27, -34.8], [33, -36.6], [39, -35], [45, -36.8], [51, -35], [57, -36.6], [63, -35], [69, -36.5]].forEach(([x, z]) => createRealisticTree(x, 0, z, 'deciduous', 1.2));

    createStreetLight(-52, 0, 11);
    createStreetLight(-8, 0, 17);
    createStreetLight(35, 0, 25.5);
    createStreetLight(75, 0, 25.5);
    createStreetLight(9.9, 0, -7.2);
}

const trees = [];    // the 3D objects, for js/tour.js
const trunks = [];   // [x, z] of trees and lamp posts, for the walk
// bare trunk and branches in one geometry; three shapes shared by all trees
const treeShapes = [];
function treeShape(k) {
    if (treeShapes[k]) return treeShapes[k];
    const pos = [], nor = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    const limb = (from, dir, len, r, level) => {
        const g = new THREE.CylinderGeometry(r * 0.6, r, len, level < 2 ? 6 : 3, 1, true).toNonIndexed();
        g.applyMatrix4(new THREE.Matrix4().compose(from.clone().addScaledVector(dir, len / 2), q.setFromUnitVectors(up, dir), one));
        pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
        if (level === 3) return;
        const n = level ? 4 : 6;
        for (let i = 0; i < n; i++) {
            const a = i * 2.4 + k + Math.random() * 0.8, lean = 0.45 + Math.random() * 0.4;
            const side = new THREE.Vector3(Math.cos(a), 0.15, Math.sin(a)).multiplyScalar(lean);
            limb(from.clone().addScaledVector(dir, len * (0.5 + 0.5 * i / (n - 1))), dir.clone().add(side).normalize(), len * (level ? 0.62 : 0.6), r * 0.5, level + 1);
        }
    };
    limb(new THREE.Vector3(), up.clone(), 3.6, 0.18, 0);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return (treeShapes[k] = geo);
}

function createRealisticTree(x, y, z, type, size = 1) {
    trunks.push([x, z]);
    const tree = new THREE.Group();
    const trunkMat = type === 'birch' ? mats.birchTrunk : mats.treeTrunk;
    const trunkH = type === 'pine' ? 4.5 : 3.6;
    const trunk = new THREE.Mesh(type === 'pine' ? new THREE.CylinderGeometry(0.25, 0.45, trunkH) : treeShape(trunks.length % 3), trunkMat);
    if (type === 'pine') trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    tree.add(trunk);

    if (type === 'pine') {
        for (let i = 0; i < 3; i++) {
            const cone = new THREE.Mesh(new THREE.ConeGeometry(2.5 - i * 0.55, 2.4, 8), mats.pineLeaves);
            const cap = new THREE.Mesh(new THREE.ConeGeometry((2.5 - i * 0.55) * 0.47, 1.1, 8), mats.snow);
            cap.position.y = 0.69;
            cone.add(cap);
            snowOnly.push(cap);
            cone.position.y = 3.6 + i * 1.5;
            cone.castShadow = true;
            tree.add(cone);
        }
    } else {
        const lime = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.19, 0.9, 8, 1, true), mats.whiteTrim);   // whitewashed foot
        lime.position.y = 0.45;
        tree.add(lime);
        const foliageColor = type === 'birch' ? mats.treeLeaves : mats.bushGreen;
        const blobs = type === 'birch' ? 5 : 7;
        for (let b = 0; b < blobs; b++) {
            const a = b / blobs * Math.PI * 2 + Math.random(), r = b === 0 ? 0 : 0.7 + Math.random() * 0.6;
            const crown = new THREE.Mesh(new THREE.IcosahedronGeometry((type === 'birch' ? 0.95 : 1.15) + Math.random() * 0.5, 1), foliageColor);
            deciduousCrowns.push(crown);
            crown.position.set(Math.cos(a) * r, trunkH + 0.9 + (b === 0 ? 1.4 : Math.random() * 1.6), Math.sin(a) * r);
            crown.scale.y = type === 'birch' ? 1.25 : 0.95;
            crown.castShadow = true;
            tree.add(crown);
        }
    }

    tree.position.set(x, y, z);
    tree.rotation.y = Math.random() * Math.PI * 2;
    tree.scale.setScalar(size * (0.85 + Math.random() * 0.4));
    scene.add(tree);
    trees.push(tree);
}

// two lamps on one post on the median; they only glow, light sources are too costly for the whole avenue
function createAvenueLamp(x, z) {
    trunks.push([x, z]);
    const lamp = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 8.6, 8), mats.curb);
    post.position.y = 4.3;
    lamp.add(post);
    [-1, 1].forEach(k => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), mats.curb);
        arm.position.set(0, 8.5, k * 0.65); arm.rotation.x = k * 1.1;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.7), mats.lampHead);
        head.position.set(0, 8.88, k * 1.5); head.rotation.x = -k * 0.35;
        lamp.add(arm, head);
    });
    lamp.position.set(x, 0, z);
    scene.add(lamp);
}

function createStreetLight(x, y, z) {
    trunks.push([x, z]);
    const lightGroup = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.5), mats.metalFence);
    pole.position.y = 3.25;
    pole.castShadow = true;
    lightGroup.add(pole);

    const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 1.2), mats.lampHead);
    lampHead.position.set(0, 6.5, 0.4);
    lightGroup.add(lampHead);

    const pLight = new THREE.PointLight(0xfef08a, 0, 22);
    pLight.position.set(0, 6.3, 0.6);
    lightGroup.add(pLight);
    streetLights.push(pLight);

    lightGroup.position.set(x, y, z);
    scene.add(lightGroup);
}

const carParts = {};  // the sky reflection looks up the car glass here
const parkedCars = [];
// Parked, lamps off: the lorry behind the school and a white Kia by the kerb in front of the guard post.
// The user wants no other cars standing in front of the buildings.
function buildVehicles() {
    const parked = Object.assign({}, mats, { headlight: mats.whiteTrim, taillight: mats.carRed });
    for (const [car, x, z] of [[BILVehicles.lorry(mats.carBlue, parked), -74, -53], [BILVehicles.car('sportage', mats.carWhite, parked), -57, 48.95]]) {
        car.position.set(x, 0, z);
        car.rotation.y = Math.PI / 2;
        scene.add(car);
        parkedCars.push(car);
    }
}

// =========================================================================
// WINDOWS: about two of three classroom windows light up at night
// =========================================================================
function pickGlass() {
    const r = Math.random();
    return r < 0.34 ? mats.glass : r < 0.8 ? mats.glassLit : mats.glassLitCool;
}

// =========================================================================
// INFO SHOWN WHEN A VISITOR CLICKS A BUILDING
// =========================================================================
const T = window.BIL_T, ROOT = document.documentElement.lang === 'kk' ? '' : '../';   // js/i18n.js; the Russian and English pages are one folder down
const INFO = {
    block1:      { title: '1-корпус және спорт залы', text: 'Лицейдің бас ғимараты. Екінші қабаттағы панорамалық терезелердің артында — спорт залы.', link: 'life.html#sport', img: 'images/gallery/school.jpg' },
    entrance:    { title: 'Басты кіреберіс', text: 'Қостанай Білім-Инновация лицейінің басты есігі. Оқушылар мен қонақтар осы есіктен кіреді.', link: 'about.html', img: 'images/gallery/school.jpg' },
    addition:    { title: 'Байланыстырушы корпус', text: 'Бірінші және екінші корпустарды жалғайтын екі қабатты ғимарат.', link: 'about.html' },
    block2:      { title: '2-корпус (оқу корпусы)', text: '4 қабатты оқу корпусы: сыныптар, зертханалар және кабинеттер.', link: 'teachers.html' },
    dormitory:   { title: 'Жатақхана', text: 'Жатақхана лицейдің әр оқушысына беріледі. Тәрбиешілер, медбике және күніне алты рет тамақ.', link: 'life.html#dorm' },
    football:    { title: 'Футбол алаңы', text: 'Лицей құрамасы осы алаңда жаттығады және облыстық жарыстарға қатысады.', link: 'life.html#sport', img: 'images/gallery/football.jpg' },
    workout:     { title: 'Тренажер аймағы', text: 'Ашық аспан астындағы турниктер мен тренажерлер.', link: 'life.html#sport' },
    basketball:  { title: 'Баскетбол алаңы', text: 'Баскетбол секциясы мен үзіліс кезіндегі ойындарға арналған алаң.', link: 'life.html#sport' },
    volleyball:  { title: 'Волейбол алаңы', text: 'Волейбол секциясы және жазғы жарыстар.', link: 'life.html#sport' },
    warehouse:   { title: 'Шаруашылық ғимараты', text: 'Лицейдің қоймасы мен шаруашылық бөлімі.' },
    oct_gazebo:  { title: 'Саябақтағы беседка', text: 'Ағаштар арасындағы сегіз қырлы беседка — оқушылардың сүйікті демалыс орны.', link: 'life.html' },
    rect_gazebo: { title: 'Алаң күркесі', text: 'Спорт алаңы мен жатақхана арасындағы күрке.', link: 'life.html' },
    sign:        { title: '«I ❤ BIL»', text: 'Лицейдің ең көп суретке түсетін жері.', link: 'gallery.html', img: 'images/gallery/i-love-bil.jpg' },
    kpp:         { title: 'Күзет бекеті', text: 'Лицей аумағына кіру осы бекет арқылы. Шлагбаум мен қақпаны ашу үшін басыңыз.' }
};

// =========================================================================
// SUN POSITION (low-precision solar ephemeris, good to ~0.5°)
// =========================================================================
function sunPosition(date, lat, lon) {
    const rad = Math.PI / 180;
    const d = date.getTime() / 86400000 - 10957.5; // days since J2000.0
    const g = (357.529 + 0.98560028 * d) * rad;
    const q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * d) * rad;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const gmst = ((18.697374558 + 24.06570982441908 * d) % 24 + 24) % 24;
    const H = (gmst * 15 + lon) * rad - ra;
    const phi = lat * rad;
    const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H));
    return { alt: alt / rad, az: (az / rad + 360) % 360 }; // degrees; azimuth from north, clockwise
}

// Local Qostanay wall-clock parts, whatever the visitor's own time zone is.
function qostanayParts(date) {
    try {
        const p = {};
        new Intl.DateTimeFormat('en-GB', { timeZone: QOSTANAY.tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
            .formatToParts(date).forEach(x => { p[x.type] = +x.value; });
        return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute };
    } catch (e) {
        // shortcut: fixed UTC+5 when the browser lacks the Asia/Qostanay zone
        const t = new Date(date.getTime() + 5 * 3600000);
        return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), min: t.getUTCMinutes() };
    }
}

const SEASON_NAMES = { winter: 'Қыс', spring: 'Көктем', summer: 'Жаз', autumn: 'Күз' };
const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];

function seasonOf(m) {
    return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
}

function weatherText(code) {
    if (code == null) return '';
    if (code === 0) return 'Ашық';
    if (code <= 2) return 'Аздап бұлтты';
    if (code === 3) return 'Бұлыңғыр';
    if (code === 45 || code === 48) return 'Тұман';
    if (code >= 51 && code <= 57) return 'Сіркіреме';
    if (code >= 61 && code <= 67) return 'Жаңбыр';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Қар жауып тұр';
    if (code >= 80 && code <= 82) return 'Нөсер';
    if (code >= 95) return 'Найзағай';
    return '';
}
const isRainCode = c => c != null && ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95);
const isSnowCode = c => c != null && ((c >= 71 && c <= 77) || c === 85 || c === 86);

// =========================================================================
// ENVIRONMENT STATE
// =========================================================================
const state = {
    hourOverride: null,     // number 0..24 or null = real time
    seasonOverride: null,   // 'winter'|'spring'|'summer'|'autumn'|null = real season
    weather: null,          // { temp, code, cloud, snowDepth } from Open-Meteo, or null
    snowing: false,
    rainOverride: null,     // true|false or null = real weather
    raining: false,
    date: null              // a fixed moment for the 3D gallery (js/tour.js), no real weather then
};

const COLORS = {
    nightSky: new THREE.Color(0x070d1c),
    twilight: new THREE.Color(0xf0905a),
    cityGlow: new THREE.Color(0x422a36),
    nightTop: new THREE.Color(0x050b20),
    clearDay: new THREE.Color(0x87c8ef),
    winterDay: new THREE.Color(0xb4d2ea),
    overcast: new THREE.Color(0xaab4bf),
    sunLow: new THREE.Color(0xffa35c),
    sunHigh: new THREE.Color(0xfff7e6),
    tmp: new THREE.Color()
};

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Seasonal recolouring. Each entry: material key -> colour per look.
const SEASON_LOOKS = {
    snow: {
        grass: 0xeef3f8, outerGrass: 0xe2e8ef, footballTurf: 0xe9eff5, tartanWorkout: 0xe9eef4,
        basketballCourt: 0xe6ecf2, volleyballCourt: 0xe6ecf2, flatRoof: 0xf1f5f9, redHippedRoof: 0xe8e4e6, dormRoof: 0xe8e4e6,
        warehouseRoof: 0xeef2f6, nbRoof: 0xeef2f6, gazeboRoof: 0xeae6e8, kppBlueRoof: 0xe9eef5, pineLeaves: 0x1d4a33
    },
    spring: { grass: 0x4e9a48, outerGrass: 0x3f7f3b, treeLeaves: 0x86efac, bushGreen: 0x4ade80 },
    summer: {},
    autumn: { grass: 0x7d8a40, outerGrass: 0x5d6631, treeLeaves: 0xfacc15, bushGreen: 0xea580c }
};

function applySeasonLook(look, leaves) {
    Object.keys(mats).forEach(k => {
        const m = mats[k];
        if (!m.color) return;
        if (m.userData.base == null) m.userData.base = m.color.getHex();
        const c = SEASON_LOOKS[look][k];
        m.color.setHex(c != null ? c : m.userData.base);
    });
    mats.nbRoof.vertexColors = look !== 'snow'; // snow hides each roof's own colour
    mats.nbRoof.needsUpdate = true;
    deciduousCrowns.forEach(c => { c.visible = leaves; });
    snowOnly.forEach(c => { c.visible = look === 'snow'; });
}

let fogDensity = 0.0026;
function computeEnvironment(now) {
    now = state.date || now;
    const p = qostanayParts(now);
    let date = now;
    if (state.hourOverride != null) {
        // Same Qostanay calendar day, chosen hour (Qostanay is UTC+5).
        const h = Math.floor(state.hourOverride), mi = Math.round((state.hourOverride - h) * 60);
        date = new Date(Date.UTC(p.y, p.m - 1, p.d, h - 5, mi));
    }
    const lp = state.hourOverride != null ? qostanayParts(date) : p;
    const season = state.seasonOverride || seasonOf(lp.m);

    let snowCover, leaves;
    if (state.seasonOverride) {
        snowCover = season === 'winter';
        leaves = season !== 'winter';
    } else {
        const w = state.date ? null : state.weather;
        snowCover = w && w.snowDepth != null ? w.snowDepth > 0.02
            : season === 'winter' || (lp.m === 3 && lp.d < 25) || (lp.m === 11 && lp.d > 10);
        leaves = !(season === 'winter' || lp.m === 3 || lp.m === 11 || (lp.m === 4 && lp.d < 20));
    }
    const look = snowCover ? 'snow' : season === 'winter' ? 'autumn' : season;
    const sun = sunPosition(date, QOSTANAY.lat, QOSTANAY.lon);
    return { date, parts: lp, season, look, leaves, sun };
}

let lastLookKey = '';
function applyEnvironment() {
    const env = computeEnvironment(new Date());
    const lookKey = env.look + env.leaves;
    if (lookKey !== lastLookKey) { applySeasonLook(env.look, env.leaves); lastLookKey = lookKey; }

    const w = state.date || state.seasonOverride || state.hourOverride != null ? null : state.weather;
    state.raining = state.rainOverride != null ? state.rainOverride : !!w && isRainCode(w.code);
    const cloud = state.raining ? 1 : w && w.cloud != null ? w.cloud / 100 : 0.15;
    const elev = env.sun.alt;
    const day = smooth(-7, 6, elev);           // 0 night .. 1 day
    const dusk = Math.max(0, 1 - Math.abs(elev - 1) / 9) * (1 - cloud * 0.7); // orange glow near horizon

    // Sky & fog
    const dayColor = COLORS.tmp.copy(env.look === 'snow' ? COLORS.winterDay : COLORS.clearDay).lerp(COLORS.overcast, cloud * 0.8).multiplyScalar(state.raining ? 0.75 : 1);
    const sky = COLORS.nightSky.clone().lerp(dayColor, day).lerp(COLORS.twilight, dusk * 0.55);
    scene.background.copy(sky);
    scene.fog.color.copy(sky);
    const foggy = w && (w.code === 45 || w.code === 48);
    fogDensity = foggy ? 0.009 : state.snowing || state.raining ? 0.005 : 0.0026;

    // Sky dome: the horizon has the fog's colour, so far buildings melt into it; at night the town lights tint it
    if (skyDome) {
        const u = skyDome.material.uniforms, night = 1 - day;
        const horizon = sky.clone().lerp(WHITE, 0.18 * day * (1 - cloud)).lerp(COLORS.cityGlow, night * 0.8);
        scene.background.copy(horizon);
        scene.fog.color.copy(horizon);
        u.horizon.value.copy(horizon);
        u.zenith.value.copy(sky).multiply(COLORS.tmp.setRGB(0.42, 0.64, 0.86).lerp(WHITE, cloud * 0.8)).lerp(COLORS.nightTop, night);
        u.cloud.value = cloud;
        u.day.value = day;
    }

    // Sun direction from real azimuth/elevation
    const a = (env.sun.az - MODEL_UP_BEARING) * Math.PI / 180, e = Math.max(elev, 2) * Math.PI / 180;
    sunLight.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(160);
    sunFocus = null;
    sunLight.intensity = 1.55 * smooth(-1, 12, elev) * (1 - cloud * 0.55);
    sunLight.color.copy(COLORS.sunLow).lerp(COLORS.sunHigh, smooth(2, 25, elev));
    if (skyDome) {
        const u = skyDome.material.uniforms;
        u.sunDir.value.set(Math.sin(a) * Math.cos(elev * Math.PI / 180), Math.sin(elev * Math.PI / 180), -Math.cos(a) * Math.cos(elev * Math.PI / 180));
        u.sunColor.value.copy(sunLight.color).multiplyScalar(smooth(-6, 2, elev) * (1 - cloud));
        hemiLight.color.copy(u.zenith.value).lerp(WHITE, 0.6);      // the sky lights the scene too
        updateSkyReflection([Math.round(elev / 2), Math.round(env.sun.az / 5), Math.round(cloud * 5), env.look].join());
    }
    BILInterior.day.value.copy(hemiLight.color).lerp(WHITE, 0.3).multiplyScalar(day * (1 - cloud * 0.35));
    hemiLight.intensity = 0.1 + 0.5 * day;
    ambientLight.intensity = 0.06 + 0.2 * day;
    moonLight.userData.full = 0.32 * (1 - day);

    // Lit windows, street lamps, stars
    const night = 1 - smooth(-3, 4, elev);
    const h = env.parts.h;
    const late = h >= 23 || h < 6 ? 0.3 : 1; // after lights-out only some windows stay lit
    mats.glassLit.emissive.setHex(0xffc46b).multiplyScalar(night * late);
    mats.glassLitCool.emissive.setHex(0xe0ecff).multiplyScalar(night * 0.75 * (late < 1 ? 0.15 : 1));
    mats.gymGlassLit.emissive.setHex(0xfff1c7).multiplyScalar(night * (h >= 8 && h < 22 ? 0.9 : 0));
    streetLights.forEach(l => { l.intensity = 2.6 * night; });
    mats.signLetter.emissive.setHex(0xffffff).multiplyScalar(0.85 * night);
    mats.signHeart.emissive.setHex(0xff1a1a).multiplyScalar(0.6 * night);
    mats.canopyText.emissive.setHex(0xffffff).multiplyScalar(0.9 * night);
    mats.signFace.emissive.setHex(0x0a2cff).multiplyScalar(0.9 * night);
    mats.signSide.emissive.setHex(0xffffff).multiplyScalar(1.5 * night);
    mats.lampHead.emissive.setHex(0xffe9b0).multiplyScalar(2 * night);
    mats.headlight.emissive.setHex(0xfff6d5).multiplyScalar(night);
    mats.taillight.emissive.setHex(0xff2020).multiplyScalar(0.2 + 0.8 * night);
    neighborMaterials.forEach(m => { m.emissive.setHex(0xffd49a).multiplyScalar(night * (late < 1 ? 0.35 : 0.9)); });
    clouds.forEach(c => { c.userData.day = day > 0.25; });
    stars.material.opacity = (1 - smooth(-14, -4, elev)) * (1 - cloud);
    stars.visible = stars.material.opacity > 0.02;

    // Snowfall: real weather when known; otherwise only in the winter preview.
    state.snowing = state.seasonOverride ? state.seasonOverride === 'winter'
        : w ? isSnowCode(w.code) : false;
    if (state.raining) state.snowing = false;
    snowfall.visible = state.snowing;
    rainfall.visible = state.raining && !FX_OFF.includes('rain');
    rainfall.material.opacity = 0.22 + 0.2 * day;
    BILSurfaces.rain.surfWet.value = state.raining && !FX_OFF.includes('puddles') ? 1 : 0;
    BILSurfaces.rain.surfSky.value.copy(sky).convertSRGBToLinear();

    lifeNight = night; lifeHour = h + env.parts.min / 60;
    updateHud(env, elev);
    return env;
}

// =========================================================================
// SKY EXTRAS: stars and falling snow
// =========================================================================
let stars, snowfall, rainfall, skyDome = null, skyLight = null, skyKey = '';
function setupSky() {
    if (FX_OFF.includes('sky')) return;
    const c = () => ({ value: new THREE.Color() });
    skyDome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({
        uniforms: { horizon: c(), zenith: c(), sunColor: c(), sunDir: { value: new THREE.Vector3(0, 1, 0) }, cloud: { value: 0 }, day: { value: 1 },
            time: { value: 0 }, mirrored: { value: 0 }, noise: BILSurfaces.texture() },
        vertexShader: `
            varying vec3 vDir;
            void main() {
                vDir = position;
                gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);  // always centred on the camera
                gl_Position.z = 0.999 * gl_Position.w;
            }`,
        fragmentShader: `
            uniform vec3 horizon, zenith, sunColor, sunDir;
            uniform float cloud, day, time, mirrored;
            uniform sampler2D noise;
            varying vec3 vDir;
            void main() {
                vec3 d = normalize(vDir);
                float h = max(d.y, 0.0), s = max(dot(d, sunDir), 0.0);
                vec3 col = mix(horizon, zenith, 1.0 - exp(-4.5 * h));
                col += sunColor * (0.3 * pow(s, 12.0) + 0.35 * pow(s, 180.0) + smoothstep(0.9993, 0.9997, s));
                vec2 p = d.xz / (h + 0.15) * 0.07 + time * vec2(0.0006, 0.0002);        // clouds on a flat ceiling
                float n = 0.62 * texture2D(noise, p).g + 0.38 * texture2D(noise, p * 3.1 + 0.4).g;
                float c = smoothstep(0.52 - 0.18 * cloud, 0.72, n) * smoothstep(0.02, 0.2, h);
                vec3 lit = mix(horizon * 1.5 + 0.02, mix(vec3(1.0), horizon, 0.25 + 0.4 * cloud) + 0.4 * sunColor * pow(s, 4.0), day);
                col = mix(col, lit, c * mix(0.55, 0.75, day));
                if (mirrored > 0.0) col = mix(col, horizon * 0.35, step(d.y, 0.0));   // reflections see dark ground below
                gl_FragColor = sRGBToLinear(vec4(col, 1.0));
                #include <encodings_fragment>
            }`,
        side: THREE.BackSide, depthTest: false, depthWrite: false
    }));
    skyDome.frustumCulled = false;
    skyDome.renderOrder = -10;
    scene.add(skyDome);
}

// The sky mirrored in windows and car paint. Only those materials get it, which keeps the rest of the scene cheap.
function updateSkyReflection(key) {
    if (key === skyKey) return;
    skyKey = key;
    const u = skyDome.material.uniforms, old = skyLight, pmrem = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
    u.mirrored.value = 1;
    s.add(skyDome);
    skyLight = pmrem.fromScene(s);
    u.mirrored.value = 0;
    scene.add(skyDome);
    pmrem.dispose();
    if (old) old.dispose();
    [...windowMaterials, carParts.window, ...['Silver', 'Blue', 'Beige', 'Red', 'White', 'Dark'].map(n => mats['car' + n])].filter(Boolean).forEach(m => { m.envMap = skyLight.texture; });
}

function buildSkyExtras() {
    const sp = [];
    for (let i = 0; i < 1400; i++) {
        const u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * 0.95);
        sp.push(Math.sin(v) * Math.cos(u) * 1300, Math.cos(v) * 1300, Math.sin(v) * Math.sin(u) * 1300);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
    scene.add(stars);

    const n = BIL_PHONE ? 1500 : 3500, fp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
        fp[i * 3] = (Math.random() - 0.5) * 260;
        fp[i * 3 + 1] = Math.random() * 70;
        fp[i * 3 + 2] = (Math.random() - 0.5) * 170;
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    snowfall = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.9, depthWrite: false }));
    snowfall.visible = false;
    scene.add(snowfall);

    // Rain: short streaks in a box that travels with the camera
    const rn = BIL_PHONE ? 1200 : 2500, rg = new THREE.BufferGeometry();
    rainfall = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
    rainfall.userData.drops = Array.from({ length: rn }, () => [Math.random() * RAIN_BOX, Math.random() * RAIN_BOX, Math.random() * RAIN_BOX, 8 + Math.random() * 3]);
    rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rn * 6), 3));
    rg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rn * 6), 3));
    rainfall.frustumCulled = false;
    rainfall.visible = false;
    scene.add(rainfall);
}

const RAIN_BOX = 40, RAIN_WIND = 0.12;
function updateRain(dt, t) {
    if (!state.raining) return;
    BILSurfaces.rain.surfTime.value = t % 1000;
    if (FX_OFF.includes('rain')) return;
    rainfall.visible = !(walk.on && buildingAt(camera.position.x, camera.position.z)); // no rain indoors
    if (!rainfall.visible) return;
    const pos = rainfall.geometry.attributes.position, col = rainfall.geometry.attributes.color, c = camera.position;
    const wrap = (v, mid) => v - RAIN_BOX * Math.floor((v - mid) / RAIN_BOX + 0.5);   // keeps the drop in the box around the camera
    const lamps = streetLights.filter(l => l.intensity > 0).map(l => l.getWorldPosition(new THREE.Vector3())).filter(p => p.distanceTo(c) < RAIN_BOX);
    rainfall.userData.drops.forEach((d, i) => {
        d[1] -= d[3] * dt; d[0] += d[3] * RAIN_WIND * dt;
        const x = wrap(d[0], c.x), y = wrap(d[1], c.y), z = wrap(d[2], c.z), len = d[3] * 0.06;
        pos.array.set([x, y, z, x - len * RAIN_WIND, y + len, z], i * 6);
        let glow = 0;
        for (const p of lamps) glow = Math.max(glow, 1 - Math.hypot(x - p.x, y - p.y, z - p.z) / 7);
        const r = 0.45 + glow * 3;
        col.array.set([r, r * (1 - glow * 0.1), r * (1 - glow * 0.35), r * 0.5, r * 0.5, r * 0.5], i * 6);
    });
    pos.needsUpdate = col.needsUpdate = true;
}

function updateSnowfall(dt, t) {
    if (!snowfall.visible) return;
    if (walk.on) snowfall.position.set(camera.position.x, 0, camera.position.z);       // it snows in the streets too
    const p = snowfall.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
        p[i + 1] -= dt * (3 + (i % 7) * 0.35);
        p[i] += Math.sin(t * 0.6 + i) * dt * 0.6;
        if (p[i + 1] < 0) p[i + 1] += 70;
    }
    snowfall.geometry.attributes.position.needsUpdate = true;
}

// =========================================================================
// LIVE WEATHER (Open-Meteo, free, no key). The scene works without it.
// =========================================================================
function fetchWeather() {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + QOSTANAY.lat + '&longitude=' + QOSTANAY.lon +
        '&current=temperature_2m,weather_code,cloud_cover,snow_depth&timezone=Asia%2FQostanay';
    return fetch(url).then(r => r.ok ? r.json() : null).then(j => {
        if (!j || !j.current) return;
        const c = j.current;
        state.weather = { temp: c.temperature_2m, code: c.weather_code, cloud: c.cloud_cover, snowDepth: c.snow_depth };
        lastLookKey = '';
        applyEnvironment();
    }).catch(() => {});
}

// =========================================================================
// HUD (optional elements on the page)
// =========================================================================
function $(id) { return document.getElementById(id); }
function updateHud(env, elev) {
    const isNight = elev < -4;
    const dn = $('btn-daynight');
    if (dn) {
        dn.querySelectorAll('[data-when]').forEach(e => { e.hidden = (e.dataset.when === 'night') !== isNight; });
        dn.setAttribute('aria-label', T(isNight ? 'Күндізгі көрініске ауысу' : 'Түнгі көрініске ауысу'));
    }
    const live = state.hourOverride == null && !state.seasonOverride && state.rainOverride == null;
    const rainBtn = $('btn-rain');
    if (rainBtn) { rainBtn.setAttribute('aria-pressed', state.raining); rainBtn.classList.toggle('is-active', state.raining); }
    if ($('env-live')) $('env-live').hidden = live;
    const slider = $('time-slider');
    if (slider) {
        const hour = state.hourOverride != null ? state.hourOverride : env.parts.h + env.parts.min / 60, min = Math.floor(hour * 60 + 1e-6);
        slider.value = hour;
        slider.style.setProperty('--fill', slider.value / slider.max * 100 + '%');
        $('time-label').textContent = [Math.floor(min / 60), min % 60].map(n => String(n).padStart(2, '0')).join(':');
    }
    document.querySelectorAll('[data-season]').forEach(b => b.classList.toggle('is-active', b.dataset.season === (state.seasonOverride || '')));
}

// =========================================================================
// INTERACTION: hover names, click for info, fly-to views
// =========================================================================
// pictures in the list: images/views/<id>.jpg, made by tools/view_thumbs.js
const VIEWS = [
    { id: 'overview', name: 'Жалпы көрініс', pos: [0, 85, 120], look: [0, 4, 0] },
    { id: 'entrance', name: 'Басты кіреберіс', pos: [-32, 9, 26], look: [-52, 4, 2] },
    { id: 'sign', name: 'I love BIL', pos: [-39.6, 3.8, 23.3], look: [-53.5, 1.5, 18] },
    { id: 'school', name: 'Оқу корпустары', pos: [-120, 32, 20], look: [-40, 4, 0] },
    { id: 'block2', name: '2-корпус', pos: [0, 25, 43], look: [-17, 6, 0] },
    { id: 'dormitory', name: 'Жатақхана', pos: [4, 20, 62], look: [42, 7, 10] },
    { id: 'park', name: 'Саябақ', pos: [-58, 6, 38], look: [-74, 2.5, 20] },
    { id: 'football', name: 'Футбол алаңы', pos: [70, 25, -38], look: [36, 0, -19] },
    { id: 'courts', name: 'Баскетбол, волейбол', pos: [38, 17, -74], look: [37, 0, -43] },
    { id: 'workout', name: 'Тренажерлер', pos: [-3, 8, -4], look: [6, 1, -22] },
    { id: 'gate', name: 'Күзет бекеті', pos: [-38, 7, 58], look: [-53, 2, 40] },
    { id: 'avenue', name: 'Даңғыл жақтан', pos: [-6, 14, 92], look: [-28, 6, 0] },
    { id: 'back', name: 'Артқы жақтан', pos: [-15, 42, -92], look: [-8, 0, -6] },
    { id: 'top', name: 'Жоғарыдан', pos: [0, 190, 0.1], look: [0, 0, 0] },
    { id: 'district', name: 'Аудан', pos: [150, 150, 235], look: [0, 0, 10] }
];
let viewIndex = 0;

// The home page opens on the picture of images/start (tools/start_shots.js), then the camera rises from there to the first view.
const START_VIEW = { pos: [-34, 4.2, 33], look: [-54, 2.4, 0] }, INTRO = 5.5;    // seconds
let intro = 0;      // seconds since the rise began, 0 = no rise
function updateIntro(dt) {
    intro += dt;
    const k = smooth(0, 1, Math.max(0, intro - 1.2) / (INTRO - 1.2)), v = VIEWS[0];     // still at first, while the picture dissolves
    camera.position.set(...START_VIEW.pos).lerp(targetCamPos.set(...v.pos), k);
    camera.position.y = START_VIEW.pos[1] + (v.pos[1] - START_VIEW.pos[1]) * k * (2 - k);      // up first, over the spruces
    controls.target.set(...START_VIEW.look).lerp(targetCamLook.set(...v.look), k);
    if (k === 1) { intro = 0; controls.autoRotate = true; }
}

function setView(i) {
    viewIndex = (i + VIEWS.length) % VIEWS.length;
    const v = VIEWS[viewIndex];
    intro = 0;
    targetCamPos.set(...v.pos);
    targetCamLook.set(...v.look);
    flying = true;
    controls.autoRotate = false;
    if (roomsFloor) showFloor(0);
    if ($('view-name')) {
        $('view-name').textContent = $('view-name').parentElement.title = T(v.name);
        document.querySelectorAll('[data-view-icon]').forEach(s => { s.hidden = s.dataset.viewIcon !== v.id; });
    }
    document.querySelectorAll('[data-view]').forEach((b, k) => { b.classList.toggle('is-active', k === viewIndex); b.setAttribute('aria-pressed', k === viewIndex); });
    container.parentElement.classList.toggle('is-touring', viewIndex > 0);
}

function focusObject(key) {
    const g = objectGroups[key];
    if (!g) return;
    const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    targetCamLook.copy(c);
    targetCamPos.set(c.x + size * 0.45, c.y + size * 0.4, c.z + size * 0.7);
    flying = true;
    controls.autoRotate = false;
}

function hitKey(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects([...Object.values(objectGroups), ...(drone && drone.obj.visible ? [drone.obj] : [])], true);
    for (const h of hits) {
        let o = h.object;
        while (o && !(o.userData && o.userData.key)) o = o.parent;
        if (o) return { key: o.userData.key, onBarrier: barrierArm && isDescendant(h.object, barrierArm) };
    }
    return null;
}
function isDescendant(o, root) { for (; o; o = o.parent) if (o === root) return true; return false; }

function showInfo(key) {
    const card = $('campus-info'), info = INFO[key];
    if (!card || !info) return;
    card.querySelector('[data-info-title]').textContent = T(info.title);
    card.querySelector('[data-info-text]').textContent = T(info.text);
    const img = card.querySelector('[data-info-img]');
    img.hidden = !info.img;
    if (info.img) { img.src = ROOT + info.img; img.alt = T(info.title); }
    const link = card.querySelector('[data-info-link]');
    link.hidden = !info.link;
    if (info.link) link.href = info.link;
    card.hidden = false;
}

function setRain(on) {
    if (on && computeEnvironment(new Date()).look === 'snow') state.seasonOverride = 'autumn'; // no rain over snow cover
    state.rainOverride = on;
    applyEnvironment();
}

function setupInteraction() {
    const el = renderer.domElement, tip = $('campus-tip');
    let down = null, hoverQueued = null;
    el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointerup', e => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
        const hit = hitKey(e);
        if (!hit) return;
        if (hit.key === 'drone') { if (!drone.wasNear) drone.stay = DRONE_STAY; return; }
        if (hit.key === 'kpp') isBarrierOpen = !isBarrierOpen;
        showInfo(hit.key);
        focusObject(hit.key);
    });
    el.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || hoverQueued) return;
        hoverQueued = requestAnimationFrame(() => {
            hoverQueued = null;
            const hit = hitKey(e);
            el.style.cursor = hit ? 'pointer' : 'grab';
            if (!tip) return;
            if (hit && INFO[hit.key]) {
                tip.textContent = T(INFO[hit.key].title);
                const r = container.getBoundingClientRect();
                tip.style.transform = 'translate(' + (e.clientX - r.left + 14) + 'px,' + (e.clientY - r.top + 14) + 'px)';
                tip.hidden = false;
            } else tip.hidden = true;
        });
    });
    el.addEventListener('pointerleave', () => { if (tip) tip.hidden = true; });
    controls.addEventListener('start', () => { flying = false; intro = 0; controls.autoRotate = false; });

    const grid = document.querySelector('.view-grid');
    if (grid) VIEWS.forEach((v, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.view = v.id;
        b.innerHTML = '<img src="' + ROOT + 'images/views/' + v.id + '.jpg" alt="" width="240" height="160" loading="lazy">' + T(v.name);
        b.classList.toggle('is-active', i === viewIndex); b.setAttribute('aria-pressed', i === viewIndex);
        b.addEventListener('click', () => setView(i));
        grid.append(b);
    });
    document.querySelectorAll('[data-view-step]').forEach(b => b.addEventListener('click', () => setView(viewIndex + +b.dataset.viewStep)));
    const dn = $('btn-daynight');
    if (dn) dn.addEventListener('click', () => {
        const env = computeEnvironment(new Date());
        state.hourOverride = env.sun.alt < -4 ? 13 : 22;
        applyEnvironment();
    });
    document.querySelectorAll('[data-season]').forEach(b => b.addEventListener('click', () => {
        state.seasonOverride = b.dataset.season || null;
        state.rainOverride = null;
        applyEnvironment();
    }));
    const slider = $('time-slider');
    if (slider) slider.addEventListener('input', () => { state.hourOverride = parseFloat(slider.value); applyEnvironment(); });
    const live = $('env-live');
    if (live) live.addEventListener('click', () => { state.hourOverride = state.seasonOverride = state.rainOverride = null; applyEnvironment(); });
    const rainBtn = $('btn-rain');
    if (rainBtn) rainBtn.addEventListener('click', () => setRain(!state.raining));
    const rooms = $('btn-rooms');
    if (rooms) rooms.addEventListener('click', () => showFloor(roomsFloor ? 0 : 1, VIEWS[viewIndex].id === 'dormitory' ? 'dormitory' : 'school'));     // the building one is looking at
    document.querySelectorAll('[data-site]').forEach(b => b.addEventListener('click', () => showFloor(roomsFloor, b.dataset.site)));
    document.querySelectorAll('[data-floor]').forEach(b => b.addEventListener('click', () => showFloor(+b.dataset.floor)));
    const save = $('btn-download');
    if (save) save.addEventListener('click', () => downloadModel(save));
    const close = document.querySelector('[data-info-close]');
    if (close) close.addEventListener('click', () => { $('campus-info').hidden = true; });
}

// =========================================================================
// ROOMS VIEW: one floor at a time, walls traced from the cadastral floor plans (js/floors.js)
// =========================================================================
const FLOOR_H = { block1: 5.4, addition: 4.1, block2: 3.875, dormitory: 2.76 };
// ceilings: as written on the plans for block 2 and the ground floors, elsewhere right under the next floor
const ceilingH = (k, f) => k === 'block2' ? 2.95 : k === 'dormitory' ? 2.5 : f > 1 ? FLOOR_H[k] - 0.2 : k === 'block1' ? 3.05 : 2.45;
const floorBase = (k, f) => (f - 1) * FLOOR_H[k] + (k === 'dormitory' ? DORM_STEPS.h : 0.2);     // height of a floor above the yard

function makeRoomLabel(text, narrow) {
    // long names go on two lines, split at the space nearest the middle
    let lines = [text];
    if (text.length > 14 && text.includes(' ')) {
        const mid = text.length / 2, cut = [...text].reduce((best, ch, i) => ch === ' ' && Math.abs(i - mid) < Math.abs(best - mid) ? i : best, -1);
        lines = [text.slice(0, cut), text.slice(cut + 1)];
    }
    if (narrow) lines = text.split(/ · | /);                              // a word a line
    const c = document.createElement('canvas'), ctx = c.getContext('2d'), font = 'bold 40px system-ui, sans-serif';
    ctx.font = font;
    c.width = Math.ceil(Math.max(...lines.map(l => ctx.measureText(l).width))) + 28; c.height = 14 + 46 * lines.length;
    ctx.font = font;
    ctx.fillStyle = 'rgba(20, 32, 60, 0.82)';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, 14, 32 + i * 46));
    return labelSprite(c, lines.length > 1 ? 0.95 : 1.1);  // two-line labels a little smaller
}

// toilets and stairs carry a sign instead of a name, storerooms nothing; none of them is in the list of places
const QUIET = /дәретхана|баспалдақ|склад|қойма/i;
const SIGNS = {
    man: 'M12 2a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2zM7.5 8.2h9v7h-1.7V22h-5.6v-6.8H7.5z',
    woman: 'M12 2a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2zM9.6 8.2h4.8L18 17h-3v5H9v-5H6z',
    stairs: 'M2 21v-4h5v-4h5V9h5V5h5v16z'
};
function makeSign(name) {
    const keys = /баспалдақ/i.test(name) ? ['stairs'] : /әйел/i.test(name) ? ['woman'] : /(^|\s)ер(лер)?\s/i.test(name) ? ['man'] : ['man', 'woman'];
    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    c.width = keys.length > 1 ? 104 : 72; c.height = 72;
    ctx.fillStyle = 'rgba(20, 32, 60, 0.82)';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#fff';
    keys.forEach((k, i) => { ctx.setTransform(2.4, 0, 0, 2.4, 7 + i * 32, 7); ctx.fill(new Path2D(SIGNS[k])); });
    return labelSprite(c, 1.1);
}

function labelSprite(c, k) {
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    sp.scale.set(c.width / 60 * k, c.height / 60 * k, 1);
    sp.renderOrder = 10;
    return sp;
}

// stairwells, the same on every floor, in metres from the building centre: [x0, z0, x1, z1, run axis, entry end]
// entry end 0 = the low end of the run axis, 1 = the high end; flights go up from there, turn on a landing at the far end
// and come back to the entry end one floor higher. From the entry the way up is on the left and the way down on the right.
// A seventh value true swaps the two sides: so it is on the user's photo of block 1's stairs by the hall.
// Block 2: R (T135) and L, named as seen from the yard; block 1: T101.
const STAIRS = {
    block1: [[18.48, -8.85, 22.82, -6.17, 'x', 0, true], [-23.82, -7.65, -21.15, -3.5, 'z', 1]],
    block2: [[-5.72, 9.4, -2.92, 14.93, 'z', 0], [-5.72, -14.9, -2.92, -9.37, 'z', 1]],
    dormitory: BILDorm.wells
};
const TOP_FLOOR = { block1: 2, addition: 2, block2: 4, dormitory: BILDorm.floors };
const STRIP = 0.9, LANDING = 1.3;   // floor strip at the entry end, landing at the far end, metres
let roomsFloor = 0, roomsSite = 'school';     // the open floor, and whose: 'school' or 'dormitory'

// local frame of a stairwell: u = metres from the entry end along the run, t = across from the left (0..T); half A (t < T/2) goes up
function stairFrame(st) {
    const [x0, z0, x1, z1, axis, entry, swap] = st;
    const L = axis === 'x' ? x1 - x0 : z1 - z0, T = axis === 'x' ? z1 - z0 : x1 - x0;
    const mirror = ((axis === 'x') === !!entry) !== !!swap;             // the left hand is at the high end of the cross axis
    const toLocal = (x, z) => {
        const a = axis === 'x' ? x - x0 : z - z0, b = axis === 'x' ? z - z0 : x - x0;
        return { u: entry ? L - a : a, t: mirror ? T - b : b };
    };
    const toPlan = (u, t) => {
        const a = entry ? L - u : u, b = mirror ? T - t : t;
        return axis === 'x' ? [x0 + a, z0 + b] : [x0 + b, z0 + a];
    };
    // box size in plan from sizes along u and t
    const size = (su, st2) => axis === 'x' ? [su, st2] : [st2, su];
    return { L, T, run: L - STRIP - LANDING, toLocal, toPlan, size, inside: (x, z) => x > x0 && x < x1 && z > z0 && z < z1 };
}

// the stage of the assembly hall (block 1, floor 2), metres from the building's middle: [x, z, width, depth, height];
// three steps come up from the hall, from the corridor door and from the gym's door
const STAGE = [...[1, 2, 3].map(i => [3.95 - i * 0.33, -1.6, 0.33, 1.8, i * 0.2]), [0.97, -1.6, 2, 10.15, 0.8], [-0.03, -1.6, 1, 7.9, 0.8], [-0.03, 7.6, 1, 0.95, 0.8],
    ...[1, 2, 3].flatMap(i => [[0.9, -3 + i * 0.35, 1.7, 0.35, i * 0.2], [-0.36 + i * 0.33, 6.3, 0.34, 1.3, i * 0.2]])];
const STAGE_EDGE = [[2.94, 0.2, 0.03, 8.35], [-0.03, -1.63, 0.93, 0.03], [2.6, -1.63, 0.37, 0.03]];      // nobody climbs up from the hall
const stageAt = (x, z) => (STAGE.find(([a, b, w, d]) => x >= a && x < a + w && z >= b && z < b + d) || [])[4] || 0;

// heights (above the floor) of the walkable stair surfaces at u, t of one floor's stairwell, or [] if none
function stairSurfaces(fr, u, t, H, top) {
    if (u < STRIP) return [0];
    if (top) return [];
    if (u > fr.L - LANDING) return [H / 2];
    const k = (u - STRIP) / fr.run;
    return t < fr.T / 2 ? [k * H / 2] : [H / 2 + (1 - k) * H / 2];
}

// room floor grid from js/floors.js: g = [x0, z0, columns, hex bits]
function roomGrid(r) {
    const [x0, z0, cols, hex] = r.g, bits = [];
    for (const ch of hex) { const v = parseInt(ch, 16); bits.push(v >> 3 & 1, v >> 2 & 1, v >> 1 & 1, v & 1); }
    const rows = Math.floor(bits.length / cols);
    const has = (x, z) => {
        const i = Math.floor((x - x0) / 0.5), j = Math.floor((z - z0) / 0.5);
        return i >= 0 && j >= 0 && i < cols && j < rows && bits[j * cols + i] === 1;
    };
    let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (bits[j * cols + i]) {
        bx0 = Math.min(bx0, x0 + i * 0.5); bx1 = Math.max(bx1, x0 + i * 0.5 + 0.5);
        bz0 = Math.min(bz0, z0 + j * 0.5); bz1 = Math.max(bz1, z0 + j * 0.5 + 0.5);
    }
    return { has, bx0, bz0, bx1, bz1 };
}

// ---- furniture: chosen by the room's name (js/room-names.js) ----
const FURN_COLORS = {
    wood: 0xc49a6c, darkWood: 0x7a5434, seat: 0x2f5f9e, red: 0xa83a3a, board: 0x23443a, white: 0xf1f1ee,
    metal: 0xa9b0b8, dark: 0x2a2d33, mat: 0x2a64b8, matIn: 0xe1b12c, locker: 0x5d7f99, sofa: 0x4b6b5a, green: 0x4f8a4b
};
function furnitureMats() {
    if (mats.furn) return mats.furn;
    mats.furn = {};
    Object.entries(FURN_COLORS).forEach(([k, c]) => { mats.furn[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }); });
    mats.furn.tint = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });   // books, coats: colour per item
    return mats.furn;
}
const TINTS = [0xb23a48, 0x2b6cb0, 0x2f855a, 0xd69e2e, 0x6b46c1, 0x975a16, 0x2c7a7b, 0x4a5568];

function roomKind(name) {
    const n = (name || '').toLowerCase();
    if (!n || /баспалдақ|холл/.test(n)) return null;
    if (/дәретхана/.test(n)) return 'toilet';
    if (/қол жуатын/.test(n)) return 'wash';
    if (/кухня|ас дайындайтын/.test(n)) return 'kitchen';
    if (/асхана|кантин/.test(n)) return 'dining';
    if (/спортзал/.test(n)) return 'gym';
    if (/күрес/.test(n)) return 'wrestling';
    if (/актзал/.test(n)) return 'hall';
    if (/кітапхана/.test(n)) return 'library';
    if (/гардероб/.test(n)) return 'cloak';
    if (/склад/.test(n)) return 'store';
    if (/киім ауыстыру/.test(n)) return 'changing';
    if (/коворкинг/.test(n)) return 'cowork';
    if (/мұғалімдер бөлмесі/.test(n)) return 'staff';
    if (/лаборатор|лабаратор|stem/.test(n)) return 'lab';
    if (/информатика|медиа/.test(n)) return 'computers';
    if (/директор|орынбасар|есепші|кадр|психолог|қабылдау|бағдар|маман|жауапты|кезекші|бөлмесі/.test(n)) return 'office';
    return 'class';   // subjects, numbered rooms
}

// items for one room: {m: material key, x, y, z, w, h, d, solid, tint} in building coordinates
function furnishRoom(r, name, k) {
    if (k === 'dormitory') return BILDorm.furnish(r.id);
    const kind = roomKind(name);
    if (!kind || !r.g) return [];
    const G = roomGrid(r), cfg = campusConfig[k];
    // the window wall decides which way the room faces: windows on the pupils' left
    const sides = k === 'block2' ? ['E', 'W'] : ['N', 'S'];
    const dist = { E: cfg.width / 2 - G.bx1, W: G.bx0 + cfg.width / 2, N: G.bz0 + cfg.depth / 2, S: cfg.depth / 2 - G.bz1 };
    const side = sides.reduce((a, b) => dist[a] <= dist[b] ? a : b);
    const w = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[side];
    const f = [-w[1], w[0]], rt = [-f[1], f[0]];
    const cx = (G.bx0 + G.bx1) / 2, cz = (G.bz0 + G.bz1) / 2;
    const L = Math.abs(f[0]) ? G.bx1 - G.bx0 : G.bz1 - G.bz0, W = Math.abs(f[0]) ? G.bz1 - G.bz0 : G.bx1 - G.bx0;
    const out = [];
    // u forward (towards the board), v to the right; su, sv sizes along them
    let set;                                             // parts of one table or chair
    const put = (m, u, v, y, su, sv, h, solid, tint, of) => {
        const x = cx + u * f[0] + v * rt[0], z = cz + u * f[1] + v * rt[1];
        const sx = Math.abs(f[0]) * su + Math.abs(rt[0]) * sv, sz = Math.abs(f[1]) * su + Math.abs(rt[1]) * sv;
        out.push({ m, x, y: y + h / 2, z, w: sx, h, d: sz, solid, tint, of });
    };
    // only keep a group if its footprint is inside the room
    const fits = (u, v, su, sv) => {
        for (let a = -0.5; a <= 0.5; a += 0.5) for (let b = -0.5; b <= 0.5; b += 0.5) {
            const x = cx + (u + a * su) * f[0] + (v + b * sv) * rt[0], z = cz + (u + a * su) * f[1] + (v + b * sv) * rt[1];
            if (!G.has(x, z)) return false;
        }
        return true;
    };
    const legs = (u, v, su, sv, h, t) => [-0.5, 0.5].forEach(a => [-0.5, 0.5].forEach(b => put('metal', u + a * su, v + b * sv, 0, t, t, h, false, 0, set)));
    const chair = (u, v, back) => {                         // back = +1: sits facing +u
        set = r.id + out.length;
        put('seat', u, v, 0.43, 0.42, 0.42, 0.05, false, 0, set);
        put('seat', u - back * 0.19, v, 0.48, 0.05, 0.42, 0.45, false, 0, set);
        legs(u, v, 0.36, 0.36, 0.43, 0.025);
    };
    const table = (u, v, su, sv, m = 'wood', h = 0.74) => {
        set = r.id + out.length;
        put(m, u, v, h - 0.04, su, sv, 0.04, true, 0, set);
        legs(u, v, su - 0.1, sv - 0.1, h - 0.04, 0.04);
    };
    const grid = (u0, u1, du, v0, v1, dv, fn) => {
        for (let u = u0; u <= u1 + 1e-6; u += du) for (let v = v0; v <= v1 + 1e-6; v += dv) fn(u, v);
    };
    const board = () => {
        if (!fits(L / 2 - 0.3, 0, 0.3, Math.min(3.6, W - 1.2))) return;
        put('board', L / 2 - 0.08, 0, 0.9, 0.05, Math.min(3.6, W - 1.2), 1.2);
        put('white', L / 2 - 0.1, 0, 0.85, 0.08, Math.min(3.8, W - 1), 0.05);
    };
    const teacher = () => {
        const u = L / 2 - 1.2, v = W / 2 - 1.3;
        if (!fits(u, v, 1.6, 1.6)) return;
        table(u, v, 0.7, 1.4, 'darkWood');
        chair(u + 0.6, v, -1);
    };
    const desks = (screens) => grid(-L / 2 + 0.9, L / 2 - 2.5, 1.25, -W / 2 + 1.1, W / 2 - 1.1, 1.75, (u, v) => {
        if (!fits(u - 0.2, v, 1.0, 1.3)) return;
        table(u, v, 0.55, 1.2);
        chair(u - 0.5, v - 0.3, 1); chair(u - 0.5, v + 0.3, 1);
        if (screens) { put('dark', u + 0.1, v - 0.3, 0.76, 0.04, 0.5, 0.32); put('dark', u + 0.1, v + 0.3, 0.76, 0.04, 0.5, 0.32); }
    });
    const along = (m, side2, u0, u1, depth, h, y = 0) => {      // a run of units along the side wall v = ±W/2
        const su = u1 - u0, u = (u0 + u1) / 2, v = side2 * (W / 2 - depth / 2 - 0.05);
        if (su > 0.4 && fits(u, v, su, depth)) put(m, u, v, y, su, depth, h, true);
    };
    switch (kind) {
    case 'class': board(); teacher(); desks(false); break;
    case 'computers': board(); teacher(); desks(true); break;
    case 'lab':
        board(); teacher();
        grid(-L / 2 + 1.0, L / 2 - 2.6, 1.6, 0, 0, 1, u => {
            const sv = W - 2.4;
            if (sv < 1 || !fits(u, 0, 0.8, sv)) return;
            put('white', u, 0, 0, 0.75, sv, 0.9, true);
            for (let v = -sv / 2 + 0.4; v <= sv / 2 - 0.3; v += 0.7) put('dark', u - 0.6, v, 0, 0.32, 0.32, 0.62);
        });
        along('white', 1, -L / 2 + 0.5, L / 2 - 1, 0.6, 0.9);
        break;
    case 'library':
        grid(-L / 2 + 0.8, -0.4, 1.4, 0, 0, 1, u => {
            const sv = W - 2;
            if (sv < 1 || !fits(u, 0, 0.4, sv)) return;
            put('darkWood', u, 0, 0, 0.36, sv, 2.0, true);
            for (let s = 0; s < 4; s++) for (let v = -sv / 2 + 0.3; v < sv / 2 - 0.2; v += 0.45) {
                const tint = TINTS[(s * 7 + Math.round(v * 10) + Math.round(u * 3)) & 7];
                put('tint', u, v, 0.25 + s * 0.45, 0.42, 0.4, 0.3, false, tint);
            }
        });
        grid(0.8, L / 2 - 1, 1.8, -W / 2 + 1.4, W / 2 - 1.4, 2.4, (u, v) => {
            if (!fits(u, v, 1.6, 1.8)) return;
            table(u, v, 0.9, 1.6); chair(u - 0.65, v - 0.4, 1); chair(u - 0.65, v + 0.4, 1); chair(u + 0.65, v - 0.4, -1); chair(u + 0.65, v + 0.4, -1);
        });
        break;
    case 'office': case 'staff': {
        if (kind === 'office') {
            const u = L / 2 - 1.1;
            if (fits(u, 0, 1.8, 1.8)) { table(u, 0, 0.8, 1.6, 'darkWood'); chair(u + 0.6, 0, -1); chair(u - 0.75, -0.45, 1); chair(u - 0.75, 0.45, 1); }
            if (L > 4.5 && W > 3) {
                const su = L - 3.6;
                if (fits(-0.9, 0, su, 1.6)) {
                    table(-0.9, 0, su, 1.0);
                    for (let u2 = -0.9 - su / 2 + 0.35; u2 <= -0.9 + su / 2 - 0.3; u2 += 0.7) { chair(u2, -0.75, 1); chair(u2, 0.75, 1); }
                }
            }
        } else {
            const su = Math.min(L - 2, 5), sv = Math.min(W - 2.2, 1.4);
            if (su > 1 && sv > 0.6 && fits(0, 0, su, sv)) {
                table(0, 0, su, sv);
                for (let u2 = -su / 2 + 0.35; u2 <= su / 2 - 0.3; u2 += 0.7) { chair(u2, -sv / 2 - 0.35, 1); chair(u2, sv / 2 + 0.35, 1); }
            }
        }
        along('darkWood', -1, -L / 2 + 0.6, -L / 2 + 2.2, 0.45, 1.9);
        break;
    }
    case 'dining':
        grid(-L / 2 + 1.2, L / 2 - 1.2, 2.0, -W / 2 + 1.4, W / 2 - 1.4, 2.6, (u, v) => {
            if (!fits(u, v, 1.6, 2.0)) return;
            table(u, v, 0.8, 1.8, 'white');
            put('wood', u - 0.65, v, 0, 0.3, 1.7, 0.45, true); put('wood', u + 0.65, v, 0, 0.3, 1.7, 0.45, true);
        });
        break;
    case 'kitchen':
        along('metal', -1, -L / 2 + 0.4, L / 2 - 0.4, 0.65, 0.9);
        along('metal', 1, -L / 2 + 0.4, L / 2 - 1.4, 0.65, 0.9);
        if (fits(0, 0, 1.0, 1.4) && W > 3.2) put('dark', 0, 0, 0, 0.9, 1.3, 0.9, true);
        break;
    case 'toilet': {
        const n = Math.max(1, Math.floor((L - 0.6) / 0.95));
        for (let i = 0; i < n; i++) {
            const u = -L / 2 + 0.6 + i * 0.95, v = -W / 2 + 0.75;
            if (!fits(u, v, 0.9, 1.4)) continue;
            put('white', u, -W / 2 + 0.35, 0, 0.4, 0.55, 0.42, true);
            put('locker', u + 0.47, v, 0.1, 0.04, 1.4, 1.8, true);
        }
        along('white', 1, -L / 2 + 0.4, L / 2 - 0.4, 0.45, 0.15, 0.8);
        break;
    }
    case 'wash': along('white', -1, -L / 2 + 0.4, L / 2 - 0.4, 0.5, 0.15, 0.8); along('white', 1, -L / 2 + 0.4, L / 2 - 0.4, 0.5, 0.15, 0.8); break;
    case 'gym':
        [-1, 1].forEach(s => {
            const u = s * (L / 2 - 0.4);
            if (!fits(u, 0, 0.6, 1.8)) return;
            put('white', u, 0, 2.6, 0.05, 1.8, 1.05);
            put('red', u - s * 0.35, 0, 2.75, 0.45, 0.45, 0.03);
            put('metal', u, 0, 0, 0.12, 0.12, 2.6, true);
        });
        along('wood', -1, -L / 2 + 2, L / 2 - 2, 0.3, 0.45);
        along('wood', 1, -L / 2 + 2, L / 2 - 2, 0.3, 0.45);
        break;
    case 'wrestling':
        if (fits(0, 0, L - 1.4, W - 1.4)) { put('mat', 0, 0, 0, L - 1.4, W - 1.4, 0.08, false); put('matIn', 0, 0, 0.08, Math.min(L, W) - 3, Math.min(L, W) - 3, 0.01, false); }
        break;
    case 'hall':
        grid(-L / 2 + 0.8, L / 2 - 4, 0.95, -W / 2 + 0.7, W / 2 - 0.7, 0.55, (u, v) => {
            if (Math.abs(v) < 0.7 || !fits(u, v, 0.5, 0.5)) return;
            put('red', u, v, 0.42, 0.45, 0.45, 0.06); put('red', u - 0.2, v, 0.45, 0.06, 0.45, 0.5); put('white', u - 0.2, v, 0.66, 0.08, 0.47, 0.31); put('dark', u, v, 0, 0.3, 0.3, 0.42);
        });
        break;
    case 'cloak':
        grid(-L / 2 + 0.9, L / 2 - 0.9, 1.4, 0, 0, 1, u => {
            const sv = W - 1.6;
            if (sv < 0.8 || !fits(u, 0, 0.5, sv)) return;
            put('metal', u, 0, 1.7, 0.05, sv, 0.05);
            put('metal', u, -sv / 2, 0, 0.05, 0.05, 1.75, true); put('metal', u, sv / 2, 0, 0.05, 0.05, 1.75, true);
            for (let v = -sv / 2 + 0.2; v < sv / 2 - 0.1; v += 0.3) put('tint', u, v, 0.75, 0.45, 0.22, 0.9, false, TINTS[Math.round(v * 13 + u * 7) & 7]);
        });
        break;
    case 'store':
        along('metal', -1, -L / 2 + 0.4, L / 2 - 0.4, 0.5, 2.0);
        along('metal', 1, -L / 2 + 0.4, L / 2 - 0.4, 0.5, 2.0);
        break;
    case 'changing':
        along('locker', -1, -L / 2 + 0.4, L / 2 - 0.4, 0.45, 1.8);
        if (fits(0, 0, L - 1.6, 0.5)) put('wood', 0, 0, 0, L - 1.6, 0.4, 0.45, true);
        break;
    case 'cowork':
        grid(-L / 2 + 1.4, L / 2 - 1.4, 2.4, -W / 2 + 1.4, W / 2 - 1.4, 2.4, (u, v) => {
            if (!fits(u, v, 2.0, 2.0)) return;
            table(u, v, 0.9, 0.9); chair(u - 0.65, v, 1); chair(u + 0.65, v, -1); chair(u, v - 0.65, 1); chair(u, v + 0.65, 1);
        });
        along('sofa', -1, -1.2, 1.2, 0.8, 0.45);
        break;
    }
    return out;
}

// what is left of a box [x, z, width, depth] along its longer side when a hole of the same form is cut out
const overlap = ([x, z, w, d], [hx, hz, hw, hd]) => x + w > hx + 0.01 && hx + hw > x + 0.01 && z + d > hz + 0.01 && hz + hd > z + 0.01;
function cutBox(box, hole) {
    if (!overlap(box, hole)) return [box];
    const [x, z, w, d] = box, [hx, hz, hw, hd] = hole;
    return (w > d ? [[x, z, hx - x, d], [hx + hw, z, x + w - hx - hw, d]] : [[x, z, w, hz - z], [x, hz + hd, w, z + d - hz - hd]]).filter(r => Math.max(r[2], r[3]) > 0.05 && Math.min(r[2], r[3]) > 0);
}

// frame of a window seen from inside: border, a bar under the top third, and a narrow sash; [x, y, z, w, h, d]
function windowBars([x, z, w, d], y0, y1) {
    const along = w > d, L = Math.max(w, d), T = 0.07, H = y1 - y0, split = y0 + H * 0.66, sash = -L / 2 + L * 0.3;
    const bar = (s, y, len, h) => (along ? [x + w / 2 + s, y, z + d / 2, len, h, 0.1] : [x + w / 2, y, z + d / 2 + s, 0.1, h, len]);
    const out = [bar(0, y0 + T / 2, L, T), bar(0, y1 - T / 2, L, T), bar(-L / 2 + T / 2, y0 + H / 2, T, H), bar(L / 2 - T / 2, y0 + H / 2, T, H)];
    if (H > 3) [-1, 0, 1].forEach(i => out.push(bar(i * L / 4, y0 + H / 2, T, H))), [0.86, 0.51, 0.34].forEach(i => out.push(bar(0, y0 + H * i, L, T)));      // as createGymPanoramicWindow
    else if (L > 0.9) out.push(bar(0, split, L, T), bar(sash, (y0 + split) / 2, T, split - y0));
    return out;
}

// what the school's inside is made of: [colour, roughness, finish of js/interior.js]
const SCHOOL = {
    wall: [0xf0e4cf, 0.85, 'paint'], floor: [0xbfb299, 0.38, 'tile'], ceiling: [0xf3f1ec, 0.95, 'hung'], door: [0xffffff, 0.55, 'wood'], trim: [0xf4f4f1, 0.4, 'plastic'],
    stair: [0xa3a19c, 0.6, 'stone'], handrail: [0x7a4320, 0.45, 'wood']
};
const SCHOOL_FURN = {                                            // the keys of FURN_COLORS
    wood: [0xc2935c, 0.5, 'wood'], darkWood: [0x8a5e3c, 0.45, 'wood'], seat: [0x2d4f78, 0.6, 'plastic'], red: [0x9c3437, 0.9, 'cloth'], board: [0x274a3d, 0.7, 'plastic'],
    white: [0xeeece6, 0.4, 'plastic'], metal: [0x83888c, 0.45, 'metal'], dark: [0x2b2d31, 0.5, 'plastic'], mat: [0x2f63a6, 0.75, 'cloth'], matIn: [0xd9b03c, 0.75, 'cloth'],
    locker: [0x6f8c9c, 0.5, 'metal'], sofa: [0x5c7564, 0.95, 'cloth'], green: [0x55884f, 0.8, 'plastic'], tint: [0xffffff, 0.9, 'cloth']
};
const finish = (mat, kind) => (FX_OFF.includes('textures') ? mat : BILInterior.apply(mat, kind));
let school = null;
function schoolMats() {
    if (school) return school;
    const make = list => Object.fromEntries(Object.entries(list).map(([key, [color, roughness, kind]]) => [key, finish(new THREE.MeshStandardMaterial({ color, roughness }), kind)]));
    BILInterior.on.value = FX_OFF.includes('roomlight') ? 0 : walk.on ? 1 : 0.75;         // the rooms view has the sun as well
    BILInterior.setup(SHELLS.flatMap(k => Object.keys(BIL_FLOORS).filter(f => BIL_FLOORS[f][k]).map(f => {
        const c = campusConfig[k];
        return { k, f: +f, x0: c.posX - c.width / 2, z0: c.posZ - c.depth / 2, width: c.width, depth: c.depth, base: floorBase(k, +f), lid: ceilingH(k, +f), next: floorBase(k, +f + 1) };
    })));
    return (school = { ...make(SCHOOL), furn: make(SCHOOL_FURN), lamp: new THREE.MeshBasicMaterial({ map: lampTexture(), color: new THREE.Color(1.9, 1.86, 1.75) }) });
}

// a square ceiling lamp: white frame, four tubes behind a ribbed cover
function lampTexture() {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 128;
    g.fillStyle = '#cfcfcb'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#f4f3ec'; g.fillRect(6, 6, 116, 116);
    [20, 49, 78, 107].forEach(x => { const l = g.createLinearGradient(x - 14, 0, x + 14, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, '#fff'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(x - 14, 6, 28, 116); });
    g.fillStyle = 'rgba(120,120,112,.22)';
    for (let y = 12; y < 122; y += 8) g.fillRect(6, y, 116, 1);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
}

// the light of a floor is counted again when its furniture changes; one floor per frame, the walker's own first
const unlit = new Set();
function lightRooms() {
    if (!unlit.size) return;
    const list = [...unlit], y = walk.on ? walk.feet : 1e3, g = list.sort((a, b) => Math.abs(a.userData.light.base - y) - Math.abs(b.userData.light.base - y))[0];
    unlit.delete(g);
    const { k, f, light: L } = g.userData, c = campusConfig[k], x0 = c.posX - c.width / 2, z0 = c.posZ - c.depth / 2;
    const own = Object.values(walk.looks).filter(l => l.k === k && l.f === f).flatMap(l => l.feet).map(([x, z, w, d]) => [x - x0, z - z0, w, d]);
    const here = ([x, z, ...more]) => [x + c.width / 2, z + c.depth / 2, ...more];
    BILInterior.bake(k, f, { walls: L.walls.map(here), windows: L.windows.map(here), lamps: L.lamps.map(here), things: L.things.map(here).concat(own) });
}

// the outer cladding of one floor: dark, orange between the windows; top = where the dark part above them ends
function facade(k, f, sill, winTop, top, doorTop, span) {
    const p = BIL_FLOORS[f][k], c = campusConfig[k], W = c.width, D = c.depth, T = 0.05, dark = [], orange = [];
    const joined = SHELLS.filter(o => o !== k && TOP_FLOOR[o] >= f).map(o => {
        const b = campusConfig[o];
        return [b.posX - c.posX - b.width / 2 - 0.2, b.posZ - c.posZ - b.depth / 2 - 0.2, b.width + 0.4, b.depth + 0.4];
    });
    const sides = [[-W / 2, -D / 2 - T, W, T], [-W / 2, D / 2, W, T], [-W / 2 - T, -D / 2, T, D], [W / 2, -D / 2, T, D]];
    const cut = (r, list) => list.reduce((rs, h) => rs.flatMap(q => cutBox(q, h)), [r]);
    const grow = ([x, z, w, d]) => (w > d ? [x, z - 0.4, w, d + 0.8] : [x - 0.4, z, w + 0.8, d]);
    const tall = p.windows.filter(w => span(w)[1] > winTop).map(w => grow(w));
    const low = k === 'dormitory' && f === 1 ? -DORM_STEPS.h : -0.2;
    const put = (list, y0, y1) => ([x, z, w, d]) => list.push([x + w / 2, (y0 + y1) / 2, z + d / 2, w, y1 - y0, d]);
    sides.forEach(r => {
        const outer = cut(r, joined.map(grow)), doors = p.doors.map(grow), free = outer.flatMap(q => cut(q, doors));
        free.flatMap(q => cut(q, tall)).forEach(put(dark, low, sill));
        if (top > winTop) outer.flatMap(q => cut(q, tall)).forEach(put(dark, winTop, top));
        free.forEach(q => p.windows.filter(w => span(w)[1] > winTop && overlap(q, grow(w))).forEach(w => {
            const [y0, y1] = span(w), r2 = [w[0], q[1], w[2], q[3]];               // the tall windows are all in the long front
            put(dark, low, y0)(r2); put(dark, y1, top)(r2);
        }));
        free.flatMap(q => cut(q, p.windows.map(grow))).forEach(put(orange, sill, winTop));
        // over the doors
        outer.forEach(q => doors.filter(d => overlap(q, d)).forEach(([x, z, w, d]) => put(orange, doorTop, winTop)(q[2] > q[3] ? [x, q[1], w, q[3]] : [q[0], z, q[2], d])));
    });
    return { dark, orange };
}

// blue mountains with snowy ridges, after the photo of the 4th floor
function muralTexture() {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 512; c.height = 896;
    const sky = g.createLinearGradient(0, 0, 0, 896);
    [[0, '#14263f'], [0.35, '#1f4a78'], [0.7, '#2f7fae'], [1, '#173a5c']].forEach(([t, col]) => sky.addColorStop(t, col));
    g.fillStyle = sky; g.fillRect(0, 0, 512, 896);
    [['#3f77a8', 130, 60], ['#dfeaf2', 175, 70], ['#2a5f92', 215, 65], ['#8fc0dc', 330, 55], ['#1d4872', 370, 60], ['#e8f1f6', 520, 45], ['#2c6d9f', 555, 50], ['#5fa3c9', 700, 40], ['#16375a', 735, 45]].forEach(([col, y, a], i) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, 896);
        for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + a * Math.sin(x / 95 + i * 1.7) + a * 0.35 * Math.sin(x / 31 + i * 2.3));
        g.lineTo(512, 896); g.fill();
    });
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
}

// one floor of one building as a group in building coordinates, the same for the walk and the rooms view;
// open = without the ceiling and everything above CUT, to look in from above; bare = ids of rooms without the automatic furniture
const CUT = 3.05;
function buildFloor(f, k, open, bare = []) {
    const p = BIL_FLOORS[f][k], cfg = campusConfig[k], g = new THREE.Group();
    const H = FLOOR_H[k], base = floorBase(k, f), top = f >= TOP_FLOOR[k], dorm = k === 'dormitory';
    // block2: windows 1.85 m high as on the facade photo
    const WALL_H = ceilingH(k, f), SILL = dorm ? 0.85 : 0.9, DOOR_H = dorm ? 2 : 2.1;
    const WIN_TOP = k === 'block2' ? SILL + 1.85 : dorm ? SILL + 1.2 : Math.min(H - 0.6, 3.0, WALL_H - 0.2);
    // the gym and the assembly hall have the tall windows seen on the front (createBlock1Group)
    const span = w => (k === 'block1' && f === 2 && w[4] === 'S' ? [0.4, 4.3] : [SILL, WIN_TOP]);
    const names = window.BIL_ROOM_NAMES || {};
    const S = dorm ? null : schoolMats(), wallMat = S ? S.wall : mats.roomWall, trimMat = S ? S.trim : mats.whiteTrim;
    if (!mats.stair) mats.stair = new THREE.MeshStandardMaterial({ color: 0x8c939c, roughness: 0.9 });
    if (!mats.doorLeaf) mats.doorLeaf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    if (!mats.clearGlass) mats.clearGlass = new THREE.MeshStandardMaterial({ color: 0xcfe4f2, roughness: 0.1, transparent: true, opacity: 0.12, depthWrite: false });
    if (!mats.ceiling) mats.ceiling = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.9 });
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const boxes = (list, mat, place, tints) => {
        const mesh = new THREE.InstancedMesh(unit, mat, Math.max(list.length, 1));
        mesh.count = list.length;
        list.forEach((it, i) => {
            place(it); mesh.setMatrixAt(i, m);
            if (tints) mesh.setColorAt(i, col.setHex(it.tint || 0xffffff));
        });
        mesh.castShadow = mesh.receiveShadow = true;
        return mesh;
    };
    const box = (x, y, z, w, h, d) => {
        const y0 = y - h / 2, y1 = Math.max(y0, open ? Math.min(y0 + h, base + CUT) : y0 + h);
        const cut = y1 > y0 ? 1 : 0;                                   // all of it above CUT: nothing left to draw
        m.compose(new THREE.Vector3(x, (y0 + y1) / 2, z), q.identity(), new THREE.Vector3(w * cut, y1 - y0, d * cut));
    };
    const stairs = (STAIRS[k] || []).map(st => ({ st, fr: stairFrame(st) }));
    const inStair = (x, z) => stairs.some(s => s.fr.inside(x, z));
    // traced walls inside a stairwell or across its entry are left out: the stairs bring their own
    const openToStair = ([x, z, w, d]) => stairs.some(({ fr }) => {
        const a = fr.toLocal(x + w / 2, z + d / 2);
        return a.u > -0.35 && a.u < fr.L - 0.25 && a.t > 0.15 && a.t < fr.T - 0.15;
    });
    // the plans draw some walls right across the doors to the next building: open them there
    const joins = p.doors.filter(([x, z, w, d]) => (w < d ? [[-0.6, 0], [0.6, 0]] : [[0, -0.6], [0, 0.6]])
        .every(([a, b]) => buildingAt(cfg.posX + x + w / 2 + a * (1 + w), cfg.posZ + z + d / 2 + b * (1 + d)))).filter(([x, z, w, d]) =>
        Math.min(x + cfg.width / 2, z + cfg.depth / 2, cfg.width / 2 - x - w, cfg.depth / 2 - z - d) < 0.1);
    const walls = joins.reduce((list, d) => list.flatMap(w => cutBox(w, d)), p.walls.filter(w => !openToStair(w)));

    // floor slab, with holes where the stairs come up from below
    const slabParts = [[-cfg.width / 2, -cfg.depth / 2, cfg.width / 2, cfg.depth / 2]];
    if (f > 1) stairs.forEach(({ fr }) => {
        const [ax, az] = fr.toPlan(STRIP, 0), [bx, bz] = fr.toPlan(fr.L, fr.T);
        const hole = [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)];
        for (let i = slabParts.length - 1; i >= 0; i--) {
            const [x0, z0, x1, z1] = slabParts[i];
            if (hole[0] >= x1 || hole[2] <= x0 || hole[1] >= z1 || hole[3] <= z0) continue;
            slabParts.splice(i, 1,
                [x0, z0, hole[0], z1], [hole[2], z0, x1, z1],
                [Math.max(x0, hole[0]), z0, Math.min(x1, hole[2]), hole[1]], [Math.max(x0, hole[0]), hole[3], Math.min(x1, hole[2]), z1]);
        }
    });
    const parts = slabParts.filter(([x0, z0, x1, z1]) => x1 - x0 > 0.01 && z1 - z0 > 0.01);
    g.add(boxes(parts, S ? S.floor : mats.roomFloor, ([x0, z0, x1, z1]) => box((x0 + x1) / 2, base - 0.1, (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0)));
    // the ceiling of the floor below hangs under the slab, with the same holes for the stairs
    const ceilings = (y0, y1, list) => g.add(boxes(list, S ? S.ceiling : mats.ceiling, ([x0, z0, x1, z1]) => box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)));
    if (f > 1) ceilings(base - H + ceilingH(k, f - 1) - 0.01, base - 0.2, parts);
    if (top && !open) ceilings(base + WALL_H, base + H, [[-cfg.width / 2, -cfg.depth / 2, cfg.width / 2, cfg.depth / 2]]);

    g.add(boxes(walls, wallMat, ([x, z, w, d]) => box(x + w / 2, base + WALL_H / 2, z + d / 2, w, WALL_H, d)));
    // windows: wall below the sill, glass, wall above
    const openings = p.windows.map(w => [...w.slice(0, 4), ...span(w)]);
    g.add(boxes(openings, wallMat, ([x, z, w, d, s]) => box(x + w / 2, base + s / 2, z + d / 2, w, s, d)));
    const panes = boxes(openings, mats.clearGlass, ([x, z, w, d, y0, y1]) => {
        const along = w > d;
        box(x + w / 2, base + (y0 + y1) / 2, z + d / 2, along ? w : 0.08, y1 - y0, along ? 0.08 : d);
    });
    g.add(panes);
    panes.castShadow = panes.receiveShadow = false;                 // daylight comes in
    g.add(boxes(p.windows.flatMap(r => windowBars(r, ...span(r))), trimMat, ([x, y, z, w, h, d]) => box(x, base + y, z, w, h, d)));
    const skin = facade(k, f, SILL, WIN_TOP, H - 0.2, DOOR_H, span);
    const siding = dorm && (f === 1 ? mats.dormPlinth : mats.dormWall);
    g.add(boxes(skin.dark, siding || mats.panelBlack, ([x, y, z, w, h, d]) => box(x, base + y, z, w, h, d)));
    g.add(boxes(skin.orange, siding || mats.panelOrange, ([x, y, z, w, h, d]) => box(x, base + y, z, w, h, d)));
    if (k === 'block2' && top && !open) {
        const roof = new THREE.Mesh(createHippedRoofGeometry(cfg.width + 0.8, 4.2, cfg.depth + 0.8, 4.5), mats.redHippedRoof);
        roof.position.y = base + H + 0.01;
        g.add(roof);
    }
    if (WALL_H > WIN_TOP) g.add(boxes(openings, wallMat, ([x, z, w, d, , y1]) => box(x + w / 2, base + (y1 + WALL_H) / 2, z + d / 2, w, WALL_H - y1, d)));
    // doors: lintel over the opening, leaf turning on its hinge; they stand open, in the walk they shut when nobody is near (updateDoors)
    g.add(boxes(p.doors, wallMat, ([x, z, w, d]) => box(x + w / 2, base + (DOOR_H + WALL_H) / 2, z + d / 2, w, WALL_H - DOOR_H, d)));
    const leaves = p.doors.map(([x, z, w, d]) => {
        const along = w > d, white = (k === 'block2' && f === 4) || (k === 'block1' && f === 1 && z > 6);       // 4th floor, entrance
        return { along, len: Math.max(w, d) - 0.1, x: along ? x + 0.05 : x + w / 2, z: along ? z + d / 2 : z + 0.05, cx: x + w / 2, cz: z + d / 2, k: 1, tint: white ? 0xf4f6f8 : dorm ? 0x8a5a36 : 0xa8703c,
            turn: along && dorm && z < 0 ? -1.2 : 1.2 };                     // the dormitory's doors open into the rooms
    });
    const leaf = it => {                                                    // k = 0 shut .. 1 open
        const a = (it.along ? 0 : Math.PI / 2) + it.turn * it.k;
        q.setFromAxisAngle(up, -a);
        m.compose(new THREE.Vector3(it.x + Math.cos(a) * it.len / 2, base + DOOR_H / 2, it.z + Math.sin(a) * it.len / 2), q, new THREE.Vector3(it.len, DOOR_H, 0.05));
        return m;
    };
    const doorMesh = boxes(leaves, S ? S.door : mats.doorLeaf, leaf, true);
    g.add(doorMesh);
    if (!open && !dorm) g.userData.doors = { leaves, base, set: (it, i) => { doorMesh.setMatrixAt(i, leaf(it)); doorMesh.instanceMatrix.needsUpdate = true; } };

    // lamps: whole tiles of the hung ceiling, about 2.4 m apart in the rooms, then in what is left (corridors)
    const lamps = [];
    if (!dorm) {
        const hidden = [], tile = (v, o) => (Math.floor((v + o) / 0.6) + 0.5) * 0.6 - o, corners = [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]];
        const grids = p.rooms.filter(r => r.g).map(roomGrid);
        grids.forEach((G, i) => {
            const list = p.rooms.filter(r => r.g)[i].id === 'T207' ? hidden : lamps;          // the gym has its own (js/room-looks.js), here only their light
            const w = G.bx1 - G.bx0, d = G.bz1 - G.bz0, nx = Math.max(1, Math.round(w / 2.4)), nz = Math.max(1, Math.round(d / 2.4));
            for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
                const x = tile(G.bx0 + (i + 0.5) * w / nx, cfg.posX), z = tile(G.bz0 + (j + 0.5) * d / nz, cfg.posZ);
                if (corners.every(([a, b]) => G.has(x + a, z + b)) && !inStair(x, z)) list.push([x, z]);
            }
        });
        const rooms = lamps.length;
        for (let x = tile(-cfg.width / 2 + 0.9, cfg.posX); x < cfg.width / 2 - 0.6; x += 0.6) for (let z = tile(-cfg.depth / 2 + 0.9, cfg.posZ); z < cfg.depth / 2 - 0.6; z += 0.6) {
            if (inStair(x, z) || corners.some(([a, b]) => grids.some(G => G.has(x + a, z + b)))) continue;
            if (walls.some(w => overlap(w, [x - 0.6, z - 0.6, 1.2, 1.2])) || lamps.some(([a, b], i) => i >= rooms && Math.max(Math.abs(a - x), Math.abs(b - z)) < 2.3)) continue;
            lamps.push([x, z]);
        }
        if (!open) {
            const mesh = boxes(lamps, S.lamp, ([x, z]) => box(x, base + WALL_H - 0.02, z, 0.57, 0.02, 0.57));
            mesh.castShadow = false;
            g.add(mesh);
        }
        lamps.push(...hidden);
    }

    const addLabel = (label, x, z) => {
        if (dorm) label.scale.multiplyScalar(0.7);                       // its rooms are 3 m wide
        if (!open) { label.material.depthTest = true; label.scale.multiplyScalar(0.3); }
        label.position.set(x, base + (open ? CUT + 0.8 : Math.min(WALL_H - 0.3, 2.7)), z);
        g.add(label);
    };

    // stairs: steps up half A to the landing, back up half B to the next floor; an open floor has only the steps below the cut
    const solids = [];
    stairs.forEach(({ st, fr }) => {
        const N = 12, du = fr.run / N, rise = H / 2 / N, half = fr.T / 2;
        const cut = open ? CUT : Infinity;
        const items = [];
        if (!top) {
            for (let i = 0; i < N; i++) {
                const hA = (i + 1) * rise, hB = H / 2 + (N - i) * rise;
                const u = STRIP + (i + 0.5) * du;
                if (hA <= cut) items.push([u, half / 2, du, half - 0.05, hA]);
                // looking in from above, the way down from this floor must not be hidden under the next flight up
                if (hB <= cut && !(open && f > 1)) items.push([u, half + half / 2, du, half - 0.05, hB]);
            }
            if (H / 2 <= cut) items.push([fr.L - LANDING / 2, fr.T / 2, LANDING, fr.T, H / 2]);
        }
        // steps are slabs, so there is head room on the flight below
        g.add(boxes(items, S ? S.stair : mats.stair, ([u, t, su, st2, h]) => {
            const [x, z] = fr.toPlan(u, t), [sx, sz] = fr.size(su, st2), thick = Math.min(h, rise + 0.15);
            box(x, base + h - thick / 2, z, sx, thick, sz);
        }));
        // wall between the two flights, and on the top floor a rail where the way up would start
        const div = [[STRIP + fr.run / 2, half, fr.run, 0.12]];
        if (top) div.push([STRIP, half / 2, 0.06, half]);
        // [height of the bottom, height]: a wall, or on the top floor three white rails
        const bars = top ? [[0.3, 0.04], [0.62, 0.04], [0.96, 0.05]] : [[0, H - 0.2]];
        g.add(boxes(div.flatMap(r => bars.map(b => [...r, ...b])), top ? trimMat : wallMat, ([u, t, su, st2, y, h]) => {
            const [x, z] = fr.toPlan(u, t), [sx, sz] = fr.size(su, st2);
            box(x, base + y + h / 2, z, top ? Math.max(sx, 0.05) : sx, h, sz);
        }));
        if (top && k === 'block1') g.add(boxes(div, S.handrail, ([u, t, su, st2]) => {        // wooden handrail
            const [x, z] = fr.toPlan(u, t), [sx, sz] = fr.size(su, st2);
            box(x, base + 1.02, z, Math.max(sx, 0.08), 0.06, Math.max(sz, 0.08));
        }));
        if (top) g.add(boxes([[STRIP, 0.05], [STRIP, half], [STRIP + fr.run / 2, half], [STRIP + fr.run, half]], trimMat, ([u, t]) => {
            const [x, z] = fr.toPlan(u, t);
            box(x, base + 0.5, z, 0.05, 1, 0.05);
        }));
        if (k === 'block2' && top && st[5] === 0) {                    // the painted wall by the hall of the 4th floor
            if (!mats.mural) mats.mural = finish(new THREE.MeshStandardMaterial({ map: muralTexture(), roughness: 0.9 }), 'flat');
            const [x, z] = fr.toPlan(fr.L - 0.06, half), y0 = base - H / 2, y1 = base + WALL_H;
            const wall = new THREE.Mesh(new THREE.PlaneGeometry(fr.T, y1 - y0), mats.mural);
            wall.position.set(x, (y0 + y1) / 2, z);
            wall.rotation.y = Math.PI;                                   // looks north, to the hall
            g.add(wall);
        }
        div.forEach(([u, t, su, st2]) => {
            const [x, z] = fr.toPlan(u, t), [sx, sz] = fr.size(su, st2);
            solids.push([x - sx / 2, z - sz / 2, sx, sz]);
        });
        if (open || walk.on) addLabel(makeSign('Баспалдақ'), ...fr.toPlan(open ? fr.L / 2 : STRIP / 2, half));
    });

    // furniture and labels
    const furn = [];
    p.rooms.forEach(r => {
        const name = r.id in names ? names[r.id] : r.id;
        if (inStair(r.x, r.z)) return;
        if (!bare.includes(r.id)) furn.push(...furnishRoom(r, name, k));
        if (!name || /склад|қойма/i.test(name) || !(open || walk.on)) return;
        addLabel(QUIET.test(name) ? makeSign(name) : makeRoomLabel(T(r.label || name), dorm && r.g[2] < 8), r.x, r.z);
    });
    // nothing stands in front of a door: long units are cut there, smaller things are left out
    const clear = p.doors.map(([x, z, w, d]) => (w > d ? [x, z - 0.8, w, d + 1.6] : [x - 0.8, z, w + 1.6, d]));
    const small = it => Math.max(it.w, it.d) < 2.4, inWay = new Set(furn.filter(it => it.of && small(it) && clear.some(c => overlap([it.x - it.w / 2, it.z - it.d / 2, it.w, it.d], c))).map(it => it.of));
    const placed = furn.filter(it => !inWay.has(it.of)).flatMap(it => {
        const r = [it.x - it.w / 2, it.z - it.d / 2, it.w, it.d], hits = clear.filter(c => overlap(r, c));
        if (!hits.length || it.m === 'mat' || it.m === 'matIn') return [it];
        if (small(it)) return [];
        return hits.reduce((list, c) => list.flatMap(b => cutBox(b, c)), [r]).map(([x, z, w, d]) => ({ ...it, x: x + w / 2, z: z + d / 2, w, d }));
    });
    const fm = S ? S.furn : furnitureMats();
    const byMat = {};
    placed.forEach(it => (byMat[it.m] = byMat[it.m] || []).push(it));
    Object.entries(byMat).forEach(([key, list]) => {
        g.add(boxes(list, fm[key], it => box(it.x, base + it.y, it.z, it.w, it.h, it.d), key === 'tint'));
    });
    if (k === 'block1' && f === 2) {
        g.add(boxes(STAGE, fm.wood, ([x, z, w, d, h]) => box(x + w / 2, base + h / 2, z + d / 2, w, h, d)));
        solids.push(...STAGE_EDGE);
    }
    placed.forEach(it => { if (it.solid) solids.push([it.x - it.w / 2, it.z - it.d / 2, it.w, it.d]); });

    if (S) {
        const out = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
        g.userData.light = { base, lamps, walls: walls.concat(p.windows, p.doors).map(r => r.slice(0, 4)), windows: p.windows.map(w => [...w.slice(0, 4), span(w)[1] - span(w)[0], ...out[w[4]]]),
            things: placed.filter(it => it.y - it.h / 2 < 0.8 && it.y + it.h / 2 > 0.3).map(it => [it.x - it.w / 2, it.z - it.d / 2, it.w, it.d]) };
        unlit.add(g);
    }
    g.position.set(cfg.posX, 0, cfg.posZ);
    // what the walk-through bumps into, in building coordinates
    g.userData.blocks = walls.concat(p.windows.map(w => w.slice(0, 4)), solids);
    g.userData.stairs = stairs;
    g.userData.faces = { walls, windows: p.windows, doors: p.doors, base, WALL_H: open ? Math.min(WALL_H, CUT) : WALL_H, span, DOOR_H };
    return g;
}

function disposeGroup(grp) {
    unlit.delete(grp);
    grp.traverse(o => {
        if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); }
        else if (o.geometry) o.geometry.dispose();
        if (o.userData.picture) { o.material.map.dispose(); o.material.dispose(); }
        if (o.isInstancedMesh) o.dispose();
    });
}

function showFloor(f, site = roomsSite) {
    f = Math.min(f, site === 'dormitory' ? TOP_FLOOR.dormitory : TOP_FLOOR.block2);
    [...walk.floors, ...Object.values(walk.looks).map(l => l.group)].forEach(g => { scene.remove(g); disposeGroup(g); });
    walk.floors = []; walk.looks = {};
    roomsFloor = f; roomsSite = site;
    const dorm = site === 'dormitory', plan = Object.keys((window.BIL_FLOORS || {})[f] || {}).filter(k => (k === 'dormitory') === dorm);
    [...SHELLS, 'dormitory'].forEach(k => { objectGroups[k].visible = !plan.includes(k); });
    objectGroups.entrance.visible = !plan.includes('block1');
    document.querySelectorAll('[data-floor]').forEach(b => { b.hidden = +b.dataset.floor > (dorm ? TOP_FLOOR.dormitory : TOP_FLOOR.block2); });
    document.querySelectorAll('[data-site]').forEach(b => { b.hidden = b.dataset.site === site; });
    document.querySelectorAll('[data-floor]').forEach(b => b.classList.toggle('is-active', +b.dataset.floor === f));
    const btn = $('btn-rooms'), sw = $('floor-switch');
    if (btn) btn.setAttribute('aria-pressed', f > 0);
    if (sw) sw.hidden = !f;
    if (!f) return;

    // the walk's own floors and room looks: this one open, the ones below it whole
    for (let l = 1; l <= f; l++) plan.forEach(k => addWalkFloor(l, k));
    showRoomLooks();
    loadLooks();
    const y = (f - 1) * (dorm ? FLOOR_H.dormitory : 4);
    const far = Math.max(1, Math.min(1.8, 1.5 / camera.aspect));          // the long building on an upright phone
    targetCamPos.set(...(dorm ? [44, 58 * far + y, 13 + 35 * far] : [-36, 78 + y, 34]));
    targetCamLook.set(...(dorm ? [44, y, 13] : [-38, y, -6]));
    flying = true;
    controls.autoRotate = false;
}

// looks of the rooms on show: the site's own (js/room-looks.js), and over them the ones published from pupils' photos
let publishedLooks = null;
function showRoomLooks() {
    const looks = { ...window.BIL_ROOM_LOOKS, ...publishedLooks };
    walkPlaces().filter(p => looks[p.id] && walk.floors.some(g => g.userData.k === p.k && g.userData.f === p.f)).forEach(p => applyLook(p.id, looks[p.id]));
}
function loadLooks() {
    if (publishedLooks) return;
    publishedLooks = {};
    BILLook.published().then(rows => { rows.forEach(r => { publishedLooks[r.place] = r.look; }); showRoomLooks(); })
        .catch(e => console.warn('looks not loaded', e.message));      // the rooms show without them
}

// =========================================================================
// WALK-THROUGH: first person in the yard and inside the school, every floor built full height (walk.html)
// =========================================================================
const walk = { on: false, empty: false /* no pupils in the yard, for js/tour.js */, inside: null, floors: [], yaw: 0, pitch: 0, keys: {}, pos: new THREE.Vector3(), feet: 0.2, looks: {} };
const EYE = 1.6, RADIUS = 0.25;
const SHELLS = ['block1', 'addition', 'block2'];

// the glazed main doors: the only way between the yard and the building; world x range and the outer wall line
const DOORWAY = { x0: -49.2, x1: -47.9, z: 3 };
const DORM_DOORWAY = { x0: 44 + BILDorm.door[0], x1: 44 + BILDorm.door[0] + BILDorm.door[1], z: 20 };
const inDoorway = (x, z, w) => x > w.x0 && x < w.x1 && Math.abs(z - w.z) < 1;
const TOWN = [-370, -330, 370, 355];        // how far the walk goes: the streets and houses of js/neighbours.js

// yard places: [id, name, x0, z0, x1, z1, start x, start z, look-at x, look-at z]; the streets after the campus, the last one is everywhere else
const YARD = [
    ['Y-entrance', 'Басты кіреберіс', -58, 3, -36, 14, -48.5, 13.5, -48.5, 3],
    ['Y-football', 'Футбол алаңы', 14.5, -32.5, 56.5, -7, 29.5, -8, 35.5, -20.5],
    ['Y-workout', 'Тренажер аймағы', -2, -32, 12, -10.6, 1, -11, 6, -21.5],
    ['Y-basketball', 'Баскетбол алаңы', 9, -56, 39, -38.5, 24, -39.5, 24, -47.5],
    ['Y-volleyball', 'Волейбол алаңы', 42, -53, 62, -41.5, 52, -41.9, 52, -47.5],
    ['Y-park', 'Саябақ', -105, 14, -58, 44.2, -66, 17, -73.5, 22],
    ['Y-dorm', 'Жатақхана алды', 2, 20, 99.5, 44.2, 40, 36, 44, 20],
    ['Y-gate', 'Басты қақпа', -58, 30, -40, 44.2, -48, 32, -51, 44],
    ['Y-back', 'Артқы аула', -105, -56, 9, -26, -36, -28, -63, -39],
    ['Y-yard', 'Мектеп ауласы', -105.5, -56.5, 100, 44.6, -25, 34, -30, 0],
    ['Y-stop', 'Аялдама', -20, 44.6, 5, 58, -2, 47.8, -40, 52],
    ['Y-avenue', 'Қобыланды батыр даңғылы', -370, 44.6, 205, 92, 51.5, 48, 51.5, 90],
    ['Y-kurgan', 'Курган көшесі', 205, -330, 230, 355, 229, 30, 224, -60],
    ['Y-pines', 'Қарағайлы саябақ', 230, -50, 282, 68, 250, 66, 255, 0],
    ['Y-houses', 'Көпқабатты үйлер', -160, 92, 205, 355, -72, 152, -10, 152],
    ['Y-town', 'Қала көшелері', ...TOWN, -116, 20, -116, -60]
];
const TOWN_FROM = YARD.findIndex(y => y[0] === 'Y-stop');
const yardAt = (x, z) => YARD.find(([, , x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1) || YARD[YARD.length - 1];

function buildingAt(x, z) {
    for (const k of [...SHELLS, 'dormitory']) {
        const c = campusConfig[k], lx = x - c.posX, lz = z - c.posZ;
        if (Math.abs(lx) < c.width / 2 && Math.abs(lz) < c.depth / 2) return { k, lx, lz };
    }
    return null;
}

// the steps of the guardhouse (createKPPGroup) and the porch in front of the main doors (createEntranceGroup)
function yardHeight(x, z) {
    const k0 = campusConfig.kpp, st = KPP_STEPS, lx = x - k0.posX, lz = z - k0.posZ;
    const step = Math.ceil(Math.max(0, lz - st.z1, st.z0 - lz) / st.tread);      // 0 on the landing
    if (lx > st.x0 && lx < st.x1 && step < 3) return st.h * (3 - step) / 3;
    const ds = DORM_STEPS, dx = x - campusConfig.dormitory.posX, dz = z - DORM_DOORWAY.z;
    if (dx > ds.x0 && dx < ds.x1 && dz >= 0 && dz < ds.landing + ds.tread * (ds.n - 1)) return ds.h * (ds.n - Math.ceil(Math.max(0, dz - ds.landing) / ds.tread)) / ds.n;
    const { posX, posZ } = campusConfig.entrance;
    for (let k = 2; k >= 0; k--) if (Math.abs(x - posX) < 6.5 - k * 0.2 && z >= posZ && z < posZ + 4.6 - k * 0.9) return 0.17 * (k + 1);
    return 0;
}

// floor heights one can stand on at x, z, nearest to the current feet height
function groundAt(x, z, feet) {
    const b = buildingAt(x, z);
    if (!b) return feet < 1.5 ? { y: yardHeight(x, z) } : null;
    const H = FLOOR_H[b.k], cands = [];
    for (let f = 1; f <= TOP_FLOOR[b.k]; f++) {
        if (!BIL_FLOORS[f] || !BIL_FLOORS[f][b.k]) continue;
        const base = floorBase(b.k, f);
        const st = (STAIRS[b.k] || []).map(stairFrame).find(fr => fr.inside(b.lx, b.lz));
        if (!st) { cands.push(base + (b.k === 'block1' && f === 2 ? stageAt(b.lx, b.lz) : 0)); continue; }
        const a = st.toLocal(b.lx, b.lz);
        stairSurfaces(st, a.u, a.t, H, f >= TOP_FLOOR[b.k]).forEach(h => cands.push(base + h));
    }
    let best = null;
    cands.forEach(y => { if (Math.abs(y - feet) < 1.45 && (best === null || Math.abs(y - feet) < Math.abs(best - feet))) best = y; });
    return best === null ? null : { y: best, ...b };
}

function floorOf(k, feet) {
    return Math.max(1, Math.min(TOP_FLOOR[k], Math.floor((feet - floorBase(k, 1) + 0.6) / FLOOR_H[k]) + 1));
}

const touches = (x, z, rx, rz, rw, rd) => {
    const nx = Math.max(rx, Math.min(x, rx + rw)), nz = Math.max(rz, Math.min(z, rz + rd));
    return (x - nx) ** 2 + (z - nz) ** 2 < RADIUS * RADIUS;
};

// solid things in the yard as [x, z, width, depth]; the ball court fence has a gate in its south side
let yardSolids = null, cars = [];
function yardBlocked(x, z) {
    if (x < TOWN[0] || z < TOWN[1] || x > TOWN[2] || z > TOWN[3]) return true;
    if (!yardSolids) {
        const rect = (k, pad = 0) => { const c = campusConfig[k]; return [c.posX - c.width / 2 - pad, c.posZ - c.depth / 2 - pad, c.width + pad * 2, c.depth + pad * 2]; };
        const kp = campusConfig.kpp, s = campusConfig.sign, fb = campusConfig.football, gz = campusConfig.rect_gazebo, hw = 20.5, hd = 11.5;
        yardSolids = [
            ...SHELLS.map(k => rect(k)), rect('dormitory', 0.4), rect('warehouse', 0.2), rect('kpp'),
            // handrail, turnstile and the short rail beside it; its arms let the walker through
            [kp.posX + KPP_STEPS.x1 - 0.03, kp.posZ + KPP_STEPS.z0 - KPP_STEPS.tread * 2, 0.06, KPP_STEPS.z1 - KPP_STEPS.z0 + KPP_STEPS.tread * 4],
            [kp.posX + KPP_STEPS.x0, kp.posZ + KPP_STEPS.turnstile - 0.25, 0.4, 0.5], [kp.posX + KPP_STEPS.x1 - 0.2, kp.posZ + KPP_STEPS.turnstile, 0.2, 0.05],
            [kp.posX + KPP_BARRIER[0] - 0.23, kp.posZ + KPP_BARRIER[1] - 0.23, 0.45, 0.45],
            [s.posX - s.depth / 2, s.posZ - s.width / 2, s.depth, s.width],          // the sign is turned by 90 degrees
            [fb.posX - hw, fb.posZ - hd, hw * 2, 0.05], [fb.posX - hw, fb.posZ - hd, 0.05, hd * 2], [fb.posX + hw, fb.posZ - hd, 0.05, hd * 2],
            [fb.posX - hw, fb.posZ + hd, hw + PITCH_GATE - 1.2, 0.05], [fb.posX + PITCH_GATE + 1.2, fb.posZ + hd, hw - PITCH_GATE - 1.2, 0.05],
            // sides of the small gazebo, open to the west; posts of the canopies behind the dormitory
            [gz.posX - 1.4, gz.posZ - 1.45, 2.8, 0.1], [gz.posX - 1.4, gz.posZ + 1.35, 2.8, 0.1], [gz.posX + 1.3, gz.posZ - 1.45, 0.1, 2.9], [gz.posX - 1.4, gz.posZ - 1.45, 0.1, 0.95], [gz.posX - 1.4, gz.posZ + 0.5, 0.1, 0.95],
            // the glazed porch: its sides, the front with its two doors, the rails of the steps
            ...[-1, 1].map(k => [DORM_PORCH.x + k * (DORM_PORCH.w / 2 - 0.05) - 0.05, 20, 0.1, DORM_PORCH.d]),
            ...[[-DORM_PORCH.w / 2, -3.45], [-2.55, -1.07], [-0.17, DORM_PORCH.w / 2]].map(([a, b]) => [DORM_PORCH.x + a, 20 + DORM_PORCH.d - 0.1, b - a, 0.2]),
            ...[DORM_STEPS.x0, DORM_STEPS.x1].map(x => [44 + x - 0.03, 20, 0.06, DORM_STEPS.landing + DORM_STEPS.tread * (DORM_STEPS.n - 1)]),
            ...DORM_BACK_DOORS.flatMap(x => [-1.4, 1.4].map(a => [x + a - 0.06, 1.9, 0.12, 0.12])),
            // campus fence: the west gate and the wicket of the main gate stand open (buildFenceAndPerimeter)
            [-105.5, -56.5, 205.5, 0.05], [-105.5, -56.5, 0.05, 101.1], [100, -56.5, 0.05, 101.1],
            [-99.9, 44.6, 47.5, 0.05], [-50.9, 44.6, 150.9, 0.05], ...[-105.5, -99.9, -52.4, -50.9].map(px => [px - 0.1, 44.5, 0.2, 0.2]),
            [-11.6, 48.7, 6, 0.2]                                                    // back of the bus stop
        ];
        cars = [...movers.map(m => m.obj), bus, ...parkedCars].map(obj => {
            const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
            return { obj, w: size.x, d: size.z };
        });
    }
    const door = inDoorway(x, z, DOORWAY) || inDoorway(x, z, DORM_DOORWAY);
    const hit = ({ obj: { position: p }, w, d }, a, b) => touches(a, b, p.x - w / 2, p.z - d / 2, w, d);
    if (cars.some(c => hit(c, x, z) && !hit(c, walk.pos.x, walk.pos.z)) || townBlocked(x, z)) return true;   // one can always step out of a car's way
    return (!door && yardSolids.some(r => touches(x, z, ...r))) || trunks.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 0.35 + RADIUS);
}

// houses, tanks, chimneys and the heat pipe of the district
let townSolids = null;
function townBlocked(x, z) {
    const D = BIL_NEIGHBOURS;
    if (!townSolids) townSolids = [...D.buildings.map(b => ({ pts: ring(b[6], 0), closed: true, r: 0 })), { pts: ring(D.pipe, 0), r: 0.45 }]
        .map(s => ({ ...s, box: new THREE.Box3().setFromPoints(s.pts).expandByScalar(s.r + RADIUS) }));
    if ([...D.tanks, ...D.chimneys].some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + RADIUS)) return true;
    return townSolids.some(({ pts, closed, r, box }) => {
        if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z) return false;
        let inside = false;
        for (let i = closed ? 0 : 1; i < pts.length; i++) {
            const a = pts[(i || pts.length) - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z;
            const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
            if (Math.hypot(x - a.x - t * dx, z - a.z - t * dz) < r + RADIUS) return true;
            if (closed && (a.z > z) !== (b.z > z) && x < a.x + (z - a.z) / dz * dx) inside = !inside;
        }
        return inside;
    });
}

function blocked(x, z, feet) {
    const b = buildingAt(x, z);
    if (!b) return yardBlocked(x, z);
    if (!walk.inside && !inDoorway(x, z, b.k === 'dormitory' ? DORM_DOORWAY : DOORWAY)) return true;
    const f = floorOf(b.k, feet);
    for (const fl of [f, f - 1]) {
        const grp = walk.floors.find(g => g.userData.k === b.k && g.userData.f === fl);
        if (!grp) continue;
        if (fl === f - 1 && feet - floorBase(b.k, fl) > FLOOR_H[b.k] - 0.3) continue;
        if (grp.userData.blocks.some(r => touches(b.lx, b.lz, ...r))) return true;
    }
    // items placed by a room's look
    return Object.values(walk.looks).some(l => l.f === f && l.solids.some(r => touches(x, z, ...r)));
}

// ---- places: the rooms of the floor plans and the yard zones; photos and looks belong to a place ----
let placeList = null;
function walkPlaces() {
    if (placeList) return placeList;
    const names = window.BIL_ROOM_NAMES || {};
    placeList = YARD.map(([id, name, x0, z0, x1, z1], i) => ({ id, name, f: 0, town: i >= TOWN_FROM, x0, z0, x1, z1 }));
    Object.keys(BIL_FLOORS).forEach(f => Object.keys(BIL_FLOORS[f]).forEach(k => BIL_FLOORS[f][k].rooms.forEach(r => {
        const name = r.id in names ? names[r.id] : r.id;
        if (!name || !r.g) return;
        const c = campusConfig[k], G = roomGrid(r);
        placeList.push({ id: r.id, name, label: r.label, quiet: QUIET.test(name) || /бос бөлме/i.test(name), f: +f, k, dorm: k === 'dormitory', room: r, G, x0: c.posX + G.bx0, z0: c.posZ + G.bz0, x1: c.posX + G.bx1, z1: c.posZ + G.bz1 });
    })));
    return placeList;
}

function walkHere() {
    const { x, z } = walk.pos, b = buildingAt(x, z), at = { x: +x.toFixed(2), z: +z.toFixed(2), feet: +walk.feet.toFixed(2), yaw: +walk.yaw.toFixed(3), pitch: +walk.pitch.toFixed(3) };
    if (!b) return { ...walkPlaces().find(p => p.id === yardAt(x, z)[0]), at };
    const f = floorOf(b.k, walk.feet);
    if ((STAIRS[b.k] || []).some(st => stairFrame(st).inside(b.lx, b.lz))) return { id: 'S-' + b.k + '-' + f, name: 'Баспалдақ', f, dorm: b.k === 'dormitory', at };
    return { ...(walkPlaces().find(p => p.f === f && p.k === b.k && p.G.has(b.lx, b.lz)) || { id: 'C-' + b.k + '-' + f, name: 'Дәліз', f, dorm: b.k === 'dormitory' }), at };
}

// what the walker sees now, as a JPEG; drawn afresh because the browser clears the 3D canvas after each frame
function walkSnapshot() {
    renderer.render(scene, camera);
    const src = renderer.domElement, k = Math.min(1, 1280 / Math.max(src.width, src.height)), c = document.createElement('canvas');
    c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
}

// stand at a saved point, or at a free spot of the place facing its middle
function walkTo(id, at) {
    const p = walkPlaces().find(q => q.id === id);
    if (!at) {
        if (!p) return false;
        const y = YARD.find(q => q[0] === id);
        if (y) at = { x: y[6], z: y[7], feet: 0, yaw: Math.atan2(y[6] - y[8], y[7] - y[9]), pitch: 0 };
        else {
            if (p.dorm) buildDormFloors();
            const feet = floorBase(p.k, p.f), c = campusConfig[p.k], mx = (p.x0 + p.x1) / 2, mz = (p.z0 + p.z1) / 2;
            const was = walk.inside;
            walk.inside = p.k;
            let far = -1;
            for (let x = p.x0 + 0.5; x < p.x1; x += 0.5) for (let z = p.z0 + 0.5; z < p.z1; z += 0.5) {
                const d = Math.hypot(x - mx, z - mz);
                if (d <= far || !p.G.has(x - c.posX, z - c.posZ) || blocked(x, z, feet)) continue;
                far = d;
                at = { x, z, feet, yaw: Math.atan2(x - mx, z - mz), pitch: -0.08 };
            }
            walk.inside = was;
            if (!at) return false;
        }
    }
    walk.pos.set(at.x, 0, at.z);
    walk.feet = walk.target = at.feet; walk.yaw = at.yaw; walk.pitch = at.pitch;
    walk.keys = {};
    showSide();
    return true;
}

// the yard shows the buildings' outer shells, the inside shows the full-height floors
function showSide() {
    if (!walk.on) return;                                       // the rooms view
    const b = buildingAt(walk.pos.x, walk.pos.z), dorm = !!b && b.k === 'dormitory', school = !!b && !dorm;
    walk.inside = b && b.k;
    if (dorm) buildDormFloors();
    [...SHELLS, 'entrance'].forEach(k => { objectGroups[k].visible = !school; });
    objectGroups.dormitory.visible = !dorm;
    walk.floors.forEach(g => { g.visible = g.userData.k === 'dormitory' ? dorm : school; });
    Object.values(walk.looks).forEach(l => { l.group.visible = !l.f || (l.dorm ? dorm : school); });
    walk.lamp.visible = !!b;
}

// the walk builds the dormitory's floors only when somebody goes there
function buildDormFloors() {
    if (walk.on && !walk.floors.some(g => g.userData.k === 'dormitory')) for (let f = 1; f <= TOP_FLOOR.dormitory; f++) addWalkFloor(f, 'dormitory');
}

function addWalkFloor(f, k) {
    const bare = Object.entries(walk.looks).filter(([, l]) => l.bare).map(([id]) => id);
    const g = buildFloor(f, k, f === roomsFloor, bare);
    g.userData.k = k; g.userData.f = f;
    g.visible = !walk.on || (!!walk.inside && (walk.inside === 'dormitory') === (k === 'dormitory'));
    walk.floors.push(g);
    scene.add(g);
}

// ---- looks: colours and furniture of one place, made from pupils' photos (js/walk-look.js checks the data) ----
// the finish is read from the colour: browns are wood, the grey of legs is metal, pale and bright ones are paint
function lookMat(hex, inSchool) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), sat = hi ? (hi - lo) / hi : 0;
    const hue = hi === r && hi > lo ? (g - b) / (hi - lo) * 60 : -1, wood = hue > 12 && hue < 45 && sat > 0.08 && !(sat > 0.35 && hi > 0.88), metal = hex === '#8d949c';
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness: wood ? 0.5 : metal ? 0.45 : 0.7 });
    return inSchool ? finish(mat, wood ? 'wood' : metal ? 'metal' : 'plastic') : mat;
}

// null goes back to the look the site comes with, or to none
function applyLook(id, look) {
    const p = walkPlaces().find(q => q.id === id);
    if (!p) return false;
    if (p.dorm) buildDormFloors();
    look = look || (window.BIL_ROOM_LOOKS || {})[id];               // the look the site comes with (js/room-looks.js)
    const old = walk.looks[id];
    if (old) { scene.remove(old.group); disposeGroup(old.group); delete walk.looks[id]; }
    if (look) {
        const own = look === (window.BIL_ROOM_LOOKS || {})[id];
        const L = BILLook.clean(look, p, own), group = new THREE.Group(), base = p.k ? floorBase(p.k, p.f) : 0;
        const inSchool = p.k && !p.dorm, byColor = {};
        const add = (hex, x, y, z, w, h, d) => (byColor[hex] = byColor[hex] || []).push([x, y, z, w, h, d]);
        const open = p.k && p.f === roomsFloor, lid = open ? floorFaces(p).WALL_H : Infinity;
        if (open) L.ceiling = null;
        const parts = BILLook.parts(L.items).filter(it => it.y < lid - 0.15).map(it => (it.type === 'sign' ? it : { ...it, h: Math.min(it.h, lid - it.y) })).filter(it => own || !p.k || p.G.has(p.x0 + it.x - campusConfig[p.k].posX, p.z0 + it.z - campusConfig[p.k].posZ));
        parts.filter(it => it.type === 'sign' && (it.flat || it.y + it.h < lid + 0.3)).forEach(it => group.add(wallPicture(it, p.x0 + it.x, base + it.y, p.z0 + it.z, inSchool)));
        const panes = parts.filter(it => it.type === 'glass');
        parts.filter(it => !['sign', 'glass'].includes(it.type)).forEach(it => add(it.color, p.x0 + it.x, base + it.y + it.h / 2, p.z0 + it.z, it.w, it.h, it.d));
        if (p.k) paintRoom(p, L, base, add);
        const unit = new THREE.BoxGeometry(1, 1, 1), m = new THREE.Matrix4(), q = new THREE.Quaternion();
        Object.entries(byColor).forEach(([hex, list]) => {
            const mesh = new THREE.InstancedMesh(unit, lookMat(hex, inSchool), list.length);
            list.forEach(([x, y, z, w, h, d], i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d))));
            mesh.castShadow = mesh.receiveShadow = true;
            mesh.frustumCulled = false;                         // r128 culls instances by the unit box
            group.add(mesh);
        });
        if (panes.length) {
            const mesh = new THREE.InstancedMesh(unit, mats.clearGlass, panes.length);
            panes.forEach((it, i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(p.x0 + it.x, base + it.y + it.h / 2, p.z0 + it.z), q, new THREE.Vector3(it.w, it.h, it.d))));
            mesh.frustumCulled = false;
            group.add(mesh);
        }
        const solids = parts.filter(it => it.solid && it.y < 1.2 && it.y + it.h > 0.1).map(it => [p.x0 + it.x - it.w / 2, p.z0 + it.z - it.d / 2, it.w, it.d]);
        const feet = parts.filter(it => !['sign', 'glass'].includes(it.type) && it.y < 0.8 && it.y + it.h > 0.3 && it.h < 2.4).map(it => [p.x0 + it.x - it.w / 2, p.z0 + it.z - it.d / 2, it.w, it.d]);
        walk.looks[id] = { k: p.k, feet, f: p.f, dorm: p.dorm, group, solids, bare: !!p.k && !L.keep_furniture };
        scene.add(group);
    }
    if (p.k && !!(old && old.bare) !== !!(look && walk.looks[id].bare)) {
        const i = walk.floors.findIndex(g => g.userData.k === p.k && g.userData.f === p.f);
        scene.remove(walk.floors[i]); disposeGroup(walk.floors[i]); walk.floors.splice(i, 1);
        addWalkFloor(p.f, p.k);
    }
    if (p.k && !p.dorm) unlit.add(walk.floors.find(g => g.userData.k === p.k && g.userData.f === p.f));
    showSide();
    return true;
}

// a picture of js/room-art.js: turn 0 looks south, 90 east; flat ones lie on the floor
function wallPicture(it, x, y, z, inSchool) {
    const w = it.w * 100, h = it.h * 100, s = Math.min(3, 1500 / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    const ctx = c.getContext('2d');
    ctx.scale(s, s);
    window.BIL_ROOM_ART[it.art](ctx, w, h);
    const map = new THREE.CanvasTexture(c);
    map.encoding = THREE.sRGBEncoding; map.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(it.w, it.h), new THREE.MeshStandardMaterial({ map, roughness: 0.8, transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: it.back ? THREE.DoubleSide : THREE.FrontSide }));
    if (inSchool) finish(mesh.material, 'flat');
    mesh.position.set(x, it.flat ? y : y + it.h / 2, z);
    mesh.rotation.set(it.flat ? -Math.PI / 2 : 0, it.flat ? 0 : it.turn * Math.PI / 180, 0);
    mesh.receiveShadow = true;
    mesh.userData.picture = true;
    return mesh;
}

const floorFaces = p => walk.floors.find(g => g.userData.k === p.k && g.userData.f === p.f).userData.faces;

// thin colour sheets on the floor, the ceiling and every wall face that looks into the room
function paintRoom(p, L, base, add) {
    const c = campusConfig[p.k], G = p.G, S = 0.5, T = 0.012;
    const F = floorFaces(p);
    for (let z = G.bz0; z < G.bz1 - 0.01; z += S) {             // one strip per run of cells
        let from = null;
        for (let x = G.bx0; x <= G.bx1 + S / 2; x += S) {
            const on = G.has(x + S / 2, z + S / 2);
            if (on && from === null) from = x;
            if (!on && from !== null) {
                const w = x - from, X = c.posX + from + w / 2, Z = c.posZ + z + S / 2;
                if (L.floor) add(L.floor, X, base + T / 2, Z, w, T, S);
                if (L.ceiling) add(L.ceiling, X, base + F.WALL_H - T / 2, Z, w, T, S);
                from = null;
            }
        }
    }
    if (!L.wall) return;
    const face = ([x, z, w, d], y0, y1) => {
        if (y1 - y0 < 0.02) return;
        [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([nx, nz]) => {
            const len = nx ? d : w, n = Math.max(1, Math.round(len / 0.25)), step = len / n;
            const px = x + w / 2 + nx * w / 2, pz = z + d / 2 + nz * d / 2;
            for (let i = 0, from = -1; i <= n; i++) {
                const s = -len / 2 + (i + 0.5) * step, sx = px + (nx ? 0 : s), sz = pz + (nx ? s : 0);
                const on = i < n && [0.15, 0.4].some(o => G.has(sx + nx * o, sz + nz * o));
                if (on && from < 0) from = i;
                if (!on && from >= 0) {
                    const l = (i - from) * step, mid = -len / 2 + from * step + l / 2;
                    add(L.wall, c.posX + px + (nx ? nx * T / 2 : mid), base + (y0 + y1) / 2, c.posZ + pz + (nx ? mid : nz * T / 2), nx ? T : l, y1 - y0, nx ? l : T);
                    from = -1;
                }
            }
        });
    };
    F.walls.forEach(r => face(r, 0, F.WALL_H));
    F.windows.forEach(r => { const [y0, y1] = F.span(r); face(r, 0, y0); face(r, y1, F.WALL_H); });
    F.doors.forEach(r => face(r, F.DOOR_H, F.WALL_H));
}

// size of a place and the openings in its walls, for the AI: metres from its north-west corner
function walkGeometry(id) {
    const p = walkPlaces().find(q => q.id === id), r1 = v => Math.round(v * 100) / 100;
    if (!p) return null;
    const out = { origin: [r1(p.x0), r1(p.z0)], width: r1(p.x1 - p.x0), depth: r1(p.z1 - p.z0) };
    if (!p.k) return { ...out, yard: true };
    if (p.dorm) buildDormFloors();
    const F = floorFaces(p);
    const near = list => list.filter(([x, z, w, d]) => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => p.G.has(x + w / 2 + a * (w / 2 + 0.3), z + d / 2 + b * (d / 2 + 0.3))))
        .map(([x, z, w, d]) => [r1(x - p.G.bx0), r1(z - p.G.bz0), w, d]);
    const [y0, y1] = F.span(F.windows.find(w => near([w]).length) || []);
    return { ...out, height: r1(F.WALL_H), area: p.room.area, windows: near(F.windows), window_bottom: y0, window_top: y1, doors: near(F.doors) };
}

function startWalk() {
    walk.on = true;
    objectGroups.dormitory.getObjectByName('dorm-door').rotation.y = 1.5;      // open, into the porch
    controls.enabled = false;
    controls.autoRotate = false;
    camera.near = 0.05; camera.fov = 70; camera.updateProjectionMatrix();
    walk.lamp = new THREE.AmbientLight(0xfff4e2, 0.2);          // the lights are on inside
    scene.add(walk.lamp);
    Object.keys(BIL_FLOORS).forEach(f => Object.keys(BIL_FLOORS[f]).filter(k => k !== 'dormitory').forEach(k => addWalkFloor(+f, k)));
    Object.keys(window.BIL_ROOM_LOOKS || {}).forEach(id => applyLook(id, null));
    walkTo('Y-entrance');
    if (!walk.drive) setupWalkControls();
}

function setupWalkControls() {
    const el = renderer.domElement;
    let drag = null;
    el.addEventListener('pointerdown', e => {
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        el.setPointerCapture(e.pointerId);
        if (document.activeElement) document.activeElement.blur();      // so the keys walk again after a panel
    });
    el.addEventListener('pointermove', e => {
        if (!drag || drag.id !== e.pointerId) return;
        walk.yaw += (e.clientX - drag.x) * 0.005;                       // the view is pulled along with the finger
        walk.pitch = Math.max(-1.3, Math.min(1.3, walk.pitch + (e.clientY - drag.y) * 0.005));
        drag.x = e.clientX; drag.y = e.clientY;
    });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, e => { if (drag && drag.id === e.pointerId) drag = null; }));
    const keyMap = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
    const typing = e => e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    addEventListener('keydown', e => { if (keyMap[e.code] && !typing(e)) { walk.keys[keyMap[e.code]] = true; e.preventDefault(); } });
    addEventListener('keyup', e => { if (keyMap[e.code]) walk.keys[keyMap[e.code]] = false; });
    addEventListener('blur', () => { walk.keys = {}; });
    // on-screen pad for touch screens: [data-walk="f|b|l|r"] held down
    document.querySelectorAll('[data-walk]').forEach(b => {
        const k = b.dataset.walk, on = v => e => { walk.keys[k] = v; e.preventDefault(); };
        b.addEventListener('pointerdown', on(true));
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, on(false)));
    });
}

// the school's doors open in front of the walker and shut behind; the glazed main door does so from the yard too
function updateDoors(dt) {
    const { x, z } = walk.pos, step = dt * 2.5, go = (k, near) => (near ? Math.min(1, k + step) : Math.max(0, k - step));
    walk.floors.forEach(g => {
        const D = g.userData.doors;
        if (!D || !g.visible) return;
        const level = Math.abs(walk.feet - D.base) < 1.5;
        D.leaves.forEach((it, i) => {
            const k = go(it.k, level && Math.hypot(x - g.position.x - it.cx, z - g.position.z - it.cz) < 2.2);
            if (k !== it.k) { it.k = k; D.set(it, i); }
        });
    });
    const main = objectGroups.entrance.getObjectByName('main-door');
    main.rotation.y = 1.4 * go(main.rotation.y / 1.4, Math.hypot(x - DOORWAY.x0 - 0.8, z - DOORWAY.z) < 3);
}

function updateWalk(dt) {
    updateDoors(dt);
    const K = walk.keys, speed = (K.run ? 4 : 1.9) * (walk.inside ? 1 : 1.6);   // the yard is big
    const fwd = (K.f ? 1 : 0) - (K.b ? 1 : 0), side = (K.r ? 1 : 0) - (K.l ? 1 : 0);
    if (fwd || side) {
        const sx = -Math.sin(walk.yaw), sz = -Math.cos(walk.yaw);       // forward on the ground
        const len = Math.hypot(fwd, side);
        const dx = (sx * fwd - sz * side) / len * speed * dt, dz = (sz * fwd + sx * side) / len * speed * dt;
        // move each axis on its own so walls can be slid along
        [[dx, 0], [0, dz]].forEach(([mx, mz]) => {
            if (!mx && !mz) return;
            const nx = walk.pos.x + mx, nz = walk.pos.z + mz;
            const gr = groundAt(nx, nz, walk.feet);
            if (!gr || blocked(nx, nz, gr.y)) return;
            walk.pos.x = nx; walk.pos.z = nz; walk.target = gr.y;
        });
        const b = buildingAt(walk.pos.x, walk.pos.z);
        if (!b !== !walk.inside) showSide(); else walk.inside = b && b.k;
    }
    if (walk.target !== undefined) walk.feet += (walk.target - walk.feet) * Math.min(1, dt * 12);
    camera.position.set(walk.pos.x, walk.feet + EYE, walk.pos.z);
    camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
    const hud = $('walk-where');
    if (hud) {
        const p = walkHere(), { x, z } = walk.pos, edge = Math.min(x - TOWN[0], z - TOWN[1], TOWN[2] - x, TOWN[3] - z) < 1;
        const text = T(edge ? 'Карта осы жерде бітеді' : !p.f ? p.name : (p.dorm ? 'Жатақхана' + ' · ' : '') + p.f + '-қабат' + (QUIET.test(p.name) ? '' : ' · ' + p.name));
        if (hud.textContent !== text) hud.textContent = text;
    }
}


// =========================================================================
// NEIGHBOURHOOD: the real buildings around the campus (js/neighbours.js)
// =========================================================================
const neighborMaterials = [];
const clouds = [];
let lifeNight = 0, lifeHour = 12;

// One facade texture (window grid) and a matching glow map for lit windows at night.
// Workshops get a low strip of glass in every other bay instead.
function facadeTextures(workshop) {
    const N = 8, S = 128, c1 = document.createElement('canvas'), c2 = document.createElement('canvas');
    c1.width = c1.height = c2.width = c2.height = N * S;
    const a = c1.getContext('2d'), b = c2.getContext('2d');
    a.fillStyle = '#d6d3cc'; a.fillRect(0, 0, N * S, N * S);
    b.fillStyle = '#000'; b.fillRect(0, 0, N * S, N * S);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        if (workshop && i % 2) continue;
        const x = i * S + (workshop ? 16 : 32), y = j * S + 28, w = workshop ? 96 : 64, h = workshop ? 32 : 68;
        a.fillStyle = '#4b5d73'; a.fillRect(x, y, w, h);
        a.strokeStyle = '#eef0f1'; a.lineWidth = 4; a.strokeRect(x, y, w, h);                 // frame, bars and sill, seen from the pavement
        a.fillStyle = '#eef0f1'; a.fillRect(x + w * 0.36, y, 4, h);
        if (!workshop) { a.fillRect(x + w * 0.36, y + 18, w * 0.64, 4); a.fillStyle = '#a9aaa8'; a.fillRect(x - 4, y + h + 2, w + 8, 5); }
        if (Math.random() < (workshop ? 0.12 : 0.45)) { b.fillStyle = Math.random() < 0.7 ? '#ffcf87' : '#dbe8ff'; b.fillRect(x, y, w, h); }
    }
    const t1 = new THREE.CanvasTexture(c1), t2 = new THREE.CanvasTexture(c2);
    [t1, t2].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
    t1.encoding = THREE.sRGBEncoding;
    return [t1, t2];
}

const WALL_TINTS = {
    h: [0xe3dccf, 0xd6dde6, 0xe7ded0, 0xcfd6df, 0xe5d5c5],
    w: [0xb9a591, 0xc9c7c0, 0xaab0b6]
};

// Collects triangles, then becomes one mesh: the whole district is a handful of draw calls.
function triangleBatch() {
    const pos = [], col = [], uv = [], ab = new THREE.Vector3(), ac = new THREE.Vector3();
    const tri = (a, b, c, color, uvs) => {
        [a, b, c].forEach((p, i) => { pos.push(p.x, p.y, p.z); col.push(color.r, color.g, color.b); uv.push(...(uvs ? uvs[i] : [0, 0])); });
    };
    return {
        tri,
        up(a, b, c, color) { // same, but turned to face the sky
            const down = ab.subVectors(b, a).cross(ac.subVectors(c, a)).y < -1e-6;
            tri(a, down ? c : b, down ? b : c, color);
        },
        mesh(mat) {
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
            g.computeVertexNormals();
            const m = new THREE.Mesh(g, mat);
            m.receiveShadow = true;
            scene.add(m);
            return m;
        }
    };
}

const WHITE = new THREE.Color(0xffffff);
const ring = (flat, y) => flat.reduce((out, v, i) => { if (i % 2) out.push(new THREE.Vector3(flat[i - 1], y, v)); return out; }, []);

function fillPolygon(batch, rings, y, color) {
    const [outer, ...holes] = rings.map(r => ring(r, y)), all = [outer, ...holes].flat();
    const v2 = r => r.map(p => new THREE.Vector2(p.x, p.z));
    THREE.ShapeUtils.triangulateShape(v2(outer), holes.map(v2)).forEach(t => batch.up(...t.map(i => all[i]), color));
}

// Sloped roof on a four-cornered outline: hip (inset > 0) or gable (inset 0)
function slopedRoof(batch, c, hip, color) {
    if (c[0].distanceTo(c[1]) < c[1].distanceTo(c[2])) c = [c[1], c[2], c[3], c[0]]; // c0-c1 is a long side
    const width = c[1].distanceTo(c[2]), rise = new THREE.Vector3(0, Math.min(3.2, width * 0.25), 0);
    const along = c[1].clone().sub(c[0]), inset = hip ? Math.min(width / 2, along.length() * 0.45) : 0;
    along.setLength(inset);
    const r0 = c[0].clone().add(c[3]).multiplyScalar(0.5).add(along).add(rise);
    const r1 = c[1].clone().add(c[2]).multiplyScalar(0.5).sub(along).add(rise);
    batch.up(c[0], c[1], r1, color); batch.up(c[0], r1, r0, color);
    batch.up(c[2], c[3], r0, color); batch.up(c[2], r0, r1, color);
    batch.tri(c[0], c[3], r0, color); batch.tri(c[2], c[1], r1, color);
}

function buildNeighborhood() {
    const D = BIL_NEIGHBOURS, roofs = triangleBatch();
    const walls = {}, count = { h: 0, w: 0 };
    for (const kind of ['h', 'w']) {
        const [map, emissiveMap] = facadeTextures(kind === 'w');
        const mat = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0x000000, roughness: 0.8, vertexColors: true });
        surface(mat, 'plaster');
        neighborMaterials.push(mat);
        walls[kind] = Object.assign(triangleBatch(), { mat });
    }
    D.buildings.forEach(([, kind, floors, h, roof, roofHex, outline], n) => {
        const base = ring(outline, 0), top = ring(outline, h);
        const tint = new THREE.Color(WALL_TINTS[kind][count[kind]++ % WALL_TINTS[kind].length]);
        const v = floors / 8;
        base.forEach((a, i) => { // outline runs so that this order faces outwards
            const j = (i + 1) % base.length, b = base[j];
            const u0 = ((n * 3 + i * 5) % 8) / 8, u1 = u0 + Math.max(1, Math.round(a.distanceTo(b) / 3.2)) / 8;
            walls[kind].tri(b, a, top[i], tint, [[u1, 0], [u0, 0], [u0, v]]);
            walls[kind].tri(b, top[i], top[j], tint, [[u1, 0], [u0, v], [u1, v]]);
        });
        const color = new THREE.Color('#' + roofHex).convertSRGBToLinear();
        if (roof !== 'f' && top.length === 4) slopedRoof(roofs, top, roof === 'h', color);
        else fillPolygon(roofs, [outline], h, color);
    });
    walls.h.mesh(walls.h.mat);
    walls.w.mesh(walls.w.mat);
    roofs.mesh(mats.nbRoof);

    // Streets, yard drives, paths and sports pitches beyond the plan
    [[D.pitches.map(p => [p]), mats.grass, 0.03], [D.walks, mats.concrete, 0.04], [D.roads, mats.asphalt, 0.05]].forEach(([polygons, mat, y]) => {
        const b = triangleBatch();
        polygons.forEach(p => fillPolygon(b, p, y, WHITE));
        b.mesh(mat);
    });

    // Fuel tanks, the two boiler-house chimneys and the overground heat pipe
    const steel = new THREE.MeshStandardMaterial({ color: 0xaeb6bd, roughness: 0.6 });
    const cylinder = (x, z, r0, r1, h) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 20), steel);
        m.position.set(x, h / 2, z);
        scene.add(m);
    };
    D.tanks.forEach(([x, z, r, h]) => cylinder(x, z, r, r, h));
    D.chimneys.forEach(([x, z, r, h]) => cylinder(x, z, r, r * 0.6, h));
    const run = new THREE.CurvePath(), pts = ring(D.pipe, 1.1);
    for (let i = 1; i < pts.length; i++) run.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(run, 260, 0.45, 6), steel));

    // Pine grove: rows 9 m apart inside its outline
    const grove = ring(D.pines, 0), at = [], xs = grove.map(p => p.x), zs = grove.map(p => p.z);
    for (let x = Math.min(...xs) + 4; x < Math.max(...xs) - 3; x += 9)
        for (let z = Math.min(...zs) + 4; z < Math.max(...zs) - 3; z += 9) at.push([x + Math.random() * 4 - 2, z + Math.random() * 4 - 2, 1.1 + Math.random() * 0.6]);
    const plant = (geo, mat, y) => {
        const im = new THREE.InstancedMesh(geo, mat, at.length), M = new THREE.Matrix4();
        at.forEach(([x, z, k], i) => im.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x, y * k, z)));
        im.frustumCulled = false; // its bounds know only one tree
        scene.add(im);
        trees.push(im);
        return im;
    };
    trunks.push(...at);
    plant(new THREE.CylinderGeometry(0.2, 0.35, 4), mats.treeTrunk, 2);
    plant(new THREE.ConeGeometry(2.4, 6.5, 8), mats.pineLeaves, 6.2);
    snowOnly.push(plant(new THREE.ConeGeometry(1.2, 3.1, 8), mats.snow, 8.05));
}

// =========================================================================
// LIFE: traffic on the avenue, students walking, drifting clouds
// =========================================================================
const movers = [];
const people = [];
const players = [];
let ball = null, bus = null;

function buildLife() {
    // Traffic: westbound lanes next to the campus (z 62.6, 66.3), eastbound across the median (z 78.5, 82.5)
    const carMats = [mats.carWhite, mats.carSilver, mats.carDark, mats.carWhite, mats.carRed, mats.carBlue, mats.carSilver, mats.carBeige];
    for (let i = 0; i < (BIL_PHONE ? 10 : 18); i++) {
        const east = i % 2 === 0;
        const car = BILVehicles.car(BILVehicles.kinds[(i * 7 >> 2) % 3], carMats[i % carMats.length], mats);
        car.position.set(-370 + i * (BIL_PHONE ? 74 : 41) + Math.random() * 12, 0, east ? (i % 4 < 2 ? 78.5 : 82.5) : (i % 4 < 2 ? 62.6 : 66.3));
        car.rotation.y = east ? Math.PI / 2 : -Math.PI / 2;
        scene.add(car);
        movers.push({ obj: car, dir: east ? 1 : -1, speed: 10 + Math.random() * 5 });
    }

    // Lyceum pupils (js/student.js) and passers-by on the pavement
    const routes = [
        [[44.8, 26.8], [39, 27.2], [37, 23], [-8, 22], [-40, 22], [-45, 12], [-45, 5.5]],       // dormitory <-> main entrance
        [[42.4, 26.8], [38.6, 27.2], [36.6, 23], [-3.5, 22], [-15, 21], [-18, 20.5]],               // dormitory <-> block 2
        [[-45, 5.5], [-47.6, 14], [-49, 35], [-51.6, 38], [-51.6, 45], [-51.6, 47.5], [-20, 47.8], [-9, 48]], // school -> main wicket -> bus stop
        [[44.8, 26.8], [39, 27.2], [37, 23], [-44, 22.3], [-49, 35], [-51.6, 38], [-51.6, 45], [-51.6, 47.5], [51.5, 47.5], [51.5, 86.2], [70, 86.2]], // dormitory -> main wicket -> zebra -> across the avenue
        [[42.4, 26.8], [38.6, 27.2], [36.6, 23], [-3.5, 22], [-3.5, -0.6], [29.5, -0.6], [29.5, -13]],         // dormitory <-> football pitch
        [[-64, 14], [-82, 14], [-82, 28], [-64, 28], [-64, 14]],      // park around the gazebo
        [[-200, 47.6], [200, 47.6]],                                  // pavement along the avenue
        [[200, 86.2], [-200, 86.2]]
    ];
    const coat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xe0b48f, roughness: 0.8 });
    const legs = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
    const coats = [coat, ...[0x7f1d1d, 0x365314, 0x78350f, 0x1f2937, 0x0f766e, 0xa16207].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }))];
    const skins = [skin, new THREE.MeshStandardMaterial({ color: 0xc99872, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: 0xf1c9a5, roughness: 0.8 })];
    for (let i = 0; i < (BIL_PHONE ? 24 : 48); i++) {
        const r = i % routes.length, street = r >= 6;
        const p = street ? makePerson(coats[i % coats.length], skins[i % skins.length], legs) : BILStudent.make(i, 0.35);
        if (!street) p.scale.setScalar(0.9 + Math.random() * 0.12);
        const wide = x => (x === -51.6 ? 0.2 : 1.4);     // in single file through the turnstile
        const pts = routes[r].map(([x, z]) => new THREE.Vector3(x + (Math.random() - 0.5) * wide(x), 0, z + (Math.random() - 0.5) * wide(x)));
        people.push({ obj: p, pts, len: pathLength(pts), s: Math.random() * 400, speed: 1.1 + Math.random() * 0.5, dir: Math.random() < 0.5 ? 1 : -1, campus: !street });
        scene.add(p);
    }

    // Pupils playing football: two teams chase the ball around the pitch (x 15.5..55.5, z -30.5..-10.5)
    const kits = [0xdc2626, 0x2563eb].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
    ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mats.whiteTrim);
    ball.position.set(35.5, 0.22, -20.5);
    ball.userData.to = new THREE.Vector3(35.5, 0.22, -20.5);
    scene.add(ball);
    for (let i = 0; i < 10; i++) {
        const p = makePerson(kits[i % 2], skin, legs);
        p.position.set(19.5 + Math.random() * 32, 0, -28.5 + Math.random() * 16);
        p.userData.home = p.position.clone();
        p.userData.speed = 3 + Math.random() * 1.5;
        players.push(p);
        scene.add(p);
    }

    // City bus: westbound, pulls into the bay, waits at the stop, rejoins the avenue
    bus = BILVehicles.bus(mats);
    const bp = [[AVENUE_E, 58.7], [30, 58.7], [19, 51.4], [-6, 51.4], [-20, 51.4], [-42, 58.7], [-380, 58.7]].map(([x, z]) => new THREE.Vector3(x, 0, z));
    Object.assign(bus.userData, { pts: bp, len: pathLength(bp), s: 0, stopAt: AVENUE_E - 30 + Math.hypot(11, 7.3) + 25, wait: 0 });
    scene.add(bus);

    // Clouds
    for (let i = 0; i < 9; i++) {
        const c = new THREE.Group();
        for (let k = 0; k < 5; k++) {
            const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(6 + Math.random() * 6, 1), mats.cloud);
            puff.position.set(k * 7 - 14, Math.random() * 3, (Math.random() - 0.5) * 8);
            c.add(puff);
        }
        c.position.set(-300 + i * 70, 115 + Math.random() * 20, -220 + Math.random() * 440);
        clouds.push(c);
        scene.add(c);
    }
}

const HAIR = [0x1c1917, 0x3f2a1d, 0x111827, 0x57351f].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
function makePerson(torsoMat, skinMat, legMat) {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.6, 0.26), torsoMat);
    torso.position.y = 1.17;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.12), skinMat);
    neck.position.y = 1.5;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), skinMat);
    head.position.y = 1.66;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), HAIR[Math.floor(Math.random() * HAIR.length)]);
    hair.position.y = 1.68;
    g.add(torso, neck, head, hair);
    if (Math.random() < 0.6) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.13), legMat);
        bag.position.set(0, 1.2, -0.2);
        g.add(bag);
    }
    const limb = (x, y, w, h, mat) => {
        const joint = new THREE.Group();
        joint.position.set(x, y, 0);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
        m.position.y = -h / 2;
        joint.add(m);
        g.add(joint);
        return joint;
    };
    g.userData.legs = [-0.11, 0.11].map(x => limb(x, 0.87, 0.15, 0.85, legMat));
    g.userData.arms = [-0.28, 0.28].map(x => limb(x, 1.44, 0.11, 0.6, torsoMat));
    g.scale.setScalar(0.88 + Math.random() * 0.2);
    g.traverse(o => { o.castShadow = true; });
    return g;
}

function pathLength(pts) {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]);
    return L;
}

function pointAt(pts, s, out) {
    for (let i = 1; i < pts.length; i++) {
        const seg = pts[i].distanceTo(pts[i - 1]);
        if (s <= seg) return { pos: out.copy(pts[i - 1]).lerp(pts[i], s / seg), from: pts[i - 1], to: pts[i] };
        s -= seg;
    }
    const n = pts.length;
    return { pos: out.copy(pts[n - 1]), from: pts[n - 2], to: pts[n - 1] };
}

const rollWheels = (car, dist) => car.userData.wheels.forEach(w => { w.rotation.x = (w.rotation.x + dist / car.userData.wheelRadius) % (Math.PI * 2); });

// how fast one may drive with this much room ahead: cars keep their distance and brake for the walker
const roomSpeed = (speed, room) => Math.min(speed, Math.max(0, room * 1.5));
function walkerRoom(p, dx, dz, front, side) {               // metres from the bumper to the walker in the lane, or Infinity
    const x = walk.pos.x - p.x, z = walk.pos.z - p.z, ahead = x * dx + z * dz;
    return walk.on && ahead > 0 && Math.abs(x * dz - z * dx) < side ? ahead - front : Infinity;
}

const tmpV = new THREE.Vector3();
function updateLife(dt, t) {
    if (flag) {
        const p = flag.geometry.attributes.position, b = flag.userData.base;
        for (let k = 0; k < p.count; k++) {
            const x = b[k * 3] + 0.75; // 0 at the pole
            p.array[k * 3 + 2] = Math.sin(x * 4 - t * 5) * 0.08 * x;
        }
        p.needsUpdate = true;
    }
    movers.forEach(m => {
        const p = m.obj.position;
        const room = movers.reduce((r, o) => {
            const gap = (o.obj.position.x - p.x) * m.dir;
            return gap > 0 && Math.abs(o.obj.position.z - p.z) < 1 ? Math.min(r, gap - 7) : r;
        }, walkerRoom(p, m.dir, 0, 4, 1.7));
        const v = roomSpeed(m.speed, room);
        p.x += m.dir * v * dt;
        rollWheels(m.obj, v * dt);
        const east = m.dir < 0 ? AVENUE_E : 380;
        if (m.obj.position.x > east) m.obj.position.x = m.dir < 0 ? east : -380;
        if (m.obj.position.x < -380) m.obj.position.x = east;
    });

    // Students are outside 07:30–21:30; passers-by until midnight.
    const h = lifeHour;
    people.forEach(p => {
        const out = p.campus ? !walk.empty && h >= 7.5 && h < 21.5 : h >= 7 && h < 24;
        p.obj.visible = out;
        if (!out) return;
        p.s += p.dir * p.speed * dt;
        if (p.s > p.len) { p.s = p.len; p.dir = -1; }      // turn back at the end of the route
        if (p.s < 0) { p.s = 0; p.dir = 1; }
        const at = pointAt(p.pts, p.s, tmpV);
        p.obj.position.copy(at.pos);
        if (p.campus) p.obj.position.y = yardHeight(at.pos.x, at.pos.z);
        const dx = (at.to.x - at.from.x) * p.dir, dz = (at.to.z - at.from.z) * p.dir;
        p.obj.rotation.y = Math.atan2(dx, dz);
        const swing = Math.sin(t * 7 * p.speed + p.len) * 0.5;
        p.obj.userData.legs[0].rotation.x = p.obj.userData.arms[1].rotation.x = swing;
        p.obj.userData.legs[1].rotation.x = p.obj.userData.arms[0].rotation.x = -swing;
        if (p.obj.userData.knees) {                          // the knee bends while the leg swings forward
            const lift = Math.cos(t * 7 * p.speed + p.len) * 0.8;
            p.obj.userData.knees[0].rotation.x = Math.max(0, -lift);
            p.obj.userData.knees[1].rotation.x = Math.max(0, lift);
        }
    });

    // Football: on the pitch in daylight after lessons start
    const play = !walk.empty && h >= 9 && h < 20;
    ball.visible = play;
    players.forEach((p, i) => {
        p.visible = play;
        if (!play) return;
        // the two nearest-to-ball players chase it, the rest drift back towards their spot
        const target = i % 5 < 2 ? ball.position : tmpV.copy(p.userData.home).lerp(ball.position, 0.35);
        const dx = target.x - p.position.x, dz = target.z - p.position.z, d = Math.hypot(dx, dz);
        if (d > 0.6) {
            const v = Math.min(d, p.userData.speed * dt);
            p.position.x += dx / d * v;
            p.position.z += dz / d * v;
            p.rotation.y = Math.atan2(dx, dz);
            const swing = Math.sin(t * 12 + i) * 0.7;
            p.userData.legs[0].rotation.x = p.userData.arms[1].rotation.x = swing;
            p.userData.legs[1].rotation.x = p.userData.arms[0].rotation.x = -swing;
        } else if (i % 5 < 2 && ball.position.distanceTo(ball.userData.to) < 0.5) {
            ball.userData.to.set(17.5 + Math.random() * 36, 0.22, -28.5 + Math.random() * 16); // kick
        }
    });
    if (play) {
        const bt = ball.userData.to, bdx = bt.x - ball.position.x, bdz = bt.z - ball.position.z, bd = Math.hypot(bdx, bdz);
        if (bd > 0.05) {
            const v = Math.min(bd, (2 + bd) * dt);
            ball.position.x += bdx / bd * v;
            ball.position.z += bdz / bd * v;
            ball.rotation.x += v / 0.22;
        }
    }

    // Bus: waits 8 s at the stop, then drives on; the route loops
    const bu = bus.userData;
    if (bu.wait > 0) bu.wait -= dt;
    else {
        const before = bu.s, v = roomSpeed(11, walkerRoom(bus.position, Math.sin(bus.rotation.y), Math.cos(bus.rotation.y), 8, 2));
        bu.s += v * dt;
        rollWheels(bus, v * dt);
        if (before < bu.stopAt && bu.s >= bu.stopAt) { bu.s = bu.stopAt; bu.wait = 8; }
        if (bu.s > bu.len) bu.s = 0;
    }
    const at = pointAt(bu.pts, bu.s, tmpV);
    bus.position.copy(at.pos);
    bus.rotation.y = Math.atan2(at.to.x - at.from.x, at.to.z - at.from.z);

    const below = camera.position.y < 100; // clouds would block the top-down views
    clouds.forEach(c => {
        c.visible = c.userData.day && below;
        c.position.x += dt * 2.5;
        if (c.position.x > 340) c.position.x = -340;
    });
}

// =========================================================================
// INIT & LOOP
// =========================================================================
// Inside the school the shadow picture covers only the 70 m round the walker, so the sun through a window has clear edges
function focusSun() {
    const near = walk.on && !!walk.inside, at = near ? [Math.round(camera.position.x / 6) * 6, Math.round(camera.position.z / 6) * 6] : [0, 0], key = near + at.join();
    if (key === sunFocus) return;
    if (sunFocus !== null) sunLight.position.sub(sunLight.target.position);
    sunFocus = key;
    moonLight.intensity = near ? 0 : moonLight.userData.full;            // it has no shadows and would shine through the walls
    sunLight.target.position.set(at[0], 0, at[1]);
    sunLight.position.add(sunLight.target.position);
    sunLight.target.updateMatrixWorld();
    const cam = sunLight.shadow.camera, d = near ? 35 : 115;
    cam.left = cam.bottom = -d; cam.right = cam.top = d;
    cam.updateProjectionMatrix();
}

function setupLighting() {
    hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.72);
    hemiLight.position.set(0, 70, 0);
    scene.add(hemiLight);

    ambientLight = new THREE.AmbientLight(0xffffff, 0.36);
    scene.add(ambientLight);

    moonLight = new THREE.DirectionalLight(0x9db8ff, 0);
    moonLight.position.set(-60, 90, 40);
    scene.add(moonLight);

    sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sunLight.position.set(70, 95, 55);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = sunLight.shadow.mapSize.height = BIL_PHONE ? 1024 : 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 400;
    const d = 115;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);
}

// Color grade: done inside each material's shader, so it costs no extra render pass on phones.
// The sky and fog colours are drawn as they are; vignette and film grain are CSS on .is-graded.
function setupGrade() {
    if (FX_OFF.includes('grade')) return;
    // Material colours are written as screen (sRGB) values and come out washed out. A full conversion (2.2) turns
    // the black facade and asphalt into holes, so this goes only part of the way.
    const lib = THREE.ShaderLib.physical;
    lib.fragmentShader = lib.fragmentShader.replace('vec4( diffuse, opacity )', 'vec4( pow( diffuse, vec3( 1.55 ) ), opacity )')
        .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = 0.6 * pow( emissive, vec3( 1.8 ) );'); // lit windows keep their warm colour
    const chunk = THREE.ShaderChunk;
    chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
        vec3 CustomToneMapping( vec3 color ) {
            vec3 c = sqrt( ACESFilmicToneMapping( color ) );
            c += 0.25 * c * ( 1.0 - c ) * ( c - 0.4 );                       // a little contrast
            float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
            c = mix( vec3( l ), c, 0.9 );
            c += vec3( -0.008, 0.004, 0.03 ) * ( 1.0 - smoothstep( 0.0, 0.5, l ) ); // cool shadows that never reach pure black
            c *= mix( vec3( 1.0 ), vec3( 1.03, 1.0, 0.94 ), smoothstep( 0.45, 1.0, l ) ); // warm light
            c = clamp( c, 0.0, 1.0 );
            return c * c;
        }`);
    renderer.toneMapping = THREE.CustomToneMapping;
    renderer.toneMappingExposure = 0.95;
    container.classList.add('is-graded');
}

function webglAvailable() {
    try {
        const c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
}

let visible = true, lastT = 0, frame = 0;
function init(el, opts = {}) {
    container = el;
    state.date = opts.date || null;
    walk.drive = opts.drive;                    // the guided journey moves the camera itself (js/tour.js)
    if (!webglAvailable()) { container.classList.add('no-webgl'); return; }

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87c8ef);
    scene.fog = new THREE.FogExp2(0x87c8ef, 0.0026);

    const w = container.clientWidth, h = container.clientHeight;
    camera = new THREE.PerspectiveCamera(45, w / h, 1, 2200);
    fitCamera(w, h);
    camera.position.set(...VIEWS[0].pos);
    targetCamPos.copy(camera.position);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true }); // log depth stops thin road markings flickering
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, BIL_PHONE ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = !BIL_PHONE;         // phones: see animate()
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    setupGrade();
    setupMirror();
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', T('Лицей аумағының 3D моделі'));
    renderer.domElement.style.cursor = 'grab';

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 8;
    controls.maxDistance = 520;
    controls.target.copy(targetCamLook);
    controls.autoRotate = false;
    if (!opts.walk && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { intro = 0.001; updateIntro(0); }
    controls.autoRotateSpeed = 0.35;

    setupLighting();
    createMaterials();
    buildTerritoryAndRoadways();
    buildAllInteractiveObjects();
    buildFenceAndPerimeter();
    buildCampusTreesAndFlora();
    buildVehicles();
    setupSky();
    buildSkyExtras();
    buildNeighborhood();
    buildLife();
    setupHalos();

    if (opts.walk) startWalk(); else { setupInteraction(); setupDrone(); }
    applyEnvironment();
    fetchWeather();
    setInterval(applyEnvironment, 30000);
    setInterval(fetchWeather, 20 * 60000);

    new ResizeObserver(onResize).observe(container);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(container);
    container.classList.add('is-ready');
    requestAnimationFrame(animate);
}

// tall phone screens get a wider angle, so the views keep the width they were composed for (3:4)
function fitCamera(w, h) {
    camera.aspect = w / h;
    if (!walk.on) camera.fov = 2 * Math.atan(Math.tan(Math.PI / 8) * Math.max(1, 0.75 / camera.aspect)) * 180 / Math.PI;
    camera.updateProjectionMatrix();
}

function onResize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    fitCamera(w, h);
    renderer.setSize(w, h);
}

function animate(t) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0);
    lastT = t;
    if (!visible) return;

    if (walk.on) (walk.drive || updateWalk)(dt);
    else if (intro && !flying) updateIntro(dt);
    else if (flying) {
        intro = 0;
        const k = 1 - Math.exp(-dt * 3);
        // rise on the way, so the flight goes over the buildings and not through them
        const far = Math.hypot(targetCamPos.x - camera.position.x, targetCamPos.z - camera.position.z);
        flyAim.copy(targetCamPos).y += Math.min(45, Math.max(0, far - 15) * 0.6);
        camera.position.lerp(flyAim, k);
        controls.target.lerp(targetCamLook, k);
        if (camera.position.distanceTo(targetCamPos) < 0.3) flying = false;
    }
    if (!walk.on) controls.update();

    if (barrierArm) {
        const target = isBarrierOpen ? Math.PI / 2.3 : 0;
        barrierArm.rotation.z += (target - barrierArm.rotation.z) * 0.1;
        gateLeaves.forEach((g, i) => { g.rotation.y = barrierArm.rotation.z * (i ? -1.3 : 1.3); });     // 1.3 * PI / 2.3 is a right angle, inwards
    }
    updateSnowfall(dt, t / 1000);
    updateRain(dt, t / 1000);
    updateLife(dt, t / 1000);
    updateDrone(dt, t / 1000);
    scene.fog.density = fogDensity * Math.min(1, 85 / camera.position.y); // thinner from above, so the district stays visible
    if (skyDome) skyDome.material.uniforms.time.value = t / 1000;
    lightRooms();
    focusSun();
    updateHalos();
    renderMirror();
    if (BIL_PHONE && frame++ % 3 === 0) renderer.shadowMap.needsUpdate = true;     // shadows are over half of the drawing work
    renderer.render(scene, camera);
}

// =========================================================================
// DRONE with the notice poster (js/drone.js): comes up to the camera when the site opens, then circles over the lyceum.
// A touch anywhere sends it off, a click on it calls it back. Without images/plakat/plakat.jpg there is no drone.
// =========================================================================
const DRONE_STAY = 8, DRONE_FLIGHT = 5;     // seconds in front of the camera, seconds on the way
let drone = null;
function setupDrone() {
    if (FX_OFF.includes('drone')) return;
    new THREE.TextureLoader().load(ROOT + 'images/plakat/plakat.jpg', tex => {
        tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // stay: seconds left near the camera; near: 0 on its circle, 1 in front of the camera; turn: place on the circle
        drone = { ...BILDrone.make(tex, mats, ROOT), calm, stay: calm ? 0 : DRONE_STAY, near: 0, turn: -1.3, real: 14, wasNear: false, vel: new THREE.Vector3(), last: null };
        drone.obj.userData.key = 'drone';
        scene.add(drone.obj);
    }, undefined, () => {});
    const leave = () => { if (drone) { drone.wasNear = drone.stay > 0; drone.stay = 0; } };
    for (const type of ['pointerdown', 'wheel']) container.parentElement.addEventListener(type, leave, { capture: true, passive: true });
}

// Free part of the screen for the poster, in pixels: beside the greeting on wide screens, above it on upright ones
function droneFrame() {
    const c = container.getBoundingClientRect(), head = 100, wide = c.width > c.height, intro = document.querySelector('.campus-intro');
    const text = !wide && intro ? intro.getBoundingClientRect() : null;
    return { x: wide ? c.width * 0.5 : 0, y: head, w: wide ? c.width * 0.5 : c.width, h: (text && text.height ? text.top - c.top : c.height - 100) - head, W: c.width, H: c.height };
}

const droneTo = new THREE.Vector3(), droneAxis = new THREE.Vector3(), droneV = new THREE.Vector3();
function updateDrone(dt, t) {
    if (!drone || !dt) return;
    const d = drone, p = d.obj.position;
    d.obj.visible = !roomsFloor;                       // the rooms are looked at from above, through its circle
    if (flying || roomsFloor) d.stay = 0;
    // it sets off once the camera has risen to the first view
    if (d.stay > 0 && d.near === 1) d.stay = Math.max(0, d.stay - dt);
    d.near = Math.min(1, Math.max(0, d.near + (d.stay > 0 && !intro ? dt : -dt) / DRONE_FLIGHT));
    const e = d.near * d.near * d.near * (d.near * (d.near * 6 - 15) + 10);

    if (!d.calm) d.turn += dt * 0.07 * (1 - e);
    p.set(-8 + 70 * Math.cos(d.turn), 29 + Math.sin(t * 0.7) * 0.6, -5 + 45 * Math.sin(d.turn));
    let yaw = Math.atan2(camera.position.x - p.x, camera.position.z - p.z), pitch = 0;       // the poster always faces the visitor
    if (e > 0) {
        const f = droneFrame(), tan = Math.tan(camera.fov * Math.PI / 360) * 2, tall = d.up + d.down;
        d.real = Math.max(tall / (f.h / f.H * tan), d.width / (f.w / f.W * tan * camera.aspect)) / 0.88;      // where the full-size drone fills the frame
        const dist = 4 + (d.real - 4) * THREE.MathUtils.smoothstep(camera.position.y, 25, 50), k = dist / d.real;      // low views have walls and trees around: closer and smaller
        const x = ((f.x + f.w / 2) / f.W - 0.5) * tan * camera.aspect * dist, y = (0.5 - (f.y + f.h / 2) / f.H) * tan * dist + (tall / 2 - d.up) * k;
        camera.updateMatrixWorld();
        droneTo.set(x, y + Math.sin(t * 1.6) * 0.012 * dist, -dist).applyMatrix4(camera.matrixWorld);
        droneAxis.setFromMatrixColumn(camera.matrixWorld, 0);
        p.lerp(droneTo, e).addScaledVector(droneAxis, 14 * Math.sin(Math.PI * e));           // comes in a curve
        droneAxis.setFromMatrixColumn(camera.matrixWorld, 2);
        const turn = Math.atan2(droneAxis.x, droneAxis.z) - yaw;
        yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * e;
        pitch = Math.asin(Math.min(1, droneAxis.y)) * e * 0.85;
    }
    d.obj.scale.setScalar(Math.min(1, camera.position.distanceTo(p) / d.real));              // never bigger on the screen than its frame
    d.obj.rotation.y = yaw;

    // leans into the flight, the poster trails behind
    if (d.last) d.vel.lerp(droneV.copy(p).sub(d.last).divideScalar(dt), 1 - Math.exp(-dt * 3));
    d.last = (d.last || new THREE.Vector3()).copy(p);
    droneV.copy(d.vel).applyAxisAngle(droneAxis.set(0, 1, 0), -yaw).multiplyScalar(0.012).clampScalar(-0.3, 0.3);
    d.body.rotation.set(droneV.z, 0, -droneV.x);
    d.swing.rotation.set(droneV.z - pitch + Math.sin(t * 1.1) * 0.02, 0, -droneV.x + Math.sin(t * 0.9) * 0.02);
    d.rotors.forEach(r => { r.rotation.y += r.userData.dir * dt * 38; });
}

// Bloom as soft halos on the lamps and driving cars only: one draw call instead of a full-screen pass, so phones
// can have it too and white walls or the sky never start to glow.
let halos = null;
function setupHalos() {
    if (FX_OFF.includes('bloom')) return;
    const src = [];
    streetLights.forEach(l => src.push({ obj: l, size: 6, rgb: [1, 0.8, 0.45] }));
    [...movers.map(m => m.obj), bus].forEach(car => car.traverse(o => {
        if (o.material === mats.headlight) src.push({ obj: o, size: 3, rgb: [1, 0.92, 0.7], beam: 1 });
        if (o.material === mats.taillight) src.push({ obj: o, size: 1.8, rgb: [1, 0.1, 0.06], beam: -1 });
    }));
    const g = new THREE.BufferGeometry(), n = src.length;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('beam', new THREE.BufferAttribute(new Float32Array(n * 3), 3));   // where the light points; zero = all round
    g.setAttribute('color', new THREE.Float32BufferAttribute(src.flatMap(s => s.rgb), 3));
    g.setAttribute('size', new THREE.Float32BufferAttribute(src.map(s => s.size), 1));
    halos = new THREE.Points(g, new THREE.ShaderMaterial({
        uniforms: { glow: { value: 0 }, pixels: { value: 1 } },
        vertexShader: `
            #include <common>
            #include <logdepthbuf_pars_vertex>
            attribute vec3 beam, color; attribute float size;
            uniform float pixels;
            varying vec3 vTint;
            void main() {
                vec4 world = modelMatrix * vec4(position, 1.0), mvPosition = viewMatrix * world;
                mvPosition.xyz *= 1.0 - min(0.5, 0.6 / length(mvPosition.xyz));   // in front of the lamp's own body
                gl_Position = projectionMatrix * mvPosition;
                gl_PointSize = pixels * size / max(1.0, -mvPosition.z);
                float facing = dot(beam, beam) > 0.0 ? smoothstep(0.0, 0.7, dot(beam, normalize(cameraPosition - world.xyz))) : 1.0;
                vTint = color * facing * exp(mvPosition.z * 0.004);
                #include <logdepthbuf_vertex>
            }`,
        fragmentShader: `
            #include <common>
            #include <logdepthbuf_pars_fragment>
            uniform float glow;
            varying vec3 vTint;
            void main() {
                float r = 1.0 - min(1.0, 2.0 * length(gl_PointCoord - 0.5));
                gl_FragColor = vec4(vTint * glow * (0.55 * r * r + 1.3 * pow(r, 6.0)), 1.0);
                #include <logdepthbuf_fragment>
            }`,
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
    }));
    halos.userData.src = src;
    halos.frustumCulled = false;
    scene.add(halos);
}

function updateHalos() {
    if (!halos) return;
    halos.visible = lifeNight > 0.02;
    if (!halos.visible) return;
    const { position, beam } = halos.geometry.attributes;
    halos.userData.src.forEach((s, i) => {
        const e = s.obj.matrixWorld.elements;
        position.setXYZ(i, e[12], e[13], e[14]);
        if (s.beam) beam.setXYZ(i, e[8] * s.beam, e[9] * s.beam, e[10] * s.beam);
    });
    position.needsUpdate = beam.needsUpdate = true;
    halos.material.uniforms.glow.value = lifeNight * (state.raining ? 1.3 : 1);      // wet air scatters more light
    halos.material.uniforms.pixels.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
}

// Puddle reflections: the scene drawn once more from below the ground. Only in the rain, near the ground and on
// computers; it turns itself off for good when frames get slow, and puddles go back to mirroring the sky colour.
const mirror = { cam: null, target: null, allowed: false, slow: 0, last: 0, keep: false };
function setupMirror() {
    mirror.allowed = !walk.drive && !FX_OFF.includes('reflections') && !FX_OFF.includes('puddles') && !BIL_PHONE;
    if (!mirror.allowed) return;
    mirror.cam = new THREE.PerspectiveCamera();
    mirror.cam.matrixAutoUpdate = false;
    mirror.target = new THREE.WebGLRenderTarget(1024, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, encoding: renderer.outputEncoding });
}

const GROUND_FLIP = new THREE.Matrix4().makeScale(1, -1, 1), SIDE_FLIP = new THREE.Matrix4().makeScale(-1, 1, 1);
function renderMirror() {
    const R = BILSurfaces.rain, on = mirror.allowed && R.surfWet.value > 0 && !roomsFloor && camera.position.y < 30 &&
        !(walk.on && buildingAt(camera.position.x, camera.position.z));
    R.surfMirrorOn.value = on ? 1 : 0;
    const now = performance.now(), ms = Math.min(500, now - mirror.last);
    mirror.last = now;
    if (!on) { mirror.slow = 0; return; }
    mirror.slow = Math.max(0, mirror.slow + (ms > 40 ? ms : -ms));      // milliseconds spent below 25 frames a second
    if (mirror.slow > 3000 && !mirror.keep) { mirror.allowed = false; R.surfMirrorOn.value = 0; return; }
    const m = mirror.cam;
    camera.updateMatrixWorld();
    m.matrix.multiplyMatrices(GROUND_FLIP, camera.matrixWorld).multiply(SIDE_FLIP);
    m.matrixWorldNeedsUpdate = true;
    m.fov = camera.fov; m.aspect = camera.aspect; m.near = camera.near; m.far = 160;
    m.updateProjectionMatrix();
    R.surfMirror.value = null;                      // a texture cannot be read while it is drawn into
    const rainShown = rainfall.visible;
    rainfall.visible = false;
    renderer.shadowMap.autoUpdate = false;          // last frame's shadows are good enough
    const scale = mirror.target.height / renderer.domElement.height;  // halo size is in pixels of the picture being drawn
    if (halos) halos.material.uniforms.pixels.value *= scale;
    renderer.setRenderTarget(mirror.target);
    renderer.render(scene, m);
    if (halos) halos.material.uniforms.pixels.value /= scale;
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    rainfall.visible = rainShown;
    R.surfMirror.value = mirror.target.texture;
    renderer.getDrawingBufferSize(R.surfScreen.value);
}

// =========================================================================
// DOWNLOAD: the lyceum's grounds as one GLB file, made in the browser from the scene itself, so it is never behind it
// =========================================================================
// Always summer at 13:00, whatever is on the screen. Left out: people, traffic, the town around, rooms.
function modelForExport() {
    const { hourOverride, seasonOverride } = state;
    Object.assign(state, { hourOverride: 13, seasonOverride: 'summer' });
    applyEnvironment();
    scene.updateMatrixWorld(true);

    const G = PLAN_GROUND, area = new THREE.Box3(new THREE.Vector3(G.x0 - 1, -50, G.z0 - 1), new THREE.Vector3(G.x1 + 1, 100, G.z1 + 1));
    const cutouts = new Map(), copies = new Map(), plain = new Map(), lines = new Map();
    // GLB has no separate alpha map: the mask goes into the picture's own alpha
    const cutout = tex => {
        if (!cutouts.has(tex.image)) {
            const c = document.createElement('canvas'), k = Math.min(1, 2048 / tex.image.width);
            c.width = Math.round(tex.image.width * k); c.height = Math.round(tex.image.height * k);
            const g = c.getContext('2d');
            g.drawImage(tex.image, 0, 0, c.width, c.height);
            const d = g.getImageData(0, 0, c.width, c.height);
            for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i + 1]; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; }
            g.putImageData(d, 0, 0);
            cutouts.set(tex.image, c);
        }
        const t = new THREE.CanvasTexture(cutouts.get(tex.image));
        t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.repeat.copy(tex.repeat);
        return t;
    };
    const material = m => {
        if (!copies.has(m)) {
            const c = m.clone();
            c.name = Object.keys(mats).find(k => mats[k] === m) || '';
            c.userData = {};
            c.color.convertSRGBToLinear();          // the grade does this on the site, other programs have no grade
            if (m.alphaMap) c.map = cutout(m.alphaMap);
            copies.set(m, c);
        }
        return copies.get(m);
    };
    const geometry = (g, m) => {
        const drop = g.attributes.color && ![].concat(m).some(x => x.vertexColors);     // the file would show colours the material does not use
        const number = Array.isArray(m) && !g.index;                                    // the exporter splits only indexed shapes between materials
        if (!drop && !number) return g;
        if (!plain.has(g)) {
            const c = g.clone();
            if (drop) c.deleteAttribute('color');
            if (number) c.setIndex([...Array(g.attributes.position.count).keys()]);
            plain.set(g, c);
        }
        return plain.get(g);
    };
    const wires = g => { if (!lines.has(g)) lines.set(g, new THREE.WireframeGeometry(g)); return lines.get(g); };       // nets and mesh fences

    const root = new THREE.Scene(), box = new THREE.Box3(), M = new THREE.Matrix4();
    root.name = T('Қостанай Білім-Инновация лицейі');
    const moving = new Set([...movers, ...people].map(p => p.obj).concat(players, clouds, ball, bus, drone && drone.obj, walk.floors, Object.values(walk.looks).map(l => l.group)));
    scene.children.forEach(top => {
        const key = Object.keys(objectGroups).find(k => objectGroups[k] === top);      // buildings count even while the rooms view hides them
        if (moving.has(top) || !(top.visible || key)) return;
        const group = new THREE.Group(), all = new THREE.Box3();
        const add = o => {
            if (o !== top && !o.visible) return;
            if (o.isMesh && !o.material.isShaderMaterial) {
                const geo = geometry(o.geometry, o.material), mat = Array.isArray(o.material) ? o.material.map(material) : material(o.material);
                if (!geo.boundingBox) geo.computeBoundingBox();
                for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
                    const piece = o.material.wireframe ? new THREE.LineSegments(wires(geo), mat) : new THREE.Mesh(geo, mat);
                    piece.matrixAutoUpdate = false;
                    piece.matrix.copy(o.matrixWorld);
                    if (o.isInstancedMesh) { o.getMatrixAt(i, M); piece.matrix.multiply(M); }
                    all.union(box.copy(geo.boundingBox).applyMatrix4(piece.matrix));
                    group.add(piece);
                }
            }
            o.children.forEach(add);
        };
        add(top);
        if (!group.children.length || !area.containsBox(all)) return;
        if (key) group.name = INFO[key] ? T(INFO[key].title) : key;
        root.add(group);
    });
    // a cut of the endless lawn, a little lower, so that it does not flicker under the roads
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(G.x1 - G.x0, G.z1 - G.z0).rotateX(-Math.PI / 2), material(mats.outerGrass));
    lawn.position.set((G.x0 + G.x1) / 2, -0.1, (G.z0 + G.z1) / 2);
    root.add(lawn);

    Object.assign(state, { hourOverride, seasonOverride });
    applyEnvironment();
    return root;
}

async function exportModel() {
    if (!THREE.GLTFExporter) await new Promise((done, fail) => {
        const s = document.createElement('script');
        s.src = ROOT + 'vendor/GLTFExporter.js'; s.onload = done; s.onerror = () => { s.remove(); fail(new Error('GLTFExporter')); };
        document.head.append(s);
    });
    return new Promise(done => new THREE.GLTFExporter().parse(modelForExport(), done, { binary: true }));
}

async function downloadModel(btn) {
    if (btn.getAttribute('aria-disabled') === 'true') return;
    const note = btn.querySelector('[role="status"]'), date = btn.querySelector('time').dateTime;
    btn.setAttribute('aria-disabled', 'true');
    note.textContent = T('Файл дайындалып жатыр…');
    await new Promise(r => setTimeout(r, 60));      // lets the note show before the work holds the page
    try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([await exportModel()], { type: 'model/gltf-binary' }));
        a.download = `qostbil-3d-${date}.glb`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        note.textContent = '';
    } catch (e) {
        console.error(e);
        note.textContent = T('Жүктелмеді, қайталап көріңіз');
    }
    btn.removeAttribute('aria-disabled');
}

window.BILCampus = {
    showFloor,
    walk: { places: walkPlaces, here: walkHere, goTo: walkTo, applyLook, geometry: walkGeometry, snapshot: walkSnapshot },
    _walk: () => ({ walk, groundAt, blocked }),
    stage: () => ({ scene, camera, walk, buildingAt, showSide, buildDormFloors, trunks, around: [...trees, objectGroups.football, objectGroups.warehouse], pupils: [...people.filter(p => p.campus).map(p => p.obj), ...players, ball], shells: [...SHELLS, 'entrance', 'dormitory'].map(k => objectGroups[k]) }),      // for js/tour.js
    _fly(pos, look) { targetCamPos.set(...pos); targetCamLook.set(...look); flying = true; controls.autoRotate = false; },
    _jump(id) { setView(VIEWS.findIndex(v => v.id === id)); flying = false; camera.position.copy(targetCamPos); controls.target.copy(targetCamLook); },
    VIEWS, START_VIEW,
    _info: () => renderer.info.render,
    _export: exportModel,
    _renderer: () => renderer,
    _mirror: () => mirror,
    _drone: () => drone,
    init, setView: n => setView(typeof n === 'number' ? n : VIEWS.findIndex(v => v.name === n)), sunPosition, qostanayParts, seasonOf,
    setRain,
    setHour(h) { state.hourOverride = h; applyEnvironment(); },
    setSeason(s) { state.seasonOverride = s; applyEnvironment(); }
};
})();
