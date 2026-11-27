// Turkey Maze Escape — level data, palette and tuning.
// One clear job: everything a level is made of, nothing else.
// Map legend: # wall/fence  . floor  T turkey start  E forest exit
//   C corn (score)  H hay bale (hide spot)  O oven (hot hazard)
//   K knife trap (swinging carving knife)
// Every map is checked at boot: the exit and every corn kernel are
// reachable from the start, and every guard waypoint is walkable.

export const TILE = 40;
export const VIEW_RADIUS = 4.6; // guard sight range, in tiles
export const VIEW_HALF_ANGLE = 0.96; // ~55 degrees either side of facing
export const ALERT_RISE = 1.6; // alert gained per second while seen
export const ALERT_FALL = 0.55; // alert lost per second while hidden
export const CHASE_SPEED = 3.4; // guard tiles per second while chasing
export const PATROL_SPEED = 1.7; // guard tiles per second on patrol
export const TURKEY_SPEED = 3.6; // turkey tiles per second
export const START_LIVES = 3;
export const START_DECOYS = 3; // corn kernels the turkey can throw

export const PALETTE = {
  floor: '#c98f4e',
  floorAlt: '#bd8342',
  wall: '#6b4a2b',
  wallTop: '#8a6238',
  hedge: '#4e7a35',
  hay: '#e8c85a',
  corn: '#ffd94a',
  exit: '#3f9e4d',
  oven: '#5a5a60',
  ovenGlow: '#ff7b2f',
  knife: '#dfe6ee',
  title: '#7a3b12',
  panel: 'rgba(40, 22, 8, 0.88)',
  text: '#fff3d6',
  accent: '#ffb02e',
};

export const LEVELS = [
  {
    name: 'Level 1 — The Farmyard',
    hint: 'Sneak past the farmer. Corn is score. Hay hides you. Reach the green forest gate.',
    map: [
      '#####################',
      '#T....#......#.....E#',
      '#.##..#..C...#..##..#',
      '#.#...#......#...#..#',
      '#.#.###.####.#.#.#..#',
      '#...#......#...#....#',
      '#.###.##...#.#.###..#',
      '#.#......#.#.#......#',
      '#.#.###..#.#.###.#.##',
      '#...#....#...#...#..#',
      '##.##.#.###.#.##.#..#',
      '#..C..#.....#..C....#',
      '#.#####.#####.###.#.#',
      '#H....#.....#....#..#',
      '#####################',
    ],
    guards: [
      { spawn: [10, 7], waypoints: [[10, 7], [10, 3], [7, 3], [7, 11], [14, 11], [14, 7]] },
    ],
  },
  {
    name: 'Level 2 — The Barn',
    hint: 'Two farmers now, and a swinging carving knife. Toss corn (Space) to pull a guard away.',
    map: [
      '#####################',
      '#T..#....#....#....E#',
      '#.#.#.##.#.##.#.#...#',
      '#.#...#..#..#...#.#.#',
      '#.###.#.####.#.#.#..#',
      '#.....#......#.#....#',
      '###.#######..#.#.#.##',
      '#...#.....#..#...#..#',
      '#.#.#.###.#.####.#..#',
      '#.#...#...#......#..#',
      '#.#####.#####.##.#..#',
      '#..C....#..C..#..#..#',
      '#.##.####.##.##.##..#',
      '#H......#....K....#.#',
      '#####################',
    ],
    guards: [
      { spawn: [5, 5], waypoints: [[5, 5], [16, 5], [15, 9], [5, 9]] },
      { spawn: [15, 11], waypoints: [[15, 11], [15, 13], [9, 13], [9, 11]] },
    ],
  },
  {
    name: 'Level 3 — The Kitchen',
    hint: 'The kitchen: hot ovens burn, knives swing, farmers watch the door. Escape or be dinner.',
    map: [
      '#####################',
      '#T.....O..#....#...E#',
      '#.#.#.....#.##.#.##.#',
      '#.#.###.#.#..#...#..#',
      '#...#...#.#.####.#..#',
      '##.#.#.###.#....#.#.#',
      '#..#.#.....#.##.#.#.#',
      '#.##.#.###.#.#..#...#',
      '#....#...#.#.##.###.#',
      '#.##.#.#.#...#....#.#',
      '#.#..#.#.#####.##.#.#',
      '#.#.C#.......#..#...#',
      '#.###.#.##.O#.#.##..#',
      '#H....#..K..#....C..#',
      '#####################',
    ],
    guards: [
      { spawn: [11, 3], waypoints: [[11, 3], [10, 7], [17, 7], [16, 3]] },
      { spawn: [4, 11], waypoints: [[4, 11], [4, 7], [8, 8], [8, 11]] },
    ],
  },
];
