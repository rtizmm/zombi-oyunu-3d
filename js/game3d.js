import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

(() => {
    const WEAPONS_DATA = window.WEAPONS_DATA;
    const WEAPON_ORDER = window.WEAPON_ORDER;
    const CLASSES_DATA = window.CLASSES_DATA;
    const CLASS_ORDER = window.CLASS_ORDER;
    const UPGRADES_CATALOG = window.UPGRADES_CATALOG;
    const ZOMBIE_TYPES = window.ZOMBIE_TYPES;
    const MAP_DATA = window.MAP_DATA;
    const SFX = window.SFX;

    const HIGH_SCORE_KEY = 'siginak3d_best_score';
    const EYE_HEIGHT = 1.66;

    // ---------------------------------------------------------
    // DOM References
    // ---------------------------------------------------------
    const dom = {
        canvasContainer: document.getElementById('canvas-container'),
        vignette: document.getElementById('damage-vignette'),
        hud: document.getElementById('hud'),
        hpBar: document.getElementById('hp-bar'),
        hpText: document.getElementById('hp-text'),
        dashBar: document.getElementById('dash-bar'),
        scrapCount: document.getElementById('scrap-count'),
        killCount: document.getElementById('kill-count'),
        activeBuffBadge: document.getElementById('active-buff-badge'),
        activeBuffText: document.getElementById('active-buff-text'),
        bloodMoonTag: document.getElementById('blood-moon-tag'),
        waveNumber: document.getElementById('wave-number'),
        zombiesLeft: document.getElementById('zombies-left'),
        barricadeSummary: document.getElementById('barricade-summary'),
        bossBarWrap: document.getElementById('boss-bar-wrap'),
        bossHpText: document.getElementById('boss-hp-text'),
        bossHpFill: document.getElementById('boss-hp-fill'),
        comboBox: document.getElementById('combo-box'),
        comboText: document.getElementById('combo-text'),
        comboTimerFill: document.getElementById('combo-timer-fill'),
        scoreCount: document.getElementById('score-count'),
        btnShop: document.getElementById('btn-shop'),
        btnMute: document.getElementById('btn-mute'),
        btnPause: document.getElementById('btn-pause'),
        radarCanvas: document.getElementById('radarCanvas'),
        reticle: document.getElementById('reticle'),
        hitmarker: document.getElementById('hitmarker'),
        killFeed: document.getElementById('kill-feed'),
        pointerHint: document.getElementById('pointer-hint'),
        waveBanner: document.getElementById('wave-banner'),
        waveBannerTitle: document.getElementById('wave-banner-title'),
        waveBannerSub: document.getElementById('wave-banner-sub'),
        contextPrompt: document.getElementById('context-prompt'),
        contextPromptText: document.getElementById('context-prompt-text'),
        intermissionBar: document.getElementById('intermission-bar'),
        intermissionTimer: document.getElementById('intermission-timer'),
        btnOpenShopInter: document.getElementById('btn-open-shop-inter'),
        btnSkipWave: document.getElementById('btn-skip-wave'),
        slotMelee: document.getElementById('slot-melee'),
        cdMelee: document.getElementById('cd-melee'),
        slotAbility: document.getElementById('slot-ability'),
        abilityIcon: document.getElementById('ability-icon'),
        abilityName: document.getElementById('ability-name'),
        cdAbility: document.getElementById('cd-ability'),
        slotGrenade: document.getElementById('slot-grenade'),
        grenadeCount: document.getElementById('grenade-count'),
        slotMolotov: document.getElementById('slot-molotov'),
        molotovCount: document.getElementById('molotov-count'),
        slotTurret: document.getElementById('slot-turret'),
        turretCount: document.getElementById('turret-count'),
        weaponHotbar: document.getElementById('weapon-hotbar'),
        activeWeaponName: document.getElementById('active-weapon-name'),
        ammoMag: document.getElementById('ammo-mag'),
        ammoReserve: document.getElementById('ammo-reserve'),
        ammoReadout: document.querySelector('.ammo-readout'),
        reloadHint: document.getElementById('reload-hint'),
        startScreen: document.getElementById('start-screen'),
        startClassPicker: document.getElementById('start-class-picker'),
        startHighscore: document.getElementById('start-highscore'),
        loadingStatus: document.getElementById('loading-status'),
        btnStart: document.getElementById('btn-start'),
        shopScreen: document.getElementById('shop-screen'),
        shopScrapCount: document.getElementById('shop-scrap-count'),
        btnCloseShop: document.getElementById('btn-close-shop'),
        shopWeapons: document.getElementById('shop-weapons'),
        shopSupplies: document.getElementById('shop-supplies'),
        shopUpgrades: document.getElementById('shop-upgrades'),
        pauseScreen: document.getElementById('pause-screen'),
        btnResume: document.getElementById('btn-resume'),
        btnPauseShop: document.getElementById('btn-pause-shop'),
        btnRestartPause: document.getElementById('btn-restart-pause'),
        gameoverScreen: document.getElementById('gameover-screen'),
        goWave: document.getElementById('go-wave'),
        goKills: document.getElementById('go-kills'),
        goScore: document.getElementById('go-score'),
        goBest: document.getElementById('go-best'),
        btnRestart: document.getElementById('btn-restart')
    };

    const radarCtx = dom.radarCanvas.getContext('2d');

    // ---------------------------------------------------------
    // Three.js Engine Setup
    // ---------------------------------------------------------
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040710);
    scene.fog = new THREE.FogExp2(0x040710, 0.023);

    const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.025, 130);
    camera.rotation.order = 'YXZ';
    scene.add(camera);

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    dom.canvasContainer.appendChild(renderer.domElement);

    // Custom Dark Night-Storm Environment Map for authentic PBR speculars (replaces bright white RoomEnvironment!)
    const darkEnvScene = new THREE.Scene();
    darkEnvScene.add(new THREE.Mesh(
        new THREE.SphereGeometry(10, 16, 12),
        new THREE.ShaderMaterial({
            side: THREE.BackSide,
            vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
            fragmentShader: 'varying vec3 vP; void main(){ float h = clamp(vP.y*0.5+0.5,0.0,1.0); vec3 col = mix(vec3(0.03,0.025,0.02), vec3(0.06,0.11,0.22), h); gl_FragColor = vec4(col,1.0); }'
        })
    ));
    const envMoon = new THREE.DirectionalLight(0x88b4ff, 1.4);
    envMoon.position.set(-4, 6, -4);
    darkEnvScene.add(envMoon);
    const envWarmBounce = new THREE.PointLight(0xff9840, 2.2, 12);
    envWarmBounce.position.set(0, 1, 0);
    darkEnvScene.add(envWarmBounce);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(darkEnvScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.28;
    pmrem.dispose();

    // Post-Processing Pipeline: RenderPass -> GTAOPass -> UnrealBloomPass -> OutputPass -> HorrorGradeShader -> SMAAPass
    const HorrorGradeShader = {
        uniforms: {
            tDiffuse: { value: null },
            uTime: { value: 0 },
            uDamage: { value: 0 },
            uBloodMoon: { value: 0 }
        },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform sampler2D tDiffuse;
            uniform float uTime;
            uniform float uDamage;
            uniform float uBloodMoon;
            varying vec2 vUv;
            float hash12(vec2 p) {
                vec3 p3 = fract(vec3(p.xyx) * 0.1031);
                p3 += dot(p3, p3.yzx + 33.33);
                return fract((p3.x + p3.y) * p3.z);
            }
            void main() {
                vec2 uv = vUv;
                vec2 d = uv - 0.5;
                float r2 = dot(d, d);
                float chroma = 0.0007 + uDamage * 0.008;
                vec2 offset = d * chroma;
                float cr = texture2D(tDiffuse, uv + offset).r;
                float cg = texture2D(tDiffuse, uv).g;
                float cb = texture2D(tDiffuse, uv - offset).b;
                vec3 col = vec3(cr, cg, cb);

                float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
                col = mix(col * vec3(0.90, 0.96, 1.08), col * vec3(1.04, 1.00, 0.94), smoothstep(0.10, 0.62, lum));
                vec3 sc = clamp(col, 0.0, 1.0);
                col = mix(col, sc * sc * (3.0 - 2.0 * sc), 0.16);
                col = mix(col, col * vec3(1.22, 0.78, 0.78), uBloodMoon * 0.48);
                col.r += uDamage * 0.18 * smoothstep(0.08, 0.55, r2);
                float vig = 1.0 - smoothstep(0.22, 0.88, r2) * (0.48 + uDamage * 0.25);
                float grain = (hash12(uv * 900.0 + fract(uTime) * 113.0) - 0.5) * 0.018;
                gl_FragColor = vec4(max(vec3(0.0), col * vig + grain), 1.0);
            }
        `
    };

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    const gtaoPass = new GTAOPass(scene, camera, window.innerWidth, window.innerHeight);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    gtaoPass.blendIntensity = 0.85;
    gtaoPass.updateGtaoMaterial({ radius: 0.48, distanceExponent: 1.6, thickness: 1.2, samples: 12, scale: 1.05 });
    gtaoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 8 });
    gtaoPass.overrideVisibility = function () {
        const cache = this._visibilityCache;
        this.scene.traverse((obj) => {
            cache.set(obj, obj.visible);
            if (obj.isPoints || obj.isLine || obj.userData.noAO || (obj.material && obj.material.transparent)) {
                obj.visible = false;
            }
        });
    };
    composer.addPass(gtaoPass);

    const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.22,
        0.32,
        1.28
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    const gradePass = new ShaderPass(HorrorGradeShader);
    composer.addPass(gradePass);
    const smaaPass = new SMAAPass(window.innerWidth * pixelRatio, window.innerHeight * pixelRatio);
    composer.addPass(smaaPass);

    // Chiaroscuro Horror Lighting + Cold Moonlight + Sky Dome
    const hemiLight = new THREE.HemisphereLight(0x2c426b, 0x0e0b09, 0.22);
    scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0x7caaff, 2.55);
    moonLight.position.set(-16, 16, -18);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(2048, 2048);
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 72;
    moonLight.shadow.camera.left = -26;
    moonLight.shadow.camera.right = 26;
    moonLight.shadow.camera.top = 22;
    moonLight.shadow.camera.bottom = -22;
    moonLight.shadow.bias = -0.0004;
    moonLight.shadow.normalBias = 0.025;
    scene.add(moonLight);

    const lightningLight = new THREE.DirectionalLight(0xcce6ff, 0);
    lightningLight.position.set(16, 30, 12);
    scene.add(lightningLight);

    // Storm Sky Dome
    const skyUniforms = {
        uTime: { value: 0 },
        uLightning: { value: 0 },
        uBloodMoon: { value: 0 }
    };
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(95, 32, 20),
        new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: skyUniforms,
            vertexShader: `
                varying vec3 vDir;
                void main() {
                    vDir = normalize(position);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform float uLightning;
                uniform float uBloodMoon;
                varying vec3 vDir;
                float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
                float noise(vec2 p) {
                    vec2 i = floor(p); vec2 f = fract(p);
                    f = f*f*(3.0-2.0*f);
                    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
                }
                float fbm(vec2 p) {
                    float v = 0.0; float a = 0.5;
                    for(int i=0;i<4;i++){ v += a*noise(p); p *= 2.05; a *= 0.5; }
                    return v;
                }
                void main() {
                    float h = clamp(vDir.y, 0.0, 1.0);
                    vec3 nightTop = mix(vec3(0.015, 0.028, 0.065), vec3(0.08, 0.012, 0.015), uBloodMoon);
                    vec3 nightHor = mix(vec3(0.055, 0.085, 0.145), vec3(0.18, 0.03, 0.03), uBloodMoon);
                    vec3 col = mix(nightHor, nightTop, pow(h, 0.55));
                    vec2 cuv = vDir.xz / (h + 0.18) * 1.4 + vec2(uTime * 0.022, uTime * 0.014);
                    float cl = fbm(cuv);
                    col += smoothstep(0.42, 0.85, cl) * (vec3(0.06, 0.09, 0.15) + uBloodMoon * vec3(0.10, -0.03, -0.05));
                    float st = step(0.9965, hash(floor(vDir.xz * 260.0 + vDir.y * 120.0)));
                    col += st * smoothstep(0.15, 0.65, h) * (1.0 - cl) * 0.75;
                    col += vec3(0.45, 0.58, 0.85) * uLightning * (0.25 + 0.75 * smoothstep(0.35, 0.8, cl));
                    gl_FragColor = vec4(col, 1.0);
                }
            `
        })
    );
    skyDome.userData.noAO = true;
    scene.add(skyDome);

    // 3D Full Moon Disc
    const moonDiscMat = new THREE.MeshBasicMaterial({ color: 0xdceaff });
    const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 24), moonDiscMat);
    moonDisc.userData.noAO = true;
    moonDisc.position.copy(moonLight.position).normalize().multiplyScalar(84);
    moonDisc.lookAt(0, 0, 0);
    scene.add(moonDisc);

    // Diagonal Volumetric Moonbeam Shafts streaming indoors through north & west windows
    function makeMoonbeamMaterial() {
        return new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uColor: { value: new THREE.Color(0x6da4ff) },
                uOpacity: { value: 0.065 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                uniform float uOpacity;
                varying vec2 vUv;
                void main() {
                    float horiz = sin(vUv.x * 3.14159265);
                    float vert = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
                    gl_FragColor = vec4(uColor, horiz * vert * uOpacity);
                }
            `
        });
    }
    const moonbeamMat = makeMoonbeamMaterial();
    for (const [mx, my, mz, rx, ry, rz] of [
        [-4.5, 1.35, -5.9, -0.58, 0.28, 0.0],
        [ 5.4, 1.35, -5.9, -0.58, 0.25, 0.0],
        [-8.3, 1.35,  0.4,  0.0,  0.32, 0.56],
    ]) {
        const mb = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 4.4), moonbeamMat);
        mb.position.set(mx, my, mz);
        mb.rotation.set(rx, ry, rz);
        mb.userData.noAO = true;
        scene.add(mb);
    }

    // Volumetric Lamp Cones helper
    function makeVolumetricConeMaterial(colorHex, maxOpacity) {
        return new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uColor: { value: new THREE.Color(colorHex) },
                uOpacity: { value: maxOpacity }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vNormalV;
                varying vec3 vViewDir;
                void main() {
                    vUv = uv;
                    vec4 mv = modelViewMatrix * vec4(position, 1.0);
                    vNormalV = normalize(normalMatrix * normal);
                    vViewDir = normalize(-mv.xyz);
                    gl_Position = projectionMatrix * mv;
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                uniform float uOpacity;
                varying vec2 vUv;
                varying vec3 vNormalV;
                varying vec3 vViewDir;
                void main() {
                    float edge = pow(abs(dot(vNormalV, vViewDir)), 1.5);
                    float grad = smoothstep(0.0, 0.85, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
                    gl_FragColor = vec4(uColor, edge * grad * uOpacity);
                }
            `
        });
    }

    // Physically-Based Interior & Porch PointLights (decay = 2, real shadow-casting on 2 main room lamps)
    const mapLights = [];
    MAP_DATA.lights.forEach((l, idx) => {
        const isInterior = idx < 4;
        const pwr = isInterior ? 24.0 : 15.0;
        const pl = new THREE.PointLight(l.color, pwr, l.dist + 2, 2.0);
        pl.position.set(l.x, l.y, l.z);
        if (idx === 0 || idx === 1) {
            pl.castShadow = true;
            pl.shadow.mapSize.set(1024, 1024);
            pl.shadow.bias = -0.0012;
            pl.shadow.normalBias = 0.03;
            pl.shadow.camera.near = 0.35;
            pl.shadow.camera.far = l.dist + 2;
        }
        scene.add(pl);
        let coneMat = null;
        if (isInterior) {
            coneMat = makeVolumetricConeMaterial(l.color, 0.055);
            const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.65, 20, 1, true), coneMat);
            cone.position.set(l.x, l.y - 1.32, l.z);
            cone.userData.noAO = true;
            scene.add(cone);
        }
        mapLights.push({ light: pl, coneMat, base: pwr, warm: l.warm, seed: Math.random() * 10 });
    });

    // Motivated Hero Accent Lights (Wood Stove Fire, Tesla Generator Glow, Workbench Lamp)
    const stoveLight = new THREE.PointLight(0xff5212, 13.5, 9.5, 2.0);
    stoveLight.position.set(-8.5, 0.72, -6.5);
    scene.add(stoveLight);

    const genLight = new THREE.PointLight(0x22d3ee, 8.5, 7.5, 2.0);
    genLight.position.set(1.9, 1.55, -5.6);
    scene.add(genLight);

    const deskLight = new THREE.PointLight(0xffb454, 7.5, 6.5, 2.0);
    deskLight.position.set(7.7, 1.5, 4.9);
    scene.add(deskLight);

    // Procedural Flashlight Gobo Cookie Texture (512x512 optical LED hot spot + spill ring)
    function createFlashlightCookie() {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(256, 256, 8, 256, 256, 250);
        grad.addColorStop(0.0, 'rgba(255,255,248,1.0)');
        grad.addColorStop(0.28, 'rgba(255,245,220,0.90)');
        grad.addColorStop(0.54, 'rgba(240,225,195,0.40)');
        grad.addColorStop(0.70, 'rgba(255,238,205,0.48)');
        grad.addColorStop(0.88, 'rgba(220,225,240,0.14)');
        grad.addColorStop(1.0, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 512, 512);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    // Balanced Tactical Weapon Flashlight (prevents close-up skin blowout while lighting halls)
    const flashlight = new THREE.SpotLight(0xfff1d6, 11.0, 38, Math.PI / 5.0, 0.50, 1.45);
    flashlight.map = createFlashlightCookie();
    flashlight.position.set(0.14, -0.08, -0.12);
    flashlight.castShadow = true;
    flashlight.shadow.mapSize.set(1024, 1024);
    flashlight.shadow.camera.near = 0.25;
    flashlight.shadow.camera.far = 38;
    flashlight.shadow.bias = -0.0005;
    flashlight.shadow.normalBias = 0.02;
    const flashlightTarget = new THREE.Object3D();
    flashlightTarget.position.set(0, -0.05, -10);
    camera.add(flashlight);
    camera.add(flashlightTarget);
    flashlight.target = flashlightTarget;

    const flashlightBeam = new THREE.Mesh(
        new THREE.ConeGeometry(2.0, 9.5, 20, 1, true),
        makeVolumetricConeMaterial(0xfff0d0, 0.036)
    );
    flashlightBeam.rotation.x = Math.PI / 2;
    flashlightBeam.position.set(0.14, -0.09, -4.85);
    flashlightBeam.userData.noAO = true;
    camera.add(flashlightBeam);

    // Subtle Rim Fill for Gloved FPS Weapon Viewmodel
    const viewmodelRimLight = new THREE.PointLight(0x88b4ee, 0.36, 1.3, 1.8);
    viewmodelRimLight.position.set(-0.22, 0.18, -0.15);
    camera.add(viewmodelRimLight);

    // Weapon Viewmodel Rig (excluded from GTAO so gun hands never show AO halo!)
    const weaponRig = new THREE.Group();
    weaponRig.userData.noAO = true;
    camera.add(weaponRig);
    const muzzleFlashLight = new THREE.PointLight(0xffb84d, 0, 9, 2.0);
    weaponRig.add(muzzleFlashLight);
    const muzzleFlashGroup = new THREE.Group();
    muzzleFlashGroup.userData.noAO = true;
    const mfMat = new THREE.MeshBasicMaterial({ color: 0xffeba8, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false });
    const mfCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), mfMat);
    const mfCross1 = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.045), mfMat);
    const mfCross2 = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.18), mfMat);
    muzzleFlashGroup.add(mfCore, mfCross1, mfCross2);
    muzzleFlashGroup.visible = false;
    weaponRig.add(muzzleFlashGroup);

    // Dynamic World Groups
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);
    const barricadeGroup = new THREE.Group();
    scene.add(barricadeGroup);
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    const decalGroup = new THREE.Group();
    decalGroup.userData.noAO = true;
    scene.add(decalGroup);

    // 3D Slanted Rain Streaks (LineSegments outside house roof)
    const RAIN_COUNT = 900;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    const rainSpeeds = new Float32Array(RAIN_COUNT);
    function resetRainStreak(i, randomY = false) {
        let rx = (Math.random() - 0.5) * 48;
        let rz = (Math.random() - 0.5) * 36;
        if (Math.abs(rx) < 10.6 && Math.abs(rz) < 8.1) {
            rx += rx >= 0 ? 11.0 : -11.0;
        }
        const ry = randomY ? Math.random() * 19 : 16 + Math.random() * 4;
        const idx = i * 6;
        rainPositions[idx]     = rx;
        rainPositions[idx + 1] = ry;
        rainPositions[idx + 2] = rz;
        rainPositions[idx + 3] = rx - 0.08;
        rainPositions[idx + 4] = ry + 0.55;
        rainPositions[idx + 5] = rz - 0.05;
        rainSpeeds[i] = 20 + Math.random() * 7;
    }
    for (let i = 0; i < RAIN_COUNT; i++) resetRainStreak(i, true);
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
        color: 0xa6cbff,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const rainSystem = new THREE.LineSegments(rainGeo, rainMat);
    scene.add(rainSystem);

    // Soft radial sprite texture for dust motes
    function createSoftDotTexture() {
        const c = document.createElement('canvas');
        c.width = 32; c.height = 32;
        const g = c.getContext('2d');
        const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        gr.addColorStop(0, 'rgba(255,240,210,1)');
        gr.addColorStop(0.5, 'rgba(255,230,190,0.45)');
        gr.addColorStop(1, 'rgba(255,220,170,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 32, 32);
        return new THREE.CanvasTexture(c);
    }

    // Floating Interior Dust Motes
    const DUST_COUNT = 160;
    const dustPos = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
        dustPos[i * 3]     = (Math.random() - 0.5) * 18.5;
        dustPos[i * 3 + 1] = 0.4 + Math.random() * 2.7;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 14.0;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustSystem = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({ map: createSoftDotTexture(), color: 0xffe9c2, size: 0.06, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    scene.add(dustSystem);

    // ---------------------------------------------------------
    // 3D Asset Loader & Fallback Templates
    // ---------------------------------------------------------
    const MODEL_PATHS = {
        safehouse: './assets/models/safehouse.glb',
        gun_pistol: './assets/models/gun_pistol.glb',
        gun_shotgun: './assets/models/gun_shotgun.glb',
        gun_rifle: './assets/models/gun_rifle.glb',
        gun_sniper: './assets/models/gun_sniper.glb',
        gun_tesla: './assets/models/gun_tesla.glb',
        zombie_walker: './assets/models/zombie_walker.glb',
        zombie_runner: './assets/models/zombie_runner.glb',
        zombie_brute: './assets/models/zombie_brute.glb',
        zombie_exploder: './assets/models/zombie_exploder.glb',
        zombie_boss: './assets/models/zombie_boss.glb',
        turret: './assets/models/turret.glb',
        crate: './assets/models/crate.glb'
    };

    const models = {};
    const modelEntries = Object.entries(MODEL_PATHS);
    let assetsLoaded = false;

    function createFallbackModel(key) {
        const g = new THREE.Group();
        if (key.startsWith('gun_')) {
            const m = new THREE.Mesh(
                new THREE.BoxGeometry(0.06, 0.09, 0.45),
                new THREE.MeshStandardMaterial({ color: 0x333b44, metalness: 0.7, roughness: 0.35 })
            );
            g.add(m);
        } else if (key.startsWith('zombie_')) {
            const torso = new THREE.Mesh(
                new THREE.BoxGeometry(0.5, 0.75, 0.28),
                new THREE.MeshStandardMaterial({ color: 0x557a55 })
            );
            torso.name = 'Torso';
            torso.position.y = 1.05;
            const head = new THREE.Mesh(
                new THREE.SphereGeometry(0.2, 10, 10),
                new THREE.MeshStandardMaterial({ color: 0x6f966a })
            );
            head.name = 'Head';
            head.position.y = 1.62;
            g.add(torso, head);
        } else {
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(0.8, 0.8, 0.8),
                new THREE.MeshStandardMaterial({ color: 0x8b6b42 })
            );
            box.position.y = 0.4;
            g.add(box);
        }
        return g;
    }

    function cloneModel(template, cloneMaterials = true) {
        const clone = template.clone(true);
        clone.traverse((node) => {
            if (node.isMesh) {
                if (cloneMaterials) {
                    if (Array.isArray(node.material)) {
                        node.material = node.material.map((m) => m.clone());
                    } else if (node.material) {
                        node.material = node.material.clone();
                    }
                }
                node.castShadow = true;
                node.receiveShadow = true;
            }
        });
        return clone;
    }

    async function loadAllModels() {
        const loader = new GLTFLoader();
        let done = 0;
        const total = modelEntries.length;

        const updateStatus = () => {
            dom.loadingStatus.textContent = `Yükleniyor (${done}/${total})`;
        };
        updateStatus();

        await Promise.all(
            modelEntries.map(
                ([key, url]) =>
                    new Promise((resolve) => {
                        loader.load(
                            url,
                            (gltf) => {
                                models[key] = gltf.scene;
                                done++;
                                updateStatus();
                                resolve();
                            },
                            undefined,
                            (err) => {
                                console.warn(`Fallback used for ${key}:`, err);
                                models[key] = createFallbackModel(key);
                                done++;
                                updateStatus();
                                resolve();
                            }
                        );
                    })
            )
        );

        // Mount static safehouse into worldGroup once
        const houseScene = models.safehouse;
        houseScene.traverse((node) => {
            if (node.isMesh) {
                if (node.name && node.name.startsWith('BloodDecal')) {
                    node.visible = false;
                    return;
                }
                node.castShadow = true;
                node.receiveShadow = true;
            }
        });
        worldGroup.add(houseScene);

        assetsLoaded = true;
        dom.loadingStatus.textContent = `Hazır`;
        dom.btnStart.disabled = false;
        dom.btnStart.textContent = 'BAŞLA';
    }

    // ---------------------------------------------------------
    // 2D XZ Flow Field Pathfinding (48 x 36, 1m grid)
    // ---------------------------------------------------------
    const GRID_W = 48;
    const GRID_D = 36;
    const GRID_OX = 24;
    const GRID_OZ = 18;
    const cellCost = new Uint8Array(GRID_W * GRID_D);
    const flowDist = new Uint16Array(GRID_W * GRID_D);
    const bfsQueue = new Int32Array(GRID_W * GRID_D);

    function worldToGrid(x, z) {
        const gx = Math.max(0, Math.min(GRID_W - 1, Math.floor(x + GRID_OX)));
        const gz = Math.max(0, Math.min(GRID_D - 1, Math.floor(z + GRID_OZ)));
        return [gx, gz];
    }

    function rebuildGridCosts() {
        cellCost.fill(1);
        const markRect = (r, cost) => {
            const x0 = Math.max(0, Math.floor(r.x1 + GRID_OX));
            const x1 = Math.min(GRID_W - 1, Math.floor(r.x2 + GRID_OX));
            const z0 = Math.max(0, Math.floor(r.z1 + GRID_OZ));
            const z1 = Math.min(GRID_D - 1, Math.floor(r.z2 + GRID_OZ));
            for (let gz = z0; gz <= z1; gz++) {
                for (let gx = x0; gx <= x1; gx++) {
                    cellCost[gz * GRID_W + gx] = cost;
                }
            }
        };

        for (const w of MAP_DATA.walls) markRect(w, 0);
        for (const f of MAP_DATA.furniture) markRect(f, 0);

        // Keep entry portals passable (higher cost when intact so zombies prefer broken entries first)
        for (const e of state.entries) {
            const cost = e.planks > 0 ? 5 : 1;
            markRect(e, cost);
        }
    }

    function computeFlowField(targetX, targetZ) {
        flowDist.fill(65535);
        const [tx, tz] = worldToGrid(targetX, targetZ);
        const startIdx = tz * GRID_W + tx;
        flowDist[startIdx] = 0;

        let head = 0;
        let tail = 0;
        bfsQueue[tail++] = startIdx;

        const dirs = [-1, 1, -GRID_W, GRID_W];
        while (head < tail) {
            const idx = bfsQueue[head++];
            const d = flowDist[idx];
            const gx = idx % GRID_W;
            const gz = (idx / GRID_W) | 0;

            for (let i = 0; i < 4; i++) {
                const nIdx = idx + dirs[i];
                if (i === 0 && gx === 0) continue;
                if (i === 1 && gx === GRID_W - 1) continue;
                if (i === 2 && gz === 0) continue;
                if (i === 3 && gz === GRID_D - 1) continue;

                const step = cellCost[nIdx];
                if (step === 0) continue;
                const nd = d + step;
                if (nd < flowDist[nIdx]) {
                    flowDist[nIdx] = nd;
                    bfsQueue[tail++] = nIdx;
                }
            }
        }
    }

    function getFlowDirection(x, z) {
        const [gx, gz] = worldToGrid(x, z);
        let bestX = gx;
        let bestZ = gz;
        let bestD = flowDist[gz * GRID_W + gx];

        for (let dz = -1; dz <= 1; dz++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dz === 0) continue;
                const nx = gx + dx;
                const nz = gz + dz;
                if (nx < 0 || nx >= GRID_W || nz < 0 || nz >= GRID_D) continue;
                if (cellCost[nz * GRID_W + nx] === 0) continue;
                // Avoid corner clipping
                if (dx !== 0 && dz !== 0) {
                    if (cellCost[gz * GRID_W + nx] === 0 || cellCost[nz * GRID_W + gx] === 0) continue;
                }
                const nd = flowDist[nz * GRID_W + nx];
                if (nd < bestD) {
                    bestD = nd;
                    bestX = nx;
                    bestZ = nz;
                }
            }
        }

        if (bestX === gx && bestZ === gz) {
            return { x: state.player.x - x, z: state.player.z - z };
        }
        const targetCenterX = bestX - GRID_OX + 0.5;
        const targetCenterZ = bestZ - GRID_OZ + 0.5;
        return { x: targetCenterX - x, z: targetCenterZ - z };
    }

    // ---------------------------------------------------------
    // Collision Helpers (Circle vs AABB)
    // ---------------------------------------------------------
    function resolveCircleRect(pos, radius, rect) {
        const cx = Math.max(rect.x1, Math.min(pos.x, rect.x2));
        const cz = Math.max(rect.z1, Math.min(pos.z, rect.z2));
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq >= radius * radius) return false;

        if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
        } else {
            // Inside rect center fallback
            const left = Math.abs(pos.x - rect.x1);
            const right = Math.abs(rect.x2 - pos.x);
            const top = Math.abs(pos.z - rect.z1);
            const bottom = Math.abs(rect.z2 - pos.z);
            const m = Math.min(left, right, top, bottom);
            if (m === left) pos.x = rect.x1 - radius;
            else if (m === right) pos.x = rect.x2 + radius;
            else if (m === top) pos.z = rect.z1 - radius;
            else pos.z = rect.z2 + radius;
        }
        return true;
    }

    function resolveEntityCollisions(pos, radius, isPlayer) {
        for (const w of MAP_DATA.walls) {
            resolveCircleRect(pos, radius, w);
        }
        for (const f of MAP_DATA.furniture) {
            resolveCircleRect(pos, radius, f);
        }
        for (const e of state.entries) {
            if (isPlayer) {
                // Windows stay solid for player; doors are walkable for player
                if (e.type === 'window') resolveCircleRect(pos, radius, e);
            } else {
                // Barricaded entries block zombies until planks hit 0
                if (e.planks > 0) resolveCircleRect(pos, radius, e);
            }
        }
        const bx = MAP_DATA.halfW - radius;
        const bz = MAP_DATA.halfD - radius;
        pos.x = Math.max(-bx, Math.min(bx, pos.x));
        pos.z = Math.max(-bz, Math.min(bz, pos.z));
    }

    function isInsideHouse(x, z) {
        const h = MAP_DATA.house;
        return x >= h.x1 && x <= h.x2 && z >= h.z1 && z <= h.z2;
    }

    // ---------------------------------------------------------
    // Game State
    // ---------------------------------------------------------
    let selectedClassId = 'commando';

    const state = {
        phase: 'start', // 'start', 'playing', 'shop', 'paused', 'gameover'
        elapsed: 0,
        wave: 1,
        score: 0,
        kills: 0,
        bestScore: Number(localStorage.getItem(HIGH_SCORE_KEY) || 0),
        scrap: 110,
        combo: 0,
        comboTimer: 0,
        waveActive: false,
        intermission: 0,
        spawnQueue: [],
        spawnTimer: 0,
        flowTimer: 0,
        thunderTimer: 16,
        flashlightOn: true,
        damageFlash: 0,
        screenShake: 0,
        hitmarkerTimer: 0,
        waveBannerTimer: 0,
        adrenalineTimer: 0,
        generatorCd: 0,
        lastMouseShoot: false,

        player: {
            x: 0,
            z: 2.2,
            yaw: 0,
            pitch: 0,
            vx: 0,
            vz: 0,
            radius: 0.42,
            hp: 100,
            maxHp: 100,
            dashEnergy: 100,
            dashCd: 0,
            meleeCd: 0,
            abilityCd: 0,
            grenades: 2,
            molotovs: 1,
            turrets: 0,
            activeWeapon: 'pistol',
            ownedWeapons: new Set(['pistol']),
            ammo: {},
            fireCd: 0,
            reloading: false,
            reloadTimer: 0,
            ads: false,
            bobPhase: 0,
            stepTimer: 0,
            recoilZ: 0,
            recoilPitch: 0,
            meleeSwing: 0,
            upgrades: { damage: 0, reload: 0, maxHp: 0, speed: 0, barricade: 0 },
            classData: CLASSES_DATA.commando
        },

        entries: [],
        zombies: [],
        turrets: [],
        projectiles: [],
        firePools: [],
        crates: [],
        particles: [],
        casings: [],
        bloodDecals: [],
        splashes: [],
        lightningArcs: [],
        tracers: [],
        placingViewmodel: null
    };

    // Cycles-Baked 1024px Oak Textures for Barricades & Blood Decals
    const texLoader = new THREE.TextureLoader();
    const woodAlbedo = texLoader.load('./assets/textures/oak_floor_albedo.png');
    woodAlbedo.colorSpace = THREE.SRGBColorSpace;
    const woodNormal = texLoader.load('./assets/textures/oak_floor_normal.png');
    const woodRough = texLoader.load('./assets/textures/oak_floor_roughness.png');
    for (const t of [woodAlbedo, woodNormal, woodRough]) {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(1.5, 0.25);
    }

    function createBloodDecalTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 128, 128);
        for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
            const dist = i < 5 ? Math.random() * 14 : 16 + Math.random() * 34;
            const r = i < 5 ? 16 + Math.random() * 14 : 4 + Math.random() * 11;
            const x = 64 + Math.cos(ang) * dist;
            const y = 64 + Math.sin(ang) * dist;
            const gr = g.createRadialGradient(x, y, 1, x, y, r);
            gr.addColorStop(0, 'rgba(95, 6, 8, 0.85)');
            gr.addColorStop(0.65, 'rgba(65, 4, 6, 0.55)');
            gr.addColorStop(1, 'rgba(40, 0, 0, 0)');
            g.fillStyle = gr;
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }
    const bloodDecalMat = new THREE.MeshStandardMaterial({
        map: createBloodDecalTexture(),
        transparent: true,
        roughness: 0.16,
        metalness: 0.05,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
    });
    const bloodDecalGeo = new THREE.PlaneGeometry(1.15, 1.15);

    function spawnBloodDecal(x, z, scale = 1.0) {
        if (state.bloodDecals.length >= 45) {
            const old = state.bloodDecals.shift();
            decalGroup.remove(old);
        }
        const m = new THREE.Mesh(bloodDecalGeo, bloodDecalMat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = Math.random() * Math.PI * 2;
        const sc = scale * (0.75 + Math.random() * 0.65);
        m.scale.set(sc, sc, 1);
        m.position.set(x, 0.032, z);
        m.receiveShadow = true;
        decalGroup.add(m);
        state.bloodDecals.push(m);
    }

    // Raycaster & Helpers
    const raycaster = new THREE.Raycaster();
    const centerNDC = new THREE.Vector2(0, 0);
    const tempVec = new THREE.Vector3();
    const tempVec2 = new THREE.Vector3();

    // ---------------------------------------------------------
    // Barricade 3D Builders
    // ---------------------------------------------------------
    function buildBarricades() {
        while (barricadeGroup.children.length > 0) {
            barricadeGroup.remove(barricadeGroup.children[0]);
        }
        state.entries = [];

        const plankMat = new THREE.MeshStandardMaterial({
            map: woodAlbedo,
            normalMap: woodNormal,
            roughnessMap: woodRough,
            roughness: 0.85,
            metalness: 0.04
        });
        const nailMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, metalness: 0.88, roughness: 0.3 });
        const nailGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.095, 6);

        const maxPlanks = 4 + state.player.upgrades.barricade;
        for (const e of MAP_DATA.entries) {
            const grp = new THREE.Group();
            grp.position.set(e.x, 0, e.z);
            if (e.orient === 'v') grp.rotation.y = Math.PI / 2;

            const planks = [];
            for (let i = 0; i < 9; i++) {
                const plankWrap = new THREE.Group();
                const pGeo = new THREE.BoxGeometry(2.04, 0.145, 0.075);
                const mesh = new THREE.Mesh(pGeo, plankMat);
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                plankWrap.add(mesh);
                for (const nx of [-0.90, 0.90]) {
                    const nail = new THREE.Mesh(nailGeo, nailMat);
                    nail.rotation.x = Math.PI / 2;
                    nail.position.set(nx, 0, 0);
                    plankWrap.add(nail);
                }
                plankWrap.position.set(
                    (i % 2 === 0 ? -0.02 : 0.02),
                    0.46 + (i % 5) * 0.28 + Math.floor(i / 5) * 0.12,
                    i >= 5 ? 0.07 : -0.05
                );
                plankWrap.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.045 + (i % 3) * 0.022);
                grp.add(plankWrap);
                planks.push(plankWrap);
            }
            barricadeGroup.add(grp);

            const entryObj = {
                ...e,
                planks: maxPlanks,
                maxPlanks,
                hp: 100,
                maxHp: 100,
                group: grp,
                plankMeshes: planks
            };
            syncEntryMeshes(entryObj);
            state.entries.push(entryObj);
        }
    }

    function syncEntryMeshes(entry) {
        for (let i = 0; i < entry.plankMeshes.length; i++) {
            entry.plankMeshes[i].visible = i < entry.planks;
        }
    }

    // ---------------------------------------------------------
    // Weapon Viewmodel Setup
    // ---------------------------------------------------------
    let currentViewWeaponId = null;

    function equipWeaponViewmodel(weaponId) {
        if (currentViewWeaponId === weaponId && state.placingViewmodel) return;
        if (state.placingViewmodel) {
            weaponRig.remove(state.placingViewmodel);
            state.placingViewmodel = null;
        }
        const tpl = models[`gun_${weaponId}`];
        if (!tpl) return;

        const vm = cloneModel(tpl, false);
        vm.traverse((node) => {
            node.userData.noAO = true;
            if (node.isMesh) {
                node.castShadow = false;
                node.receiveShadow = false;
            }
        });
        const w = WEAPONS_DATA[weaponId];
        vm.position.set(w.viewOffset[0], w.viewOffset[1], w.viewOffset[2]);
        muzzleFlashGroup.position.set(
            w.viewOffset[0] + w.muzzleOffset[0],
            w.viewOffset[1] + w.muzzleOffset[1],
            w.viewOffset[2] + w.muzzleOffset[2]
        );
        muzzleFlashLight.position.copy(muzzleFlashGroup.position);

        weaponRig.add(vm);
        state.placingViewmodel = vm;
        currentViewWeaponId = weaponId;
    }

    // ---------------------------------------------------------
    // Game Start / Reset
    // ---------------------------------------------------------
    function initAmmoForAllWeapons() {
        state.player.ammo = {};
        for (const id of WEAPON_ORDER) {
            const w = WEAPONS_DATA[id];
            state.player.ammo[id] = {
                mag: w.magSize,
                reserve: w.reserveMax
            };
        }
    }

    function clearDynamicObjects() {
        while (dynamicGroup.children.length > 0) {
            dynamicGroup.remove(dynamicGroup.children[0]);
        }
        while (decalGroup.children.length > 0) {
            decalGroup.remove(decalGroup.children[0]);
        }
        state.zombies = [];
        state.turrets = [];
        state.projectiles = [];
        state.firePools = [];
        state.crates = [];
        state.particles = [];
        state.casings = [];
        state.bloodDecals = [];
        state.splashes = [];
        state.lightningArcs = [];
        state.tracers = [];
    }

    function startNewGame() {
        if (!assetsLoaded) return;
        SFX.init();
        clearDynamicObjects();

        const cls = CLASSES_DATA[selectedClassId] || CLASSES_DATA.commando;
        state.wave = 1;
        state.score = 0;
        state.kills = 0;
        state.scrap = 110;
        state.combo = 0;
        state.comboTimer = 0;
        state.waveActive = false;
        state.intermission = 0;
        state.spawnQueue = [];
        state.adrenalineTimer = 0;
        state.generatorCd = 0;
        state.damageFlash = 0;
        state.screenShake = 0;

        const p = state.player;
        p.x = 2.0;
        p.z = 2.2;
        p.yaw = 0.22;
        p.pitch = -0.04;
        p.hp = cls.hp;
        p.maxHp = cls.hp;
        p.dashEnergy = 100;
        p.dashCd = 0;
        p.meleeCd = 0;
        p.abilityCd = 0;
        p.grenades = cls.startGrenades;
        p.molotovs = cls.startMolotovs;
        p.turrets = cls.startTurrets;
        p.activeWeapon = 'pistol';
        p.ownedWeapons = new Set(['pistol']);
        p.fireCd = 0;
        p.reloading = false;
        p.reloadTimer = 0;
        p.ads = false;
        p.recoilZ = 0;
        p.recoilPitch = 0;
        p.meleeSwing = 0;
        p.upgrades = { damage: 0, reload: 0, maxHp: 0, speed: 0, barricade: 0 };
        p.classData = cls;

        initAmmoForAllWeapons();
        buildBarricades();
        rebuildGridCosts();
        computeFlowField(p.x, p.z);
        equipWeaponViewmodel('pistol');

        dom.abilityIcon.textContent = cls.abilityIcon;
        dom.abilityName.textContent = cls.abilityName;

        dom.startScreen.classList.add('hidden');
        dom.gameoverScreen.classList.add('hidden');
        dom.pauseScreen.classList.add('hidden');
        dom.shopScreen.classList.add('hidden');
        dom.hud.classList.remove('hidden');

        state.phase = 'playing';
        renderHotbar();
        updateHud();
        beginWave(1);
        requestPointerLockSafe();
    }

    function requestPointerLockSafe() {
        try {
            if (document.pointerLockElement !== renderer.domElement && state.phase === 'playing') {
                const res = renderer.domElement.requestPointerLock();
                if (res && typeof res.catch === 'function') {
                    res.catch(() => {});
                }
            }
        } catch (err) {
            // Pointer lock may fail in headless automation; fallback drag look still works
        }
    }

    function releasePointerLockSafe() {
        try {
            if (document.pointerLockElement) document.exitPointerLock();
        } catch (_) {}
    }

    // ---------------------------------------------------------
    // Waves & Spawning
    // ---------------------------------------------------------
    function beginWave(waveNum) {
        state.wave = waveNum;
        state.waveActive = true;
        state.intermission = 0;
        const isBloodMoon = waveNum % 5 === 0;
        dom.bloodMoonTag.classList.toggle('hidden', !isBloodMoon);

        // Build spawn queue
        const q = [];
        const total = Math.floor(7 + waveNum * 3.4);
        for (let i = 0; i < total; i++) {
            const r = Math.random();
            if (waveNum >= 4 && r < 0.14) q.push('exploder');
            else if (waveNum >= 3 && r < 0.30) q.push('brute');
            else if (waveNum >= 2 && r < 0.56) q.push('runner');
            else q.push('walker');
        }
        if (isBloodMoon) {
            q.push('boss');
        }
        state.spawnQueue = q;
        state.spawnTimer = 0.6;

        // Drop Supply Crate on even waves
        if (waveNum % 2 === 0) {
            spawnSupplyCrate();
        }

        // Banner & audio
        SFX.waveStart();
        if (isBloodMoon) SFX.bossRoar();
        showWaveBanner(
            isBloodMoon ? `KANLI AY — DALGA ${waveNum}` : `DALGA ${waveNum}`,
            isBloodMoon ? 'KASAP YAKLAŞIYOR' : `${q.length} düşman`
        );
    }

    function showWaveBanner(title, sub) {
        dom.waveBannerTitle.textContent = title;
        dom.waveBannerSub.textContent = sub;
        dom.waveBanner.classList.remove('hidden');
        state.waveBannerTimer = 3.2;
    }

    function addKillFeed(text, isGold = false) {
        const div = document.createElement('div');
        div.className = 'kill-item';
        if (isGold) div.style.borderLeftColor = '#fbbf24';
        div.textContent = text;
        dom.killFeed.prepend(div);
        while (dom.killFeed.children.length > 5) {
            dom.killFeed.removeChild(dom.killFeed.lastChild);
        }
        setTimeout(() => {
            if (div.parentNode) div.parentNode.removeChild(div);
        }, 4200);
    }

    function spawnZombie(typeKey) {
        const cfg = ZOMBIE_TYPES[typeKey];
        const tpl = models[`zombie_${typeKey}`] || models.zombie_walker;
        const root = cloneModel(tpl, true);

        // Pick perimeter spawn position outside walls
        let sx = 0;
        let sz = 0;
        const side = Math.floor(Math.random() * 4);
        if (side === 0) {
            sx = (Math.random() - 0.5) * 38;
            sz = -15.6;
        } else if (side === 1) {
            sx = (Math.random() - 0.5) * 38;
            sz = 15.6;
        } else if (side === 2) {
            sx = -21.5;
            sz = (Math.random() - 0.5) * 28;
        } else {
            sx = 21.5;
            sz = (Math.random() - 0.5) * 28;
        }

        root.position.set(sx, 0, sz);
        dynamicGroup.add(root);

        const hpScale = 1 + (state.wave - 1) * 0.16;
        const maxHp = Math.round(cfg.hp * hpScale);

        const parts = {
            torso: root.getObjectByName('Torso'),
            head: root.getObjectByName('Head'),
            armL: root.getObjectByName('ArmL'),
            armR: root.getObjectByName('ArmR'),
            legL: root.getObjectByName('LegL'),
            legR: root.getObjectByName('LegR')
        };

        const zObj = {
            id: Math.random().toString(36).slice(2),
            type: typeKey,
            cfg,
            root,
            parts,
            x: sx,
            z: sz,
            hp: maxHp,
            maxHp,
            speed: cfg.speed * (1 + Math.min(0.35, state.wave * 0.02)),
            attackTimer: 0,
            stunTimer: 0,
            burnTimer: 0,
            flashTimer: 0,
            animPhase: Math.random() * 6.28,
            attackAnim: 0
        };

        // Tag meshes for raycast headshot / zombie resolution & preserve emissive defaults (eyes/pustules)
        root.traverse((n) => {
            if (n.isMesh) {
                n.userData.zombieRef = zObj;
                n.userData.isHead = n.name === 'Head' || (n.parent && n.parent.name === 'Head');
                if (n.material && !Array.isArray(n.material)) {
                    n.userData.origEmissiveHex = n.material.emissive ? n.material.emissive.getHex() : 0;
                    n.userData.origEmissiveInt = n.material.emissiveIntensity || 0;
                }
            }
        });

        state.zombies.push(zObj);
    }

    function spawnSupplyCrate() {
        const spots = [
            { x: -13.5, z: 9.8 },
            { x: 13.5, z: -9.8 },
            { x: 0, z: -12.2 },
            { x: 0, z: 12.2 }
        ];
        const spot = spots[Math.floor(Math.random() * spots.length)];
        const mesh = cloneModel(models.crate, false);
        mesh.position.set(spot.x, 16, spot.z);

        const beaconGeo = new THREE.CylinderGeometry(0.08, 0.35, 10, 12, 1, true);
        const beaconMat = new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.25,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.y = 5;
        mesh.add(beacon);

        dynamicGroup.add(mesh);
        state.crates.push({ x: spot.x, y: 16, z: spot.z, mesh, life: 45 });
        SFX.crateDrop();
        addKillFeed('Bahçeye ikmal düştü', true);
    }

    // ---------------------------------------------------------
    // Combat: Raycast Shooting, Headshots, Tesla, Explosions
    // ---------------------------------------------------------
    function spawnParticles(pos, color, count = 8, speed = 4.5, life = 0.45) {
        const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
        const mat = new THREE.MeshBasicMaterial({ color });
        for (let i = 0; i < count; i++) {
            const m = new THREE.Mesh(geo, mat);
            m.position.copy(pos);
            dynamicGroup.add(m);
            state.particles.push({
                mesh: m,
                vx: (Math.random() - 0.5) * speed,
                vy: Math.random() * speed * 0.8 + 1.2,
                vz: (Math.random() - 0.5) * speed,
                life,
                maxLife: life
            });
        }
    }

    function spawnTracer(from, to, color = 0xffe49e) {
        const pts = [from.clone(), to.clone()];
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 });
        const line = new THREE.Line(geo, mat);
        dynamicGroup.add(line);
        state.tracers.push({ line, life: 0.09, maxLife: 0.09 });
    }

    function getShotDamage(baseDmg) {
        const p = state.player;
        const upgMult = 1 + p.upgrades.damage * 0.16;
        const adrMult = state.adrenalineTimer > 0 ? 1.4 : 1.0;
        return baseDmg * p.classData.dmgMult * upgMult * adrMult;
    }

    function flashZombie(z) {
        z.flashTimer = 0.09;
        z.root.traverse((n) => {
            if (n.isMesh && n.material && !Array.isArray(n.material) && n.material.emissive) {
                if ((n.userData.origEmissiveInt || 0) <= 0.5) {
                    n.material.emissive.setHex(0x881111);
                    n.material.emissiveIntensity = 1.4;
                }
            }
        });
    }

    function damageZombie(z, amount, headshot = false, knockbackDir = null, knockbackForce = 0, sourceLabel = '') {
        if (!z || z.hp <= 0) return;
        const dmg = Math.round(amount * (headshot ? 2.2 : 1.0));
        z.hp -= dmg;
        flashZombie(z);

        if (knockbackDir && knockbackForce > 0) {
            const resist = z.type === 'boss' ? 0.18 : z.type === 'brute' ? 0.35 : 1.0;
            z.x += knockbackDir.x * knockbackForce * resist * 0.08;
            z.z += knockbackDir.z * knockbackForce * resist * 0.08;
            resolveEntityCollisions(z, z.cfg.radius, false);
        }

        if (z.hp <= 0) {
            killZombie(z, headshot, sourceLabel);
        }
    }

    function killZombie(z, headshot = false, sourceLabel = '') {
        const idx = state.zombies.indexOf(z);
        if (idx !== -1) state.zombies.splice(idx, 1);
        dynamicGroup.remove(z.root);

        spawnParticles(new THREE.Vector3(z.x, 1.1, z.z), z.type === 'exploder' ? 0x6ee7b7 : 0x991b1b, 14, 5.5, 0.55);
        spawnBloodDecal(z.x, z.z, z.type === 'boss' ? 1.85 : z.type === 'brute' ? 1.4 : 1.0);
        SFX.zombieDie(z.type === 'brute' || z.type === 'boss');

        // Exploder death blast
        if (z.cfg.explodes) {
            triggerExplosion(new THREE.Vector3(z.x, 0.6, z.z), 4.0, 68, true);
        }

        state.kills++;
        state.combo++;
        state.comboTimer = 4.2;
        const mult = 1 + Math.min(3.0, Math.floor(state.combo / 4) * 0.25);
        const bonusScrap = headshot ? 4 : 0;
        state.scrap += Math.round((z.cfg.scrap + bonusScrap) * mult);
        state.score += Math.round(z.cfg.score * mult * (headshot ? 1.5 : 1));

        if (state.score > state.bestScore) {
            state.bestScore = state.score;
            localStorage.setItem(HIGH_SCORE_KEY, String(state.bestScore));
        }

        if (z.cfg.isBoss) {
            addKillFeed(`KASAP öldürüldü`, true);
        } else if (headshot) {
            addKillFeed(`Kafadan Vuruş: ${z.cfg.name}${sourceLabel ? ' (' + sourceLabel + ')' : ''}`);
        }
    }

    function getMuzzleWorldPos() {
        const pos = new THREE.Vector3();
        muzzleFlashGroup.getWorldPosition(pos);
        return pos;
    }

    const brassCasingGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.032, 6);
    const brassCasingMat = new THREE.MeshStandardMaterial({ color: 0xe6b84d, metalness: 0.92, roughness: 0.25 });

    function ejectBrassCasing() {
        if (state.player.activeWeapon === 'tesla') return;
        const m = new THREE.Mesh(brassCasingGeo, brassCasingMat);
        const startPos = new THREE.Vector3(0.24, -0.14, -0.38).applyMatrix4(camera.matrixWorld);
        const right = new THREE.Vector3(1, 0.45, -0.15).applyQuaternion(camera.quaternion).normalize();
        m.position.copy(startPos);
        dynamicGroup.add(m);
        state.casings.push({
            mesh: m,
            vx: right.x * (2.6 + Math.random() * 1.2),
            vy: right.y * (2.2 + Math.random() * 0.9),
            vz: right.z * (2.6 + Math.random() * 1.2),
            life: 2.2
        });
    }

    function shootWeapon() {
        const p = state.player;
        const w = WEAPONS_DATA[p.activeWeapon];
        const ammo = p.ammo[p.activeWeapon];
        if (!w || !ammo || p.reloading || p.fireCd > 0) return;

        if (ammo.mag <= 0) {
            SFX.emptyClick();
            p.fireCd = 0.25;
            startReload();
            return;
        }

        const isAdr = state.adrenalineTimer > 0;
        if (!isAdr) ammo.mag--;
        p.fireCd = w.fireRate * (isAdr ? 0.6 : 1.0);
        p.recoilZ = 0.08 + w.shake * 0.012;
        p.recoilPitch = w.shake * 0.008;
        state.screenShake = Math.max(state.screenShake, w.shake * 0.14);

        // Muzzle flash & ejecting brass casing
        muzzleFlashGroup.visible = true;
        muzzleFlashGroup.rotation.z = Math.random() * 3.14;
        const fScale = 0.8 + Math.random() * 0.55;
        muzzleFlashGroup.scale.setScalar(fScale);
        muzzleFlashLight.color.setHex(w.isTesla ? 0x38bdf8 : 0xffb84d);
        muzzleFlashLight.intensity = 6.5;
        setTimeout(() => {
            muzzleFlashGroup.visible = false;
            muzzleFlashLight.intensity = 0;
        }, 48);
        ejectBrassCasing();

        SFX.shoot(w.id);

        // Gather raycast targets
        const targets = [];
        for (const z of state.zombies) targets.push(z.root);
        targets.push(worldGroup);
        targets.push(barricadeGroup);

        const muzzlePos = getMuzzleWorldPos();
        const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const spreadMult = p.ads ? 0.28 : 1.0;

        let anyHit = false;
        let anyHeadshot = false;

        for (let i = 0; i < w.pellets; i++) {
            const dir = camForward.clone();
            const sx = (Math.random() - 0.5) * w.spread * spreadMult;
            const sy = (Math.random() - 0.5) * w.spread * spreadMult;
            dir.x += sx;
            dir.y += sy;
            dir.z += (Math.random() - 0.5) * w.spread * spreadMult * 0.4;
            dir.normalize();

            raycaster.set(camera.position, dir);
            raycaster.far = 75;
            const hits = raycaster.intersectObjects(targets, true);

            let endPt = camera.position.clone().addScaledVector(dir, 55);
            let pierced = 0;
            const hitZombies = new Set();

            for (const h of hits) {
                const zRef = h.object.userData.zombieRef;
                if (zRef) {
                    if (hitZombies.has(zRef)) continue;
                    hitZombies.add(zRef);

                    const isHead =
                        h.object.userData.isHead ||
                        h.point.y >= zRef.cfg.headY - zRef.cfg.headR * 0.7;

                    const dmg = getShotDamage(w.damage);
                    const kbDir = { x: dir.x, z: dir.z };
                    damageZombie(zRef, dmg, isHead, kbDir, w.knockback, w.shortName);
                    spawnParticles(h.point, isHead ? 0xfbbf24 : 0xb91c1c, 6, 3.8, 0.35);

                    anyHit = true;
                    if (isHead) anyHeadshot = true;

                    // Tesla chain lightning
                    if (w.isTesla) {
                        chainTeslaFrom(zRef, dmg * 0.72, w.chainCount, w.chainRange, hitZombies);
                    }

                    pierced++;
                    if (pierced >= (w.pierce || 1)) {
                        endPt = h.point.clone();
                        break;
                    }
                } else {
                    // Hit wall/world
                    endPt = h.point.clone();
                    spawnParticles(h.point, 0xd1d5db, 3, 2.2, 0.25);
                    break;
                }
            }

            spawnTracer(muzzlePos, endPt, w.color);
        }

        if (anyHit) {
            SFX.hit(anyHeadshot);
            triggerHitmarker(anyHeadshot);
        }

        if (ammo.mag === 0 && ammo.reserve > 0) {
            setTimeout(() => {
                if (state.phase === 'playing') startReload();
            }, 180);
        }
        renderHotbar();
        updateHud();
    }

    function chainTeslaFrom(sourceZ, dmg, remaining, range, visited) {
        let cur = sourceZ;
        for (let c = 0; c < remaining; c++) {
            let best = null;
            let bestDist = range;
            for (const cand of state.zombies) {
                if (visited.has(cand) || cand.hp <= 0) continue;
                const d = Math.hypot(cand.x - cur.x, cand.z - cur.z);
                if (d < bestDist) {
                    bestDist = d;
                    best = cand;
                }
            }
            if (!best) break;
            visited.add(best);
            spawnLightningArc(
                new THREE.Vector3(cur.x, 1.2, cur.z),
                new THREE.Vector3(best.x, 1.2, best.z),
                0x38bdf8
            );
            damageZombie(best, dmg, false, null, 0, 'Tesla');
            cur = best;
        }
    }

    function spawnLightningArc(a, b, color = 0x38bdf8) {
        const pts = [];
        const segs = 7;
        for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            const p = new THREE.Vector3().lerpVectors(a, b, t);
            if (i > 0 && i < segs) {
                p.x += (Math.random() - 0.5) * 0.48;
                p.y += (Math.random() - 0.5) * 0.48;
                p.z += (Math.random() - 0.5) * 0.48;
            }
            pts.push(p);
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending }));
        const core = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending }));
        core.position.y += 0.02;
        dynamicGroup.add(line, core);
        state.lightningArcs.push({ line, core, life: 0.24, maxLife: 0.24 });
    }

    function triggerHitmarker(headshot) {
        state.hitmarkerTimer = 0.14;
        dom.hitmarker.classList.remove('hidden');
        dom.hitmarker.classList.toggle('headshot', headshot);
    }

    function startReload() {
        const p = state.player;
        const w = WEAPONS_DATA[p.activeWeapon];
        const ammo = p.ammo[p.activeWeapon];
        if (!w || !ammo || p.reloading) return;
        if (ammo.mag >= w.magSize || ammo.reserve <= 0) return;

        p.reloading = true;
        const reloadMult = Math.max(0.45, 1 - p.upgrades.reload * 0.12);
        p.reloadTimer = w.reloadTime * reloadMult;
        SFX.reload();
        updateHud();
    }

    function finishReload() {
        const p = state.player;
        const w = WEAPONS_DATA[p.activeWeapon];
        const ammo = p.ammo[p.activeWeapon];
        if (!w || !ammo) {
            p.reloading = false;
            return;
        }
        const needed = w.magSize - ammo.mag;
        const take = Math.min(needed, ammo.reserve);
        ammo.mag += take;
        ammo.reserve -= take;
        p.reloading = false;
        renderHotbar();
        updateHud();
    }

    function meleeAttack() {
        const p = state.player;
        if (p.meleeCd > 0) return;
        p.meleeCd = 0.72;
        p.meleeSwing = 0.25;
        SFX.melee();

        const fx = -Math.sin(p.yaw);
        const fz = -Math.cos(p.yaw);
        let hit = false;
        for (const z of [...state.zombies]) {
            const dx = z.x - p.x;
            const dz = z.z - p.z;
            const d = Math.hypot(dx, dz);
            if (d <= 2.55) {
                const dot = (dx * fx + dz * fz) / (d || 1);
                if (dot > 0.35 || d < 1.2) {
                    damageZombie(z, 46 * p.classData.dmgMult, false, { x: dx / (d || 1), z: dz / (d || 1) }, 16, 'Dipçik');
                    hit = true;
                }
            }
        }
        if (hit) SFX.hit(false);
    }

    // ---------------------------------------------------------
    // Throwables, Fire Pools, Turrets & Abilities
    // ---------------------------------------------------------
    function throwProjectile(kind) {
        const p = state.player;
        if (kind === 'grenade' && p.grenades <= 0) return;
        if (kind === 'molotov' && p.molotovs <= 0) return;

        if (kind === 'grenade') p.grenades--;
        else p.molotovs--;

        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 10, 10),
            new THREE.MeshStandardMaterial({
                color: kind === 'grenade' ? 0x3f6212 : 0xea580c,
                emissive: kind === 'molotov' ? 0x7c2d12 : 0x000000
            })
        );
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        mesh.position.set(p.x + dir.x * 0.5, EYE_HEIGHT - 0.15, p.z + dir.z * 0.5);
        dynamicGroup.add(mesh);

        state.projectiles.push({
            kind,
            mesh,
            vx: dir.x * 13.5,
            vy: dir.y * 13.5 + 3.4,
            vz: dir.z * 13.5,
            fuse: 1.45
        });
        updateHud();
    }

    function triggerExplosion(pos, radius, baseDmg, hurtPlayer = false) {
        SFX.explosion();
        state.screenShake = Math.max(state.screenShake, 0.75);
        spawnParticles(pos, 0xf97316, 22, 8.5, 0.65);
        spawnParticles(pos, 0xfef08a, 10, 6.0, 0.4);

        const dmg = baseDmg * state.player.classData.fireExplodeMult;
        for (const z of [...state.zombies]) {
            const dx = z.x - pos.x;
            const dz = z.z - pos.z;
            const d = Math.hypot(dx, dz);
            if (d <= radius) {
                const falloff = 1 - (d / radius) * 0.6;
                damageZombie(
                    z,
                    dmg * falloff,
                    false,
                    { x: dx / (d || 1), z: dz / (d || 1) },
                    18,
                    'Patlama'
                );
            }
        }
        if (hurtPlayer) {
            const pd = Math.hypot(state.player.x - pos.x, state.player.z - pos.z);
            if (pd <= radius * 0.85) {
                damagePlayer(Math.round(28 * (1 - pd / radius)));
            }
        }
    }

    function createFirePoolTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
        gr.addColorStop(0.0, 'rgba(255, 220, 110, 0.85)');
        gr.addColorStop(0.32, 'rgba(255, 115, 20, 0.72)');
        gr.addColorStop(0.68, 'rgba(180, 42, 8, 0.38)');
        gr.addColorStop(1.0, 'rgba(20, 8, 0, 0.0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 128, 128);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }
    const firePoolTex = createFirePoolTexture();

    function spawnFirePool(x, z, radius = 3.2, duration = 7.5) {
        const ring = new THREE.Mesh(
            new THREE.PlaneGeometry(radius * 2.1, radius * 2.1),
            new THREE.MeshBasicMaterial({ map: firePoolTex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 0.038, z);
        const coreRing = new THREE.Mesh(
            new THREE.PlaneGeometry(radius * 1.35, radius * 1.35),
            new THREE.MeshBasicMaterial({ map: firePoolTex, color: 0xffd27d, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        coreRing.rotation.x = -Math.PI / 2;
        coreRing.position.set(x, 0.046, z);
        const light = new THREE.PointLight(0xff7420, 4.2, 11, 1.4);
        light.position.set(x, 0.75, z);
        dynamicGroup.add(ring, coreRing, light);

        state.firePools.push({ x, z, radius, life: duration, ring, coreRing, light, tick: 0 });
    }

    function deployTurret() {
        const p = state.player;
        if (p.turrets <= 0) return;
        p.turrets--;

        const tx = p.x - Math.sin(p.yaw) * 1.4;
        const tz = p.z - Math.cos(p.yaw) * 1.4;
        const pos = { x: tx, z: tz };
        resolveEntityCollisions(pos, 0.5, true);

        const mesh = cloneModel(models.turret, false);
        mesh.position.set(pos.x, 0, pos.z);
        dynamicGroup.add(mesh);

        const head = mesh.getObjectByName('TurretHead') || mesh;
        const laserGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, -0.05, 0.24),
            new THREE.Vector3(0, -0.05, 13.5)
        ]);
        const laserLine = new THREE.Line(
            laserGeo,
            new THREE.LineBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending })
        );
        head.add(laserLine);

        state.turrets.push({
            x: pos.x,
            z: pos.z,
            mesh,
            head,
            laserLine,
            ammo: 95 + p.classData.turretBonusAmmo,
            maxAmmo: 95 + p.classData.turretBonusAmmo,
            fireCd: 0
        });
        SFX.buy();
        addKillFeed('Taret kuruldu', true);
        updateHud();
    }

    function useClassAbility() {
        const p = state.player;
        const cls = p.classData;
        if (p.abilityCd > 0) return;

        p.abilityCd = cls.abilityCd;
        SFX.ability();

        if (cls.id === 'commando') {
            state.adrenalineTimer = 6.5;
            addKillFeed('Adrenalin aktif', true);
        } else if (cls.id === 'engineer') {
            SFX.shockwave();
            for (const z of [...state.zombies]) {
                const d = Math.hypot(z.x - p.x, z.z - p.z);
                if (d <= 5.5) {
                    z.stunTimer = 2.6;
                    spawnLightningArc(new THREE.Vector3(p.x, 1.2, p.z), new THREE.Vector3(z.x, 1.2, z.z));
                    damageZombie(z, 95, false, { x: (z.x - p.x) / (d || 1), z: (z.z - p.z) / (d || 1) }, 10, 'Şok');
                }
            }
            for (const e of state.entries) {
                if (Math.hypot(e.x - p.x, e.z - p.z) <= 5.0 && e.planks < e.maxPlanks) {
                    e.planks = Math.min(e.maxPlanks, e.planks + 2);
                    syncEntryMeshes(e);
                }
            }
            for (const t of state.turrets) t.ammo = t.maxAmmo;
            rebuildGridCosts();
            addKillFeed('Şok ve onarım tamamlandı', true);
        } else if (cls.id === 'medic') {
            p.hp = Math.min(p.maxHp, p.hp + 55);
            spawnParticles(new THREE.Vector3(p.x, 1.0, p.z), 0x4ade80, 18, 4.5, 0.6);
            for (const z of [...state.zombies]) {
                const d = Math.hypot(z.x - p.x, z.z - p.z);
                if (d <= 4.5) {
                    damageZombie(z, 65, false, { x: (z.x - p.x) / (d || 1), z: (z.z - p.z) / (d || 1) }, 12, 'Şifa');
                }
            }
            addKillFeed('+55 Can', true);
        } else if (cls.id === 'pyro') {
            for (let a = 0; a < 4; a++) {
                const ang = p.yaw + (a * Math.PI) / 2;
                spawnFirePool(p.x + Math.sin(ang) * 2.4, p.z + Math.cos(ang) * 2.4, 2.8, 6.5);
            }
            SFX.molotovBreak();
            addKillFeed('Ateş çemberi', true);
        }
        updateHud();
    }

    // ---------------------------------------------------------
    // Context Interaction [E] (Barricades, Crates, Generator, Workbench)
    // ---------------------------------------------------------
    function getContextTarget() {
        const p = state.player;
        for (const c of state.crates) {
            if (Math.hypot(c.x - p.x, c.z - p.z) <= 2.4) {
                return { type: 'crate', obj: c, label: '[E] İkmal Sandığını Aç' };
            }
        }
        let bestEntry = null;
        let bestD = 2.6;
        for (const e of state.entries) {
            if (e.planks < e.maxPlanks) {
                const d = Math.hypot(e.x - p.x, e.z - p.z);
                if (d < bestD) {
                    bestD = d;
                    bestEntry = e;
                }
            }
        }
        if (bestEntry) {
            return {
                type: 'entry',
                obj: bestEntry,
                label: `[E] ${bestEntry.name} Barikatını Onar (${bestEntry.planks}/${bestEntry.maxPlanks})`
            };
        }

        const gen = MAP_DATA.furniture.find((f) => f.kind === 'generator');
        if (gen) {
            const gx = (gen.x1 + gen.x2) / 2;
            const gz = (gen.z1 + gen.z2) / 2;
            if (Math.hypot(gx - p.x, gz - p.z) <= 2.6) {
                if (state.generatorCd <= 0) {
                    return { type: 'generator', obj: gen, label: '[E] Jeneratör Şoku Ver (25 Hurda)' };
                }
                return { type: 'generator_cd', obj: gen, label: `Jeneratör Şarjda (${Math.ceil(state.generatorCd)}s)` };
            }
        }

        const wb = MAP_DATA.furniture.find((f) => f.kind === 'workbench');
        if (wb) {
            const wx = (wb.x1 + wb.x2) / 2;
            const wz = (wb.z1 + wb.z2) / 2;
            if (Math.hypot(wx - p.x, wz - p.z) <= 2.4) {
                return { type: 'workbench', obj: wb, label: '[E] veya [B] Cephane Tezgahını Aç' };
            }
        }
        return null;
    }

    function interactContext() {
        const ctx = getContextTarget();
        if (!ctx) return;

        if (ctx.type === 'crate') {
            openSupplyCrate(ctx.obj);
        } else if (ctx.type === 'entry') {
            const e = ctx.obj;
            e.planks = Math.min(e.maxPlanks, e.planks + Math.round(state.player.classData.repairMult));
            syncEntryMeshes(e);
            rebuildGridCosts();
            state.scrap += state.player.classData.repairScrap;
            state.score += 15;
            SFX.repair();
            updateHud();
        } else if (ctx.type === 'generator') {
            if (state.scrap < 25) {
                addKillFeed('Yetersiz hurda (25)');
                return;
            }
            state.scrap -= 25;
            state.generatorCd = 20;
            SFX.shockwave();
            const gx = (ctx.obj.x1 + ctx.obj.x2) / 2;
            const gz = (ctx.obj.z1 + ctx.obj.z2) / 2;
            for (const z of [...state.zombies]) {
                const d = Math.hypot(z.x - gx, z.z - gz);
                if (!isInsideHouse(z.x, z.z) || d < 12) {
                    z.stunTimer = 2.5;
                    spawnLightningArc(new THREE.Vector3(gx, 1.5, gz), new THREE.Vector3(z.x, 1.2, z.z), 0x38bdf8);
                    damageZombie(z, 110, false, null, 0, 'Jeneratör');
                }
            }
            addKillFeed('Jeneratör ateşlendi', true);
            updateHud();
        } else if (ctx.type === 'workbench') {
            openShop();
        }
    }

    function openSupplyCrate(crate) {
        const idx = state.crates.indexOf(crate);
        if (idx !== -1) state.crates.splice(idx, 1);
        dynamicGroup.remove(crate.mesh);
        SFX.crateOpen();

        const p = state.player;
        const curW = WEAPONS_DATA[p.activeWeapon];
        p.ammo[p.activeWeapon].reserve = Math.min(
            curW.reserveMax,
            p.ammo[p.activeWeapon].reserve + curW.magSize * 2
        );
        p.hp = Math.min(p.maxHp, p.hp + 25);
        p.grenades++;
        state.scrap += 65;
        state.score += 100;
        addKillFeed('+65 Hurda, +25 Can, cephane', true);
        updateHud();
    }

    // ---------------------------------------------------------
    // Player Damage & Game Over
    // ---------------------------------------------------------
    function damagePlayer(amount) {
        if (state.phase !== 'playing') return;
        const p = state.player;
        p.hp = Math.max(0, p.hp - amount);
        state.damageFlash = 0.65;
        state.screenShake = Math.max(state.screenShake, 0.45);
        SFX.playerHurt();
        updateHud();

        if (p.hp <= 0) {
            triggerGameOver();
        }
    }

    function triggerGameOver() {
        state.phase = 'gameover';
        releasePointerLockSafe();
        dom.shopScreen.classList.add('hidden');
        dom.pauseScreen.classList.add('hidden');
        dom.gameoverScreen.classList.remove('hidden');
        dom.goWave.textContent = String(state.wave);
        dom.goKills.textContent = String(state.kills);
        dom.goScore.textContent = String(state.score);
        dom.goBest.textContent = String(state.bestScore);
    }

    // ---------------------------------------------------------
    // Shop & UI Rendering
    // ---------------------------------------------------------
    function openShop() {
        if (state.phase !== 'playing' && state.phase !== 'paused') return;
        state.phase = 'shop';
        releasePointerLockSafe();
        dom.pauseScreen.classList.add('hidden');
        dom.shopScreen.classList.remove('hidden');
        renderShop();
    }

    function closeShop() {
        dom.shopScreen.classList.add('hidden');
        state.phase = 'playing';
        updateHud();
        requestPointerLockSafe();
    }

    function renderShop() {
        const p = state.player;
        dom.shopScrapCount.textContent = String(state.scrap);

        // Weapons
        dom.shopWeapons.innerHTML = '';
        for (const id of WEAPON_ORDER) {
            const w = WEAPONS_DATA[id];
            const owned = p.ownedWeapons.has(id);
            const card = document.createElement('div');
            card.className = 'shop-item';
            const ammoCost = w.ammoCost || 25;
            const canBuy = !owned ? state.scrap >= w.cost : state.scrap >= ammoCost && p.ammo[id].reserve < w.reserveMax;

            card.innerHTML = `
                <div class="shop-item-top">
                    <span class="shop-item-title">${w.name}</span>
                    <span class="shop-item-lvl">${owned ? 'AÇIK' : `${w.cost}H`}</span>
                </div>
                <p class="shop-item-desc">${w.desc}</p>
                <button class="shop-buy-btn${owned && !canBuy ? ' owned' : ''}" ${canBuy ? '' : 'disabled'}>${owned ? (w.reserveMax === Infinity || p.ammo[id].reserve >= w.reserveMax ? 'Cephane Dolu' : `Cephane (${ammoCost}H)`) : `Satın Al (${w.cost}H)`}</button>
            `;
            card.querySelector('button').addEventListener('click', () => {
                if (!owned) {
                    if (state.scrap < w.cost) return;
                    state.scrap -= w.cost;
                    p.ownedWeapons.add(id);
                    switchWeapon(id);
                } else {
                    if (state.scrap < ammoCost) return;
                    state.scrap -= ammoCost;
                    p.ammo[id].reserve = Math.min(w.reserveMax, p.ammo[id].reserve + (w.ammoPack || w.magSize * 2));
                }
                SFX.buy();
                renderShop();
                renderHotbar();
                updateHud();
            });
            dom.shopWeapons.appendChild(card);
        }

        // Supplies
        const supplies = [
            {
                name: 'İlk Yardım Çantası',
                desc: '+45 Can yeniler.',
                cost: 40,
                disabled: p.hp >= p.maxHp,
                action: () => { p.hp = Math.min(p.maxHp, p.hp + 45); }
            },
            {
                name: 'El Bombası (+1)',
                desc: 'Güçlü parça tesirli patlama.',
                cost: 45,
                disabled: false,
                action: () => { p.grenades++; }
            },
            {
                name: 'Molotof Kokteyli (+1)',
                desc: '7.5 sn yanan alev havuzu.',
                cost: 45,
                disabled: false,
                action: () => { p.molotovs++; }
            },
            {
                name: 'Otomatik Taret (+1)',
                desc: 'Lazer nişanlı 3D savunma tareti.',
                cost: 120,
                disabled: false,
                action: () => { p.turrets++; }
            },
            {
                name: 'Tüm Barikatları Tamir Et',
                desc: 'Evdeki 6 kapı/pencereyi tam doldurur.',
                cost: 55,
                disabled: state.entries.every((e) => e.planks >= e.maxPlanks),
                action: () => {
                    for (const e of state.entries) {
                        e.planks = e.maxPlanks;
                        syncEntryMeshes(e);
                    }
                    rebuildGridCosts();
                }
            }
        ];

        dom.shopSupplies.innerHTML = '';
        for (const s of supplies) {
            const card = document.createElement('div');
            card.className = 'shop-item';
            const ok = state.scrap >= s.cost && !s.disabled;
            card.innerHTML = `
                <div class="shop-item-top">
                    <span class="shop-item-title">${s.name}</span>
                    <span class="shop-item-lvl">${s.cost}H</span>
                </div>
                <p class="shop-item-desc">${s.desc}</p>
                <button class="shop-buy-btn" ${ok ? '' : 'disabled'}>Al (${s.cost}H)</button>
            `;
            card.querySelector('button').addEventListener('click', () => {
                if (state.scrap < s.cost || s.disabled) return;
                state.scrap -= s.cost;
                s.action();
                SFX.buy();
                renderShop();
                updateHud();
            });
            dom.shopSupplies.appendChild(card);
        }

        // Upgrades
        dom.shopUpgrades.innerHTML = '';
        for (const u of UPGRADES_CATALOG) {
            const lvl = p.upgrades[u.id] || 0;
            const maxLvl = u.maxLevel || 4;
            const maxed = lvl >= maxLvl;
            const cost = u.baseCost + lvl * (u.stepCost || 75);
            const ok = !maxed && state.scrap >= cost;
            const card = document.createElement('div');
            card.className = 'shop-item';
            card.innerHTML = `
                <div class="shop-item-top">
                    <span class="shop-item-title">${u.name}</span>
                    <span class="shop-item-lvl">${lvl}/${maxLvl}</span>
                </div>
                <p class="shop-item-desc">${u.desc}</p>
                <button class="shop-buy-btn${maxed ? ' owned' : ''}" ${ok ? '' : 'disabled'}>${maxed ? 'Tamamlandı' : `Geliştir (${cost}H)`}</button>
            `;
            card.querySelector('button').addEventListener('click', () => {
                if (!ok) return;
                state.scrap -= cost;
                p.upgrades[u.id] = lvl + 1;
                if (u.id === 'maxHp') {
                    p.maxHp += 25;
                    p.hp = Math.min(p.maxHp, p.hp + 25);
                } else if (u.id === 'barricade') {
                    for (const e of state.entries) {
                        e.maxPlanks++;
                        e.planks++;
                        syncEntryMeshes(e);
                    }
                    rebuildGridCosts();
                }
                SFX.buy();
                renderShop();
                updateHud();
            });
            dom.shopUpgrades.appendChild(card);
        }
    }

    function renderClassPicker() {
        dom.startClassPicker.innerHTML = '';
        for (const id of CLASS_ORDER) {
            const c = CLASSES_DATA[id];
            const el = document.createElement('div');
            el.className = `class-card${id === selectedClassId ? ' selected' : ''}`;
            el.innerHTML = `
                <div class="cc-head"><span>${c.icon}</span><span>${c.name}</span></div>
                <div class="cc-passive">${c.hp} Can • ${c.passiveDesc}</div>
                <div class="cc-ability">[C] ${c.abilityName}: ${c.abilityDesc}</div>
            `;
            el.addEventListener('click', () => {
                selectedClassId = id;
                renderClassPicker();
            });
            dom.startClassPicker.appendChild(el);
        }
    }

    function renderHotbar() {
        dom.weaponHotbar.innerHTML = '';
        for (const id of WEAPON_ORDER) {
            const w = WEAPONS_DATA[id];
            const owned = state.player.ownedWeapons.has(id);
            const active = state.player.activeWeapon === id;
            const ammo = state.player.ammo[id];
            const ammoTxt = !owned
                ? `${w.cost}H`
                : `${ammo ? ammo.mag : w.magSize}/${w.reserveMax === Infinity ? '∞' : (ammo ? ammo.reserve : w.reserveMax)}`;
            const slot = document.createElement('div');
            slot.className = `weapon-slot${active ? ' active' : ''}${owned ? '' : ' locked'}`;
            slot.innerHTML = `
                <div class="ws-top"><span>[${w.slot}]</span><span>${owned ? '✓' : '🔒'}</span></div>
                <div class="ws-name">${w.shortName}</div>
                <div class="ws-ammo">${ammoTxt}</div>
            `;
            slot.addEventListener('click', () => {
                if (owned) switchWeapon(id);
            });
            dom.weaponHotbar.appendChild(slot);
        }
    }

    function switchWeapon(id) {
        if (!state.player.ownedWeapons.has(id) || state.player.activeWeapon === id) return;
        state.player.activeWeapon = id;
        state.player.reloading = false;
        state.player.fireCd = 0.16;
        equipWeaponViewmodel(id);
        renderHotbar();
        updateHud();
    }

    function updateHud() {
        const p = state.player;
        const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
        dom.hpBar.style.width = `${hpPct}%`;
        dom.hpText.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
        dom.dashBar.style.width = `${Math.max(0, Math.min(100, p.dashEnergy))}%`;
        dom.scrapCount.textContent = String(state.scrap);
        dom.killCount.textContent = String(state.kills);
        dom.scoreCount.textContent = String(state.score);

        dom.waveNumber.textContent = String(state.wave);
        const remaining = state.zombies.length + state.spawnQueue.length;
        dom.zombiesLeft.textContent = `${remaining} Zombi`;
        const intactEntries = state.entries.filter((e) => e.planks > 0).length;
        dom.barricadeSummary.textContent = `Barikat ${intactEntries}/${state.entries.length}`;

        // Active buff badge
        if (state.adrenalineTimer > 0) {
            dom.activeBuffBadge.classList.remove('hidden');
            dom.activeBuffText.textContent = `ADRENALİN ${state.adrenalineTimer.toFixed(1)}s`;
        } else {
            dom.activeBuffBadge.classList.add('hidden');
        }

        // Boss HP bar
        const boss = state.zombies.find((z) => z.cfg.isBoss);
        if (boss) {
            dom.bossBarWrap.classList.remove('hidden');
            dom.bossHpText.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
            dom.bossHpFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
        } else {
            dom.bossBarWrap.classList.add('hidden');
        }

        // Combo
        if (state.combo >= 2 && state.comboTimer > 0) {
            dom.comboBox.classList.remove('hidden');
            dom.comboText.textContent = `${state.combo}x KOMBO`;
            dom.comboTimerFill.style.width = `${(state.comboTimer / 4.2) * 100}%`;
        } else {
            dom.comboBox.classList.add('hidden');
        }

        // Cooldowns & supplies
        const meleePct = p.meleeCd > 0 ? Math.min(100, (p.meleeCd / 0.72) * 100) : 0;
        dom.cdMelee.style.height = `${meleePct}%`;
        dom.slotMelee.classList.toggle('ready', p.meleeCd <= 0);

        const abilMax = p.classData.abilityCd || 24;
        const abilPct = p.abilityCd > 0 ? Math.min(100, (p.abilityCd / abilMax) * 100) : 0;
        dom.cdAbility.style.height = `${abilPct}%`;
        dom.slotAbility.classList.toggle('ready', p.abilityCd <= 0);

        dom.grenadeCount.textContent = String(p.grenades);
        dom.slotGrenade.classList.toggle('empty', p.grenades <= 0);
        dom.molotovCount.textContent = String(p.molotovs);
        dom.slotMolotov.classList.toggle('empty', p.molotovs <= 0);
        dom.turretCount.textContent = String(p.turrets);
        dom.slotTurret.classList.toggle('empty', p.turrets <= 0);

        // Active Weapon & Ammo
        const w = WEAPONS_DATA[p.activeWeapon];
        const ammo = p.ammo[p.activeWeapon] || { mag: 0, reserve: 0 };
        dom.activeWeaponName.textContent = w.name;
        dom.ammoMag.textContent = p.reloading ? '...' : String(ammo.mag);
        dom.ammoReserve.textContent = w.reserveMax === Infinity ? '∞' : String(ammo.reserve);
        dom.ammoReadout.classList.toggle('low', ammo.mag <= Math.ceil(w.magSize * 0.25));
        dom.reloadHint.classList.toggle('reloading', p.reloading);
        dom.reloadHint.textContent = p.reloading
            ? 'Şarjör değiştiriliyor...'
            : '[R] Şarjör • [Sağ Tık] Nişan';

        // Intermission
        if (!state.waveActive && state.intermission > 0) {
            dom.intermissionBar.classList.remove('hidden');
            dom.intermissionTimer.textContent = String(Math.ceil(state.intermission));
        } else {
            dom.intermissionBar.classList.add('hidden');
        }
    }

    function drawRadar() {
        const ctx = radarCtx;
        const W = dom.radarCanvas.width;
        const H = dom.radarCanvas.height;
        ctx.clearRect(0, 0, W, H);

        const sx = W / (MAP_DATA.halfW * 2);
        const sz = H / (MAP_DATA.halfD * 2);
        const toX = (x) => (x + MAP_DATA.halfW) * sx;
        const toY = (z) => (z + MAP_DATA.halfD) * sz;

        // House footprint
        ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
        const h = MAP_DATA.house;
        ctx.fillRect(toX(h.x1), toY(h.z1), (h.x2 - h.x1) * sx, (h.z2 - h.z1) * sz);

        // Walls
        ctx.fillStyle = '#94a3b8';
        for (const w of MAP_DATA.walls) {
            ctx.fillRect(toX(w.x1), toY(w.z1), Math.max(1.5, (w.x2 - w.x1) * sx), Math.max(1.5, (w.z2 - w.z1) * sz));
        }

        // Barricades
        for (const e of state.entries) {
            const ratio = e.planks / e.maxPlanks;
            ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0 ? '#f59e0b' : '#ef4444';
            ctx.fillRect(toX(e.x) - 2.5, toY(e.z) - 2.5, 5, 5);
        }

        // Crates
        ctx.fillStyle = '#fbbf24';
        for (const c of state.crates) {
            ctx.fillRect(toX(c.x) - 3, toY(c.z) - 3, 6, 6);
        }

        // Turrets
        ctx.fillStyle = '#38bdf8';
        for (const t of state.turrets) {
            ctx.fillRect(toX(t.x) - 2.5, toY(t.z) - 2.5, 5, 5);
        }

        // Zombies
        for (const z of state.zombies) {
            ctx.fillStyle = z.cfg.isBoss ? '#c084fc' : '#ef4444';
            ctx.beginPath();
            ctx.arc(toX(z.x), toY(z.z), z.cfg.isBoss ? 4.2 : 2.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Player & look cone
        const px = toX(state.player.x);
        const py = toY(state.player.z);
        const lookX = -Math.sin(state.player.yaw);
        const lookY = -Math.cos(state.player.yaw);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + lookX * 14, py + lookY * 14);
        ctx.stroke();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
    }

    // ---------------------------------------------------------
    // Input Handling
    // ---------------------------------------------------------
    const keys = {};
    let mouseDown = false;

    window.addEventListener('keydown', (e) => {
        const code = e.code;
        keys[code] = true;

        if (state.phase === 'playing') {
            if (code === 'Digit1') switchWeapon('pistol');
            else if (code === 'Digit2') switchWeapon('shotgun');
            else if (code === 'Digit3') switchWeapon('rifle');
            else if (code === 'Digit4') switchWeapon('sniper');
            else if (code === 'Digit5') switchWeapon('tesla');
            else if (code === 'KeyR') startReload();
            else if (code === 'KeyV') meleeAttack();
            else if (code === 'KeyC') useClassAbility();
            else if (code === 'KeyG') throwProjectile('grenade');
            else if (code === 'KeyF') throwProjectile('molotov');
            else if (code === 'KeyT') deployTurret();
            else if (code === 'KeyE') interactContext();
            else if (code === 'KeyQ' || code === 'KeyL') {
                state.flashlightOn = !state.flashlightOn;
                flashlight.visible = state.flashlightOn;
                flashlightBeam.visible = state.flashlightOn;
            } else if (code === 'KeyB') {
                openShop();
            } else if (code === 'KeyP' || code === 'KeyM') {
                pauseGame();
            } else if (code === 'Enter' && !state.waveActive && state.intermission > 0) {
                beginWave(state.wave + 1);
            } else if (code === 'Space') {
                tryDash();
            }
        } else if (state.phase === 'shop') {
            if (code === 'KeyB' || code === 'Escape') closeShop();
        } else if (state.phase === 'paused') {
            if (code === 'KeyP' || code === 'KeyM' || code === 'Escape') resumeGame();
        }
    });

    window.addEventListener('keyup', (e) => {
        keys[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
        if (state.phase !== 'playing') return;
        const locked = document.pointerLockElement === renderer.domElement;
        if (!locked && !mouseDown) return;
        const sens = state.player.ads ? 0.0014 : 0.0024;
        state.player.yaw -= e.movementX * sens;
        state.player.pitch = Math.max(-1.42, Math.min(1.42, state.player.pitch - e.movementY * sens));
    });

    renderer.domElement.addEventListener('mousedown', (e) => {
        if (state.phase !== 'playing') return;
        SFX.init();
        if (document.pointerLockElement !== renderer.domElement) {
            requestPointerLockSafe();
        }
        if (e.button === 0) {
            mouseDown = true;
            shootWeapon();
        } else if (e.button === 2) {
            state.player.ads = true;
        }
    });

    window.addEventListener('mouseup', (e) => {
        if (e.button === 0) mouseDown = false;
        if (e.button === 2) state.player.ads = false;
    });

    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('wheel', (e) => {
        if (state.phase !== 'playing') return;
        const owned = WEAPON_ORDER.filter((id) => state.player.ownedWeapons.has(id));
        if (owned.length <= 1) return;
        const curIdx = owned.indexOf(state.player.activeWeapon);
        const nextIdx = (curIdx + (e.deltaY > 0 ? 1 : -1) + owned.length) % owned.length;
        switchWeapon(owned[nextIdx]);
    }, { passive: true });

    document.addEventListener('pointerlockchange', () => {
        const locked = document.pointerLockElement === renderer.domElement;
        dom.pointerHint.classList.toggle('hidden', locked || state.phase !== 'playing');
    });

    function tryDash() {
        const p = state.player;
        if (p.dashEnergy < 35 || p.dashCd > 0) return;
        p.dashEnergy -= 35;
        p.dashCd = 0.75;
        let mx = 0;
        let mz = 0;
        if (keys.KeyW) mz -= 1;
        if (keys.KeyS) mz += 1;
        if (keys.KeyA) mx -= 1;
        if (keys.KeyD) mx += 1;
        if (mx === 0 && mz === 0) mz = -1;
        const len = Math.hypot(mx, mz) || 1;
        mx /= len;
        mz /= len;
        const sinY = Math.sin(p.yaw);
        const cosY = Math.cos(p.yaw);
        p.vx += (mx * cosY + mz * sinY) * 14;
        p.vz += (-mx * sinY + mz * cosY) * 14;
        SFX.dash();
    }

    function pauseGame() {
        if (state.phase !== 'playing') return;
        state.phase = 'paused';
        releasePointerLockSafe();
        dom.pauseScreen.classList.remove('hidden');
    }

    function resumeGame() {
        dom.pauseScreen.classList.add('hidden');
        state.phase = 'playing';
        requestPointerLockSafe();
    }

    // Button Bindings
    dom.btnStart.addEventListener('click', startNewGame);
    dom.btnRestart.addEventListener('click', startNewGame);
    dom.btnRestartPause.addEventListener('click', startNewGame);
    dom.btnShop.addEventListener('click', openShop);
    dom.btnOpenShopInter.addEventListener('click', openShop);
    dom.btnCloseShop.addEventListener('click', closeShop);
    dom.btnPause.addEventListener('click', pauseGame);
    dom.btnPauseShop.addEventListener('click', openShop);
    dom.btnResume.addEventListener('click', resumeGame);
    dom.btnSkipWave.addEventListener('click', () => {
        if (!state.waveActive && state.phase === 'playing') {
            beginWave(state.wave + 1);
        }
    });
    dom.btnMute.addEventListener('click', () => {
        const muted = SFX.toggleMute();
        dom.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    window.addEventListener('resize', () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const pr = Math.min(window.devicePixelRatio || 1, 2);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h);
        gtaoPass.setSize(w, h);
        bloomPass.setSize(w, h);
        smaaPass.setSize(w * pr, h * pr);
    });

    // ---------------------------------------------------------
    // Main Simulation Loop
    // ---------------------------------------------------------
    let lastTime = performance.now();

    function tick(now) {
        requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        state.elapsed += dt;
        updateAtmosphere(dt);

        if (state.phase === 'playing') {
            updatePlaying(dt);
        } else if (state.phase === 'start') {
            // Subtle idle camera orbit around safehouse exterior
            const ang = state.elapsed * 0.16;
            camera.position.set(Math.sin(ang) * 19, 6.2, Math.cos(ang) * 15);
            camera.lookAt(0, 1.8, 0);
        }

        composer.render();
    }

    const splashGeo = new THREE.RingGeometry(0.04, 0.08, 10);

    function updateAtmosphere(dt) {
        // Animate slanted 3D rain streaks & splashes
        const posArr = rainGeo.attributes.position.array;
        for (let i = 0; i < RAIN_COUNT; i++) {
            const idx = i * 6;
            const dy = rainSpeeds[i] * dt;
            posArr[idx + 1] -= dy;
            posArr[idx + 4] -= dy;
            if (posArr[idx + 1] < 0) {
                if (state.splashes.length < 36 && Math.random() < 0.08) {
                    const sm = new THREE.Mesh(
                        splashGeo,
                        new THREE.MeshBasicMaterial({ color: 0xaad0ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })
                    );
                    sm.rotation.x = -Math.PI / 2;
                    sm.position.set(posArr[idx], 0.04, posArr[idx + 2]);
                    dynamicGroup.add(sm);
                    state.splashes.push({ mesh: sm, life: 0.28, maxLife: 0.28 });
                }
                resetRainStreak(i, false);
            }
        }
        rainGeo.attributes.position.needsUpdate = true;

        // Interior dust motes slow drift
        const dArr = dustGeo.attributes.position.array;
        for (let i = 0; i < DUST_COUNT; i++) {
            dArr[i * 3]     += Math.sin(state.elapsed * 0.6 + i) * 0.08 * dt;
            dArr[i * 3 + 1] += Math.cos(state.elapsed * 0.4 + i * 1.7) * 0.06 * dt;
        }
        dustGeo.attributes.position.needsUpdate = true;

        // Flickering lamps, stove firelight, generator pulse, volumetric cones & storm lightning
        for (const l of mapLights) {
            if (l.warm) {
                const flick = 0.92 + Math.sin(state.elapsed * 19 + l.seed) * 0.05 + Math.sin(state.elapsed * 43 + l.seed) * 0.03;
                l.light.intensity = l.base * flick;
                if (l.coneMat) l.coneMat.uniforms.uOpacity.value = 0.052 * flick;
            }
        }
        stoveLight.intensity = 12.0 + Math.sin(state.elapsed * 14) * 2.2 + Math.sin(state.elapsed * 31) * 1.1;
        genLight.intensity = 7.5 + Math.sin(state.elapsed * 5.5) * 1.4;
        moonbeamMat.uniforms.uColor.value.setRGB(
            0.42 + skyUniforms.uBloodMoon.value * 0.45,
            0.64 - skyUniforms.uBloodMoon.value * 0.44,
            1.0 - skyUniforms.uBloodMoon.value * 0.78
        );
        state.thunderTimer -= dt;
        if (state.thunderTimer <= 0) {
            state.thunderTimer = 14 + Math.random() * 18;
            lightningLight.intensity = 4.6;
            SFX.thunder();
        }
        if (lightningLight.intensity > 0) {
            lightningLight.intensity = Math.max(0, lightningLight.intensity - dt * 11);
        }

        // Blood Moon atmosphere transition (every 5th wave)
        const targetBlood = (state.wave % 5 === 0 && state.phase === 'playing') ? 1.0 : 0.0;
        skyUniforms.uTime.value = state.elapsed;
        skyUniforms.uLightning.value = Math.min(1.0, lightningLight.intensity / 4.2);
        skyUniforms.uBloodMoon.value += (targetBlood - skyUniforms.uBloodMoon.value) * Math.min(1, dt * 1.5);
        const bm = skyUniforms.uBloodMoon.value;

        moonDiscMat.color.setRGB(0.90 + bm * 0.10, 0.94 - bm * 0.72, 1.0 - bm * 0.85);
        moonLight.color.setRGB(0.55 + bm * 0.40, 0.71 - bm * 0.50, 1.0 - bm * 0.78);
        scene.fog.color.setRGB(0.02 + bm * 0.09, 0.035 - bm * 0.02, 0.07 - bm * 0.05);

        gradePass.uniforms.uTime.value = state.elapsed;
        gradePass.uniforms.uDamage.value = state.damageFlash;
        gradePass.uniforms.uBloodMoon.value = bm;
    }

    function updatePlaying(dt) {
        const p = state.player;

        // Timers
        if (p.fireCd > 0) p.fireCd = Math.max(0, p.fireCd - dt);
        if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
        if (p.meleeCd > 0) p.meleeCd = Math.max(0, p.meleeCd - dt);
        if (p.abilityCd > 0) p.abilityCd = Math.max(0, p.abilityCd - dt);
        if (state.adrenalineTimer > 0) state.adrenalineTimer = Math.max(0, state.adrenalineTimer - dt);
        if (state.generatorCd > 0) state.generatorCd = Math.max(0, state.generatorCd - dt);
        if (state.comboTimer > 0) {
            state.comboTimer -= dt;
            if (state.comboTimer <= 0) state.combo = 0;
        }
        if (state.hitmarkerTimer > 0) {
            state.hitmarkerTimer -= dt;
            if (state.hitmarkerTimer <= 0) dom.hitmarker.classList.add('hidden');
        }
        if (state.waveBannerTimer > 0) {
            state.waveBannerTimer -= dt;
            if (state.waveBannerTimer <= 0) dom.waveBanner.classList.add('hidden');
        }
        if (state.damageFlash > 0) {
            state.damageFlash = Math.max(0, state.damageFlash - dt * 1.8);
            dom.vignette.style.opacity = String(state.damageFlash);
        }
        if (state.screenShake > 0) {
            state.screenShake = Math.max(0, state.screenShake - dt * 2.5);
        }

        // Class passive regen (Medic)
        if (p.classData.regenPerSec > 0 && p.hp < p.maxHp) {
            p.hp = Math.min(p.maxHp, p.hp + p.classData.regenPerSec * dt);
        }

        // Reload timer
        if (p.reloading) {
            p.reloadTimer -= dt;
            if (p.reloadTimer <= 0) finishReload();
        }

        // Auto fire for automatic weapons (rifle, tesla)
        const activeW = WEAPONS_DATA[p.activeWeapon];
        if (mouseDown && (p.activeWeapon === 'rifle' || p.activeWeapon === 'tesla') && p.fireCd <= 0) {
            shootWeapon();
        }

        // Movement & Sprint
        let mx = 0;
        let mz = 0;
        if (keys.KeyW || keys.ArrowUp) mz -= 1;
        if (keys.KeyS || keys.ArrowDown) mz += 1;
        if (keys.KeyA || keys.ArrowLeft) mx -= 1;
        if (keys.KeyD || keys.ArrowRight) mx += 1;

        const moving = mx !== 0 || mz !== 0;
        const sprinting = (keys.ShiftLeft || keys.ShiftRight) && moving && !p.ads && p.dashEnergy > 2;
        if (sprinting) p.dashEnergy = Math.max(0, p.dashEnergy - 24 * dt);
        else p.dashEnergy = Math.min(100, p.dashEnergy + 18 * dt);

        const speedMult = p.classData.speedMult * (1 + p.upgrades.speed * 0.08) * (state.adrenalineTimer > 0 ? 1.25 : 1) * (p.ads ? 0.65 : sprinting ? 1.38 : 1);
        const baseSpeed = 5.4 * speedMult;

        if (moving) {
            const len = Math.hypot(mx, mz);
            mx /= len;
            mz /= len;
            const sinY = Math.sin(p.yaw);
            const cosY = Math.cos(p.yaw);
            const wx = mx * cosY + mz * sinY;
            const wz = -mx * sinY + mz * cosY;
            p.x += wx * baseSpeed * dt;
            p.z += wz * baseSpeed * dt;

            p.bobPhase += dt * (sprinting ? 13 : 9.5);
            p.stepTimer -= dt;
            if (p.stepTimer <= 0) {
                p.stepTimer = sprinting ? 0.34 : 0.48;
                SFX.footstep();
            }
        }

        // Apply dash impulse decay
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.vx *= Math.pow(0.001, dt);
        p.vz *= Math.pow(0.001, dt);
        resolveEntityCollisions(p, p.radius, true);

        // Camera position, FOV & Viewmodel animation
        const targetFov = p.ads ? activeW.adsFov : 72;
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 14);
        camera.updateProjectionMatrix();

        const bobY = moving ? Math.sin(p.bobPhase) * 0.032 : Math.sin(state.elapsed * 2) * 0.004;
        const shakeX = (Math.random() - 0.5) * state.screenShake * 0.04;
        const shakeY = (Math.random() - 0.5) * state.screenShake * 0.04;
        camera.position.set(p.x + shakeX, EYE_HEIGHT + bobY + shakeY, p.z);
        camera.rotation.set(p.pitch + p.recoilPitch, p.yaw, 0);

        p.recoilZ = Math.max(0, p.recoilZ - dt * 0.65);
        p.recoilPitch = Math.max(0, p.recoilPitch - dt * 0.35);
        p.meleeSwing = Math.max(0, p.meleeSwing - dt);

        if (state.placingViewmodel) {
            const off = p.ads ? activeW.adsOffset : activeW.viewOffset;
            const targetX = off[0] + (moving ? Math.cos(p.bobPhase * 0.5) * 0.01 : 0) - p.meleeSwing * 0.6;
            const targetY = off[1] + (moving ? Math.abs(Math.sin(p.bobPhase)) * -0.012 : 0) - (p.reloading ? 0.14 : 0);
            const targetZ = off[2] - 0.065 + p.recoilZ - p.meleeSwing * 0.45;
            state.placingViewmodel.position.x += (targetX - state.placingViewmodel.position.x) * Math.min(1, dt * 16);
            state.placingViewmodel.position.y += (targetY - state.placingViewmodel.position.y) * Math.min(1, dt * 16);
            state.placingViewmodel.position.z += (targetZ - state.placingViewmodel.position.z) * Math.min(1, dt * 16);
            state.placingViewmodel.rotation.x = p.reloading ? -0.45 : p.recoilPitch * 3.5;
            state.placingViewmodel.rotation.y = p.meleeSwing * 2.2;
        }

        // Flow field periodic refresh
        state.flowTimer -= dt;
        if (state.flowTimer <= 0) {
            state.flowTimer = 0.25;
            computeFlowField(p.x, p.z);
        }

        // Wave Spawning & Progression
        if (state.waveActive) {
            if (state.spawnQueue.length > 0) {
                state.spawnTimer -= dt;
                if (state.spawnTimer <= 0) {
                    const nextType = state.spawnQueue.shift();
                    spawnZombie(nextType);
                    state.spawnTimer = Math.max(0.45, 1.55 - state.wave * 0.07);
                }
            } else if (state.zombies.length === 0) {
                state.waveActive = false;
                state.intermission = 14;
                SFX.waveClear();
                state.scrap += 45 + state.wave * 10;
                showWaveBanner(`DALGA ${state.wave} BİTTİ`, '[B] Tezgah • [Enter] Devam');
            }
        } else if (state.intermission > 0) {
            state.intermission -= dt;
            if (state.intermission <= 0) {
                beginWave(state.wave + 1);
            }
        }

        updateZombies(dt);
        updateTurrets(dt);
        updateProjectiles(dt);
        updateFirePools(dt);
        updateCrates(dt);
        updateFX(dt);

        // Context prompt
        const ctx = getContextTarget();
        if (ctx) {
            dom.contextPrompt.classList.remove('hidden');
            dom.contextPromptText.textContent = ctx.label;
        } else {
            dom.contextPrompt.classList.add('hidden');
        }

        updateHud();
        drawRadar();
    }

    function updateZombies(dt) {
        const p = state.player;
        for (const z of [...state.zombies]) {
            if (z.flashTimer > 0) {
                z.flashTimer -= dt;
                if (z.flashTimer <= 0) {
                    z.root.traverse((n) => {
                        if (n.isMesh && n.material && !Array.isArray(n.material) && n.material.emissive) {
                            n.material.emissive.setHex(n.userData.origEmissiveHex || 0);
                            n.material.emissiveIntensity = n.userData.origEmissiveInt || 0;
                        }
                    });
                }
            }
            if (z.stunTimer > 0) {
                z.stunTimer -= dt;
                continue;
            }

            if (z.attackTimer > 0) z.attackTimer -= dt;
            if (z.attackAnim > 0) z.attackAnim = Math.max(0, z.attackAnim - dt * 3);

            // Check nearby intact barricade to break
            let blockedEntry = null;
            for (const e of state.entries) {
                if (e.planks > 0 && Math.hypot(e.x - z.x, e.z - z.z) < 1.35 + z.cfg.radius) {
                    blockedEntry = e;
                    break;
                }
            }

            const distToPlayer = Math.hypot(p.x - z.x, p.z - z.z);
            let lookTargetX = p.x;
            let lookTargetZ = p.z;

            if (blockedEntry) {
                lookTargetX = blockedEntry.x;
                lookTargetZ = blockedEntry.z;
                if (z.attackTimer <= 0) {
                    z.attackTimer = z.cfg.attackCd;
                    z.attackAnim = 1;
                    blockedEntry.hp -= z.cfg.barricadeDmg;
                    spawnParticles(new THREE.Vector3(blockedEntry.x, 1.3, blockedEntry.z), 0x8b5a2b, 5, 3.5, 0.35);
                    SFX.woodCrack();
                    if (blockedEntry.hp <= 0) {
                        blockedEntry.planks = Math.max(0, blockedEntry.planks - 1);
                        blockedEntry.hp = blockedEntry.planks > 0 ? blockedEntry.maxHp : 0;
                        syncEntryMeshes(blockedEntry);
                        rebuildGridCosts();
                    }
                }
            } else if (distToPlayer <= 1.25 + z.cfg.radius) {
                if (z.attackTimer <= 0) {
                    z.attackTimer = z.cfg.attackCd;
                    z.attackAnim = 1;
                    damagePlayer(z.cfg.damage);
                }
            } else {
                const dir = distToPlayer < 3.6 ? { x: p.x - z.x, z: p.z - z.z } : getFlowDirection(z.x, z.z);
                const len = Math.hypot(dir.x, dir.z) || 1;
                const nx = dir.x / len;
                const nz = dir.z / len;
                lookTargetX = z.x + nx;
                lookTargetZ = z.z + nz;
                z.x += nx * z.speed * dt;
                z.z += nz * z.speed * dt;
                z.animPhase += dt * z.speed * 3.8;
            }

            resolveEntityCollisions(z, z.cfg.radius, false);

            // Zombie-zombie soft separation
            for (const other of state.zombies) {
                if (other === z) continue;
                const dx = z.x - other.x;
                const dz = z.z - other.z;
                const minD = z.cfg.radius + other.cfg.radius;
                const dSq = dx * dx + dz * dz;
                if (dSq > 0.0001 && dSq < minD * minD) {
                    const d = Math.sqrt(dSq);
                    const push = (minD - d) * 0.35;
                    z.x += (dx / d) * push;
                    z.z += (dz / d) * push;
                }
            }

            z.root.position.set(z.x, 0, z.z);
            z.root.lookAt(lookTargetX, 0, lookTargetZ);

            // Articulated limb animation
            const swing = Math.sin(z.animPhase);
            if (z.parts.legL) z.parts.legL.rotation.x = swing * 0.55;
            if (z.parts.legR) z.parts.legR.rotation.x = -swing * 0.55;
            if (z.parts.armL) z.parts.armL.rotation.x = -0.75 + Math.cos(z.animPhase) * 0.25 - z.attackAnim * 0.8;
            if (z.parts.armR) z.parts.armR.rotation.x = -0.75 - Math.cos(z.animPhase) * 0.25 - z.attackAnim * 0.9;
            if (z.parts.torso) z.parts.torso.rotation.z = Math.sin(z.animPhase * 0.5) * 0.05;
        }
    }

    function updateTurrets(dt) {
        for (let i = state.turrets.length - 1; i >= 0; i--) {
            const t = state.turrets[i];
            if (t.ammo <= 0) {
                dynamicGroup.remove(t.mesh);
                state.turrets.splice(i, 1);
                addKillFeed('Taret cephanesi bitti');
                continue;
            }
            if (t.fireCd > 0) t.fireCd -= dt;

            let target = null;
            let bestD = 16;
            for (const z of state.zombies) {
                const d = Math.hypot(z.x - t.x, z.z - t.z);
                if (d < bestD) {
                    bestD = d;
                    target = z;
                }
            }

            if (target) {
                const ang = Math.atan2(target.x - t.x, target.z - t.z);
                t.head.rotation.y = ang;
                if (t.fireCd <= 0) {
                    t.fireCd = 0.2;
                    t.ammo--;
                    SFX.shoot('rifle');
                    spawnTracer(
                        new THREE.Vector3(t.x, 0.85, t.z),
                        new THREE.Vector3(target.x, 1.15, target.z),
                        0x38bdf8
                    );
                    damageZombie(target, 20, false, { x: (target.x - t.x) / (bestD || 1), z: (target.z - t.z) / (bestD || 1) }, 3, 'Taret');
                }
            } else {
                t.head.rotation.y += dt * 0.8;
            }
        }
    }

    function updateProjectiles(dt) {
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
            const pr = state.projectiles[i];
            pr.vy -= 18 * dt;
            pr.mesh.position.x += pr.vx * dt;
            pr.mesh.position.y += pr.vy * dt;
            pr.mesh.position.z += pr.vz * dt;
            pr.fuse -= dt;

            let hitFloor = pr.mesh.position.y <= 0.12;
            if (hitFloor) {
                pr.mesh.position.y = 0.12;
                if (pr.kind === 'molotov') {
                    dynamicGroup.remove(pr.mesh);
                    state.projectiles.splice(i, 1);
                    SFX.molotovBreak();
                    spawnFirePool(pr.mesh.position.x, pr.mesh.position.z, 3.4, 7.5);
                    continue;
                } else {
                    pr.vy = Math.abs(pr.vy) * 0.35;
                    pr.vx *= 0.6;
                    pr.vz *= 0.6;
                }
            }

            if (pr.kind === 'grenade' && pr.fuse <= 0) {
                const pos = pr.mesh.position.clone();
                dynamicGroup.remove(pr.mesh);
                state.projectiles.splice(i, 1);
                triggerExplosion(pos, 5.2, 165, true);
            }
        }
    }

    function updateFirePools(dt) {
        for (let i = state.firePools.length - 1; i >= 0; i--) {
            const fp = state.firePools[i];
            fp.life -= dt;
            fp.tick -= dt;
            fp.light.intensity = 2.0 + Math.sin(state.elapsed * 22 + i) * 0.7;

            if (Math.random() < dt * 16) {
                const a = Math.random() * 6.28;
                const r = Math.random() * fp.radius * 0.85;
                spawnParticles(
                    new THREE.Vector3(fp.x + Math.cos(a) * r, 0.2, fp.z + Math.sin(a) * r),
                    0xf97316,
                    1,
                    2.2,
                    0.4
                );
            }

            if (fp.tick <= 0) {
                fp.tick = 0.35;
                for (const z of [...state.zombies]) {
                    if (Math.hypot(z.x - fp.x, z.z - fp.z) <= fp.radius) {
                        damageZombie(z, 18 * state.player.classData.fireExplodeMult, false, null, 0, 'Ateş');
                    }
                }
            }

            if (fp.life <= 0) {
                dynamicGroup.remove(fp.ring);
                dynamicGroup.remove(fp.coreRing);
                dynamicGroup.remove(fp.light);
                state.firePools.splice(i, 1);
            }
        }
    }

    function updateCrates(dt) {
        for (let i = state.crates.length - 1; i >= 0; i--) {
            const c = state.crates[i];
            if (c.y > 0) {
                c.y = Math.max(0, c.y - dt * 12);
                c.mesh.position.y = c.y;
            } else {
                c.mesh.rotation.y += dt * 0.7;
                c.life -= dt;
                if (Math.hypot(c.x - state.player.x, c.z - state.player.z) < 1.15) {
                    openSupplyCrate(c);
                    continue;
                }
                if (c.life <= 0) {
                    dynamicGroup.remove(c.mesh);
                    state.crates.splice(i, 1);
                }
            }
        }
    }

    function updateFX(dt) {
        for (let i = state.particles.length - 1; i >= 0; i--) {
            const pt = state.particles[i];
            pt.vy -= 14 * dt;
            pt.mesh.position.x += pt.vx * dt;
            pt.mesh.position.y += pt.vy * dt;
            pt.mesh.position.z += pt.vz * dt;
            if (pt.mesh.position.y < 0.04) pt.mesh.position.y = 0.04;
            pt.life -= dt;
            pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
            if (pt.life <= 0) {
                dynamicGroup.remove(pt.mesh);
                state.particles.splice(i, 1);
            }
        }
        for (let i = state.tracers.length - 1; i >= 0; i--) {
            const tr = state.tracers[i];
            tr.life -= dt;
            tr.line.material.opacity = Math.max(0, tr.life / tr.maxLife);
            if (tr.life <= 0) {
                dynamicGroup.remove(tr.line);
                state.tracers.splice(i, 1);
            }
        }
        for (let i = state.lightningArcs.length - 1; i >= 0; i--) {
            const arc = state.lightningArcs[i];
            arc.life -= dt;
            const op = Math.max(0, arc.life / arc.maxLife);
            arc.line.material.opacity = op;
            if (arc.core) arc.core.material.opacity = op;
            if (arc.life <= 0) {
                dynamicGroup.remove(arc.line);
                if (arc.core) dynamicGroup.remove(arc.core);
                state.lightningArcs.splice(i, 1);
            }
        }
        for (let i = state.casings.length - 1; i >= 0; i--) {
            const cs = state.casings[i];
            cs.vy -= 14 * dt;
            cs.mesh.position.x += cs.vx * dt;
            cs.mesh.position.y += cs.vy * dt;
            cs.mesh.position.z += cs.vz * dt;
            cs.mesh.rotation.x += dt * 16;
            cs.mesh.rotation.z += dt * 12;
            if (cs.mesh.position.y < 0.03) {
                cs.mesh.position.y = 0.03;
                cs.vy = Math.abs(cs.vy) * 0.35;
                cs.vx *= 0.65;
                cs.vz *= 0.65;
            }
            cs.life -= dt;
            if (cs.life <= 0) {
                dynamicGroup.remove(cs.mesh);
                state.casings.splice(i, 1);
            }
        }
        for (let i = state.splashes.length - 1; i >= 0; i--) {
            const sp = state.splashes[i];
            sp.life -= dt;
            const k = 1 - sp.life / sp.maxLife;
            sp.mesh.scale.setScalar(1 + k * 2.4);
            sp.mesh.material.opacity = Math.max(0, 0.38 * (1 - k));
            if (sp.life <= 0) {
                dynamicGroup.remove(sp.mesh);
                state.splashes.splice(i, 1);
            }
        }
    }

    // ---------------------------------------------------------
    // Bootstrap
    // ---------------------------------------------------------
    dom.startHighscore.textContent = `Rekor: ${state.bestScore}`;
    renderClassPicker();
    dom.btnStart.disabled = true;
    loadAllModels();
    requestAnimationFrame(tick);
})();
