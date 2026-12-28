// The drone that carries the notice poster (images/plakat/plakat.jpg) over the lyceum; js/campus.js flies it.
// BILDrone.make(texture, mats, root of the site): +Z is the poster's face, the origin is the drone's body, 1 unit = 1 metre. The poster keeps
// the picture's own proportions, so any picture fits.
window.BILDrone = {
    make(tex, mats, root) {
        const obj = new THREE.Group(), body = new THREE.Group(), swing = new THREE.Group(), rotors = [];
        const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = true;
            parent.add(m);
            return m;
        };
        const glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
        const white = mats.carWhite, dark = mats.carDark, amber = glow(0xff9526);
        const gold = new THREE.MeshStandardMaterial({ color: 0xf2c25a, metalness: 0.75, roughness: 0.28, envMap: white.envMap });
        // a ball squared off a little, like a car's bonnet
        const shell = (x, y, z) => {
            const g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position, soft = v => Math.sign(v) * Math.abs(v) ** 0.72;
            for (let i = 0; i < p.count; i++) p.setXYZ(i, soft(p.getX(i)) * x, soft(p.getY(i)) * y, soft(p.getZ(i)) * z);
            g.computeVertexNormals();
            return g;
        };

        // body: white shell, dark glass on top with the lyceum's emblem, a line of light around, lamps and a camera in front
        add(body, shell(0.56, 0.25, 1), white);
        add(body, shell(0.4, 0.2, 0.74), mats.carGlass, 0, 0.12, -0.02);
        const line = new THREE.CatmullRomCurve3([...Array(32).keys()].map(i => {
            const a = i / 16 * Math.PI, soft = v => Math.sign(v) * Math.abs(v) ** 0.72;
            return new THREE.Vector3(soft(Math.cos(a)) * 0.565, 0, soft(Math.sin(a)) * 1.005);
        }), true);
        add(body, new THREE.TubeGeometry(line, 96, 0.022, 6, true), amber);
        const emblem = new THREE.TextureLoader().load(root + 'images/logo.png');
        emblem.encoding = THREE.sRGBEncoding;
        add(body, new THREE.PlaneGeometry(0.52, 0.48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: emblem, transparent: true, depthWrite: false }), 0, 0.335, 0).castShadow = false;
        for (const x of [-0.27, 0.27]) add(body, new THREE.SphereGeometry(0.075, 12, 8).scale(1.5, 0.6, 0.6), glow(0xf4fbff), x, 0.05, 0.93);
        add(body, new THREE.CylinderGeometry(0.1, 0.13, 0.16, 16), dark, 0, -0.28, 0.66);
        add(body, new THREE.SphereGeometry(0.18, 20, 14), dark, 0, -0.42, 0.68);
        add(body, new THREE.CylinderGeometry(0.115, 0.115, 0.1, 20).rotateX(Math.PI / 2), white, 0, -0.42, 0.83);
        add(body, new THREE.SphereGeometry(0.09, 16, 10).scale(1, 1, 0.5), new THREE.MeshStandardMaterial({ color: 0x1b4fa0, metalness: 0.6, roughness: 0.08, envMap: white.envMap }), 0, -0.42, 0.88);

        // four rotors, each in a white ring with a line of light, on arms that sweep up from the body
        const blade = new THREE.Shape();
        blade.moveTo(0.05, -0.03); blade.quadraticCurveTo(0.3, -0.13, 0.76, -0.035); blade.quadraticCurveTo(0.79, 0, 0.76, 0.03); blade.quadraticCurveTo(0.35, 0.07, 0.05, 0.03);
        const bladeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.014, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2);
        const wall = new THREE.LatheGeometry([[0.85, -0.13], [0.83, 0], [0.86, 0.12], [0.93, 0.13], [0.96, 0.04], [0.92, -0.12], [0.85, -0.13]].map(q => new THREE.Vector2(...q)), 56);
        const ringLight = new THREE.TorusGeometry(0.95, 0.022, 6, 56).rotateX(Math.PI / 2);
        const blur = new THREE.MeshBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false });
        for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
            const cx = x * 1.42, cz = z * 1.2, cy = 0.2;
            const arm = new THREE.CatmullRomCurve3([[x * 0.3, 0, z * 0.45], [x * 0.75, -0.03, z * 0.78], [x * 1.1, 0.02, z * 1.02], [cx, cy - 0.12, cz]].map(q => new THREE.Vector3(...q)));
            add(body, new THREE.TubeGeometry(arm, 20, 0.075, 10), dark);
            add(body, new THREE.CylinderGeometry(0.035, 0.035, 1.72, 8).rotateZ(Math.PI / 2).rotateY(x * z * Math.PI / 4), dark, cx, cy - 0.1, cz);      // holds the ring
            add(body, wall, white, cx, cy, cz);
            add(body, ringLight, amber, cx, cy + 0.03, cz).castShadow = false;
            add(body, new THREE.CylinderGeometry(0.11, 0.14, 0.24, 18), dark, cx, cy - 0.03, cz);
            const rotor = new THREE.Group();
            rotor.position.set(cx, cy + 0.1, cz);
            for (let i = 0; i < 3; i++) add(rotor, bladeGeo, dark).rotation.y = i * Math.PI * 2 / 3;
            add(rotor, new THREE.SphereGeometry(0.075, 14, 8).scale(1, 0.8, 1), gold, 0, 0.03, 0);
            add(rotor, new THREE.CircleGeometry(0.8, 36).rotateX(-Math.PI / 2), blur, 0, 0.01, 0).castShadow = false;
            rotor.userData.dir = x * z;
            body.add(rotor); rotors.push(rotor);
        }
        // landing skids
        for (const x of [-1, 1]) {
            const rail = new THREE.CatmullRomCurve3([[x * 0.6, -0.5, -0.85], [x * 0.6, -0.62, -0.65], [x * 0.6, -0.62, 0.45], [x * 0.6, -0.5, 0.65]].map(q => new THREE.Vector3(...q)));
            add(body, new THREE.TubeGeometry(rail, 24, 0.035, 8), dark);
            for (const z of [-0.45, 0.3]) add(body, new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(x * 0.3, -0.15, z), new THREE.Vector3(x * 0.6, -0.62, z)), 1, 0.032, 8), dark);
        }

        const aspect = tex.image.width / tex.image.height, h = Math.sqrt(22 / aspect), w = h * aspect, top = -1.35;     // 22 m², to be seen from across the grounds
        const cord = new THREE.LineBasicMaterial({ color: 0x20242c });
        swing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(
            [-1, 1].flatMap(s => [new THREE.Vector3(s * 0.6, -0.62, 0), new THREE.Vector3(s * w * 0.42, top, 0)])), cord));
        const rod = new THREE.CylinderGeometry(0.07, 0.07, w + 0.3, 10).rotateZ(Math.PI / 2);
        for (const y of [top, top - h]) {
            add(swing, rod, dark, 0, y, 0);
            for (const s of [-1, 1]) add(swing, new THREE.SphereGeometry(0.13, 16, 10), gold, s * (w / 2 + 0.17), y, 0);
        }
        // the picture's own colours, day and night: no lights, no colour grade
        add(swing, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }), 0, top - h / 2, 0);

        obj.add(body, swing);
        return { obj, body, swing, rotors, width: Math.max(w + 0.6, 4.8), up: 0.5, down: h - top + 0.1 };
    }
};
