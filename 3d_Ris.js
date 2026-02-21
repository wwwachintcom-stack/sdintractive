import * as THREE from 'three';

// --- CONFIGURATION ---
const PARTICLE_COUNT = 5000;
let scene, camera, renderer, particles, positions;
let targetPositions = new Float32Array(PARTICLE_COUNT * 3);
const videoElement = document.getElementById('webcam');

// --- INITIALIZE THREE.JS ---
function initScene() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('canvas3d'), antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);

    // Particle Geometry
    const geo = new THREE.BufferGeometry();
    positions = new Float32Array(PARTICLE_COUNT * 3);
    
    // Initial shape: A simple cube
    for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 4;
        targetPositions[i] = positions[i];
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ size: 0.03, color: 0x00ffff, transparent: true, opacity: 0.8 });
    particles = new THREE.Points(geo, mat);
    scene.add(particles);
}

// --- MEDIAPIPE HAND TRACKING ---
const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7 });

hands.onResults((results) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const hand = results.multiHandLandmarks[0];
        
        // Landmark 8 is Index Finger Tip, Landmark 4 is Thumb Tip
        const index = hand[8];
        const thumb = hand[4];
        
        // Calculate interaction: Pinch distance
        const dist = Math.sqrt(Math.pow(index.x - thumb.x, 2) + Math.pow(index.y - thumb.y, 2));
        
        // Map hand X/Y to 3D Space (Simplified)
        const targetX = (0.5 - index.x) * 10;
        const targetY = (0.5 - index.y) * 10;

        updateParticles(targetX, targetY, dist < 0.05);
    }
});

function updateParticles(tx, ty, isPinching) {
    const posAttr = particles.geometry.attributes.position;
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const ix = i * 3;
        // Follow hand with a slight delay (Lerp)
        const speed = isPinching ? 0.2 : 0.02;
        
        posAttr.array[ix] += (tx - posAttr.array[ix]) * speed + (Math.random() - 0.5) * 0.1;
        posAttr.array[ix+1] += (ty - posAttr.array[ix+1]) * speed;
        posAttr.array[ix+2] += (0 - posAttr.array[ix+2]) * speed;
    }
    posAttr.needsUpdate = true;
}

// --- RENDER LOOP ---
function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}

// --- STARTUP ---
initScene();
animate();

const cameraPipe = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}); },
    width: 640, height: 480
});
cameraPipe.start();

// Handle Resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});