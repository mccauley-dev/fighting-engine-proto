const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GRAVITY = 0.7;
const GROUND_Y = 410;
const STAND_HEIGHT = 110;
const CROUCH_HEIGHT = 65;
const INPUT_BUFFER_WINDOW = 10;
const MAX_METER = 300;

let hitstopFrames = 0;
let screenFlashFrames = 0;
let projectiles = [];

const DUMMY_MODES = ["2P MANUAL", "DUMMY: IDLE", "DUMMY: BLOCK", "DUMMY: COUNTER"];
let dummyModeIndex = 0;

const ATTACKS = {
  LIGHT: {
    name: "LIGHT",
    meterCost: 0,
    meterGainHit: 22,
    meterGainBlock: 10,
    startup: 4,
    active: 5,
    recovery: 8,
    damage: 5,
    chipDamage: 1,
    hitstun: 16,
    blockstun: 10,
    hitstop: 3,
    width: 62,
    height: 24,
    offsetY: 22,
    knockback: 10,
    dashVelocity: 0,
    cancelsInto: ["HEAVY", "SPECIAL", "PROJECTILE", "EX_SPECIAL", "SUPER"],
    color: "#38bdf8"
  },
  HEAVY: {
    name: "HEAVY",
    meterCost: 0,
    meterGainHit: 35,
    meterGainBlock: 16,
    startup: 10,
    active: 6,
    recovery: 16,
    damage: 12,
    chipDamage: 3,
    hitstun: 22,
    blockstun: 15,
    hitstop: 6,
    width: 85,
    height: 45,
    offsetY: 40,
    knockback: 15,
    dashVelocity: 4,
    cancelsInto: ["SPECIAL", "PROJECTILE", "EX_SPECIAL", "SUPER"],
    color: "#facc15"
  },
  PROJECTILE: {
    name: "ENERGY WAVE",
    isProjectile: true,
    meterCost: 0,
    meterGainHit: 30,
    meterGainBlock: 12,
    startup: 10,
    active: 4,
    recovery: 18,
    damage: 10,
    chipDamage: 3,
    hitstun: 18,
    blockstun: 13,
    hitstop: 4,
    width: 34,
    height: 26,
    offsetY: 32,
    speed: 9.5,
    knockback: 18,
    dashVelocity: 0,
    cancelsInto: ["SUPER"],
    color: "#22d3ee"
  },
  SPECIAL: {
    name: "SPECIAL",
    meterCost: 0,
    meterGainHit: 45,
    meterGainBlock: 20,
    startup: 12,
    active: 8,
    recovery: 22,
    damage: 18,
    chipDamage: 4,
    hitstun: 28,
    blockstun: 18,
    hitstop: 8,
    width: 105,
    height: 55,
    offsetY: 32,
    knockback: 35,
    dashVelocity: 11,
    cancelsInto: ["SUPER"],
    color: "#a855f7"
  },
  EX_SPECIAL: {
    name: "EX MANIFEST",
    meterCost: 100,
    meterGainHit: 0,
    meterGainBlock: 0,
    startup: 7,
    active: 10,
    recovery: 16,
    damage: 25,
    chipDamage: 7,
    hitstun: 32,
    blockstun: 22,
    hitstop: 11,
    width: 125,
    height: 70,
    offsetY: 20,
    knockback: 45,
    dashVelocity: 15,
    cancelsInto: ["SUPER"],
    color: "#f59e0b"
  },
  SUPER: {
    name: "MANIFEST OVERDRIVE",
    meterCost: 300,
    meterGainHit: 0,
    meterGainBlock: 0,
    startup: 8,
    active: 14,
    recovery: 26,
    damage: 42,
    chipDamage: 12,
    hitstun: 40,
    blockstun: 26,
    hitstop: 18,
    width: 180,
    height: 105,
    offsetY: 5,
    knockback: 75,
    dashVelocity: 20,
    cancelsInto: [],
    color: "#f43f5e"
  }
};
