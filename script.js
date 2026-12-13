
import * as THREE from 'three';

import Typed from 'typed.js';

import { EffectComposer } from
    'three/addons/postprocessing/EffectComposer.js';

import { RenderPass } from
    'three/addons/postprocessing/RenderPass.js';

import { UnrealBloomPass } from
    'three/addons/postprocessing/UnrealBloomPass.js';

import { OutputPass } from
    'three/addons/postprocessing/OutputPass.js';


// =====================================
// 1. ANIMATED TEXT
// =====================================

const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
).matches;

if (reducedMotion) {
    document.querySelector('#typed-text').textContent =
        'Secure Every Credential.';
} else {
    new Typed('#typed-text', {
        strings: [
            'Secure Every Credential.',
            'Verify in Seconds.',
            'Detect Document Tampering.',
            'Trust Through Cryptography.'
        ],

        typeSpeed: 65,
        backSpeed: 35,
        backDelay: 1800,
        startDelay: 500,
        loop: true,
        showCursor: true,
        cursorChar: '|'
    });
}


// =====================================
// 2. SCENE AND CAMERA
// =====================================

const container =
    document.getElementById('three-container');

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
    42,
    container.clientWidth / container.clientHeight,
    0.1,
    100
);

camera.position.set(0, 0.8, 12);
camera.lookAt(0, 0, 0);


// =====================================
// 3. RENDERER
// =====================================

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true
});

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
);

renderer.setSize(
    container.clientWidth,
    container.clientHeight
);

renderer.toneMapping =
    THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.2;

container.appendChild(renderer.domElement);


// =====================================
// 4. CINEMATIC BLOOM
// =====================================

const composer = new EffectComposer(renderer);

composer.addPass(
    new RenderPass(scene, camera)
);

const bloom = new UnrealBloomPass(
    new THREE.Vector2(
        container.clientWidth,
        container.clientHeight
    ),
    0.45,
    0.35,
    0.8
);

composer.addPass(bloom);
composer.addPass(new OutputPass());


// =====================================
// 5. COLOUR PALETTE
// =====================================

const cyan = 0x00e5ff;
const violet = 0x865dff;

const neonCyan = new THREE.MeshBasicMaterial({
    color: new THREE.Color(cyan).multiplyScalar(2)
});

const neonViolet = new THREE.MeshBasicMaterial({
    color: new THREE.Color(violet).multiplyScalar(2)
});


// =====================================
// 6. MAIN SHIELD GROUP
// =====================================

const shieldGroup = new THREE.Group();

scene.add(shieldGroup);

const shape = new THREE.Shape();

shape.moveTo(0, 1.9);
shape.lineTo(1.5, 1.35);
shape.lineTo(1.4, -0.3);

shape.quadraticCurveTo(
    1.2, -1.35,
    0, -1.9
);

shape.quadraticCurveTo(
    -1.2, -1.35,
    -1.4, -0.3
);

shape.lineTo(-1.5, 1.35);
shape.closePath();

const geometry = new THREE.ExtrudeGeometry(
    shape,
    {
        depth: 0.45,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 5,
        steps: 1,
        curveSegments: 32
    }
);

geometry.translate(0, 0, -0.225);


// =====================================
// 7. METALLIC SHIELD
// =====================================

const shield = new THREE.Mesh(
    geometry,

    new THREE.MeshPhysicalMaterial({
        color: 0x103a59,
        metalness: 0.7,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
        emissive: 0x002233,
        emissiveIntensity: 0.8
    })
);

shieldGroup.add(shield);


// =====================================
// 8. MULTILAYERED SHIELD OUTLINES
// =====================================

for (let i = 0; i < 3; i++) {

    const points = shape.getPoints(100);

    const outlineGeometry =
        new THREE.BufferGeometry().setFromPoints(

            points.map(point =>
                new THREE.Vector3(
                    point.x,
                    point.y,
                    0.35
                )
            )
        );

    const outline = new THREE.LineLoop(
        outlineGeometry,

        new THREE.LineBasicMaterial({
            color: i === 1 ? violet : cyan,
            transparent: true,
            opacity: 0.85 - i * 0.15
        })
    );

    outline.scale.setScalar(1 - i * 0.09);

    shieldGroup.add(outline);
}


// =====================================
// 9. GLOWING VERIFICATION CHECKMARK
// =====================================

const checkPoints = [
    new THREE.Vector3(-0.7, 0, 0.42),
    new THREE.Vector3(-0.2, -0.5, 0.42),
    new THREE.Vector3(0.8, 0.65, 0.42)
];

for (let i = 0; i < checkPoints.length - 1; i++) {

    const curve = new THREE.LineCurve3(
        checkPoints[i],
        checkPoints[i + 1]
    );

    const tube = new THREE.Mesh(
        new THREE.TubeGeometry(
            curve,
            20,
            0.065,
            12,
            false
        ),
        neonCyan
    );

    shieldGroup.add(tube);
}

checkPoints.forEach(point => {

    const joint = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 16, 16),
        neonCyan
    );

    joint.position.copy(point);

    shieldGroup.add(joint);
});


// =====================================
// 10. ROTATING ENERGY RINGS
// =====================================

const rings = [];

for (let i = 0; i < 4; i++) {

    const ring = new THREE.Mesh(

        new THREE.TorusGeometry(
            2.45 + i * 0.22,
            0.012,
            8,
            160
        ),

        i % 2 === 0
            ? neonCyan
            : neonViolet
    );

    ring.rotation.x = 0.5 + i * 0.55;
    ring.rotation.y = i * 0.7;

    scene.add(ring);

    rings.push(ring);
}


// =====================================
// 11. SEGMENTED HOLOGRAPHIC RING
// =====================================

const segmentedRing = new THREE.Group();

for (let i = 0; i < 60; i++) {

    const angle = i / 60 * Math.PI * 2;

    const segment = new THREE.Mesh(

        new THREE.BoxGeometry(
            i % 5 === 0 ? 0.15 : 0.07,
            0.025,
            0.025
        ),

        i % 5 === 0
            ? neonViolet
            : neonCyan
    );

    segment.position.set(
        Math.cos(angle) * 2.8,
        Math.sin(angle) * 2.8,
        -0.7
    );

    segment.rotation.z = angle;

    segmentedRing.add(segment);
}

scene.add(segmentedRing);


// =====================================
// 12. HOLOGRAPHIC PLATFORM
// =====================================

const platform = new THREE.Group();

platform.position.y = -2.6;

scene.add(platform);

for (let i = 0; i < 5; i++) {

    const ring = new THREE.Mesh(

        new THREE.TorusGeometry(
            0.8 + i * 0.43,
            0.012,
            8,
            120
        ),

        i % 2 === 0
            ? neonCyan
            : neonViolet
    );

    ring.rotation.x = Math.PI / 2;

    platform.add(ring);
}

const base = new THREE.Mesh(

    new THREE.CylinderGeometry(
        2.5,
        2.7,
        0.15,
        64
    ),

    new THREE.MeshStandardMaterial({
        color: 0x071b30,
        metalness: 0.65,
        roughness: 0.35,
        transparent: true,
        opacity: 0.7
    })
);

base.position.y = -0.12;

platform.add(base);


// =====================================
// 13. ORBITING ENERGY SPHERES
// =====================================

const satellites = [];

for (let i = 0; i < 10; i++) {

    const satellite = new THREE.Mesh(

        new THREE.SphereGeometry(
            0.035 + (i % 3) * 0.015,
            16,
            16
        ),

        i % 2 === 0
            ? neonCyan
            : neonViolet
    );

    scene.add(satellite);

    satellites.push(satellite);
}


// =====================================
// 14. HOLOGRAPHIC SCANNING BEAM
// =====================================

const scanner = new THREE.Mesh(

    new THREE.PlaneGeometry(3.1, 0.045),

    new THREE.MeshBasicMaterial({
        color: new THREE.Color(cyan)
            .multiplyScalar(2),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    })
);

scanner.position.z = 0.48;

shieldGroup.add(scanner);


// =====================================
// 15. FLOATING DIGITAL PARTICLES
// =====================================

const particleCount = 1400;

const positions =
    new Float32Array(particleCount * 3);

const colors =
    new Float32Array(particleCount * 3);

const colorA = new THREE.Color(cyan);
const colorB = new THREE.Color(violet);

for (let i = 0; i < particleCount; i++) {

    const index = i * 3;

    positions[index] =
        (Math.random() - 0.5) * 14;

    positions[index + 1] =
        (Math.random() - 0.5) * 14;

    positions[index + 2] =
        (Math.random() - 0.5) * 14;

    const color =
        i % 3 === 0 ? colorB : colorA;

    colors[index] = color.r;
    colors[index + 1] = color.g;
    colors[index + 2] = color.b;
}

const particleGeometry =
    new THREE.BufferGeometry();

particleGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(positions, 3)
);

particleGeometry.setAttribute(
    'color',
    new THREE.BufferAttribute(colors, 3)
);

const particles = new THREE.Points(

    particleGeometry,

    new THREE.PointsMaterial({
        size: 0.025,
        vertexColors: true,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    })
);

scene.add(particles);


// =====================================
// 16. LIGHTING
// =====================================

scene.add(
    new THREE.AmbientLight(0x8bbcff, 1.5)
);

const light1 = new THREE.PointLight(
    cyan, 55, 30
);

light1.position.set(4, 4, 5);

scene.add(light1);

const light2 = new THREE.PointLight(
    violet, 45, 30
);

light2.position.set(-4, -2, 3);

scene.add(light2);

const light3 = new THREE.PointLight(
    0xffffff, 20, 20
);

light3.position.set(0, 5, 4);

scene.add(light3);


// =====================================
// 17. MOUSE INTERACTION
// =====================================

let mouseX = 0;
let mouseY = 0;

window.addEventListener(
    'pointermove',
    event => {

        mouseX =
            event.clientX / window.innerWidth * 2 - 1;

        mouseY =
            event.clientY / window.innerHeight * 2 - 1;
    }
);


// =====================================
// 18. ANIMATION SPEED SETTINGS
// =====================================

const settings = {

    shieldFloatSpeed: 1.5,

    shieldFloatHeight: 0.18,

    shieldRotationSpeed: 0.7,

    ringSpeed: 0.3,

    satelliteSpeed: 0.8,

    particleSpeed: 0.035,

    scannerSpeed: 1.2,

    mouseSensitivity: 0.5
};


// =====================================
// 19. ANIMATION LOOP
// =====================================

const startTime = performance.now();

function animate() {

    requestAnimationFrame(animate);

    const time = reducedMotion
        ? 0
        : (performance.now() - startTime) / 1000;

    // Floating shield

    shieldGroup.position.y =
        Math.sin(
            time * settings.shieldFloatSpeed
        ) * settings.shieldFloatHeight;

    // Interactive shield rotation

    shieldGroup.rotation.y += (

        (reducedMotion ? 0 :
            mouseX * settings.mouseSensitivity) +

        Math.sin(
            time * settings.shieldRotationSpeed
        ) * 0.3 -

        shieldGroup.rotation.y

    ) * 0.04;

    shieldGroup.rotation.x += (

        (reducedMotion ? 0 : mouseY * 0.2) -

        shieldGroup.rotation.x

    ) * 0.04;

    // Energy rings

    rings.forEach((ring, index) => {

        ring.rotation.y =
            time * settings.ringSpeed + index;

        ring.rotation.x =
            0.5 + index * 0.55 +
            Math.sin(time * 0.3) * 0.2;
    });

    // Segmented ring

    segmentedRing.rotation.z = -time * 0.15;

    // Orbiting spheres

    satellites.forEach((satellite, index) => {

        const angle =
            time * settings.satelliteSpeed +
            index * Math.PI * 2 / satellites.length;

        const radius = 2.7 + index % 3 * 0.15;

        satellite.position.set(

            Math.cos(angle) * radius,

            Math.sin(angle) * radius * 0.65,

            Math.sin(angle + index) * 1.2
        );
    });

    // Scanning animation

    scanner.position.y =
        Math.sin(
            time * settings.scannerSpeed
        ) * 1.4;

    scanner.scale.x =
        0.65 + 0.35 *
        Math.cos(scanner.position.y);

    // Digital particles

    particles.rotation.y =
        time * settings.particleSpeed;

    particles.rotation.x =
        time * 0.015;

    composer.render();
}

animate();


// =====================================
// 20. RESPONSIVE 3D CANVAS
// =====================================

function resizeScene() {

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;

    camera.position.z = Math.max(
        12,
        9.5 / camera.aspect
    );

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);

    composer.setSize(width, height);
}

window.addEventListener('resize', resizeScene);

resizeScene();

// =====================================
// FULL SCREEN TWINKLING STARFIELD
// =====================================

const starCanvas = document.getElementById('starfield');
const starCtx = starCanvas.getContext('2d');

let starWidth;
let starHeight;

const starSettings = {
    count: 300,
    twinkleSpeed: 1.4,
    movementSpeed: 0.17,
    maxSize: 1.6,
    glow: 18
};

let stars = [];

const starColors = [
    '#ffffff',
    '#67e8f9',
    '#00e5ff',
    '#b39bff'
];

function createStars() {

    const pixelRatio = Math.min(
        window.devicePixelRatio, 2
    );

    starWidth = window.innerWidth;
    starHeight = window.innerHeight;

    starCanvas.width = starWidth * pixelRatio;
    starCanvas.height = starHeight * pixelRatio;

    starCtx.setTransform(
        pixelRatio, 0, 0, pixelRatio, 0, 0
    );

    stars = [];

    for (let i = 0; i < starSettings.count; i++) {

        stars.push({

            x: Math.random() * starWidth,

            y: Math.random() * starHeight,

            radius: Math.random() *
                starSettings.maxSize + 0.2,

            phase: Math.random() * Math.PI * 2,

            speed: Math.random() * 1.5 + 0.5,

            color: starColors[
                Math.floor(
                    Math.random() * starColors.length
                )
            ]
        });
    }
}

function animateStars(timestamp) {

    const time = reducedMotion ? 0 : timestamp / 1000;

    starCtx.clearRect(
        0, 0, starWidth, starHeight
    );

    stars.forEach(star => {

        // Twinkling brightness

        const brightness = 0.2 + 0.8 * (
            0.5 + 0.5 * Math.sin(
                time *
                starSettings.twinkleSpeed *
                star.speed +
                star.phase
            )
        );

        starCtx.globalAlpha = brightness;

        starCtx.fillStyle = star.color;

        starCtx.shadowColor = star.color;

        starCtx.shadowBlur =
            star.radius > 1.2
                ? starSettings.glow
                : 0;

        starCtx.beginPath();

        starCtx.arc(
            star.x,
            star.y,
            star.radius,
            0,
            Math.PI * 2
        );

        starCtx.fill();

        // Slow floating movement

        if (!reducedMotion) {
            star.y -= starSettings.movementSpeed;
        }

        if (star.y < -5) {
            star.y = starHeight + 5;
            star.x = Math.random() * starWidth;
        }
    });

    starCtx.globalAlpha = 1;
    starCtx.shadowBlur = 0;

    if (!reducedMotion) {
        requestAnimationFrame(animateStars);
    }
}

createStars();

requestAnimationFrame(animateStars);

window.addEventListener('resize', () => {
    createStars();

    if (reducedMotion) {
        animateStars(0);
    }
});
document.getElementById('verify-btn')
    .addEventListener('click', () => {
        window.location.href = './verify.html';
    });
