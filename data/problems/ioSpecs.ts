import { SupportedLanguage } from "@/types/problem";

export interface IOTestCase {
  id: number;
  input: string;
  expectedOutput: string;
  hidden: boolean;
  description?: string;
}

export interface ProblemIOSpec {
  inputFormat: string;
  outputFormat: string;
  tests: IOTestCase[]; // Visible sample tests only
  numericTolerance?: number;
  starterTemplates: Record<SupportedLanguage, string>;
}

export function compareTokens(actual: string, expected: string, tolerance?: number): boolean {
  const actualTokens = (actual || "").trim().split(/\s+/).filter(Boolean);
  const expectedTokens = (expected || "").trim().split(/\s+/).filter(Boolean);

  if (actualTokens.length !== expectedTokens.length) return false;

  for (let i = 0; i < actualTokens.length; i++) {
    const a = actualTokens[i];
    const e = expectedTokens[i];
    if (a === e) continue;

    if (tolerance !== undefined) {
      const numA = Number(a);
      const numE = Number(e);
      if (!isNaN(numA) && !isNaN(numE) && Math.abs(numA - numE) <= tolerance) {
        continue;
      }
    }

    if (
      (a.toLowerCase() === "true" || a.toLowerCase() === "false") &&
      a.toLowerCase() === e.toLowerCase()
    ) {
      continue;
    }

    return false;
  }
  return true;
}

export const PROBLEM_IO_SPECS: Record<string, ProblemIOSpec> = {
  "target-pair-sum": {
    "inputFormat": "First line contains n (size of array). Second line contains n space-separated integers. Third line contains target integer.",
    "outputFormat": "Print the two 0-based indices separated by a space (e.g. 0 1).",
    "tests": [
      {
        "id": 1,
        "input": "4\n2 7 11 15\n9",
        "expectedOutput": "0 1",
        "hidden": false,
        "description": "Basic positive complement pair"
      },
      {
        "id": 2,
        "input": "3\n3 2 4\n6",
        "expectedOutput": "1 2",
        "hidden": false,
        "description": "Unsorted complement pair"
      },
      {
        "id": 3,
        "input": "2\n3 3\n6",
        "expectedOutput": "0 1",
        "hidden": false,
        "description": "Duplicate elements forming target"
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(nums: list[int], target: int) -> list[int]:\n    \"\"\"Return two 0-based indices whose values sum to target.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    target = int(tokens[count + 1])\n    result = compute_answer(nums, target)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(nums: list[int], target: int) -> list[int]:\n    \"\"\"Return two 0-based indices whose values sum to target.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    target = int(tokens[count + 1])\n    result = compute_answer(nums, target)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return two 0-based indices whose values sum to target.\nfunction computeAnswer(nums, target) {\n    // Write your solution here\n    return [];\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const target = parseInt(tokens[count + 1], 10);\n    const result = computeAnswer(nums, target);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return two 0-based indices whose values sum to target.\nfunction computeAnswer(nums: number[], target: number): number[] {\n    // Write your solution here\n    return [];\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const target = parseInt(tokens[count + 1], 10);\n    const result = computeAnswer(nums, target);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return two 0-based indices whose values sum to target.\nvector<int> solve(const vector<int>& nums, int target) {\n    // Write your solution here\n    return {};\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> nums(count);\n    for (int i = 0; i < count; i++) cin >> nums[i];\n    int target;\n    if (!(cin >> target)) return 0;\n    vector<int> result = solve(nums, target);\n    for (size_t i = 0; i < result.size(); i++) {\n        if (i > 0) cout << \" \";\n        cout << result[i];\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return two 0-based indices whose values sum to target.\n    public static int[] solve(int[] nums, int target) {\n        // Write your solution here\n        return new int[0];\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] nums = new int[count];\n        for (int i = 0; i < count; i++) nums[i] = sc.nextInt();\n        if (!sc.hasNextInt()) return;\n        int target = sc.nextInt();\n        int[] result = solve(nums, target);\n        StringBuilder out = new StringBuilder();\n        for (int i = 0; i < result.length; i++) {\n            if (i > 0) out.append(\" \");\n            out.append(result[i]);\n        }\n        System.out.println(out.toString());\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return two 0-based indices whose values sum to target.\nint solve(const int* nums, int count, int target, int* out) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* nums = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &nums[i]);\n    int target;\n    if (scanf(\"%d\", &target) != 1) { free(nums); return 0; }\n    int* out = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    int out_len = solve(nums, count, target, out);\n    for (int i = 0; i < out_len; i++) {\n        if (i > 0) printf(\" \");\n        printf(\"%d\", out[i]);\n    }\n    printf(\"\\n\");\n    free(nums);\n    free(out);\n    return 0;\n}\n"
    }
  },
  "palindrome-sentence": {
    "inputFormat": "A single line containing sentence string s.",
    "outputFormat": "Print true if s is a valid palindrome, or false otherwise.",
    "tests": [
      {
        "id": 1,
        "input": "A man, a plan, a canal: Panama",
        "expectedOutput": "true",
        "hidden": false
      },
      {
        "id": 2,
        "input": "race a car",
        "expectedOutput": "false",
        "hidden": false
      },
      {
        "id": 3,
        "input": " ",
        "expectedOutput": "true",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(s: str) -> bool:\n    \"\"\"Return True/true if sentence s is a valid alphanumeric palindrome, False/false otherwise.\"\"\"\n    # Write your solution here\n    return False\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(\"true\" if result else \"false\")\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(s: str) -> bool:\n    \"\"\"Return True/true if sentence s is a valid alphanumeric palindrome, False/false otherwise.\"\"\"\n    # Write your solution here\n    return False\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(\"true\" if result else \"false\")\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return True/true if sentence s is a valid alphanumeric palindrome, False/false otherwise.\nfunction computeAnswer(s) {\n    // Write your solution here\n    return false;\n}\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result ? \"true\" : \"false\");\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return True/true if sentence s is a valid alphanumeric palindrome, False/false otherwise.\nfunction computeAnswer(s: string): boolean {\n    // Write your solution here\n    return false;\n}\n\nfunction solve(): void {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result ? \"true\" : \"false\");\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return True/true if sentence s is a valid alphanumeric palindrome, False/false otherwise.\nbool solve(const string& s) {\n    // Write your solution here\n    return false;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    string s;\n    getline(cin, s);\n    bool result = solve(s);\n    cout << (result ? \"true\" : \"false\") << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return True/true if sentence s is a valid alphanumeric palindrome, False/false otherwise.\n    public static boolean solve(String s) {\n        // Write your solution here\n        return false;\n    }\n\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        String line = br.readLine();\n        String s = line == null ? \"\" : line;\n        boolean result = solve(s);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <string.h>\n\n// Return True/true if sentence s is a valid alphanumeric palindrome, False/false otherwise.\nint solve(const char* s) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    char s[10005];\n    if (!fgets(s, sizeof(s), stdin)) s[0] = '\\0';\n    s[strcspn(s, \"\\r\\n\")] = '\\0';\n    printf(\"%s\\n\", solve(s) ? \"true\" : \"false\");\n    return 0;\n}\n"
    }
  },
  "valid-delimiter-pairs": {
    "inputFormat": "A single string s consisting of parentheses and brackets: '()[]{}'.",
    "outputFormat": "Print true if brackets are validly closed, or false otherwise.",
    "tests": [
      {
        "id": 1,
        "input": "()",
        "expectedOutput": "true",
        "hidden": false
      },
      {
        "id": 2,
        "input": "()[]{}",
        "expectedOutput": "true",
        "hidden": false
      },
      {
        "id": 3,
        "input": "(]",
        "expectedOutput": "false",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(s: str) -> bool:\n    \"\"\"Return True/true if bracket string s is valid, False/false otherwise.\"\"\"\n    # Write your solution here\n    return False\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(\"true\" if result else \"false\")\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(s: str) -> bool:\n    \"\"\"Return True/true if bracket string s is valid, False/false otherwise.\"\"\"\n    # Write your solution here\n    return False\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(\"true\" if result else \"false\")\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return True/true if bracket string s is valid, False/false otherwise.\nfunction computeAnswer(s) {\n    // Write your solution here\n    return false;\n}\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result ? \"true\" : \"false\");\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return True/true if bracket string s is valid, False/false otherwise.\nfunction computeAnswer(s: string): boolean {\n    // Write your solution here\n    return false;\n}\n\nfunction solve(): void {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result ? \"true\" : \"false\");\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return True/true if bracket string s is valid, False/false otherwise.\nbool solve(const string& s) {\n    // Write your solution here\n    return false;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    string s;\n    getline(cin, s);\n    bool result = solve(s);\n    cout << (result ? \"true\" : \"false\") << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return True/true if bracket string s is valid, False/false otherwise.\n    public static boolean solve(String s) {\n        // Write your solution here\n        return false;\n    }\n\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        String line = br.readLine();\n        String s = line == null ? \"\" : line;\n        boolean result = solve(s);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <string.h>\n\n// Return True/true if bracket string s is valid, False/false otherwise.\nint solve(const char* s) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    char s[10005];\n    if (!fgets(s, sizeof(s), stdin)) s[0] = '\\0';\n    s[strcspn(s, \"\\r\\n\")] = '\\0';\n    printf(\"%s\\n\", solve(s) ? \"true\" : \"false\");\n    return 0;\n}\n"
    }
  },
  "maximum-contiguous-gain": {
    "inputFormat": "First line contains integer n. Second line contains n space-separated integers.",
    "outputFormat": "Print the maximum subarray sum integer.",
    "tests": [
      {
        "id": 1,
        "input": "9\n-2 1 -3 4 -1 2 1 -5 4",
        "expectedOutput": "6",
        "hidden": false
      },
      {
        "id": 2,
        "input": "1\n1",
        "expectedOutput": "1",
        "hidden": false
      },
      {
        "id": 3,
        "input": "5\n5 4 -1 7 8",
        "expectedOutput": "23",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(nums: list[int]) -> int:\n    \"\"\"Return the maximum sum of any contiguous subarray in nums.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(nums)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(nums: list[int]) -> int:\n    \"\"\"Return the maximum sum of any contiguous subarray in nums.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(nums)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return the maximum sum of any contiguous subarray in nums.\nfunction computeAnswer(nums) {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(nums);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return the maximum sum of any contiguous subarray in nums.\nfunction computeAnswer(nums: number[]): number {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(nums);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return the maximum sum of any contiguous subarray in nums.\nint solve(const vector<int>& nums) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> nums(count);\n    for (int i = 0; i < count; i++) cin >> nums[i];\n    int result = solve(nums);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return the maximum sum of any contiguous subarray in nums.\n    public static int solve(int[] nums) {\n        // Write your solution here\n        return 0;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] nums = new int[count];\n        for (int i = 0; i < count; i++) nums[i] = sc.nextInt();\n        int result = solve(nums);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return the maximum sum of any contiguous subarray in nums.\nint solve(const int* nums, int count) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* nums = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &nums[i]);\n    printf(\"%d\\n\", solve(nums, count));\n    free(nums);\n    return 0;\n}\n"
    }
  },
  "condense-sorted-arrays": {
    "inputFormat": "First line: integer n. Second line: n sorted integers. Third line: integer m. Fourth line: m sorted integers.",
    "outputFormat": "Print the merged sorted array of n+m integers separated by spaces.",
    "tests": [
      {
        "id": 1,
        "input": "3\n1 2 3\n3\n2 5 6",
        "expectedOutput": "1 2 2 3 5 6",
        "hidden": false
      },
      {
        "id": 2,
        "input": "1\n1\n0\n",
        "expectedOutput": "1",
        "hidden": false
      },
      {
        "id": 3,
        "input": "0\n\n1\n1",
        "expectedOutput": "1",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(nums1: list[int], nums2: list[int]) -> list[int]:\n    \"\"\"Return a single sorted array merging nums1 and nums2.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    pos = 0\n    len1 = int(tokens[pos]); pos += 1\n    nums1 = [int(x) for x in tokens[pos:pos + len1]]; pos += len1\n    len2 = int(tokens[pos]); pos += 1\n    nums2 = [int(x) for x in tokens[pos:pos + len2]]\n    result = compute_answer(nums1, nums2)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(nums1: list[int], nums2: list[int]) -> list[int]:\n    \"\"\"Return a single sorted array merging nums1 and nums2.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    pos = 0\n    len1 = int(tokens[pos]); pos += 1\n    nums1 = [int(x) for x in tokens[pos:pos + len1]]; pos += len1\n    len2 = int(tokens[pos]); pos += 1\n    nums2 = [int(x) for x in tokens[pos:pos + len2]]\n    result = compute_answer(nums1, nums2)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return a single sorted array merging nums1 and nums2.\nfunction computeAnswer(nums1, nums2) {\n    // Write your solution here\n    return [];\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    let pos = 0;\n    const len1 = parseInt(tokens[pos++], 10);\n    const nums1 = tokens.slice(pos, pos + len1).map(Number);\n    pos += len1;\n    const len2 = parseInt(tokens[pos++], 10);\n    const nums2 = tokens.slice(pos, pos + len2).map(Number);\n    const result = computeAnswer(nums1, nums2);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return a single sorted array merging nums1 and nums2.\nfunction computeAnswer(nums1: number[], nums2: number[]): number[] {\n    // Write your solution here\n    return [];\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    let pos = 0;\n    const len1 = parseInt(tokens[pos++], 10);\n    const nums1 = tokens.slice(pos, pos + len1).map(Number);\n    pos += len1;\n    const len2 = parseInt(tokens[pos++], 10);\n    const nums2 = tokens.slice(pos, pos + len2).map(Number);\n    const result = computeAnswer(nums1, nums2);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return a single sorted array merging nums1 and nums2.\nvector<int> solve(const vector<int>& nums1, const vector<int>& nums2) {\n    // Write your solution here\n    return {};\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int len1, len2;\n    if (!(cin >> len1)) return 0;\n    vector<int> nums1(len1);\n    for (int i = 0; i < len1; i++) cin >> nums1[i];\n    if (!(cin >> len2)) return 0;\n    vector<int> nums2(len2);\n    for (int i = 0; i < len2; i++) cin >> nums2[i];\n    vector<int> result = solve(nums1, nums2);\n    for (size_t i = 0; i < result.size(); i++) {\n        if (i > 0) cout << \" \";\n        cout << result[i];\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return a single sorted array merging nums1 and nums2.\n    public static int[] solve(int[] nums1, int[] nums2) {\n        // Write your solution here\n        return new int[0];\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int len1 = sc.nextInt();\n        int[] nums1 = new int[len1];\n        for (int i = 0; i < len1; i++) nums1[i] = sc.nextInt();\n        int len2 = sc.hasNextInt() ? sc.nextInt() : 0;\n        int[] nums2 = new int[len2];\n        for (int i = 0; i < len2; i++) nums2[i] = sc.nextInt();\n        int[] result = solve(nums1, nums2);\n        StringBuilder out = new StringBuilder();\n        for (int i = 0; i < result.length; i++) {\n            if (i > 0) out.append(\" \");\n            out.append(result[i]);\n        }\n        System.out.println(out.toString());\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return a single sorted array merging nums1 and nums2.\nint solve(const int* nums1, int len1, const int* nums2, int len2, int* out) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int len1, len2;\n    if (scanf(\"%d\", &len1) != 1) return 0;\n    int* nums1 = (int*)malloc((len1 > 0 ? len1 : 1) * sizeof(int));\n    for (int i = 0; i < len1; i++) scanf(\"%d\", &nums1[i]);\n    if (scanf(\"%d\", &len2) != 1) { free(nums1); return 0; }\n    int* nums2 = (int*)malloc((len2 > 0 ? len2 : 1) * sizeof(int));\n    for (int i = 0; i < len2; i++) scanf(\"%d\", &nums2[i]);\n    int* out = (int*)malloc((len1 + len2 + 1) * sizeof(int));\n    int out_len = solve(nums1, len1, nums2, len2, out);\n    for (int i = 0; i < out_len; i++) {\n        if (i > 0) printf(\" \");\n        printf(\"%d\", out[i]);\n    }\n    printf(\"\\n\");\n    free(nums1);\n    free(nums2);\n    free(out);\n    return 0;\n}\n"
    }
  },
  "fizz-buzz-matrix": {
    "inputFormat": "A single integer n.",
    "outputFormat": "Print n strings separated by spaces where multiples of 3 are Fizz, 5 are Buzz, both are FizzBuzz.",
    "tests": [
      {
        "id": 1,
        "input": "3",
        "expectedOutput": "1 2 Fizz",
        "hidden": false
      },
      {
        "id": 2,
        "input": "5",
        "expectedOutput": "1 2 Fizz 4 Buzz",
        "hidden": false
      },
      {
        "id": 3,
        "input": "15",
        "expectedOutput": "1 2 Fizz 4 Buzz Fizz 7 8 Fizz Buzz 11 Fizz 13 14 FizzBuzz",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(n: int) -> list[str]:\n    \"\"\"Return the n-element FizzBuzz string sequence.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    n = int(tokens[0])\n    result = compute_answer(n)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(n: int) -> list[str]:\n    \"\"\"Return the n-element FizzBuzz string sequence.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    n = int(tokens[0])\n    result = compute_answer(n)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return the n-element FizzBuzz string sequence.\nfunction computeAnswer(n) {\n    // Write your solution here\n    return [];\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const n = parseInt(raw.split(/\\s+/)[0], 10);\n    const result = computeAnswer(n);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return the n-element FizzBuzz string sequence.\nfunction computeAnswer(n: number): string[] {\n    // Write your solution here\n    return [];\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const n = parseInt(raw.split(/\\s+/)[0], 10);\n    const result = computeAnswer(n);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return the n-element FizzBuzz string sequence.\nvector<string> solve(int n) {\n    // Write your solution here\n    return {};\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<string> result = solve(n);\n    for (size_t i = 0; i < result.size(); i++) {\n        if (i > 0) cout << \" \";\n        cout << result[i];\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return the n-element FizzBuzz string sequence.\n    public static String[] solve(int n) {\n        // Write your solution here\n        return new String[0];\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        String[] result = solve(n);\n        StringBuilder out = new StringBuilder();\n        for (int i = 0; i < result.length; i++) {\n            if (i > 0) out.append(\" \");\n            out.append(result[i]);\n        }\n        System.out.println(out.toString());\n    }\n}\n",
      "c": "#include <stdio.h>\n\n// Return the n-element FizzBuzz string sequence.\nvoid solve(int n) {\n    // Write your solution here\n}\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    solve(n);\n    return 0;\n}\n"
    }
  },
  "frequency-anagrams": {
    "inputFormat": "Two space-separated or line-separated strings s and t.",
    "outputFormat": "Print true if s and t are valid anagrams, false otherwise.",
    "tests": [
      {
        "id": 1,
        "input": "anagram\nnagaram",
        "expectedOutput": "true",
        "hidden": false
      },
      {
        "id": 2,
        "input": "rat\ncar",
        "expectedOutput": "false",
        "hidden": false
      },
      {
        "id": 3,
        "input": "listen\nsilent",
        "expectedOutput": "true",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(s: str, t: str) -> bool:\n    \"\"\"Return True/true if strings s and t are anagrams, False/false otherwise.\"\"\"\n    # Write your solution here\n    return False\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if len(tokens) < 2:\n        return\n    s, t = tokens[0], tokens[1]\n    result = compute_answer(s, t)\n    print(\"true\" if result else \"false\")\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(s: str, t: str) -> bool:\n    \"\"\"Return True/true if strings s and t are anagrams, False/false otherwise.\"\"\"\n    # Write your solution here\n    return False\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if len(tokens) < 2:\n        return\n    s, t = tokens[0], tokens[1]\n    result = compute_answer(s, t)\n    print(\"true\" if result else \"false\")\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return True/true if strings s and t are anagrams, False/false otherwise.\nfunction computeAnswer(s, t) {\n    // Write your solution here\n    return false;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    if (tokens.length < 2) return;\n    const s = tokens[0];\n    const t = tokens[1];\n    const result = computeAnswer(s, t);\n    console.log(result ? \"true\" : \"false\");\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return True/true if strings s and t are anagrams, False/false otherwise.\nfunction computeAnswer(s: string, t: string): boolean {\n    // Write your solution here\n    return false;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    if (tokens.length < 2) return;\n    const s = tokens[0];\n    const t = tokens[1];\n    const result = computeAnswer(s, t);\n    console.log(result ? \"true\" : \"false\");\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return True/true if strings s and t are anagrams, False/false otherwise.\nbool solve(const string& s, const string& t) {\n    // Write your solution here\n    return false;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    string s, t;\n    if (!(cin >> s >> t)) return 0;\n    bool result = solve(s, t);\n    cout << (result ? \"true\" : \"false\") << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return True/true if strings s and t are anagrams, False/false otherwise.\n    public static boolean solve(String s, String t) {\n        // Write your solution here\n        return false;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNext()) return;\n        String s = sc.next();\n        if (!sc.hasNext()) return;\n        String t = sc.next();\n        boolean result = solve(s, t);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <string.h>\n\n// Return True/true if strings s and t are anagrams, False/false otherwise.\nint solve(const char* s, const char* t) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    char s[50005], t[50005];\n    if (scanf(\"%50000s %50000s\", s, t) != 2) return 0;\n    printf(\"%s\\n\", solve(s, t) ? \"true\" : \"false\");\n    return 0;\n}\n"
    }
  },
  "binary-interval-search": {
    "inputFormat": "First line: n (array size). Second line: n space-separated sorted integers. Third line: target integer.",
    "outputFormat": "Print the 0-based index of target, or -1 if not found.",
    "tests": [
      {
        "id": 1,
        "input": "6\n-1 0 3 5 9 12\n9",
        "expectedOutput": "4",
        "hidden": false
      },
      {
        "id": 2,
        "input": "6\n-1 0 3 5 9 12\n2",
        "expectedOutput": "-1",
        "hidden": false
      },
      {
        "id": 3,
        "input": "1\n5\n5",
        "expectedOutput": "0",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(nums: list[int], target: int) -> int:\n    \"\"\"Return the 0-based index of target in nums, or -1 if absent.\"\"\"\n    # Write your solution here\n    return -1\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    target = int(tokens[count + 1])\n    result = compute_answer(nums, target)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(nums: list[int], target: int) -> int:\n    \"\"\"Return the 0-based index of target in nums, or -1 if absent.\"\"\"\n    # Write your solution here\n    return -1\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    target = int(tokens[count + 1])\n    result = compute_answer(nums, target)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return the 0-based index of target in nums, or -1 if absent.\nfunction computeAnswer(nums, target) {\n    // Write your solution here\n    return -1;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const target = parseInt(tokens[count + 1], 10);\n    const result = computeAnswer(nums, target);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return the 0-based index of target in nums, or -1 if absent.\nfunction computeAnswer(nums: number[], target: number): number {\n    // Write your solution here\n    return -1;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const target = parseInt(tokens[count + 1], 10);\n    const result = computeAnswer(nums, target);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return the 0-based index of target in nums, or -1 if absent.\nint solve(const vector<int>& nums, int target) {\n    // Write your solution here\n    return -1;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> nums(count);\n    for (int i = 0; i < count; i++) cin >> nums[i];\n    int target;\n    if (!(cin >> target)) return 0;\n    int result = solve(nums, target);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return the 0-based index of target in nums, or -1 if absent.\n    public static int solve(int[] nums, int target) {\n        // Write your solution here\n        return -1;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] nums = new int[count];\n        for (int i = 0; i < count; i++) nums[i] = sc.nextInt();\n        if (!sc.hasNextInt()) return;\n        int target = sc.nextInt();\n        int result = solve(nums, target);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return the 0-based index of target in nums, or -1 if absent.\nint solve(const int* nums, int count, int target) {\n    // Write your solution here\n    return -1;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* nums = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &nums[i]);\n    int target;\n    if (scanf(\"%d\", &target) != 1) { free(nums); return 0; }\n    printf(\"%d\\n\", solve(nums, count, target));\n    free(nums);\n    return 0;\n}\n"
    }
  },
  "longest-unique-substring": {
    "inputFormat": "A single line containing string s.",
    "outputFormat": "Print integer length of longest substring without repeating characters.",
    "tests": [
      {
        "id": 1,
        "input": "abcabcbb",
        "expectedOutput": "3",
        "hidden": false
      },
      {
        "id": 2,
        "input": "bbbbb",
        "expectedOutput": "1",
        "hidden": false
      },
      {
        "id": 3,
        "input": "pwwkew",
        "expectedOutput": "3",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(s: str) -> int:\n    \"\"\"Return the length of the longest substring without repeating characters.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(s: str) -> int:\n    \"\"\"Return the length of the longest substring without repeating characters.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return the length of the longest substring without repeating characters.\nfunction computeAnswer(s) {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return the length of the longest substring without repeating characters.\nfunction computeAnswer(s: string): number {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve(): void {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return the length of the longest substring without repeating characters.\nint solve(const string& s) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    string s;\n    getline(cin, s);\n    int result = solve(s);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return the length of the longest substring without repeating characters.\n    public static int solve(String s) {\n        // Write your solution here\n        return 0;\n    }\n\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        String line = br.readLine();\n        String s = line == null ? \"\" : line;\n        int result = solve(s);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <string.h>\n\n// Return the length of the longest substring without repeating characters.\nint solve(const char* s) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    char s[10005];\n    if (!fgets(s, sizeof(s), stdin)) s[0] = '\\0';\n    s[strcspn(s, \"\\r\\n\")] = '\\0';\n    printf(\"%d\\n\", solve(s));\n    return 0;\n}\n"
    }
  },
  "vowel-consonant-flip": {
    "inputFormat": "A single line containing string s.",
    "outputFormat": "Print the string with all vowels ('a','e','i','o','u', case-insensitive) reversed.",
    "tests": [
      {
        "id": 1,
        "input": "IceCreAm",
        "expectedOutput": "AceCreIm",
        "hidden": false
      },
      {
        "id": 2,
        "input": "leetcode",
        "expectedOutput": "leotcede",
        "hidden": false
      },
      {
        "id": 3,
        "input": "hello",
        "expectedOutput": "holle",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(s: str) -> str:\n    \"\"\"Return string s with all vowels reversed in order.\"\"\"\n    # Write your solution here\n    return \"\"\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(s: str) -> str:\n    \"\"\"Return string s with all vowels reversed in order.\"\"\"\n    # Write your solution here\n    return \"\"\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return string s with all vowels reversed in order.\nfunction computeAnswer(s) {\n    // Write your solution here\n    return \"\";\n}\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return string s with all vowels reversed in order.\nfunction computeAnswer(s: string): string {\n    // Write your solution here\n    return \"\";\n}\n\nfunction solve(): void {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return string s with all vowels reversed in order.\nstring solve(const string& s) {\n    // Write your solution here\n    return \"\";\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    string s;\n    getline(cin, s);\n    string result = solve(s);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return string s with all vowels reversed in order.\n    public static String solve(String s) {\n        // Write your solution here\n        return \"\";\n    }\n\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        String line = br.readLine();\n        String s = line == null ? \"\" : line;\n        String result = solve(s);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <string.h>\n\n// Return string s with all vowels reversed in order.\nvoid solve(const char* s, char* out) {\n    // Write your solution here\n    out[0] = '\\0';\n}\n\nint main() {\n    char s[10005];\n    char out[20010];\n    if (!fgets(s, sizeof(s), stdin)) s[0] = '\\0';\n    s[strcspn(s, \"\\r\\n\")] = '\\0';\n    solve(s, out);\n    printf(\"%s\\n\", out);\n    return 0;\n}\n"
    }
  },
  "rotate-array-k-steps": {
    "inputFormat": "First line: n. Second line: n integers. Third line: integer k.",
    "outputFormat": "Print the rotated n integers separated by spaces.",
    "tests": [
      {
        "id": 1,
        "input": "7\n1 2 3 4 5 6 7\n3",
        "expectedOutput": "5 6 7 1 2 3 4",
        "hidden": false
      },
      {
        "id": 2,
        "input": "4\n-1 -100 3 99\n2",
        "expectedOutput": "3 99 -1 -100",
        "hidden": false
      },
      {
        "id": 3,
        "input": "1\n1\n0",
        "expectedOutput": "1",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(nums: list[int], k: int) -> list[int]:\n    \"\"\"Return array nums rotated right by k steps.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    k = int(tokens[count + 1])\n    result = compute_answer(nums, k)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(nums: list[int], k: int) -> list[int]:\n    \"\"\"Return array nums rotated right by k steps.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    k = int(tokens[count + 1])\n    result = compute_answer(nums, k)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return array nums rotated right by k steps.\nfunction computeAnswer(nums, k) {\n    // Write your solution here\n    return [];\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const k = parseInt(tokens[count + 1], 10);\n    const result = computeAnswer(nums, k);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return array nums rotated right by k steps.\nfunction computeAnswer(nums: number[], k: number): number[] {\n    // Write your solution here\n    return [];\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const k = parseInt(tokens[count + 1], 10);\n    const result = computeAnswer(nums, k);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return array nums rotated right by k steps.\nvector<int> solve(const vector<int>& nums, int k) {\n    // Write your solution here\n    return {};\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> nums(count);\n    for (int i = 0; i < count; i++) cin >> nums[i];\n    int k;\n    if (!(cin >> k)) return 0;\n    vector<int> result = solve(nums, k);\n    for (size_t i = 0; i < result.size(); i++) {\n        if (i > 0) cout << \" \";\n        cout << result[i];\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return array nums rotated right by k steps.\n    public static int[] solve(int[] nums, int k) {\n        // Write your solution here\n        return new int[0];\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] nums = new int[count];\n        for (int i = 0; i < count; i++) nums[i] = sc.nextInt();\n        if (!sc.hasNextInt()) return;\n        int k = sc.nextInt();\n        int[] result = solve(nums, k);\n        StringBuilder out = new StringBuilder();\n        for (int i = 0; i < result.length; i++) {\n            if (i > 0) out.append(\" \");\n            out.append(result[i]);\n        }\n        System.out.println(out.toString());\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return array nums rotated right by k steps.\nint solve(const int* nums, int count, int k, int* out) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* nums = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &nums[i]);\n    int k;\n    if (scanf(\"%d\", &k) != 1) { free(nums); return 0; }\n    int* out = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    int out_len = solve(nums, count, k, out);\n    for (int i = 0; i < out_len; i++) {\n        if (i > 0) printf(\" \");\n        printf(\"%d\", out[i]);\n    }\n    printf(\"\\n\");\n    free(nums);\n    free(out);\n    return 0;\n}\n"
    }
  },
  "container-water-reservoir": {
    "inputFormat": "First line: integer n. Second line: n space-separated heights.",
    "outputFormat": "Print the maximum water area integer.",
    "tests": [
      {
        "id": 1,
        "input": "9\n1 8 6 2 5 4 8 3 7",
        "expectedOutput": "49",
        "hidden": false
      },
      {
        "id": 2,
        "input": "2\n1 1",
        "expectedOutput": "1",
        "hidden": false
      },
      {
        "id": 3,
        "input": "5\n4 3 2 1 4",
        "expectedOutput": "16",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(heights: list[int]) -> int:\n    \"\"\"Return the maximum water area formed by two vertical lines in heights.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    heights = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(heights)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(heights: list[int]) -> int:\n    \"\"\"Return the maximum water area formed by two vertical lines in heights.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    heights = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(heights)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return the maximum water area formed by two vertical lines in heights.\nfunction computeAnswer(heights) {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const heights = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(heights);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return the maximum water area formed by two vertical lines in heights.\nfunction computeAnswer(heights: number[]): number {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const heights = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(heights);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return the maximum water area formed by two vertical lines in heights.\nint solve(const vector<int>& heights) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> heights(count);\n    for (int i = 0; i < count; i++) cin >> heights[i];\n    int result = solve(heights);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return the maximum water area formed by two vertical lines in heights.\n    public static int solve(int[] heights) {\n        // Write your solution here\n        return 0;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] heights = new int[count];\n        for (int i = 0; i < count; i++) heights[i] = sc.nextInt();\n        int result = solve(heights);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return the maximum water area formed by two vertical lines in heights.\nint solve(const int* heights, int count) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* heights = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &heights[i]);\n    printf(\"%d\\n\", solve(heights, count));\n    free(heights);\n    return 0;\n}\n"
    }
  },
  "missing-token-sequence": {
    "inputFormat": "First line: integer n. Second line: n space-separated integers in range [0..n] with one missing.",
    "outputFormat": "Print the missing number integer.",
    "tests": [
      {
        "id": 1,
        "input": "3\n3 0 1",
        "expectedOutput": "2",
        "hidden": false
      },
      {
        "id": 2,
        "input": "2\n0 1",
        "expectedOutput": "2",
        "hidden": false
      },
      {
        "id": 3,
        "input": "9\n9 6 4 2 3 5 7 0 1",
        "expectedOutput": "8",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(nums: list[int]) -> int:\n    \"\"\"Return the single missing integer in [0..n] from nums.\"\"\"\n    # Write your solution here\n    return -1\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(nums)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(nums: list[int]) -> int:\n    \"\"\"Return the single missing integer in [0..n] from nums.\"\"\"\n    # Write your solution here\n    return -1\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nums = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(nums)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return the single missing integer in [0..n] from nums.\nfunction computeAnswer(nums) {\n    // Write your solution here\n    return -1;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(nums);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return the single missing integer in [0..n] from nums.\nfunction computeAnswer(nums: number[]): number {\n    // Write your solution here\n    return -1;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(nums);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return the single missing integer in [0..n] from nums.\nint solve(const vector<int>& nums) {\n    // Write your solution here\n    return -1;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> nums(count);\n    for (int i = 0; i < count; i++) cin >> nums[i];\n    int result = solve(nums);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return the single missing integer in [0..n] from nums.\n    public static int solve(int[] nums) {\n        // Write your solution here\n        return -1;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] nums = new int[count];\n        for (int i = 0; i < count; i++) nums[i] = sc.nextInt();\n        int result = solve(nums);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return the single missing integer in [0..n] from nums.\nint solve(const int* nums, int count) {\n    // Write your solution here\n    return -1;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* nums = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &nums[i]);\n    printf(\"%d\\n\", solve(nums, count));\n    free(nums);\n    return 0;\n}\n"
    }
  },
  "compress-char-runs": {
    "inputFormat": "A single line containing string s.",
    "outputFormat": "Print the run-length compressed string (e.g. a2b3c1).",
    "tests": [
      {
        "id": 1,
        "input": "aabcccccaaa",
        "expectedOutput": "a2b1c5a3",
        "hidden": false
      },
      {
        "id": 2,
        "input": "abcdef",
        "expectedOutput": "a1b1c1d1e1f1",
        "hidden": false
      },
      {
        "id": 3,
        "input": "a",
        "expectedOutput": "a1",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(s: str) -> str:\n    \"\"\"Return the run-length compressed string for s.\"\"\"\n    # Write your solution here\n    return \"\"\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(s: str) -> str:\n    \"\"\"Return the run-length compressed string for s.\"\"\"\n    # Write your solution here\n    return \"\"\n\n\ndef solve() -> None:\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    result = compute_answer(s)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return the run-length compressed string for s.\nfunction computeAnswer(s) {\n    // Write your solution here\n    return \"\";\n}\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return the run-length compressed string for s.\nfunction computeAnswer(s: string): string {\n    // Write your solution here\n    return \"\";\n}\n\nfunction solve(): void {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/\\r?\\n$/, \"\");\n    const result = computeAnswer(s);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return the run-length compressed string for s.\nstring solve(const string& s) {\n    // Write your solution here\n    return \"\";\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    string s;\n    getline(cin, s);\n    string result = solve(s);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return the run-length compressed string for s.\n    public static String solve(String s) {\n        // Write your solution here\n        return \"\";\n    }\n\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        String line = br.readLine();\n        String s = line == null ? \"\" : line;\n        String result = solve(s);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <string.h>\n\n// Return the run-length compressed string for s.\nvoid solve(const char* s, char* out) {\n    // Write your solution here\n    out[0] = '\\0';\n}\n\nint main() {\n    char s[10005];\n    char out[20010];\n    if (!fgets(s, sizeof(s), stdin)) s[0] = '\\0';\n    s[strcspn(s, \"\\r\\n\")] = '\\0';\n    solve(s, out);\n    printf(\"%s\\n\", out);\n    return 0;\n}\n"
    }
  },
  "spiral-matrix-walk": {
    "inputFormat": "First line: rows r and cols c. Following r lines: c space-separated integers per line.",
    "outputFormat": "Print the spiral clockwise traversal elements separated by spaces.",
    "tests": [
      {
        "id": 1,
        "input": "3 3\n1 2 3\n4 5 6\n7 8 9",
        "expectedOutput": "1 2 3 6 9 8 7 4 5",
        "hidden": false
      },
      {
        "id": 2,
        "input": "3 4\n1 2 3 4\n5 6 7 8\n9 10 11 12",
        "expectedOutput": "1 2 3 4 8 12 11 10 9 5 6 7",
        "hidden": false
      },
      {
        "id": 3,
        "input": "1 1\n42",
        "expectedOutput": "42",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(matrix: list[list[int]]) -> list[int]:\n    \"\"\"Return all elements of matrix in clockwise spiral order.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if len(tokens) < 2:\n        return\n    rows, cols = int(tokens[0]), int(tokens[1])\n    pos = 2\n    matrix = []\n    for _ in range(rows):\n        matrix.append([int(x) for x in tokens[pos:pos + cols]])\n        pos += cols\n    result = compute_answer(matrix)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(matrix: list[list[int]]) -> list[int]:\n    \"\"\"Return all elements of matrix in clockwise spiral order.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if len(tokens) < 2:\n        return\n    rows, cols = int(tokens[0]), int(tokens[1])\n    pos = 2\n    matrix = []\n    for _ in range(rows):\n        matrix.append([int(x) for x in tokens[pos:pos + cols]])\n        pos += cols\n    result = compute_answer(matrix)\n    print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return all elements of matrix in clockwise spiral order.\nfunction computeAnswer(matrix) {\n    // Write your solution here\n    return [];\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const rows = parseInt(tokens[0], 10);\n    const cols = parseInt(tokens[1], 10);\n    const matrix = [];\n    let pos = 2;\n    for (let r = 0; r < rows; r++) {\n        matrix.push(tokens.slice(pos, pos + cols).map(Number));\n        pos += cols;\n    }\n    const result = computeAnswer(matrix);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return all elements of matrix in clockwise spiral order.\nfunction computeAnswer(matrix: number[][]): number[] {\n    // Write your solution here\n    return [];\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const rows = parseInt(tokens[0], 10);\n    const cols = parseInt(tokens[1], 10);\n    const matrix: number[][] = [];\n    let pos = 2;\n    for (let r = 0; r < rows; r++) {\n        matrix.push(tokens.slice(pos, pos + cols).map(Number));\n        pos += cols;\n    }\n    const result = computeAnswer(matrix);\n    console.log(result.join(\" \"));\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return all elements of matrix in clockwise spiral order.\nvector<int> solve(const vector<vector<int>>& matrix) {\n    // Write your solution here\n    return {};\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int rows, cols;\n    if (!(cin >> rows >> cols)) return 0;\n    vector<vector<int>> matrix(rows, vector<int>(cols));\n    for (int r = 0; r < rows; r++) {\n        for (int c = 0; c < cols; c++) cin >> matrix[r][c];\n    }\n    vector<int> result = solve(matrix);\n    for (size_t i = 0; i < result.size(); i++) {\n        if (i > 0) cout << \" \";\n        cout << result[i];\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return all elements of matrix in clockwise spiral order.\n    public static int[] solve(int[][] matrix) {\n        // Write your solution here\n        return new int[0];\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int rows = sc.nextInt();\n        int cols = sc.nextInt();\n        int[][] matrix = new int[rows][cols];\n        for (int r = 0; r < rows; r++) {\n            for (int c = 0; c < cols; c++) matrix[r][c] = sc.nextInt();\n        }\n        int[] result = solve(matrix);\n        StringBuilder out = new StringBuilder();\n        for (int i = 0; i < result.length; i++) {\n            if (i > 0) out.append(\" \");\n            out.append(result[i]);\n        }\n        System.out.println(out.toString());\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return all elements of matrix in clockwise spiral order.\nint solve(int rows, int cols, int* flat_matrix, int* out) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int rows, cols;\n    if (scanf(\"%d %d\", &rows, &cols) != 2) return 0;\n    int total = rows * cols;\n    int* flat_matrix = (int*)malloc((total > 0 ? total : 1) * sizeof(int));\n    for (int i = 0; i < total; i++) scanf(\"%d\", &flat_matrix[i]);\n    int* out = (int*)malloc((total > 0 ? total : 1) * sizeof(int));\n    int out_len = solve(rows, cols, flat_matrix, out);\n    for (int i = 0; i < out_len; i++) {\n        if (i > 0) printf(\" \");\n        printf(\"%d\", out[i]);\n    }\n    printf(\"\\n\");\n    free(flat_matrix);\n    free(out);\n    return 0;\n}\n"
    }
  },
  "coin-denominations-ways": {
    "inputFormat": "First line: n (count of coins). Second line: n coin values. Third line: target amount.",
    "outputFormat": "Print minimum coins needed to make amount, or -1 if impossible.",
    "tests": [
      {
        "id": 1,
        "input": "3\n1 2 5\n11",
        "expectedOutput": "3",
        "hidden": false
      },
      {
        "id": 2,
        "input": "1\n2\n3",
        "expectedOutput": "-1",
        "hidden": false
      },
      {
        "id": 3,
        "input": "1\n1\n0",
        "expectedOutput": "0",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(coins: list[int], amount: int) -> int:\n    \"\"\"Return minimum coins needed to form amount, or -1 if impossible.\"\"\"\n    # Write your solution here\n    return -1\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    coins = [int(x) for x in tokens[1:count + 1]]\n    amount = int(tokens[count + 1])\n    result = compute_answer(coins, amount)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(coins: list[int], amount: int) -> int:\n    \"\"\"Return minimum coins needed to form amount, or -1 if impossible.\"\"\"\n    # Write your solution here\n    return -1\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    coins = [int(x) for x in tokens[1:count + 1]]\n    amount = int(tokens[count + 1])\n    result = compute_answer(coins, amount)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return minimum coins needed to form amount, or -1 if impossible.\nfunction computeAnswer(coins, amount) {\n    // Write your solution here\n    return -1;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const coins = tokens.slice(1, count + 1).map(Number);\n    const amount = parseInt(tokens[count + 1], 10);\n    const result = computeAnswer(coins, amount);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return minimum coins needed to form amount, or -1 if impossible.\nfunction computeAnswer(coins: number[], amount: number): number {\n    // Write your solution here\n    return -1;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const coins = tokens.slice(1, count + 1).map(Number);\n    const amount = parseInt(tokens[count + 1], 10);\n    const result = computeAnswer(coins, amount);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return minimum coins needed to form amount, or -1 if impossible.\nint solve(const vector<int>& coins, int amount) {\n    // Write your solution here\n    return -1;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> coins(count);\n    for (int i = 0; i < count; i++) cin >> coins[i];\n    int amount;\n    if (!(cin >> amount)) return 0;\n    int result = solve(coins, amount);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return minimum coins needed to form amount, or -1 if impossible.\n    public static int solve(int[] coins, int amount) {\n        // Write your solution here\n        return -1;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] coins = new int[count];\n        for (int i = 0; i < count; i++) coins[i] = sc.nextInt();\n        if (!sc.hasNextInt()) return;\n        int amount = sc.nextInt();\n        int result = solve(coins, amount);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return minimum coins needed to form amount, or -1 if impossible.\nint solve(const int* coins, int count, int amount) {\n    // Write your solution here\n    return -1;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* coins = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &coins[i]);\n    int amount;\n    if (scanf(\"%d\", &amount) != 1) { free(coins); return 0; }\n    printf(\"%d\\n\", solve(coins, count, amount));\n    free(coins);\n    return 0;\n}\n"
    }
  },
  "climb-stair-ways": {
    "inputFormat": "A single integer n.",
    "outputFormat": "Print the number of distinct ways to climb to the top.",
    "tests": [
      {
        "id": 1,
        "input": "2",
        "expectedOutput": "2",
        "hidden": false
      },
      {
        "id": 2,
        "input": "3",
        "expectedOutput": "3",
        "hidden": false
      },
      {
        "id": 3,
        "input": "5",
        "expectedOutput": "8",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(n: int) -> int:\n    \"\"\"Return number of distinct ways to climb n stairs.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    n = int(tokens[0])\n    result = compute_answer(n)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(n: int) -> int:\n    \"\"\"Return number of distinct ways to climb n stairs.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    n = int(tokens[0])\n    result = compute_answer(n)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return number of distinct ways to climb n stairs.\nfunction computeAnswer(n) {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const n = parseInt(raw.split(/\\s+/)[0], 10);\n    const result = computeAnswer(n);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return number of distinct ways to climb n stairs.\nfunction computeAnswer(n: number): number {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const n = parseInt(raw.split(/\\s+/)[0], 10);\n    const result = computeAnswer(n);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return number of distinct ways to climb n stairs.\nint solve(int n) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int n;\n    if (!(cin >> n)) return 0;\n    int result = solve(n);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return number of distinct ways to climb n stairs.\n    public static int solve(int n) {\n        // Write your solution here\n        return 0;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int result = solve(n);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n\n// Return number of distinct ways to climb n stairs.\nint solve(int n) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    printf(\"%d\\n\", solve(n));\n    return 0;\n}\n"
    }
  },
  "group-shifted-anagrams": {
    "inputFormat": "First line: integer n. Second line: n space-separated strings.",
    "outputFormat": "Print the count of grouped anagram clusters, followed by space-separated cluster sizes.",
    "tests": [
      {
        "id": 1,
        "input": "6\neat tea tan ate nat bat",
        "expectedOutput": "3\n3 2 1",
        "hidden": false
      },
      {
        "id": 2,
        "input": "1\na",
        "expectedOutput": "1\n1",
        "hidden": false
      },
      {
        "id": 3,
        "input": "2\na b",
        "expectedOutput": "2\n1 1",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(words: list[str]) -> list[int]:\n    \"\"\"Return sorted cluster sizes after grouping anagrams in words.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    words = tokens[1:count + 1]\n    result = compute_answer(words)\n    if result:\n        print(len(result))\n        print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(words: list[str]) -> list[int]:\n    \"\"\"Return sorted cluster sizes after grouping anagrams in words.\"\"\"\n    # Write your solution here\n    return []\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    words = tokens[1:count + 1]\n    result = compute_answer(words)\n    if result:\n        print(len(result))\n        print(\" \".join(str(x) for x in result))\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return sorted cluster sizes after grouping anagrams in words.\nfunction computeAnswer(words) {\n    // Write your solution here\n    return [];\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const words = tokens.slice(1, count + 1);\n    const result = computeAnswer(words);\n    if (result.length > 0) {\n        console.log(result.length);\n        console.log(result.join(\" \"));\n    }\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return sorted cluster sizes after grouping anagrams in words.\nfunction computeAnswer(words: string[]): number[] {\n    // Write your solution here\n    return [];\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const words = tokens.slice(1, count + 1);\n    const result = computeAnswer(words);\n    if (result.length > 0) {\n        console.log(result.length);\n        console.log(result.join(\" \"));\n    }\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return sorted cluster sizes after grouping anagrams in words.\nvector<int> solve(const vector<string>& words) {\n    // Write your solution here\n    return {};\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<string> words(count);\n    for (int i = 0; i < count; i++) cin >> words[i];\n    vector<int> result = solve(words);\n    if (!result.empty()) {\n        cout << result.size() << \"\\n\";\n        for (size_t i = 0; i < result.size(); i++) {\n            if (i > 0) cout << \" \";\n            cout << result[i];\n        }\n        cout << \"\\n\";\n    }\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return sorted cluster sizes after grouping anagrams in words.\n    public static int[] solve(String[] words) {\n        // Write your solution here\n        return new int[0];\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        String[] words = new String[count];\n        for (int i = 0; i < count; i++) words[i] = sc.next();\n        int[] result = solve(words);\n        if (result.length > 0) {\n            System.out.println(result.length);\n            StringBuilder out = new StringBuilder();\n            for (int i = 0; i < result.length; i++) {\n                if (i > 0) out.append(\" \");\n                out.append(result[i]);\n            }\n            System.out.println(out.toString());\n        }\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return sorted cluster sizes after grouping anagrams in words.\nint solve(int count, char words[][105], int* out_sizes) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    char (*words)[105] = malloc((count > 0 ? count : 1) * sizeof(*words));\n    for (int i = 0; i < count; i++) scanf(\"%100s\", words[i]);\n    int* out_sizes = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    int num_clusters = solve(count, words, out_sizes);\n    if (num_clusters > 0) {\n        printf(\"%d\\n\", num_clusters);\n        for (int i = 0; i < num_clusters; i++) {\n            if (i > 0) printf(\" \");\n            printf(\"%d\", out_sizes[i]);\n        }\n        printf(\"\\n\");\n    }\n    free(words);\n    free(out_sizes);\n    return 0;\n}\n"
    }
  },
  "linked-cycle-detection": {
    "inputFormat": "First line: n. Second line: n space-separated next-pointer target indices (or -1 for end).",
    "outputFormat": "Print true if a jump cycle exists, false otherwise.",
    "tests": [
      {
        "id": 1,
        "input": "4\n1 2 0 -1",
        "expectedOutput": "true",
        "hidden": false
      },
      {
        "id": 2,
        "input": "2\n1 -1",
        "expectedOutput": "false",
        "hidden": false
      },
      {
        "id": 3,
        "input": "1\n-1",
        "expectedOutput": "false",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(nextIdx: list[int]) -> bool:\n    \"\"\"Return True/true if nextIdx pointer chain contains a cycle, False/false otherwise.\"\"\"\n    # Write your solution here\n    return False\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nextIdx = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(nextIdx)\n    print(\"true\" if result else \"false\")\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(nextIdx: list[int]) -> bool:\n    \"\"\"Return True/true if nextIdx pointer chain contains a cycle, False/false otherwise.\"\"\"\n    # Write your solution here\n    return False\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    nextIdx = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(nextIdx)\n    print(\"true\" if result else \"false\")\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return True/true if nextIdx pointer chain contains a cycle, False/false otherwise.\nfunction computeAnswer(nextIdx) {\n    // Write your solution here\n    return false;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nextIdx = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(nextIdx);\n    console.log(result ? \"true\" : \"false\");\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return True/true if nextIdx pointer chain contains a cycle, False/false otherwise.\nfunction computeAnswer(nextIdx: number[]): boolean {\n    // Write your solution here\n    return false;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const nextIdx = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(nextIdx);\n    console.log(result ? \"true\" : \"false\");\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return True/true if nextIdx pointer chain contains a cycle, False/false otherwise.\nbool solve(const vector<int>& nextIdx) {\n    // Write your solution here\n    return false;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> nextIdx(count);\n    for (int i = 0; i < count; i++) cin >> nextIdx[i];\n    bool result = solve(nextIdx);\n    cout << (result ? \"true\" : \"false\") << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return True/true if nextIdx pointer chain contains a cycle, False/false otherwise.\n    public static boolean solve(int[] nextIdx) {\n        // Write your solution here\n        return false;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] nextIdx = new int[count];\n        for (int i = 0; i < count; i++) nextIdx[i] = sc.nextInt();\n        boolean result = solve(nextIdx);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return True/true if nextIdx pointer chain contains a cycle, False/false otherwise.\nint solve(const int* nextIdx, int count) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* nextIdx = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &nextIdx[i]);\n    printf(\"%s\\n\", solve(nextIdx, count) ? \"true\" : \"false\");\n    free(nextIdx);\n    return 0;\n}\n"
    }
  },
  "stock-buy-sell-timing": {
    "inputFormat": "First line: integer n. Second line: n space-separated daily stock prices.",
    "outputFormat": "Print the maximum profit integer (or 0 if no profit is possible).",
    "tests": [
      {
        "id": 1,
        "input": "6\n7 1 5 3 6 4",
        "expectedOutput": "5",
        "hidden": false
      },
      {
        "id": 2,
        "input": "5\n7 6 4 3 1",
        "expectedOutput": "0",
        "hidden": false
      },
      {
        "id": 3,
        "input": "2\n2 4",
        "expectedOutput": "2",
        "hidden": false
      }
    ],
    "starterTemplates": {
      "python3": "import sys\n\n\ndef compute_answer(prices: list[int]) -> int:\n    \"\"\"Return the maximum profit from one buy and one sell in prices.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    prices = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(prices)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "python": "import sys\n\n\ndef compute_answer(prices: list[int]) -> int:\n    \"\"\"Return the maximum profit from one buy and one sell in prices.\"\"\"\n    # Write your solution here\n    return 0\n\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    count = int(tokens[0])\n    prices = [int(x) for x in tokens[1:count + 1]]\n    result = compute_answer(prices)\n    print(result)\n\n\nif __name__ == \"__main__\":\n    solve()\n",
      "javascript": "const fs = require(\"fs\");\n\n// Return the maximum profit from one buy and one sell in prices.\nfunction computeAnswer(prices) {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const prices = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(prices);\n    console.log(result);\n}\n\nsolve();\n",
      "typescript": "declare const require: any;\nconst fs = require(\"fs\");\n\n// Return the maximum profit from one buy and one sell in prices.\nfunction computeAnswer(prices: number[]): number {\n    // Write your solution here\n    return 0;\n}\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const tokens = raw.split(/\\s+/);\n    const count = parseInt(tokens[0], 10);\n    const prices = tokens.slice(1, count + 1).map(Number);\n    const result = computeAnswer(prices);\n    console.log(result);\n}\n\nsolve();\n",
      "cpp": "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Return the maximum profit from one buy and one sell in prices.\nint solve(const vector<int>& prices) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int count;\n    if (!(cin >> count)) return 0;\n    vector<int> prices(count);\n    for (int i = 0; i < count; i++) cin >> prices[i];\n    int result = solve(prices);\n    cout << result << \"\\n\";\n    return 0;\n}\n",
      "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    // Return the maximum profit from one buy and one sell in prices.\n    public static int solve(int[] prices) {\n        // Write your solution here\n        return 0;\n    }\n\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int count = sc.nextInt();\n        int[] prices = new int[count];\n        for (int i = 0; i < count; i++) prices[i] = sc.nextInt();\n        int result = solve(prices);\n        System.out.println(result);\n    }\n}\n",
      "c": "#include <stdio.h>\n#include <stdlib.h>\n\n// Return the maximum profit from one buy and one sell in prices.\nint solve(const int* prices, int count) {\n    // Write your solution here\n    return 0;\n}\n\nint main() {\n    int count;\n    if (scanf(\"%d\", &count) != 1) return 0;\n    int* prices = (int*)malloc((count > 0 ? count : 1) * sizeof(int));\n    for (int i = 0; i < count; i++) scanf(\"%d\", &prices[i]);\n    printf(\"%d\\n\", solve(prices, count));\n    free(prices);\n    return 0;\n}\n"
    }
  }
};

export function getProblemIOSpec(slug: string): ProblemIOSpec | undefined {
  return PROBLEM_IO_SPECS[slug];
}
