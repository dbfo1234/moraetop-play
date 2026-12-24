// PROTOTYPE - NOT FOR PRODUCTION
// Question: 모래와 물이 반응하는 것만으로 10분 동안 계속 짓고 싶어지는가?
// Date: 2026-12-22
// Every tuning value lives here, each with value, min, max and step, read live through tune.<name>.
window.CONFIG = {
  seed: 7,
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  tool_sound: { value: 2.8, min: 0.5, max: 5, step: 0.1 },       // the tools against the surf, so that a dig is heard over a wave
  tide_period: { value: 240, min: 60, max: 600, step: 10 },      // seconds, low water to low water
  tide_low: { value: -0.5, min: -0.9, max: -0.2, step: 0.02 },   // sea level, world units
  tide_high: { value: 0.17, min: -0.1, max: 0.5, step: 0.01 },
  wave_height: { value: 0.085, min: 0, max: 0.25, step: 0.005 },
  wave_period: { value: 4.8, min: 2, max: 12, step: 0.2 },       // seconds
  erosion: { value: 0.06, min: 0, max: 0.3, step: 0.005 },       // sand carried by moving water
  soak: { value: 0.03, min: 0, max: 0.4, step: 0.005 },          // how fast water loosens packed walls
  dry_rate: { value: 0.012, min: 0, max: 0.1, step: 0.002 },     // moisture lost per second
  packed_hold: { value: 14, min: 3, max: 20, step: 0.5 },        // steepness packed damp sand holds
  dry_slope: { value: 0.65, min: 0.3, max: 1.2, step: 0.05 },    // steepness dry sand holds
  damp_slope: { value: 1.3, min: 0.6, max: 3, step: 0.1 },
  water_gravity: { value: 4, min: 1, max: 8, step: 0.25 },
  dig_scoop: { value: 0.25, min: 0.05, max: 0.5, step: 0.01 },   // depth of one dig
  dig_times: { value: 6, min: 1, max: 10, step: 1 },             // digs from the untouched beach to the deepest pit
  dig_repeat: { value: 0.3, min: 0.1, max: 1, step: 0.05 },      // seconds between digs while the button is held
  surge: { value: 0.24, min: 0, max: 0.4, step: 0.01 },          // a strong wave stands this much above the others
  surge_every: { value: 4, min: 1, max: 12, step: 1 },           // one wave in this many is a strong one
  hole_wide: { value: 0.34, min: 0.1, max: 0.8, step: 0.02 },    // a hole in the sand, with its bar at 1
  hole_high: { value: 0.42, min: 0.1, max: 1, step: 0.02 },
  hole_start: { value: 0.14, min: 0.05, max: 0.5, step: 0.01 },  // how deep a click bores
  hole_long: { value: 5, min: 1, max: 8, step: 0.5 },            // the longest it can be made
  wet_speed: { value: 5.2, min: 0.5, max: 15, step: 0.1 },       // how fast the watering can soaks the sand
  firm_wear: { value: 0.006, min: 0, max: 0.05, step: 0.001 },   // how fast waves wear down sand that was watered but not tamped
  rewinds: { value: 5, min: 1, max: 10, step: 1 },
  day_length: { value: 720, min: 120, max: 3600, step: 30 },     // seconds for the 24 hours of the beach
  start_hour: { value: 8, min: 0, max: 23, step: 0.5 },
  sunrise: { value: 5.5, min: 3, max: 9, step: 0.25 },
  sunset: { value: 19.5, min: 15, max: 22, step: 0.25 },
  pile_speed: { value: 1.1, min: 0.3, max: 4, step: 0.1 },
  tower_height: { value: 1.05, min: 0.4, max: 1.8, step: 0.05 }, // with the height bar at 1
  wall_height: { value: 0.62, min: 0.2, max: 1.4, step: 0.02 },
  most_scale: { value: 3, min: 1, max: 4, step: 0.1 },           // how far the thickness and height bars go, times the usual
  least_scale: { value: 0.5, min: 0.2, max: 1, step: 0.1 },
  view_near: { value: 12.9, min: 5, max: 30, step: 0.1 },        // camera distance at the start
  view_far: { value: 33, min: 12, max: 45, step: 1 },            // and drawn all the way back
  washed_items: { value: 14, min: 0, max: 40, step: 1 },          // left on the beach by each tide
};
