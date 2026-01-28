// --- Smooth Scrolling Setup (Lenis) ---
const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smooth: true,
});

function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// --- Three.js Setup: Realistic Cricket Ball ---

const canvas = document.querySelector('#webgl');
const scene = new THREE.Scene();

// Environment Fog
scene.fog = new THREE.FogExp2(0x0a0e14, 0.035);

const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
};

// Camera
const camera = new THREE.PerspectiveCamera(45, sizes.width / sizes.height, 0.1, 100);
camera.position.z = 8;
camera.position.x = 0;
scene.add(camera);

// Renderer
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance"
});
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// --- Procedural Textures Generation ---

// Function to generate Leather Texture
function createLeatherTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Base Red Color (Cherry Red)
    ctx.fillStyle = '#8B0000'; 
    ctx.fillRect(0, 0, 1024, 1024);

    // Add Noise for leather grain
    const imageData = ctx.getImageData(0, 0, 1024, 1024);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const grain = (Math.random() - 0.5) * 20;
        data[i] = Math.max(0, Math.min(255, data[i] + grain));
        data[i+1] = Math.max(0, Math.min(255, data[i+1] + grain));
        data[i+2] = Math.max(0, Math.min(255, data[i+2] + grain));
    }
    ctx.putImageData(imageData, 0, 0);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
}

// Function to generate Normal/Bump Map for leather details
function createLeatherNormalMap() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Neutral normal
    ctx.fillStyle = '#8080ff'; 
    ctx.fillRect(0, 0, 1024, 1024);

    // Noise
    const imageData = ctx.getImageData(0, 0, 1024, 1024);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 30;
        data[i] += noise;
        data[i+1] += noise;
    }
    ctx.putImageData(imageData, 0, 0);

    return new THREE.CanvasTexture(canvas);
}

// --- The Object: Real Cricket Ball Construction ---

const ballGroup = new THREE.Group();

// 1. The Core Sphere (Leather Surface)
const sphereGeo = new THREE.SphereGeometry(2, 64, 64);
const leatherMat = new THREE.MeshStandardMaterial({
    map: createLeatherTexture(),
    normalMap: createLeatherNormalMap(),
    roughness: 0.45,
    metalness: 0.1,
    color: 0xaa1111 // Tint to ensure deep red
});
const ballMesh = new THREE.Mesh(sphereGeo, leatherMat);
ballMesh.castShadow = true;
ballGroup.add(ballMesh);

// 2. The Seam (Stitches)
const seamGeo = new THREE.TorusGeometry(2.01, 0.04, 16, 100);
const seamMat = new THREE.MeshStandardMaterial({
    color: 0xe0e0e0, // Off-white
    roughness: 0.8,
    bumpScale: 0.02
});
const mainSeam = new THREE.Mesh(seamGeo, seamMat);

// Side Stitches
const stitchGeo = new THREE.TorusGeometry(2.005, 0.015, 16, 100);
const stitchMat = new THREE.MeshStandardMaterial({ color: 0xcccccc });

const leftStitch = new THREE.Mesh(stitchGeo, stitchMat);
leftStitch.position.z = -0.15;
const rightStitch = new THREE.Mesh(stitchGeo, stitchMat);
rightStitch.position.z = 0.15;

const seamGroup = new THREE.Group();
seamGroup.add(mainSeam);
seamGroup.add(leftStitch);
seamGroup.add(rightStitch);

// Rotate seam group to align vertically initially
seamGroup.rotation.y = Math.PI / 2;

ballGroup.add(seamGroup);
scene.add(ballGroup);

// Initial Position
ballGroup.position.x = 3;

// --- Lighting ---

const ambientLight = new THREE.AmbientLight(0xffffff, 0.1);
scene.add(ambientLight);

// Key Light (Stadium Floodlight)
const spotLight = new THREE.SpotLight(0xffffff, 1.5);
spotLight.position.set(5, 10, 5);
spotLight.angle = Math.PI / 6;
spotLight.penumbra = 0.3;
spotLight.castShadow = true;
spotLight.shadow.mapSize.width = 1024;
spotLight.shadow.mapSize.height = 1024;
scene.add(spotLight);

// Rim Light (Green Neon)
const rimLight = new THREE.PointLight(0x00ffaa, 2);
rimLight.position.set(-5, 0, -5);
scene.add(rimLight);

// Fill Light (Warm)
const fillLight = new THREE.DirectionalLight(0xffaa00, 0.5);
fillLight.position.set(0, -5, 5);
scene.add(fillLight);

// --- Animation Loop ---

let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;

const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX - windowHalfX) * 0.001;
    mouseY = (event.clientY - windowHalfY) * 0.001;
});

const clock = new THREE.Clock();

const tick = () => {
    const elapsedTime = clock.getElapsedTime();

    // Smooth Mouse Interaction
    targetX = mouseX * 2;
    targetY = mouseY * 2;

    // Ball Rotation
    ballGroup.rotation.y += 0.005; 
    ballGroup.rotation.x += 0.002;
    ballGroup.rotation.z = Math.sin(elapsedTime * 0.5) * 0.2;

    // Interactive Tilt
    ballGroup.rotation.y += 0.05 * (targetX - ballGroup.rotation.y);
    ballGroup.rotation.x += 0.05 * (targetY - ballGroup.rotation.x);

    renderer.render(scene, camera);
    window.requestAnimationFrame(tick);
};

tick();

// --- Responsive Resizing ---
window.addEventListener('resize', () => {
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;

    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();

    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    if (sizes.width < 968) {
        ballGroup.position.x = 0;
        ballGroup.position.y = 2;
        ballGroup.scale.set(0.7, 0.7, 0.7);
    } else {
        ballGroup.position.x = 3;
        ballGroup.position.y = 0;
        ballGroup.scale.set(1, 1, 1);
    }
});

if (sizes.width < 968) {
    ballGroup.position.x = 0;
    ballGroup.position.y = 2;
    ballGroup.scale.set(0.7, 0.7, 0.7);
}

// --- GSAP Animations ---

gsap.registerPlugin(ScrollTrigger);

// Hero Entrance
const tl = gsap.timeline();
tl.from(".navbar", { y: -20, opacity: 0, duration: 1, ease: "power3.out" })
  .from(".label-box", { y: 20, opacity: 0, duration: 0.8 }, "-=0.5")
  .from(".hero-title", { y: 50, opacity: 0, duration: 1, ease: "power4.out" }, "-=0.6")
  .from(".hero-roles", { opacity: 0, duration: 1 }, "-=0.6")
  .from(".hero-tagline", { opacity: 0, duration: 1 }, "-=0.8")
  .from(".scroll-prompt", { opacity: 0, duration: 1 }, "-=0.5");

// 3D Ball Entrance Fly-in
gsap.from(ballGroup.position, {
    x: 10,
    duration: 2.5,
    ease: "expo.out",
    delay: 0.2
});

// Section Headers
gsap.utils.toArray(".section-header").forEach(header => {
    gsap.from(header, {
        scrollTrigger: {
            trigger: header,
            start: "top 85%",
        },
        y: 40,
        opacity: 0,
        duration: 0.8,
        ease: "power2.out"
    });
});

// Cards Stagger (About, Skills, Projects, Services, Philosophy)
// Updated selector to include .service-card
const staggerElements = [".about-card", ".skill-category", ".project-card", ".service-card", ".philo-point"];

staggerElements.forEach(selector => {
    if(document.querySelector(selector)) {
        gsap.from(selector, {
            scrollTrigger: {
                trigger: selector,
                start: "top 85%"
            },
            y: 40,
            opacity: 0,
            duration: 0.8,
            stagger: 0.1,
            ease: "power2.out"
        });
    }
});

// ScrollTrigger for Ball Movement
if (window.innerWidth > 968) {
    gsap.to(ballGroup.position, {
        scrollTrigger: {
            trigger: "#about",
            start: "top bottom",
            end: "top top",
            scrub: 1
        },
        x: 4.5,
        z: 2 
    });
}

// Mobile Menu
const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
const mobileLinks = document.querySelectorAll('.mobile-menu a');

menuToggle.addEventListener('click', () => {
    mobileMenu.classList.toggle('active');
    const icon = menuToggle.querySelector('i');
    icon.classList.toggle('fa-bars');
    icon.classList.toggle('fa-times');
});

mobileLinks.forEach(link => {
    link.addEventListener('click', () => {
        mobileMenu.classList.remove('active');
        const icon = menuToggle.querySelector('i');
        icon.classList.add('fa-bars');
        icon.classList.remove('fa-times');
    });
});