// The drone that carries the notice poster (images/plakat/plakat.jpg) over the lyceum; js/campus.js flies it.
// BILDrone.make(texture, mats): +Z is the poster's face, the origin is the drone's body, 1 unit = 1 metre. The poster keeps
// the picture's own proportions, so any picture fits.
window.BILDrone = {
    make(tex, mats) {
        const obj = new THREE.Group(), body = new THREE.Group(), swing = new THREE.Group(), rotors = [];
        const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.castShadow = true;
            parent.add(m);
            return m;
        };
        const lamp = c => new THREE.MeshBasicMaterial({ color: c });

        add(body, new THREE.SphereGeometry(0.62, 20, 12).scale(1, 0.42, 1.25), mats.graphiteBlack);
        add(body, new THREE.SphereGeometry(0.4, 16, 10).scale(1, 0.4, 1.2), mats.brightOrange, 0, 0.17, 0);
        add(body, new THREE.SphereGeometry(0.17, 14, 10), mats.carGlass, 0, -0.2, 0.62);            // camera
        const blade = new THREE.BoxGeometry(1.5, 0.02, 0.11);
        const blur = new THREE.MeshBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
        for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
            const arm = add(body, new THREE.CylinderGeometry(0.07, 0.1, 1.9, 8).rotateZ(Math.PI / 2), mats.graphiteBlack, x * 0.72, 0.03, z * 0.72);
            arm.rotation.y = -Math.atan2(z, x);
            add(body, new THREE.CylinderGeometry(0.15, 0.17, 0.34, 12), mats.brightOrange, x * 1.38, 0.1, z * 1.38);
            const rotor = new THREE.Group();
            rotor.position.set(x * 1.38, 0.31, z * 1.38);
            add(rotor, blade, mats.graphiteBlack);
            add(rotor, new THREE.CircleGeometry(0.78, 28).rotateX(-Math.PI / 2), blur).castShadow = false;
            rotor.userData.dir = x * z;
            body.add(rotor); rotors.push(rotor);
            add(body, new THREE.SphereGeometry(0.075, 8, 6), lamp(z > 0 ? 0xff3b30 : 0x35e06b), x * 1.38, -0.12, z * 1.38);
        }

        const aspect = tex.image.width / tex.image.height, h = Math.sqrt(22 / aspect), w = h * aspect, top = -1.1;     // 22 m², to be seen from across the grounds
        const cord = new THREE.LineBasicMaterial({ color: 0x20242c });
        swing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(
            [-1, 1].flatMap(s => [new THREE.Vector3(s * 0.35, -0.15, 0), new THREE.Vector3(s * w * 0.42, top, 0)])), cord));
        const rod = new THREE.CylinderGeometry(0.07, 0.07, w + 0.3, 10).rotateZ(Math.PI / 2);
        add(swing, rod, mats.graphiteBlack, 0, top, 0);
        add(swing, rod, mats.graphiteBlack, 0, top - h, 0);
        // the picture's own colours, day and night: no lights, no colour grade
        add(swing, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }), 0, top - h / 2, 0);

        obj.add(body, swing);
        return { obj, body, swing, rotors, width: Math.max(w + 0.3, 4.3), up: 0.5, down: h - top + 0.1 };
    }
};
