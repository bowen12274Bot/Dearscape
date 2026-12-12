// Shared model source for the native scene and the ThreeLive inspection camera.
export function paperLantern(THREE) {
  const lamp = new THREE.Group();
  const silk = new THREE.MeshStandardMaterial({color:0xb03b26, roughness:.81});
  const brass = new THREE.MeshStandardMaterial({color:0xbb753e, metalness:.44, roughness:.42});
  const cord = new THREE.MeshStandardMaterial({color:0x663629, roughness:.93});
  function part(name, geometry, material, y) {
    const mesh = new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.y=y;lamp.add(mesh);return mesh;
  }
  const globe=new THREE.SphereGeometry(1,40,28);
  const points=globe.attributes.position;
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
    const ribs=1-.019*Math.cos(16*Math.atan2(z,x))*(1-y*y);
    points.setXYZ(i,x*ribs,y,z*ribs);
  }
  globe.computeVertexNormals();
  const body=part('Silk',globe,silk,0);
  body.scale.set(.39,.41,.39);
  for(const side of [-1,1]){
    part('Collar',new THREE.CylinderGeometry(.171,.171,.056,24),brass,side*.382);
    part('Lip',new THREE.CylinderGeometry(.185,.185,.018,24),cord,side*.356);
  }
  part('Knot',new THREE.SphereGeometry(.065,10,8),brass,-.448);
  part('Fringe',new THREE.CylinderGeometry(.028,.036,.065,12),brass,-.498);
  const thread=new THREE.CylinderGeometry(.006,.004,.165,4);
  for(let i=0;i<15;i++){
    const a=i*Math.PI*2/15;
    const strand=part('Silk_thread_'+i,thread,cord,-.608+.012*Math.sin(2*a));
    strand.position.x=.030*Math.cos(a);strand.position.z=.030*Math.sin(a);
    strand.rotation.z=.13*Math.cos(a);strand.rotation.x=-.13*Math.sin(a);
  }
  part('吊繩',new THREE.CylinderGeometry(.012,.012,.17,7),cord,.47);
  return lamp;
}
