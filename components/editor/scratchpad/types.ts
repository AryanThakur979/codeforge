export type ScratchpadTab = "notes" | "dryrun" | "draw";

export interface DryRunData {
  columns: string[];
  rows: string[][];
}

export interface DrawerState {
  isCollapsed: boolean;
  height: number;
  isMaximized: boolean;
}

export const DEFAULT_DRAWER_HEIGHT = 200;
export const MIN_DRAWER_HEIGHT = 120;
export const COLLAPSED_DRAWER_HEIGHT = 40;
export const MIN_EDITOR_HEIGHT = 220;
export const MAX_NOTES_CHARS = 20480; // ~20 KB limit

export const DRY_RUN_TEMPLATES: Record<
  string,
  { label: string; description: string; columns: string[]; rows: string[][] }
> = {
  blank: {
    label: "Blank 4x4 Table",
    description: "4 generic columns with 4 empty rows",
    columns: ["Col 1", "Col 2", "Col 3", "Col 4"],
    rows: [
      ["", "", "", ""],
      ["", "", "", ""],
      ["", "", "", ""],
      ["", "", "", ""],
    ],
  },
  twoPointers: {
    label: "Two Pointers",
    description: "left, right, nums[left], nums[right], condition, action",
    columns: ["left", "right", "nums[left]", "nums[right]", "sum/cond", "action"],
    rows: [
      ["0", "n - 1", "", "", "", "init"],
      ["", "", "", "", "", ""],
      ["", "", "", "", "", ""],
    ],
  },
  slidingWindow: {
    label: "Sliding Window",
    description: "right, left, current char/item, window state, max_len",
    columns: ["right", "char", "left", "window_map", "curr_len", "best_ans"],
    rows: [
      ["0", "", "0", "{}", "1", "1"],
      ["", "", "", "", "", ""],
      ["", "", "", "", "", ""],
    ],
  },
  binarySearch: {
    label: "Binary Search",
    description: "low, high, mid, nums[mid], target comparison",
    columns: ["low", "high", "mid", "nums[mid]", "target", "next_range"],
    rows: [
      ["0", "n - 1", "mid", "", "", "narrow"],
      ["", "", "", "", "", ""],
      ["", "", "", "", "", ""],
    ],
  },
  dp: {
    label: "Dynamic Programming",
    description: "i, j, dp[i], transition choice, optimal value",
    columns: ["i", "j / state", "choices", "dp[i][j]", "memo / note"],
    rows: [
      ["0", "base", "-", "0", "base case"],
      ["1", "", "", "", ""],
      ["2", "", "", "", ""],
    ],
  },
  graphBfs: {
    label: "Graph BFS / DFS",
    description: "step/level, curr_node, queue/stack, visited, action",
    columns: ["step", "curr_node", "queue / stack", "visited", "neighbors"],
    rows: [
      ["0", "start", "[start]", "{start}", "inspect"],
      ["1", "", "", "", ""],
      ["2", "", "", "", ""],
    ],
  },
};
