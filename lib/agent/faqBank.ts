import { ForgeAction, ForgeLanguage } from "./types";

export interface ForgeFaqEntry {
  id: string;
  keywords: string[];
  english: string;
  hinglish: string;
  suggestedAction?: ForgeAction;
}

// 28 original Q&A entries covering CodeForge features, placement prep, and DSA fundamentals
export const FORGE_FAQ_BANK: ForgeFaqEntry[] = [
  {
    id: "practice-start",
    keywords: ["practice", "karoon", "start", "kahan se", "what should i", "aaj kya", "begin", "shuru"],
    english:
      "Start with 2 Easy problems in Arrays & Hashing (such as Target Pair Sum), then move to Two Pointers and Binary Search. Spend 20 minutes thinking before opening any hint.",
    hinglish:
      "Aaj Arrays & Hashing ke 2 Easy problems se shuru karo (jaise Target Pair Sum), uske baad Two Pointers aur Binary Search try karo. Har question par kam se kam 20 minute khud socho before hint kholna.",
    suggestedAction: { type: "open_page", page: "problems", label: "Browse Problems" },
  },
  {
    id: "two-pointers",
    keywords: ["two pointer", "two pointers", "left right", "opposite ends"],
    english:
      "Use Two Pointers when data is sorted or you inspect pairs from both ends. Move left or right inward based on a clear invariant instead of checking every nested pair in O(n^2).",
    hinglish:
      "Two Pointers tab lagao jab array sorted ho ya dono ends se comparison ho raha ho. Nested loops ki O(n^2) mehnat ki jagah clear condition par left ya right pointer aage badhao.",
  },
  {
    id: "sliding-window",
    keywords: ["sliding window", "subarray", "substring", "window", "contiguous"],
    english:
      "Sliding Window maintains a running state for a contiguous segment [l..r]. Expand r to include elements, and shrink l from the left whenever the window constraint breaks, achieving O(n) time.",
    hinglish:
      "Sliding Window contiguous subarray ya substring problems ke liye best hai. Right pointer r ko aage badhao aur jab condition break ho tab left pointer l ko shrink karo — total O(n) time me solve hota hai.",
  },
  {
    id: "hashing-map",
    keywords: ["hash", "hashmap", "unordered_map", "dictionary", "map", "lookup", "set", "complement"],
    english:
      "A hash map (Python dict, JS Map, C++ unordered_map, Java HashMap) trades O(n) memory for O(1) average lookup—ideal for complements, frequency counting, and cycle/duplicate checks.",
    hinglish:
      "Hash map (Python dict, JS Map, C++ unordered_map) O(n) space lekar O(1) average lookup deta hai. Complement search, frequency counting aur duplicate detection me sabse useful hai.",
  },
  {
    id: "binary-search",
    keywords: ["binary search", "mid", "log n", "sorted array", "search space"],
    english:
      "Binary Search halves a monotonic search space each step for O(log n) time. Use mid = l + Math.floor((r - l) / 2), update bounds cleanly, and check off-by-one termination (l <= r).",
    hinglish:
      "Binary Search sorted array ya monotonic answer space ko har step par aadha karke O(log n) me answer laata hai. Mid nikalte waqt boundary (l <= r vs l < r) dhyaan se check karo.",
  },
  {
    id: "stack-queue",
    keywords: ["stack", "queue", "bracket", "parentheses", "lifo", "fifo", "monotonic"],
    english:
      "Stacks follow LIFO—great for bracket matching, undo flows, and next-greater-element patterns. Queues follow FIFO—essential for BFS level-order traversal.",
    hinglish:
      "Stack LIFO rule follow karta hai — brackets match karne ya next greater element ke liye perfect hai. Queue FIFO hota hai aur BFS level traversal me kaam aata hai.",
  },
  {
    id: "dynamic-programming",
    keywords: ["dp", "dynamic programming", "memo", "tabulation", "knapsack", "overlapping"],
    english:
      "Think of DP as recursion plus caching overlapping subproblems. Always define: (1) state meaning, (2) base case, and (3) transition formula before writing loops.",
    hinglish:
      "Dynamic Programming matlab recursion + subproblems ki caching. Hamesha pehle 3 cheezein define karo: state kya represent karta hai, base case kya hai, aur transition relation.",
  },
  {
    id: "big-o",
    keywords: ["big o", "complexity", "time complexity", "space complexity", "o(n)", "tle", "constraints"],
    english:
      "At ~10^8 ops/sec, O(n^2) passes safely for n <= 2000, while n = 10^5 usually demands O(n log n) or O(n). Always read the constraints box before picking an approach!",
    hinglish:
      "Rule of thumb (~10^8 ops/sec): agar n <= 2000 hai toh O(n^2) chal sakta hai, lekin n = 10^5 par O(n log n) ya O(n) chahiye hota hai. Hamesha pehle Constraints dekh kar approach chuno.",
  },
  {
    id: "recursion-vs-iter",
    keywords: ["recursion", "iterative", "stack overflow", "base case"],
    english:
      "Every recursive function needs a shrinking subproblem and a clear base case. If depth can exceed ~10^4 (e.g. long linked chains), convert to an explicit loop or stack to avoid stack overflow.",
    hinglish:
      "Har recursion me base case aur chhota hota input zaroori hai. Agar depth 10^4 se zyada ho sakti hai toh stack overflow se bachne ke liye iterative loop use karo.",
  },
  {
    id: "prefix-sum",
    keywords: ["prefix", "prefix sum", "cumulative", "range sum"],
    english:
      "A prefix sum array lets you answer any contiguous subarray sum [l..r] in O(1) after O(n) precomputation. Pair it with a hash map to count target-sum subarrays cleanly.",
    hinglish:
      "Prefix sum ek baar O(n) me build karke kisi bhi subarray [l..r] ka sum O(1) me nikalne deta hai. Target subarray count problems me prefix sum + hash map bahut kaam aata hai.",
  },
  {
    id: "python-pyodide",
    keywords: ["python", "pyodide", "wasm", "python 3", "browser"],
    english:
      "Python 3 runs directly inside your browser via Pyodide 3.12 WebAssembly in an isolated Web Worker with a 3-second timeout guard per test case—no cloud queue needed.",
    hinglish:
      "Python 3 directly aapke browser me Pyodide 3.12 WebAssembly worker ke andar run hota hai, 3-second har test timeout guard ke saath — instant zero-cost execution!",
  },
  {
    id: "js-ts-runner",
    keywords: ["javascript", "typescript", "node", "worker", "0ms"],
    english:
      "JavaScript and TypeScript execute inside an isolated browser Web Worker sandbox. TypeScript strips static type annotations first and enforces the same 3-second infinite-loop guard.",
    hinglish:
      "JavaScript aur TypeScript aapke browser ke isolated Web Worker me run hote hain. TypeScript pehle types strip karta hai aur dono me 3-second TLE guard lagta hai.",
  },
  {
    id: "compiled-languages",
    keywords: ["c++", "cpp", "java", "c language", "go", "rust", "compiler", "judge0", "cloud"],
    english:
      "Compiled and server-side languages (C++, Java, C, Go, Rust, etc.) run on an external Judge0 sandbox. Only write your solution inside the editable function stub—head/tail handles stdin/stdout.",
    hinglish:
      "C++, Java, C, Go, Rust jaise compiled languages isolated server judge par run hote hain. Aapko sirf editable function stub ke andar logic likhna hai; I/O head/tail automatically handle hota hai.",
  },
  {
    id: "folded-boilerplate",
    keywords: ["locked", "read-only", "folded", "boilerplate", "edit full file", "show i/o", "stub", "head", "tail"],
    english:
      "CodeForge folds the stdin/stdout boilerplate by default so you only focus on the solution stub. Toggle 'Show I/O code' to inspect it read-only, or 'Edit full file' to unlock everything.",
    hinglish:
      "Editor me I/O boilerplate by default folded aur read-only rehta hai taaki LeetCode jaisa clean experience mile. Dekhne ke liye 'Show I/O code' ya unlock karne ke liye 'Edit full file' toggle use kar sakte ho.",
  },
  {
    id: "guest-vs-signin",
    keywords: ["login", "sign in", "github", "google", "guest", "sync", "account", "device"],
    english:
      "Guest Mode works fully using browser localStorage. Optional GitHub or Google sign-in syncs your solved stats, streaks, and test history across devices (code drafts always stay local).",
    hinglish:
      "Guest Mode bina login ke poori tarah kaam karta hai. Agar multiple devices par progress sync karni ho toh GitHub ya Google se sign in kar sakte ho — code drafts hamesha browser me hi rehte hain.",
  },
  {
    id: "export-import",
    keywords: ["export", "import", "backup", "json", "save progress"],
    english:
      "You can download a portable JSON backup of your solved problems, streaks, and test history anytime from Dashboard -> Export JSON and restore it via Import.",
    hinglish:
      "Dashboard par jaakar kabhi bhi Export JSON se apni progress backup kar sakte ho aur kisi bhi browser me Import se restore kar sakte ho.",
    suggestedAction: { type: "open_page", page: "dashboard", label: "Open Dashboard" },
  },
  {
    id: "test-lab",
    keywords: ["test lab", "mock test", "quiz", "mcq", "aptitude", "output prediction"],
    english:
      "Visit Test Lab (/tests) to run timed coding mock tests from the problem bank OR generate aptitude, CS fundamentals, and code output-prediction MCQs with negative marking options.",
    hinglish:
      "Test Lab (/tests) me aap timed coding mock tests de sakte ho ya aptitude, CS basics aur output-prediction MCQs ka practice quiz start kar sakte ho.",
    suggestedAction: { type: "open_page", page: "tests", label: "Open Test Lab" },
  },
  {
    id: "roadmap-guide",
    keywords: ["roadmap", "path", "topic order", "sequence", "learn dsa"],
    english:
      "Follow the CodeForge Roadmap milestones in order: Arrays & Hashing -> Two Pointers -> Sliding Window -> Stacks -> Binary Search -> Linked Lists & Trees -> DP.",
    hinglish:
      "CodeForge Roadmap ka best sequence: Arrays & Hashing -> Two Pointers -> Sliding Window -> Stacks -> Binary Search -> Linked Lists & Trees -> Dynamic Programming.",
    suggestedAction: { type: "open_page", page: "roadmap", label: "Open Roadmap" },
  },
  {
    id: "scratchpad",
    keywords: ["scratchpad", "draw", "notes", "dry run"],
    english:
      "Use the built-in Scratchpad drawer below the editor for freehand diagrams, dry-run trace tables, and notes—autosaved locally per problem without cluttering your code.",
    hinglish:
      "Editor ke neeche Scratchpad drawer me aap rough diagrams, dry-run tables aur notes likh sakte ho — sab locally per-problem save rehta hai.",
  },
  {
    id: "ai-hint-ladder",
    keywords: ["hint ladder", "hint", "clue", "nudge", "analogy", "skeleton", "code doctor"],
    english:
      "CodeForge's 4-level Hint Ladder moves from Nudge -> Analogy -> Approach -> Skeleton blanks (____). Enable 'Look at my code' to let Code Doctor spot bugs without spoiling full solutions.",
    hinglish:
      "AI Hint Ladder 4 levels me madad karta hai: Nudge -> Analogy -> Approach -> Skeleton blanks (____). Code check karwana ho toh 'Look at my code' on karke Code Doctor try karo.",
  },
  {
    id: "effects-menu",
    keywords: ["effects", "trail", "lag", "slow", "reduced motion", "animation", "confetti"],
    english:
      "Open the wand icon ('Effects') in the top navbar to switch between Full, Light, and Off visual effects modes or toggle individual cursor/card/scroll effects.",
    hinglish:
      "Upar navbar me wand icon ('Effects') par click karke aap Full, Light ya Off mode choose kar sakte ho ya individual animations toggle kar sakte ho.",
  },
  {
    id: "placement-strategy",
    keywords: ["placement", "interview", "campus", "internship", "resume", "service", "product"],
    english:
      "For campus placements: focus 60% on Easy/Medium DSA consistency (arrays, strings, two pointers, binary search, trees, basic DP), 20% on OS/DBMS/OOP/CN CS fundamentals, and 20% on timed aptitude/output quizzes.",
    hinglish:
      "Campus placement ki solid prep ke liye: 60% focus Easy/Medium DSA consistency par rakho (arrays, strings, two pointers, binary search, basic DP), 20% OS/DBMS/OOP/CN fundamentals par, aur 20% timed aptitude quizzes par.",
  },
  {
    id: "cs-fundamentals",
    keywords: ["os", "dbms", "oops", "oop", "computer networks", "cn", "sql", "normalization"],
    english:
      "Key placement CS core topics: OS (deadlocks, scheduling, paging/virtual memory), DBMS (ACID, indexing, normalization, joins), OOP (polymorphism, SOLID), and CN (TCP vs UDP, HTTP, DNS).",
    hinglish:
      "Placement interviews ke must-revise CS topics: OS (deadlock, CPU scheduling, paging), DBMS (ACID, normalization, indexing, SQL joins), OOP (polymorphism, encapsulation), aur CN (TCP/UDP, HTTP/HTTPS).",
  },
  {
    id: "aptitude-prep",
    keywords: ["percentages", "profit loss", "time and work", "speed distance", "probability", "permutation"],
    english:
      "For quantitative aptitude, master ratios, percentages, time & work, speed/distance, and probability shortcuts cleanly—practice timed 10-question drills in Test Lab to build speed.",
    hinglish:
      "Aptitude me speed badhane ke liye ratios, percentages, time & work, speed-distance aur probability ke concepts clear karke Test Lab me 10-question timed drills practice karo.",
    suggestedAction: { type: "open_page", page: "tests", label: "Practice in Test Lab" },
  },
  {
    id: "approach-unseen",
    keywords: ["stuck", "unseen", "blank", "dont know", "samajh nahi", "kaise soche"],
    english:
      "When stuck: (1) trace 2 small custom examples by hand, (2) check constraints to see required Big-O, (3) state a brute force idea first, then ask which repeated work a hash map, sort, or two pointers can remove.",
    hinglish:
      "Agar problem par atak jao: (1) pehle 2 chhote examples pen-paper par trace karo, (2) constraints dekh kar target Big-O samjho, (3) pehle brute-force bol kar dekho kahan extra repeat scan ho raha hai.",
  },
  {
    id: "dry-run-debug",
    keywords: ["wrong answer", "wa", "debug", "fail", "hidden test", "edge case"],
    english:
      "Wrong Answer on hidden tests usually comes from edge cases: empty input, single element, negative numbers, duplicates, integer overflow, or trailing whitespace/formatting.",
    hinglish:
      "Hidden tests par Wrong Answer zyada tar edge cases ki wajah se aata hai: empty input, single element, negative numbers, duplicates, ya overflow. Chhote edge inputs custom box me test karo!",
  },
  {
    id: "study-plan-faq",
    keywords: ["plan", "schedule", "days", "din", "7 din", "weekly"],
    english:
      "A solid 7-day sprint: Day 1-2 Arrays & Hashing, Day 3 Two Pointers, Day 4 Sliding Window & Strings, Day 5 Stacks & Binary Search, Day 6 DP basics, Day 7 Timed Mock Test + review!",
    hinglish:
      "Ek balanced 7-day plan: Day 1-2 Arrays & Hashing, Day 3 Two Pointers, Day 4 Sliding Window & Strings, Day 5 Stack & Binary Search, Day 6 Basic DP, aur Day 7 ek Timed Mock Test + weak topics revision!",
  },
  {
    id: "custom-input",
    keywords: ["custom input", "stdin", "input format", "test case"],
    english:
      "Click 'Custom Input' below the editor to run your code against your own stdin lines—make sure your input matches the problem's exact Input Format description.",
    hinglish:
      "Editor ke neeche 'Custom Input' button se aap apna custom stdin dekar code run kar sakte ho — bas dhyan rahe input problem ke Input Format ke hisaab se ho.",
  },
];

export function findBestFaqMatch(
  query: string,
  language: ForgeLanguage
): { reply: string; actions: ForgeAction[] } {
  const q = query.toLowerCase();
  let best: ForgeFaqEntry | null = null;
  let bestScore = 0;

  for (const entry of FORGE_FAQ_BANK) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (q.includes(kw)) {
        score += kw.includes(" ") ? 3 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  const prefix =
    language === "hinglish"
      ? "Forge's AI is resting, here is a built-in answer:\n\n"
      : "Forge's AI is resting, here is a built-in answer:\n\n";

  if (best && bestScore > 0) {
    const body = language === "hinglish" ? best.hinglish : best.english;
    return {
      reply: prefix + body,
      actions: best.suggestedAction ? [best.suggestedAction] : [],
    };
  }

  const generic =
    language === "hinglish"
      ? "Abhi Forge AI offline mode me hai. Aap DSA concepts (Two Pointers, Binary Search, DP, Big-O), study plan, ya CodeForge features ke baare me pooch sakte ho — ya neeche Quick Actions try karo!"
      : "Forge AI is currently offline. You can ask about DSA concepts (Two Pointers, Binary Search, DP, Big-O), study plans, or CodeForge features — or browse Problems and Test Lab below!";

  return {
    reply: prefix + generic,
    actions: [{ type: "open_page", page: "problems", label: "Explore Problems" }],
  };
}
