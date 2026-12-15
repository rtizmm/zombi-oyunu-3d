// Weapons, Classes, Upgrades, Zombies & Exact 3D Map Collision Data (1-to-1 with Blender safehouse.glb)
window.WEAPONS_DATA = {
  pistol: {
    id: 'pistol', slot: 1, name: '9mm Tabanca', shortName: 'Tabanca',
    desc: 'Hızlı şarjör, sınırsız yedek mermi.',
    cost: 0, damage: 30, fireRate: 0.21, magSize: 12, reserveMax: Infinity,
    reloadTime: 1.0, pellets: 1, spread: 0.014, knockback: 4.5, shake: 0.015,
    adsFov: 60, muzzleOffset: [0.0, 0.04, -0.22], viewOffset: [0.22, -0.22, -0.36], adsOffset: [0.0, -0.15, -0.32],
    color: 0xfef08a,
  },
  shotgun: {
    id: 'shotgun', slot: 2, name: 'Pompalı Tüfek', shortName: 'Pompalı',
    desc: '7 saçma. Yakın mesafede yüksek durdurma gücü.',
    cost: 120, damage: 22, fireRate: 0.7, magSize: 6, reserveMax: 42, ammoPack: 18, ammoCost: 35,
    reloadTime: 1.5, pellets: 7, spread: 0.085, knockback: 9.5, shake: 0.048,
    adsFov: 62, muzzleOffset: [0.0, 0.04, -0.64], viewOffset: [0.24, -0.24, -0.38], adsOffset: [0.0, -0.17, -0.34],
    color: 0xfb923c,
  },
  rifle: {
    id: 'rifle', slot: 3, name: 'Taarruz Tüfeği', shortName: 'Tüfek',
    desc: 'Tam otomatik. Orta mesafede dengeli.',
    cost: 240, damage: 26, fireRate: 0.095, magSize: 30, reserveMax: 180, ammoPack: 60, ammoCost: 45,
    reloadTime: 1.4, pellets: 1, spread: 0.025, knockback: 3.8, shake: 0.018,
    adsFov: 54, muzzleOffset: [0.0, 0.04, -0.60], viewOffset: [0.23, -0.23, -0.38], adsOffset: [0.0, -0.16, -0.33],
    color: 0xfacc15,
  },
  sniper: {
    id: 'sniper', slot: 4, name: 'Keskin Nişancı', shortName: 'Keskin',
    desc: '3 hedefi deler. Yüksek kafa hasarı.',
    cost: 360, damage: 125, fireRate: 0.78, magSize: 5, reserveMax: 35, ammoPack: 15, ammoCost: 50,
    reloadTime: 1.65, pellets: 1, spread: 0.002, knockback: 11.0, pierce: 3, shake: 0.055,
    adsFov: 34, muzzleOffset: [0.0, 0.04, -0.86], viewOffset: [0.24, -0.24, -0.40], adsOffset: [0.0, -0.18, -0.32],
    color: 0x38bdf8,
  },
  tesla: {
    id: 'tesla', slot: 5, name: 'Tesla Ark Tüfeği', shortName: 'Tesla',
    desc: '4 hedefe kadar ark sıçratır.',
    cost: 490, damage: 64, fireRate: 0.4, magSize: 10, reserveMax: 60, ammoPack: 25, ammoCost: 65,
    reloadTime: 1.55, pellets: 1, spread: 0.008, knockback: 5.5, isTesla: true, chainCount: 4, chainRange: 5.2, shake: 0.032,
    adsFov: 52, muzzleOffset: [0.0, 0.04, -0.58], viewOffset: [0.24, -0.24, -0.38], adsOffset: [0.0, -0.17, -0.34],
    color: 0x7dd3fc,
  },
};

window.WEAPON_ORDER = ['pistol', 'shotgun', 'rifle', 'sniper', 'tesla'];

window.CLASSES_DATA = {
  commando: {
    id: 'commando', name: 'Asker', icon: '🪖', hp: 100, dmgMult: 1.15, speedMult: 1.0,
    fireExplodeMult: 1.0, repairMult: 1.0, repairScrap: 10, regenPerSec: 0, turretBonusAmmo: 0,
    startGrenades: 3, startMolotovs: 1, startTurrets: 0,
    abilityName: 'Adrenalin', abilityIcon: '⚡', abilityCd: 26,
    abilityDesc: '6 sn yüksek ateş hızı ve hızlı şarjör',
    passiveDesc: '+%15 hasar, 3 el bombası',
  },
  engineer: {
    id: 'engineer', name: 'Mühendis', icon: '🔧', hp: 105, dmgMult: 1.0, speedMult: 1.0,
    fireExplodeMult: 1.0, repairMult: 2.0, repairScrap: 15, regenPerSec: 0, turretBonusAmmo: 25,
    startGrenades: 1, startMolotovs: 1, startTurrets: 1,
    abilityName: 'Acil Takviye', abilityIcon: '🛠️', abilityCd: 28,
    abilityDesc: 'Barikat onarımı ve taret ikmali',
    passiveDesc: '2x hızlı onarım, 1 taret',
  },
  medic: {
    id: 'medic', name: 'Sıhhiyeci', icon: '💉', hp: 125, dmgMult: 0.96, speedMult: 1.04,
    fireExplodeMult: 1.0, repairMult: 1.0, repairScrap: 10, regenPerSec: 1.8, turretBonusAmmo: 0,
    startGrenades: 2, startMolotovs: 1, startTurrets: 0,
    abilityName: 'Şifa Dalgası', abilityIcon: '💚', abilityCd: 22,
    abilityDesc: 'Anında +55 can yeniler',
    passiveDesc: '125 can, pasif iyileşme',
  },
  pyro: {
    id: 'pyro', name: 'Kundakçı', icon: '🔥', hp: 100, dmgMult: 1.0, speedMult: 1.12,
    fireExplodeMult: 1.35, repairMult: 1.0, repairScrap: 10, regenPerSec: 0, turretBonusAmmo: 0,
    startGrenades: 2, startMolotovs: 3, startTurrets: 0,
    abilityName: 'Ateş Çemberi', abilityIcon: '🔥', abilityCd: 22,
    abilityDesc: 'Çevreye alev çemberi yayar',
    passiveDesc: '+%12 hız, +%35 ateş hasarı, 3 molotof',
  },
};
window.CLASS_ORDER = ['commando', 'engineer', 'medic', 'pyro'];

window.UPGRADES_CATALOG = [
  { id: 'damage', name: 'Mühimmat', desc: 'Silah hasarı +%18', baseCost: 95, stepCost: 85, maxLevel: 5 },
  { id: 'reload', name: 'Şarjör Mekanizması', desc: 'Şarjör hızı +%16', baseCost: 80, stepCost: 70, maxLevel: 4 },
  { id: 'maxHp', name: 'Kevlar Yelek', desc: '+25 maks. can', baseCost: 90, stepCost: 80, maxLevel: 4 },
  { id: 'speed', name: 'Hafif Teçhizat', desc: 'Hareket ve kaçış hızı', baseCost: 85, stepCost: 75, maxLevel: 4 },
  { id: 'barricade', name: 'Takviye Kalas', desc: '+1 barikat kalası', baseCost: 100, stepCost: 95, maxLevel: 3 },
];

window.ZOMBIE_TYPES = {
  walker:   { name: 'Zombi',       hp: 64,   speed: 2.35, radius: 0.42, height: 1.85, headY: 1.70, headR: 0.25, damage: 13, barricadeDmg: 15, attackCd: 0.9,  scrap: 14, score: 100 },
  runner:   { name: 'Koşucu',      hp: 42,   speed: 4.15, radius: 0.38, height: 1.74, headY: 1.60, headR: 0.24, damage: 10, barricadeDmg: 12, attackCd: 0.65, scrap: 18, score: 140 },
  brute:    { name: 'Zırhlı Dev',  hp: 265,  speed: 1.72, radius: 0.60, height: 2.30, headY: 2.10, headR: 0.33, damage: 26, barricadeDmg: 34, attackCd: 1.15, scrap: 45, score: 360 },
  exploder: { name: 'Patlayıcı',   hp: 60,   speed: 2.75, radius: 0.46, height: 1.88, headY: 1.72, headR: 0.26, damage: 18, barricadeDmg: 24, attackCd: 0.85, scrap: 26, score: 210, explodes: true },
  boss:     { name: 'KASAP',       hp: 1200, speed: 2.05, radius: 0.78, height: 2.75, headY: 2.50, headR: 0.40, damage: 34, barricadeDmg: 65, attackCd: 1.05, scrap: 180, score: 1500, isBoss: true },
};

// Exact 3D World Coordinates matching Blender safehouse.glb
window.MAP_DATA = {
  halfW: 23.0,
  halfD: 17.0,
  house: { x1: -10.0, x2: 10.0, z1: -7.5, z2: 7.5 },
  walls: [
    // North
    { x1: -10.2, x2: -6.1, z1: -7.7, z2: -7.3 },
    { x1: -3.9,  x2: 3.9,  z1: -7.7, z2: -7.3 },
    { x1: 6.1,   x2: 10.2, z1: -7.7, z2: -7.3 },
    // South
    { x1: -10.2, x2: -6.1, z1: 7.3, z2: 7.7 },
    { x1: -3.9,  x2: 2.9,  z1: 7.3, z2: 7.7 },
    { x1: 5.1,   x2: 10.2, z1: 7.3, z2: 7.7 },
    // West
    { x1: -10.2, x2: -9.8, z1: -7.5, z2: -1.1 },
    { x1: -10.2, x2: -9.8, z1: 1.1,  z2: 7.5 },
    // East
    { x1: 9.8, x2: 10.2, z1: -7.5, z2: -1.1 },
    { x1: 9.8, x2: 10.2, z1: 1.1,  z2: 7.5 },
    // Interior
    { x1: -0.18, x2: 0.18,  z1: -7.32, z2: -5.0 },
    { x1: -0.18, x2: 0.18,  z1: -1.6,  z2: 1.6 },
    { x1: -0.18, x2: 0.18,  z1: 5.0,   z2: 7.32 },
    { x1: -9.82, x2: -6.2,  z1: 1.65,  z2: 1.95 },
    { x1: -2.6,  x2: -0.15, z1: 1.65,  z2: 1.95 },
  ],
  furniture: [
    { x1: -7.5, x2: -4.3, z1: -4.2, z2: -2.8, h: 0.92, name: 'Koltuk' },
    { x1: -7.0, x2: -5.0, z1: -1.6, z2: -0.6, h: 0.50, name: 'Sehpa' },
    { x1: 3.52, x2: 7.28, z1: -4.28, z2: -2.72, h: 1.00, name: 'Mutfak Adası' },
    { x1: 8.4,  x2: 9.5,  z1: -7.1, z2: -6.1, h: 2.15, name: 'Buzdolabı' },
    { x1: -8.6, x2: -5.8, z1: 3.8,  z2: 5.8,  h: 0.62, name: 'Yatak' },
    { x1: 6.5,  x2: 9.0,  z1: 4.5,  z2: 5.7,  h: 0.98, name: 'Tezgah', kind: 'workbench' },
    { x1: 1.1,  x2: 2.7,  z1: -6.4, z2: -5.2, h: 1.55, name: 'Jeneratör', kind: 'generator' },
  ],
  entries: [
    { id: 'north_left',  name: 'Salon Kuzey Penceresi', type: 'window', orient: 'h', x: -5.0, z: -7.5, x1: -6.1, x2: -3.9, z1: -7.7, z2: -7.3 },
    { id: 'north_right', name: 'Mutfak Penceresi',      type: 'window', orient: 'h', x: 5.0,  z: -7.5, x1: 3.9,  x2: 6.1,  z1: -7.7, z2: -7.3 },
    { id: 'east_door',   name: 'Arka Kapı',             type: 'door',   orient: 'v', x: 10.0, z: 0.0,  x1: 9.8,  x2: 10.2, z1: -1.1, z2: 1.1 },
    { id: 'south_right', name: 'Ön Kapı',               type: 'door',   orient: 'h', x: 4.0,  z: 7.5,  x1: 2.9,  x2: 5.1,  z1: 7.3,  z2: 7.7 },
    { id: 'south_left',  name: 'Yatak Odası Penceresi', type: 'window', orient: 'h', x: -5.0, z: 7.5,  x1: -6.1, x2: -3.9, z1: 7.3,  z2: 7.7 },
    { id: 'west_window', name: 'Salon Batı Penceresi',  type: 'window', orient: 'v', x: -10.0,z: 0.0,  x1: -10.2,x2: -9.8, z1: -1.1, z2: 1.1 },
  ],
  lights: [
    { x: -5.0, y: 2.7, z: -2.5, color: 0xffc682, dist: 14, intensity: 14, warm: true },
    { x: 5.0,  y: 2.7, z: -2.5, color: 0xd8ecff, dist: 14, intensity: 14, warm: false },
    { x: -5.0, y: 2.7, z: 4.5,  color: 0xffba70, dist: 13, intensity: 12, warm: true },
    { x: 5.0,  y: 2.7, z: 4.5,  color: 0xffcf94, dist: 14, intensity: 14, warm: true },
    // Exterior porch lanterns
    { x: 4.0,  y: 2.6, z: 8.1,  color: 0xffaa55, dist: 10, intensity: 9, warm: true },
    { x: 10.6, y: 2.6, z: 0.0,  color: 0xffaa55, dist: 10, intensity: 9, warm: true },
  ],
};
