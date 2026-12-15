// Numbers from the submitted paper (Table 1).
window.RMBENCH = {
  cols: ['Observe', 'Rearrange', 'Put Back', 'Swap Blocks', 'Swap T', 'Battery', 'Ranking', 'Cover', 'Press'],
  abbr: ['Obs', 'Rearr', 'PutB', 'SwapB', 'SwapT', 'Batt', 'Rank', 'Cover', 'Press'],
  m1: 5, // the first five columns are M(1) tasks, the other four M(n)
  groups: [
    { en: 'Agentic Approaches', zh: 'Agentic 方法', rows: [
      ['MemER', 8.7, [7, 17, 0, 14, 7, 27, 0, 6, 0]],
      ['Mem-0', 42.0, [4, 89, 90, 67, 14, 28, 18, 68, 0]],
      ['AR-WAM', 67.8, [84, 86, 88, 82, 16, 52, 34, 78, 90]],
      ['Orchestra', 68.2, [81, 95, 81, 86, 10, 30, 65, 69, 97]],
      ['RoboHarness', 77.2, [90, 85, 100, 95, 15, 50, 80, 80, 100]],
    ]},
    { en: 'Memory-Augmented Policies', zh: '记忆增强策略', rows: [
      ['CondenseVLA', 21.6, [12, 39, 46, 35, 12, 15, 13, 22, 0]],
      ['MemoryVLA', 41.8, [2, 53, 81, 76, 9, 33, 53, 69, 0]],
      ['Mem4Act', 61.0, [22, 99, 100, 100, 63, 29, 26, 100, 10]],
      ['ReCAT', 62.4, [4, 96, 100, 100, 64, 43, 99, 50, 6]],
      ['EventVLA', 67.9, [21, 96, 95, 96, 87, 35, 81, 97, 3]],
      ['IMPRINT', 72.8, [6, 99, 100, 100, 100, 35, 84, 100, 31]],
      ['EvoMem-VLA', 80.7, [28, 100, 92, 100, 100, 44, 96, 96, 70]],
      ['SimpleMemVLA', 94.0, [65, 100, 100, 100, 93, 90, 100, 98, 100]],
    ]},
    { en: 'World Action Models', zh: '世界动作模型', rows: [
      ['Fast-WAM', 5.9, [0, 0, 0, 0, 7, 20, 26, 0, 0]],
      ['HiMem-WAM', 26.3, [28, 33, 32, 38, 27, 28, 24, 19, 8]],
      ['RM-WAM', 55.8, [27, 65, 70, 62, 58, 30, 75, 64, 51]],
      ['DiM-WAM', 69.8, [13, 99, 98, 96, 97, 48, 87, 56, 34]],
      ['LingBot-VA', 78.2, [13, 100, 100, 99, 88, 41, 100, 79, 84]],
      ['MemoryWAM', 83.0, [27, 100, 100, 100, 94, 41, 100, 98, 87]],
      ['MaP-WAM', 83.3, [19, 66, 100, 97, 96, 82, 94, 100, 96]],
    ]},
  ],
  ours: ['AMiND (Ours)', 95.8, [88, 98, 100, 99, 93, 99, 95, 90, 100]],
};

// RoboTwin-MeM (Table 2 of the paper).
window.ROBOTWIN_MEM = {
  cols: ['Rearrange Hard', 'Put Back Hard', 'Pick in Order', 'Pick Unhidden', 'Cover Hard', 'Find Seal', 'Reproduce Route', 'Press Keyframe'],
  abbr: ['RearrH', 'PutBH', 'Order', 'Unhid', 'CoverH', 'Seal', 'Route', 'PressK'],
  groups: [
    { rows: [
      ['Mem-0', 0.0, [0, 0, 0, 0, 0, 0, 0, 0]],
      ['StarVLA-OFT', 3.8, [3, 26, 0, 0, 0, 0, 0, 1]],
      ['π0.5', 7.8, [20, 19, 1, 14, 0, 8, 0, 0]],
      ['MemER', 10.5, [32, 4, 12, 2, 0, 26, 3, 5]],
      ['MemoryVLA', 10.8, [39, 0, 1, 9, 1, 11, 0, 25]],
      ['EventVLA', 75.3, [62, 93, 90, 54, 94, 63, 98, 48]],
    ]},
  ],
  ours: ['AMiND (Ours)', 92.1, [97, 90, 92, 99, 94, 70, 95, 100]],
};

