// Integration specimen in metres, authored in Three-Live's scene context.
const buoy = new THREE.Mesh(
  new THREE.ConeGeometry(0.32, 0.72, 24),
  new THREE.MeshStandardMaterial({color: 0xc95737, roughness: 0.7})
);
buoy.name = 'HarborBuoy';
buoy.position.y = 0.36;
scene.add(buoy);
