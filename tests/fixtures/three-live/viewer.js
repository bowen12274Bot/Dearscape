import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import modelUrl from '../../../test-results/three-live/buoy.glb?url';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x283947);
const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 10);
camera.position.set(0.9, 0.8, 1.35);
camera.lookAt(0, 0.36, 0);
scene.add(new THREE.HemisphereLight(0xfff4de, 0x83939c, 2.3));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(1, 2, 2);
scene.add(sun);

new GLTFLoader().load(modelUrl, ({scene: model}) => {
  scene.add(model);
  renderer.render(scene, camera);
  canvas.dataset.mesh = model.getObjectByName('HarborBuoy')?.name ?? '';
  canvas.dataset.triangles = renderer.info.render.triangles;
});
