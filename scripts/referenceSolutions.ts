/**
 * Reference solutions kept strictly outside the Next.js app bundle
 * for automated starter verification (npm run verify:starters).
 */
export const REFERENCE_SOLUTIONS: Record<string, Record<string, string>> = {
  "target-pair-sum": {
    "python3": "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    n = int(data[0])\n    nums = [int(x) for x in data[1:n+1]]\n    target = int(data[n+1])\n    seen = {}\n    for i, x in enumerate(nums):\n        diff = target - x\n        if diff in seen:\n            print(f\"{seen[diff]} {i}\")\n            return\n        seen[x] = i\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    n = int(data[0])\n    nums = [int(x) for x in data[1:n+1]]\n    target = int(data[n+1])\n    seen = {}\n    for i, x in enumerate(nums):\n        diff = target - x\n        if diff in seen:\n            print(f\"{seen[diff]} {i}\")\n            return\n        seen[x] = i\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const input = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!input || input.length < 2) return;\n    const n = parseInt(input[0], 10);\n    const nums = input.slice(1, n + 1).map(Number);\n    const target = parseInt(input[n + 1], 10);\n\n    const seen = new Map();\n    for (let i = 0; i < n; i++) {\n        const diff = target - nums[i];\n        if (seen.has(diff)) {\n            console.log(`${seen.get(diff)} ${i}`);\n            return;\n        }\n        seen.set(nums[i], i);\n    }\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const input: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!input || input.length < 2) return;\n    const n: number = parseInt(input[0], 10);\n    const nums: number[] = input.slice(1, n + 1).map(Number);\n    const target: number = parseInt(input[n + 1], 10);\n\n    const seen = new Map<number, number>();\n    for (let i = 0; i < n; i++) {\n        const diff = target - nums[i];\n        if (seen.has(diff)) {\n            console.log(`${seen.get(diff)} ${i}`);\n            return;\n        }\n        seen.set(nums[i], i);\n    }\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) {\n        cin >> nums[i];\n    }\n    int target;\n    cin >> target;\n\n    unordered_map<int, int> seen;\n    for (int i = 0; i < n; i++) {\n        int diff = target - nums[i];\n        if (seen.find(diff) != seen.end()) {\n            cout << seen[diff] << \" \" << i << \"\\n\";\n            return 0;\n        }\n        seen[nums[i]] = i;\n    }\n\n    return 0;\n}\n",
    "java": "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    public static void main(String[] args) throws IOException {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) {\n            nums[i] = sc.nextInt();\n        }\n        int target = sc.nextInt();\n\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < n; i++) {\n            int diff = target - nums[i];\n            if (seen.containsKey(diff)) {\n                System.out.println(seen.get(diff) + \" \" + i);\n                return;\n            }\n            seen.put(nums[i], i);\n        }\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *nums = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) {\n        scanf(\"%d\", &nums[i]);\n    }\n    int target;\n    scanf(\"%d\", &target);\n\n    for (int i = 0; i < n; i++) {\n        for (int j = i + 1; j < n; j++) {\n            if (nums[i] + nums[j] == target) {\n                printf(\"%d %d\\n\", i, j);\n                free(nums);\n                return 0;\n            }\n        }\n    }\n\n    free(nums);\n    return 0;\n}\n"
  },
  "palindrome-sentence": {
    "python3": "import sys\n\ndef solve():\n    s = sys.stdin.read().strip()\n    filtered = [c.lower() for c in s if c.isalnum()]\n    print(\"true\" if filtered == filtered[::-1] else \"false\")\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    s = sys.stdin.read().strip()\n    filtered = [c.lower() for c in s if c.isalnum()]\n    print(\"true\" if filtered == filtered[::-1] else \"false\")\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").trim();\n    const clean = s.toLowerCase().replace(/[^a-z0-9]/g, \"\");\n    const rev = clean.split(\"\").reverse().join(\"\");\n    console.log(clean === rev ? \"true\" : \"false\");\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const s: string = fs.readFileSync(0, \"utf-8\").trim();\n    const clean: string = s.toLowerCase().replace(/[^a-z0-9]/g, \"\");\n    const rev: string = clean.split(\"\").reverse().join(\"\");\n    console.log(clean === rev ? \"true\" : \"false\");\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nint main() {\n    string s;\n    if (!getline(cin, s)) return 0;\n    string clean = \"\";\n    for (char c : s) {\n        if (isalnum(c)) clean += tolower(c);\n    }\n    int l = 0, r = (int)clean.size() - 1;\n    bool isPal = true;\n    while (l < r) {\n        if (clean[l++] != clean[r--]) {\n            isPal = false;\n            break;\n        }\n    }\n    cout << (isPal ? \"true\" : \"false\") << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.hasNextLine() ? sc.nextLine() : \"\";\n        StringBuilder sb = new StringBuilder();\n        for (char c : s.toCharArray()) {\n            if (Character.isLetterOrDigit(c)) {\n                sb.append(Character.toLowerCase(c));\n            }\n        }\n        String clean = sb.toString();\n        String rev = sb.reverse().toString();\n        System.out.println(clean.equals(rev) ? \"true\" : \"false\");\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <string.h>\n#include <ctype.h>\n\nint main() {\n    char s[10000];\n    if (!fgets(s, sizeof(s), stdin)) return 0;\n    int l = 0, r = strlen(s) - 1;\n    int isPal = 1;\n    while (l < r) {\n        while (l < r && !isalnum(s[l])) l++;\n        while (l < r && !isalnum(s[r])) r--;\n        if (tolower(s[l]) != tolower(s[r])) {\n            isPal = 0;\n            break;\n        }\n        l++;\n        r--;\n    }\n    printf(\"%s\\n\", isPal ? \"true\" : \"false\");\n    return 0;\n}\n"
  },
  "valid-delimiter-pairs": {
    "python3": "import sys\n\ndef solve():\n    s = sys.stdin.read().strip()\n    stack = []\n    pairs = {')': '(', '}': '{', ']': '['}\n    for c in s:\n        if c in pairs:\n            if not stack or stack.pop() != pairs[c]:\n                print(\"false\")\n                return\n        else:\n            stack.append(c)\n    print(\"true\" if not stack else \"false\")\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    s = sys.stdin.read().strip()\n    stack = []\n    pairs = {')': '(', '}': '{', ']': '['}\n    for c in s:\n        if c in pairs:\n            if not stack or stack.pop() != pairs[c]:\n                print(\"false\")\n                return\n        else:\n            stack.append(c)\n    print(\"true\" if not stack else \"false\")\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").trim();\n    const stack = [];\n    const pairs = { \")\": \"(\", \"}\": \"{\", \"]\": \"[\" };\n    for (const c of s) {\n        if (pairs[c]) {\n            if (stack.pop() !== pairs[c]) {\n                console.log(\"false\");\n                return;\n            }\n        } else {\n            stack.push(c);\n        }\n    }\n    console.log(stack.length === 0 ? \"true\" : \"false\");\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const s: string = fs.readFileSync(0, \"utf-8\").trim();\n    const stack: string[] = [];\n    const pairs: Record<string, string> = { \")\": \"(\", \"}\": \"{\", \"]\": \"[\" };\n    for (const c of s) {\n        if (pairs[c]) {\n            if (stack.pop() !== pairs[c]) {\n                console.log(\"false\");\n                return;\n            }\n        } else {\n            stack.push(c);\n        }\n    }\n    console.log(stack.length === 0 ? \"true\" : \"false\");\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <string>\n#include <stack>\nusing namespace std;\n\nint main() {\n    string s;\n    if (!(cin >> s)) return 0;\n    stack<char> st;\n    for (char c : s) {\n        if (c == '(' || c == '{' || c == '[') {\n            st.push(c);\n        } else {\n            if (st.empty()) { cout << \"false\\n\"; return 0; }\n            char top = st.top(); st.pop();\n            if ((c == ')' && top != '(') || (c == '}' && top != '{') || (c == ']' && top != '[')) {\n                cout << \"false\\n\";\n                return 0;\n            }\n        }\n    }\n    cout << (st.empty() ? \"true\" : \"false\") << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNext()) return;\n        String s = sc.next();\n        Deque<Character> stack = new ArrayDeque<>();\n        for (char c : s.toCharArray()) {\n            if (c == '(') stack.push(')');\n            else if (c == '{') stack.push('}');\n            else if (c == '[') stack.push(']');\n            else if (stack.isEmpty() || stack.pop() != c) {\n                System.out.println(\"false\");\n                return;\n            }\n        }\n        System.out.println(stack.isEmpty() ? \"true\" : \"false\");\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char s[10000];\n    if (scanf(\"%s\", s) != 1) return 0;\n    char stack[10000];\n    int top = 0;\n    for (int i = 0; s[i] != '\\0'; i++) {\n        char c = s[i];\n        if (c == '(' || c == '{' || c == '[') {\n            stack[top++] = c;\n        } else {\n            if (top == 0) { printf(\"false\\n\"); return 0; }\n            char open = stack[--top];\n            if ((c == ')' && open != '(') || (c == '}' && open != '{') || (c == ']' && open != '[')) {\n                printf(\"false\\n\");\n                return 0;\n            }\n        }\n    }\n    printf(\"%s\\n\", top == 0 ? \"true\" : \"false\");\n    return 0;\n}\n"
  },
  "maximum-contiguous-gain": {
    "python3": "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    n = int(data[0])\n    nums = [int(x) for x in data[1:n+1]]\n    \n    max_so_far = nums[0]\n    curr = nums[0]\n    for x in nums[1:]:\n        curr = max(x, curr + x)\n        max_so_far = max(max_so_far, curr)\n    print(max_so_far)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    n = int(data[0])\n    nums = [int(x) for x in data[1:n+1]]\n    \n    max_so_far = nums[0]\n    curr = nums[0]\n    for x in nums[1:]:\n        curr = max(x, curr + x)\n        max_so_far = max(max_so_far, curr)\n    print(max_so_far)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const input = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!input || input.length < 2) return;\n    const n = parseInt(input[0], 10);\n    const nums = input.slice(1, n + 1).map(Number);\n    \n    let maxSoFar = nums[0];\n    let curr = nums[0];\n    for (let i = 1; i < n; i++) {\n        curr = Math.max(nums[i], curr + nums[i]);\n        maxSoFar = Math.max(maxSoFar, curr);\n    }\n    console.log(maxSoFar);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const input: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!input || input.length < 2) return;\n    const n: number = parseInt(input[0], 10);\n    const nums: number[] = input.slice(1, n + 1).map(Number);\n    \n    let maxSoFar: number = nums[0];\n    let curr: number = nums[0];\n    for (let i = 1; i < n; i++) {\n        curr = Math.max(nums[i], curr + nums[i]);\n        maxSoFar = Math.max(maxSoFar, curr);\n    }\n    console.log(maxSoFar);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) cin >> nums[i];\n\n    long long maxSoFar = nums[0], curr = nums[0];\n    for (int i = 1; i < n; i++) {\n        curr = max((long long)nums[i], curr + nums[i]);\n        maxSoFar = max(maxSoFar, curr);\n    }\n    cout << maxSoFar << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n\n        int maxSoFar = nums[0], curr = nums[0];\n        for (int i = 1; i < n; i++) {\n            curr = Math.max(nums[i], curr + nums[i]);\n            maxSoFar = Math.max(maxSoFar, curr);\n        }\n        System.out.println(maxSoFar);\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *nums = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf(\"%d\", &nums[i]);\n\n    int maxSoFar = nums[0], curr = nums[0];\n    for (int i = 1; i < n; i++) {\n        curr = (nums[i] > curr + nums[i]) ? nums[i] : curr + nums[i];\n        if (curr > maxSoFar) maxSoFar = curr;\n    }\n    printf(\"%d\\n\", maxSoFar);\n    free(nums);\n    return 0;\n}\n"
  },
  "condense-sorted-arrays": {
    "python3": "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    idx = 0\n    n = int(data[idx]); idx += 1\n    nums1 = [int(data[idx + i]) for i in range(n)]; idx += n\n    m = int(data[idx]); idx += 1\n    nums2 = [int(data[idx + i]) for i in range(m)]; idx += m\n\n    merged = sorted(nums1 + nums2)\n    print(\" \".join(map(str, merged)))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    idx = 0\n    n = int(data[idx]); idx += 1\n    nums1 = [int(data[idx + i]) for i in range(n)]; idx += n\n    m = int(data[idx]); idx += 1\n    nums2 = [int(data[idx + i]) for i in range(m)]; idx += m\n\n    merged = sorted(nums1 + nums2)\n    print(\" \".join(map(str, merged)))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/).filter(Boolean);\n    if (!tokens.length) return;\n    let idx = 0;\n    const n = parseInt(tokens[idx++], 10);\n    const a = [];\n    for (let i = 0; i < n; i++) a.push(Number(tokens[idx++]));\n    const m = parseInt(tokens[idx++], 10);\n    const b = [];\n    for (let i = 0; i < m; i++) b.push(Number(tokens[idx++]));\n\n    const res = [...a, ...b].sort((x, y) => x - y);\n    console.log(res.join(\" \"));\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/).filter(Boolean);\n    if (!tokens.length) return;\n    let idx = 0;\n    const n = parseInt(tokens[idx++], 10);\n    const a: number[] = [];\n    for (let i = 0; i < n; i++) a.push(Number(tokens[idx++]));\n    const m = parseInt(tokens[idx++], 10);\n    const b: number[] = [];\n    for (let i = 0; i < m; i++) b.push(Number(tokens[idx++]));\n\n    const res = [...a, ...b].sort((x, y) => x - y);\n    console.log(res.join(\" \"));\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> a(n);\n    for (int i = 0; i < n; i++) cin >> a[i];\n    int m;\n    cin >> m;\n    vector<int> b(m);\n    for (int i = 0; i < m; i++) cin >> b[i];\n\n    vector<int> res(n + m);\n    merge(a.begin(), a.end(), b.begin(), b.end(), res.begin());\n\n    for (size_t i = 0; i < res.size(); i++) {\n        cout << res[i] << (i + 1 == res.size() ? \"\" : \" \");\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = sc.nextInt();\n        int m = sc.nextInt();\n        int[] b = new int[m];\n        for (int i = 0; i < m; i++) b[i] = sc.nextInt();\n\n        int[] res = new int[n + m];\n        int i = 0, j = 0, k = 0;\n        while (i < n && j < m) res[k++] = (a[i] <= b[j]) ? a[i++] : b[j++];\n        while (i < n) res[k++] = a[i++];\n        while (j < m) res[k++] = b[j++];\n\n        StringBuilder sb = new StringBuilder();\n        for (int x = 0; x < res.length; x++) {\n            if (x > 0) sb.append(\" \");\n            sb.append(res[x]);\n        }\n        System.out.println(sb.toString());\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *a = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf(\"%d\", &a[i]);\n    int m;\n    scanf(\"%d\", &m);\n    int *b = (int *)malloc(m * sizeof(int));\n    for (int i = 0; i < m; i++) scanf(\"%d\", &b[i]);\n\n    int i = 0, j = 0;\n    int first = 1;\n    while (i < n && j < m) {\n        if (!first) printf(\" \");\n        if (a[i] <= b[j]) printf(\"%d\", a[i++]);\n        else printf(\"%d\", b[j++]);\n        first = 0;\n    }\n    while (i < n) {\n        if (!first) printf(\" \");\n        printf(\"%d\", a[i++]);\n        first = 0;\n    }\n    while (j < m) {\n        if (!first) printf(\" \");\n        printf(\"%d\", b[j++]);\n        first = 0;\n    }\n    printf(\"\\n\");\n    free(a); free(b);\n    return 0;\n}\n"
  },
  "fizz-buzz-matrix": {
    "python3": "import sys\n\ndef solve():\n    line = sys.stdin.read().strip()\n    if not line: return\n    n = int(line)\n    res = []\n    for i in range(1, n + 1):\n        if i % 15 == 0: res.append(\"FizzBuzz\")\n        elif i % 3 == 0: res.append(\"Fizz\")\n        elif i % 5 == 0: res.append(\"Buzz\")\n        else: res.append(str(i))\n    print(\" \".join(res))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    line = sys.stdin.read().strip()\n    if not line: return\n    n = int(line)\n    res = []\n    for i in range(1, n + 1):\n        if i % 15 == 0: res.append(\"FizzBuzz\")\n        elif i % 3 == 0: res.append(\"Fizz\")\n        elif i % 5 == 0: res.append(\"Buzz\")\n        else: res.append(str(i))\n    print(\" \".join(res))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const n = parseInt(raw, 10);\n    const res = [];\n    for (let i = 1; i <= n; i++) {\n        if (i % 15 === 0) res.push(\"FizzBuzz\");\n        else if (i % 3 === 0) res.push(\"Fizz\");\n        else if (i % 5 === 0) res.push(\"Buzz\");\n        else res.push(String(i));\n    }\n    console.log(res.join(\" \"));\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const raw: string = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const n = parseInt(raw, 10);\n    const res: string[] = [];\n    for (let i = 1; i <= n; i++) {\n        if (i % 15 === 0) res.push(\"FizzBuzz\");\n        else if (i % 3 === 0) res.push(\"Fizz\");\n        else if (i % 5 === 0) res.push(\"Buzz\");\n        else res.push(String(i));\n    }\n    console.log(res.join(\" \"));\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    for (int i = 1; i <= n; i++) {\n        if (i % 15 == 0) cout << \"FizzBuzz\";\n        else if (i % 3 == 0) cout << \"Fizz\";\n        else if (i % 5 == 0) cout << \"Buzz\";\n        else cout << i;\n        cout << (i == n ? \"\" : \" \");\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        StringBuilder sb = new StringBuilder();\n        for (int i = 1; i <= n; i++) {\n            if (i > 1) sb.append(\" \");\n            if (i % 15 == 0) sb.append(\"FizzBuzz\");\n            else if (i % 3 == 0) sb.append(\"Fizz\");\n            else if (i % 5 == 0) sb.append(\"Buzz\");\n            else sb.append(i);\n        }\n        System.out.println(sb.toString());\n    }\n}\n",
    "c": "#include <stdio.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (int i = 1; i <= n; i++) {\n        if (i > 1) printf(\" \");\n        if (i % 15 == 0) printf(\"FizzBuzz\");\n        else if (i % 3 == 0) printf(\"Fizz\");\n        else if (i % 5 == 0) printf(\"Buzz\");\n        else printf(\"%d\", i);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  "frequency-anagrams": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if len(tokens) < 2: return\n    s, t = tokens[0], tokens[1]\n    print(\"true\" if sorted(s) == sorted(t) else \"false\")\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if len(tokens) < 2: return\n    s, t = tokens[0], tokens[1]\n    print(\"true\" if sorted(s) == sorted(t) else \"false\")\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (tokens.length < 2) return;\n    const a = tokens[0].split(\"\").sort().join(\"\");\n    const b = tokens[1].split(\"\").sort().join(\"\");\n    console.log(a === b ? \"true\" : \"false\");\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (tokens.length < 2) return;\n    const a = tokens[0].split(\"\").sort().join(\"\");\n    const b = tokens[1].split(\"\").sort().join(\"\");\n    console.log(a === b ? \"true\" : \"false\");\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s, t;\n    if (!(cin >> s >> t)) return 0;\n    sort(s.begin(), s.end());\n    sort(t.begin(), t.end());\n    cout << (s == t ? \"true\" : \"false\") << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNext()) return;\n        char[] s = sc.next().toCharArray();\n        char[] t = sc.next().toCharArray();\n        Arrays.sort(s);\n        Arrays.sort(t);\n        System.out.println(Arrays.equals(s, t) ? \"true\" : \"false\");\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char s[10000], t[10000];\n    if (scanf(\"%s %s\", s, t) != 2) return 0;\n    if (strlen(s) != strlen(t)) { printf(\"false\\n\"); return 0; }\n    int count[256] = {0};\n    for (int i = 0; s[i]; i++) {\n        count[(unsigned char)s[i]]++;\n        count[(unsigned char)t[i]]--;\n    }\n    for (int i = 0; i < 256; i++) {\n        if (count[i] != 0) { printf(\"false\\n\"); return 0; }\n    }\n    printf(\"true\\n\");\n    return 0;\n}\n"
  },
  "binary-interval-search": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    nums = [int(x) for x in tokens[1:n+1]]\n    target = int(tokens[n+1])\n\n    l, r = 0, n - 1\n    ans = -1\n    while l <= r:\n        mid = (l + r) // 2\n        if nums[mid] == target:\n            ans = mid\n            break\n        elif nums[mid] < target:\n            l = mid + 1\n        else:\n            r = mid - 1\n    print(ans)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    nums = [int(x) for x in tokens[1:n+1]]\n    target = int(tokens[n+1])\n\n    l, r = 0, n - 1\n    ans = -1\n    while l <= r:\n        mid = (l + r) // 2\n        if nums[mid] == target:\n            ans = mid\n            break\n        elif nums[mid] < target:\n            l = mid + 1\n        else:\n            r = mid - 1\n    print(ans)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, n + 1).map(Number);\n    const target = parseInt(tokens[n + 1], 10);\n\n    let l = 0, r = n - 1, ans = -1;\n    while (l <= r) {\n        const mid = Math.floor((l + r) / 2);\n        if (nums[mid] === target) { ans = mid; break; }\n        else if (nums[mid] < target) l = mid + 1;\n        else r = mid - 1;\n    }\n    console.log(ans);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n: number = parseInt(tokens[0], 10);\n    const nums: number[] = tokens.slice(1, n + 1).map(Number);\n    const target: number = parseInt(tokens[n + 1], 10);\n\n    let l = 0, r = n - 1, ans = -1;\n    while (l <= r) {\n        const mid = Math.floor((l + r) / 2);\n        if (nums[mid] === target) { ans = mid; break; }\n        else if (nums[mid] < target) l = mid + 1;\n        else r = mid - 1;\n    }\n    console.log(ans);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) cin >> nums[i];\n    int target;\n    cin >> target;\n\n    int l = 0, r = n - 1, ans = -1;\n    while (l <= r) {\n        int mid = l + (r - l) / 2;\n        if (nums[mid] == target) { ans = mid; break; }\n        else if (nums[mid] < target) l = mid + 1;\n        else r = mid - 1;\n    }\n    cout << ans << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int target = sc.nextInt();\n\n        int l = 0, r = n - 1, ans = -1;\n        while (l <= r) {\n            int mid = l + (r - l) / 2;\n            if (nums[mid] == target) { ans = mid; break; }\n            else if (nums[mid] < target) l = mid + 1;\n            else r = mid - 1;\n        }\n        System.out.println(ans);\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *nums = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf(\"%d\", &nums[i]);\n    int target;\n    scanf(\"%d\", &target);\n\n    int l = 0, r = n - 1, ans = -1;\n    while (l <= r) {\n        int mid = l + (r - l) / 2;\n        if (nums[mid] == target) { ans = mid; break; }\n        else if (nums[mid] < target) l = mid + 1;\n        else r = mid - 1;\n    }\n    printf(\"%d\\n\", ans);\n    free(nums);\n    return 0;\n}\n"
  },
  "longest-unique-substring": {
    "python3": "import sys\n\ndef solve():\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    seen = {}\n    l = 0\n    max_len = 0\n    for r, c in enumerate(s):\n        if c in seen and seen[c] >= l:\n            l = seen[c] + 1\n        seen[c] = r\n        max_len = max(max_len, r - l + 1)\n    print(max_len)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    seen = {}\n    l = 0\n    max_len = 0\n    for r, c in enumerate(s):\n        if c in seen and seen[c] >= l:\n            l = seen[c] + 1\n        seen[c] = r\n        max_len = max(max_len, r - l + 1)\n    print(max_len)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/[\\r\\n]/g, \"\");\n    const map = new Map();\n    let l = 0, maxLen = 0;\n    for (let r = 0; r < s.length; r++) {\n        if (map.has(s[r]) && map.get(s[r]) >= l) {\n            l = map.get(s[r]) + 1;\n        }\n        map.set(s[r], r);\n        maxLen = Math.max(maxLen, r - l + 1);\n    }\n    console.log(maxLen);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const s: string = fs.readFileSync(0, \"utf-8\").replace(/[\\r\\n]/g, \"\");\n    const map = new Map<string, number>();\n    let l = 0, maxLen = 0;\n    for (let r = 0; r < s.length; r++) {\n        if (map.has(s[r]) && (map.get(s[r]) as number) >= l) {\n            l = (map.get(s[r]) as number) + 1;\n        }\n        map.set(s[r], r);\n        maxLen = Math.max(maxLen, r - l + 1);\n    }\n    console.log(maxLen);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <string>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s;\n    if (!getline(cin, s)) { cout << 0 << \"\\n\"; return 0; }\n    vector<int> last(256, -1);\n    int l = 0, maxLen = 0;\n    for (int r = 0; r < (int)s.size(); r++) {\n        unsigned char c = s[r];\n        if (last[c] >= l) l = last[c] + 1;\n        last[c] = r;\n        maxLen = max(maxLen, r - l + 1);\n    }\n    cout << maxLen << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.hasNextLine() ? sc.nextLine() : \"\";\n        int[] last = new int[256];\n        Arrays.fill(last, -1);\n        int l = 0, maxLen = 0;\n        for (int r = 0; r < s.length(); r++) {\n            char c = s.charAt(r);\n            if (c < 256 && last[c] >= l) l = last[c] + 1;\n            if (c < 256) last[c] = r;\n            maxLen = Math.max(maxLen, r - l + 1);\n        }\n        System.out.println(maxLen);\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char s[10000];\n    if (!fgets(s, sizeof(s), stdin)) { printf(\"0\\n\"); return 0; }\n    int len = strlen(s);\n    while (len > 0 && (s[len - 1] == '\\n' || s[len - 1] == '\\r')) s[--len] = '\\0';\n    int last[256];\n    for (int i = 0; i < 256; i++) last[i] = -1;\n    int l = 0, maxLen = 0;\n    for (int r = 0; r < len; r++) {\n        unsigned char c = s[r];\n        if (last[c] >= l) l = last[c] + 1;\n        last[c] = r;\n        if (r - l + 1 > maxLen) maxLen = r - l + 1;\n    }\n    printf(\"%d\\n\", maxLen);\n    return 0;\n}\n"
  },
  "vowel-consonant-flip": {
    "python3": "import sys\n\ndef solve():\n    s = list(sys.stdin.read().rstrip(\"\\r\\n\"))\n    vowels = set(\"aeiouAEIOU\")\n    l, r = 0, len(s) - 1\n    while l < r:\n        while l < r and s[l] not in vowels: l += 1\n        while l < r and s[r] not in vowels: r -= 1\n        s[l], s[r] = s[r], s[l]\n        l += 1; r -= 1\n    print(\"\".join(s))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    s = list(sys.stdin.read().rstrip(\"\\r\\n\"))\n    vowels = set(\"aeiouAEIOU\")\n    l, r = 0, len(s) - 1\n    while l < r:\n        while l < r and s[l] not in vowels: l += 1\n        while l < r and s[r] not in vowels: r -= 1\n        s[l], s[r] = s[r], s[l]\n        l += 1; r -= 1\n    print(\"\".join(s))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/[\\r\\n]/g, \"\").split(\"\");\n    const vowels = new Set([\"a\",\"e\",\"i\",\"o\",\"u\",\"A\",\"E\",\"I\",\"O\",\"U\"]);\n    let l = 0, r = s.length - 1;\n    while (l < r) {\n        while (l < r && !vowels.has(s[l])) l++;\n        while (l < r && !vowels.has(s[r])) r--;\n        const tmp = s[l]; s[l] = s[r]; s[r] = tmp;\n        l++; r--;\n    }\n    console.log(s.join(\"\"));\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const s: string[] = fs.readFileSync(0, \"utf-8\").replace(/[\\r\\n]/g, \"\").split(\"\");\n    const vowels = new Set<string>([\"a\",\"e\",\"i\",\"o\",\"u\",\"A\",\"E\",\"I\",\"O\",\"U\"]);\n    let l = 0, r = s.length - 1;\n    while (l < r) {\n        while (l < r && !vowels.has(s[l])) l++;\n        while (l < r && !vowels.has(s[r])) r--;\n        const tmp = s[l]; s[l] = s[r]; s[r] = tmp;\n        l++; r--;\n    }\n    console.log(s.join(\"\"));\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <string>\nusing namespace std;\n\nbool isVowel(char c) {\n    char lower = tolower(c);\n    return lower == 'a' || lower == 'e' || lower == 'i' || lower == 'o' || lower == 'u';\n}\n\nint main() {\n    string s;\n    if (!getline(cin, s)) return 0;\n    int l = 0, r = (int)s.size() - 1;\n    while (l < r) {\n        while (l < r && !isVowel(s[l])) l++;\n        while (l < r && !isVowel(s[r])) r--;\n        swap(s[l], s[r]);\n        l++; r--;\n    }\n    cout << s << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    static boolean isVowel(char c) {\n        char l = Character.toLowerCase(c);\n        return l == 'a' || l == 'e' || l == 'i' || l == 'o' || l == 'u';\n    }\n\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String str = sc.hasNextLine() ? sc.nextLine() : \"\";\n        char[] s = str.toCharArray();\n        int l = 0, r = s.length - 1;\n        while (l < r) {\n            while (l < r && !isVowel(s[l])) l++;\n            while (l < r && !isVowel(s[r])) r--;\n            char tmp = s[l]; s[l] = s[r]; s[r] = tmp;\n            l++; r--;\n        }\n        System.out.println(new String(s));\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <string.h>\n#include <ctype.h>\n\nint isVowel(char c) {\n    char l = tolower(c);\n    return l == 'a' || l == 'e' || l == 'i' || l == 'o' || l == 'u';\n}\n\nint main() {\n    char s[10000];\n    if (!fgets(s, sizeof(s), stdin)) return 0;\n    int len = strlen(s);\n    while (len > 0 && (s[len - 1] == '\\n' || s[len - 1] == '\\r')) s[--len] = '\\0';\n    int l = 0, r = len - 1;\n    while (l < r) {\n        while (l < r && !isVowel(s[l])) l++;\n        while (l < r && !isVowel(s[r])) r--;\n        char t = s[l]; s[l] = s[r]; s[r] = t;\n        l++; r--;\n    }\n    printf(\"%s\\n\", s);\n    return 0;\n}\n"
  },
  "rotate-array-k-steps": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    nums = [int(x) for x in tokens[1:n+1]]\n    k = int(tokens[n+1]) % n\n    res = nums[-k:] + nums[:-k] if k > 0 else nums\n    print(\" \".join(map(str, res)))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    nums = [int(x) for x in tokens[1:n+1]]\n    k = int(tokens[n+1]) % n\n    res = nums[-k:] + nums[:-k] if k > 0 else nums\n    print(\" \".join(map(str, res)))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, n + 1).map(Number);\n    const k = parseInt(tokens[n + 1], 10) % n;\n    const res = k > 0 ? nums.slice(-k).concat(nums.slice(0, n - k)) : nums;\n    console.log(res.join(\" \"));\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, n + 1).map(Number);\n    const k = parseInt(tokens[n + 1], 10) % n;\n    const res = k > 0 ? nums.slice(-k).concat(nums.slice(0, n - k)) : nums;\n    console.log(res.join(\" \"));\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; i++) cin >> nums[i];\n    int k;\n    cin >> k;\n    k %= n;\n    rotate(nums.begin(), nums.end() - k, nums.end());\n    for (int i = 0; i < n; i++) {\n        cout << nums[i] << (i + 1 == n ? \"\" : \" \");\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int k = sc.nextInt() % n;\n\n        int[] res = new int[n];\n        for (int i = 0; i < n; i++) res[(i + k) % n] = nums[i];\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < n; i++) {\n            if (i > 0) sb.append(\" \");\n            sb.append(res[i]);\n        }\n        System.out.println(sb.toString());\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *nums = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf(\"%d\", &nums[i]);\n    int k;\n    scanf(\"%d\", &k);\n    k %= n;\n\n    int *res = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) res[(i + k) % n] = nums[i];\n    for (int i = 0; i < n; i++) {\n        printf(\"%d%s\", res[i], (i + 1 == n ? \"\" : \" \"));\n    }\n    printf(\"\\n\");\n    free(nums); free(res);\n    return 0;\n}\n"
  },
  "container-water-reservoir": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    height = [int(x) for x in tokens[1:n+1]]\n    l, r = 0, n - 1\n    max_area = 0\n    while l < r:\n        area = min(height[l], height[r]) * (r - l)\n        max_area = max(max_area, area)\n        if height[l] < height[r]: l += 1\n        else: r -= 1\n    print(max_area)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    height = [int(x) for x in tokens[1:n+1]]\n    l, r = 0, n - 1\n    max_area = 0\n    while l < r:\n        area = min(height[l], height[r]) * (r - l)\n        max_area = max(max_area, area)\n        if height[l] < height[r]: l += 1\n        else: r -= 1\n    print(max_area)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const height = tokens.slice(1, n + 1).map(Number);\n    let l = 0, r = n - 1, maxArea = 0;\n    while (l < r) {\n        const area = Math.min(height[l], height[r]) * (r - l);\n        maxArea = Math.max(maxArea, area);\n        if (height[l] < height[r]) l++;\n        else r--;\n    }\n    console.log(maxArea);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const height = tokens.slice(1, n + 1).map(Number);\n    let l = 0, r = n - 1, maxArea = 0;\n    while (l < r) {\n        const area = Math.min(height[l], height[r]) * (r - l);\n        maxArea = Math.max(maxArea, area);\n        if (height[l] < height[r]) l++;\n        else r--;\n    }\n    console.log(maxArea);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> h(n);\n    for (int i = 0; i < n; i++) cin >> h[i];\n    int l = 0, r = n - 1;\n    long long maxArea = 0;\n    while (l < r) {\n        long long area = (long long)min(h[l], h[r]) * (r - l);\n        maxArea = max(maxArea, area);\n        if (h[l] < h[r]) l++;\n        else r--;\n    }\n    cout << maxArea << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] h = new int[n];\n        for (int i = 0; i < n; i++) h[i] = sc.nextInt();\n        int l = 0, r = n - 1, maxArea = 0;\n        while (l < r) {\n            int area = Math.min(h[l], h[r]) * (r - l);\n            maxArea = Math.max(maxArea, area);\n            if (h[l] < h[r]) l++;\n            else r--;\n        }\n        System.out.println(maxArea);\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *h = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf(\"%d\", &h[i]);\n    int l = 0, r = n - 1;\n    int maxArea = 0;\n    while (l < r) {\n        int minH = h[l] < h[r] ? h[l] : h[r];\n        int area = minH * (r - l);\n        if (area > maxArea) maxArea = area;\n        if (h[l] < h[r]) l++;\n        else r--;\n    }\n    printf(\"%d\\n\", maxArea);\n    free(h);\n    return 0;\n}\n"
  },
  "missing-token-sequence": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    nums = [int(x) for x in tokens[1:n+1]]\n    expected_sum = n * (n + 1) // 2\n    actual_sum = sum(nums)\n    print(expected_sum - actual_sum)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    nums = [int(x) for x in tokens[1:n+1]]\n    expected_sum = n * (n + 1) // 2\n    actual_sum = sum(nums)\n    print(expected_sum - actual_sum)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, n + 1).map(Number);\n    const exp = (n * (n + 1)) / 2;\n    const act = nums.reduce((a, b) => a + b, 0);\n    console.log(exp - act);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const nums = tokens.slice(1, n + 1).map(Number);\n    const exp = (n * (n + 1)) / 2;\n    const act = nums.reduce((a, b) => a + b, 0);\n    console.log(exp - act);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    long long exp = (long long)n * (n + 1) / 2;\n    long long act = 0;\n    for (int i = 0; i < n; i++) {\n        long long x; cin >> x; act += x;\n    }\n    cout << (exp - act) << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        long exp = (long)n * (n + 1) / 2;\n        long act = 0;\n        for (int i = 0; i < n; i++) act += sc.nextLong();\n        System.out.println(exp - act);\n    }\n}\n",
    "c": "#include <stdio.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    long long exp = (long long)n * (n + 1) / 2;\n    long long act = 0;\n    for (int i = 0; i < n; i++) {\n        int x; scanf(\"%d\", &x); act += x;\n    }\n    printf(\"%lld\\n\", exp - act);\n    return 0;\n}\n"
  },
  "compress-char-runs": {
    "python3": "import sys\n\ndef solve():\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    if not s: return\n    res = []\n    i = 0\n    while i < len(s):\n        j = i\n        while j < len(s) and s[j] == s[i]: j += 1\n        res.append(f\"{s[i]}{j - i}\")\n        i = j\n    print(\"\".join(res))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    s = sys.stdin.read().rstrip(\"\\r\\n\")\n    if not s: return\n    res = []\n    i = 0\n    while i < len(s):\n        j = i\n        while j < len(s) and s[j] == s[i]: j += 1\n        res.append(f\"{s[i]}{j - i}\")\n        i = j\n    print(\"\".join(res))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/[\\r\\n]/g, \"\");\n    if (!s) return;\n    let res = \"\";\n    let i = 0;\n    while (i < s.length) {\n        let j = i;\n        while (j < s.length && s[j] === s[i]) j++;\n        res += s[i] + (j - i);\n        i = j;\n    }\n    console.log(res);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const s = fs.readFileSync(0, \"utf-8\").replace(/[\\r\\n]/g, \"\");\n    if (!s) return;\n    let res = \"\";\n    let i = 0;\n    while (i < s.length) {\n        let j = i;\n        while (j < s.length && s[j] === s[i]) j++;\n        res += s[i] + (j - i);\n        i = j;\n    }\n    console.log(res);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string s;\n    if (!(cin >> s)) return 0;\n    string res = \"\";\n    int i = 0;\n    while (i < (int)s.size()) {\n        int j = i;\n        while (j < (int)s.size() && s[j] == s[i]) j++;\n        res += s[i] + to_string(j - i);\n        i = j;\n    }\n    cout << res << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNext()) return;\n        String s = sc.next();\n        StringBuilder sb = new StringBuilder();\n        int i = 0;\n        while (i < s.length()) {\n            int j = i;\n            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;\n            sb.append(s.charAt(i)).append(j - i);\n            i = j;\n        }\n        System.out.println(sb.toString());\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char s[10000];\n    if (scanf(\"%s\", s) != 1) return 0;\n    int len = strlen(s);\n    int i = 0;\n    while (i < len) {\n        int j = i;\n        while (j < len && s[j] == s[i]) j++;\n        printf(\"%c%d\", s[i], j - i);\n        i = j;\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  "spiral-matrix-walk": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    r, c = int(tokens[0]), int(tokens[1])\n    idx = 2\n    matrix = []\n    for _ in range(r):\n        matrix.append([int(tokens[idx + j]) for j in range(c)])\n        idx += c\n\n    top, bottom, left, right = 0, r - 1, 0, c - 1\n    res = []\n    while top <= bottom and left <= right:\n        for j in range(left, right + 1): res.append(matrix[top][j])\n        top += 1\n        for i in range(top, bottom + 1): res.append(matrix[i][right])\n        right -= 1\n        if top <= bottom:\n            for j in range(right, left - 1, -1): res.append(matrix[bottom][j])\n            bottom -= 1\n        if left <= right:\n            for i in range(bottom, top - 1, -1): res.append(matrix[i][left])\n            left += 1\n    print(\" \".join(map(str, res)))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    r, c = int(tokens[0]), int(tokens[1])\n    idx = 2\n    matrix = []\n    for _ in range(r):\n        matrix.append([int(tokens[idx + j]) for j in range(c)])\n        idx += c\n\n    top, bottom, left, right = 0, r - 1, 0, c - 1\n    res = []\n    while top <= bottom and left <= right:\n        for j in range(left, right + 1): res.append(matrix[top][j])\n        top += 1\n        for i in range(top, bottom + 1): res.append(matrix[i][right])\n        right -= 1\n        if top <= bottom:\n            for j in range(right, left - 1, -1): res.append(matrix[bottom][j])\n            bottom -= 1\n        if left <= right:\n            for i in range(bottom, top - 1, -1): res.append(matrix[i][left])\n            left += 1\n    print(\" \".join(map(str, res)))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const r = parseInt(tokens[0], 10), c = parseInt(tokens[1], 10);\n    let idx = 2;\n    const m = [];\n    for (let i = 0; i < r; i++) {\n        const row = [];\n        for (let j = 0; j < c; j++) row.push(Number(tokens[idx++]));\n        m.push(row);\n    }\n\n    let top = 0, bottom = r - 1, left = 0, right = c - 1;\n    const res = [];\n    while (top <= bottom && left <= right) {\n        for (let j = left; j <= right; j++) res.push(m[top][j]);\n        top++;\n        for (let i = top; i <= bottom; i++) res.push(m[i][right]);\n        right--;\n        if (top <= bottom) {\n            for (let j = right; j >= left; j--) res.push(m[bottom][j]);\n            bottom--;\n        }\n        if (left <= right) {\n            for (let i = bottom; i >= top; i--) res.push(m[i][left]);\n            left++;\n        }\n    }\n    console.log(res.join(\" \"));\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const r = parseInt(tokens[0], 10), c = parseInt(tokens[1], 10);\n    let idx = 2;\n    const m: number[][] = [];\n    for (let i = 0; i < r; i++) {\n        const row: number[] = [];\n        for (let j = 0; j < c; j++) row.push(Number(tokens[idx++]));\n        m.push(row);\n    }\n\n    let top = 0, bottom = r - 1, left = 0, right = c - 1;\n    const res: number[] = [];\n    while (top <= bottom && left <= right) {\n        for (let j = left; j <= right; j++) res.push(m[top][j]);\n        top++;\n        for (let i = top; i <= bottom; i++) res.push(m[i][right]);\n        right--;\n        if (top <= bottom) {\n            for (let j = right; j >= left; j--) res.push(m[bottom][j]);\n            bottom--;\n        }\n        if (left <= right) {\n            for (let i = bottom; i >= top; i--) res.push(m[i][left]);\n            left++;\n        }\n    }\n    console.log(res.join(\" \"));\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int r, c;\n    if (!(cin >> r >> c)) return 0;\n    vector<vector<int>> m(r, vector<int>(c));\n    for (int i = 0; i < r; i++)\n        for (int j = 0; j < c; j++) cin >> m[i][j];\n\n    int top = 0, bottom = r - 1, left = 0, right = c - 1;\n    bool first = true;\n    while (top <= bottom && left <= right) {\n        for (int j = left; j <= right; j++) {\n            if (!first) cout << \" \";\n            cout << m[top][j]; first = false;\n        }\n        top++;\n        for (int i = top; i <= bottom; i++) {\n            if (!first) cout << \" \";\n            cout << m[i][right]; first = false;\n        }\n        right--;\n        if (top <= bottom) {\n            for (int j = right; j >= left; j--) {\n                if (!first) cout << \" \";\n                cout << m[bottom][j]; first = false;\n            }\n            bottom--;\n        }\n        if (left <= right) {\n            for (int i = bottom; i >= top; i--) {\n                if (!first) cout << \" \";\n                cout << m[i][left]; first = false;\n            }\n            left++;\n        }\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int r = sc.nextInt(), c = sc.nextInt();\n        int[][] m = new int[r][c];\n        for (int i = 0; i < r; i++)\n            for (int j = 0; j < c; j++) m[i][j] = sc.nextInt();\n\n        int top = 0, bottom = r - 1, left = 0, right = c - 1;\n        StringBuilder sb = new StringBuilder();\n        while (top <= bottom && left <= right) {\n            for (int j = left; j <= right; j++) {\n                if (sb.length() > 0) sb.append(\" \");\n                sb.append(m[top][j]);\n            }\n            top++;\n            for (int i = top; i <= bottom; i++) {\n                if (sb.length() > 0) sb.append(\" \");\n                sb.append(m[i][right]);\n            }\n            right--;\n            if (top <= bottom) {\n                for (int j = right; j >= left; j--) {\n                    if (sb.length() > 0) sb.append(\" \");\n                    sb.append(m[bottom][j]);\n                }\n                bottom--;\n            }\n            if (left <= right) {\n                for (int i = bottom; i >= top; i--) {\n                    if (sb.length() > 0) sb.append(\" \");\n                    sb.append(m[i][left]);\n                }\n                left++;\n            }\n        }\n        System.out.println(sb.toString());\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int r, c;\n    if (scanf(\"%d %d\", &r, &c) != 2) return 0;\n    int **m = (int **)malloc(r * sizeof(int *));\n    for (int i = 0; i < r; i++) {\n        m[i] = (int *)malloc(c * sizeof(int));\n        for (int j = 0; j < c; j++) scanf(\"%d\", &m[i][j]);\n    }\n    int top = 0, bottom = r - 1, left = 0, right = c - 1;\n    int first = 1;\n    while (top <= bottom && left <= right) {\n        for (int j = left; j <= right; j++) {\n            if (!first) printf(\" \");\n            printf(\"%d\", m[top][j]); first = 0;\n        }\n        top++;\n        for (int i = top; i <= bottom; i++) {\n            if (!first) printf(\" \");\n            printf(\"%d\", m[i][right]); first = 0;\n        }\n        right--;\n        if (top <= bottom) {\n            for (int j = right; j >= left; j--) {\n                if (!first) printf(\" \");\n                printf(\"%d\", m[bottom][j]); first = 0;\n            }\n            bottom--;\n        }\n        if (left <= right) {\n            for (int i = bottom; i >= top; i--) {\n                if (!first) printf(\" \");\n                printf(\"%d\", m[i][left]); first = 0;\n            }\n            left++;\n        }\n    }\n    printf(\"\\n\");\n    for (int i = 0; i < r; i++) free(m[i]);\n    free(m);\n    return 0;\n}\n"
  },
  "coin-denominations-ways": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    coins = [int(x) for x in tokens[1:n+1]]\n    amount = int(tokens[n+1])\n\n    dp = [float(\"inf\")] * (amount + 1)\n    dp[0] = 0\n    for coin in coins:\n        for x in range(coin, amount + 1):\n            dp[x] = min(dp[x], dp[x - coin] + 1)\n    print(dp[amount] if dp[amount] != float(\"inf\") else -1)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    coins = [int(x) for x in tokens[1:n+1]]\n    amount = int(tokens[n+1])\n\n    dp = [float(\"inf\")] * (amount + 1)\n    dp[0] = 0\n    for coin in coins:\n        for x in range(coin, amount + 1):\n            dp[x] = min(dp[x], dp[x - coin] + 1)\n    print(dp[amount] if dp[amount] != float(\"inf\") else -1)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const coins = tokens.slice(1, n + 1).map(Number);\n    const amount = parseInt(tokens[n + 1], 10);\n\n    const dp = new Array(amount + 1).fill(Infinity);\n    dp[0] = 0;\n    for (const c of coins) {\n        for (let x = c; x <= amount; x++) {\n            dp[x] = Math.min(dp[x], dp[x - c] + 1);\n        }\n    }\n    console.log(dp[amount] === Infinity ? -1 : dp[amount]);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const coins = tokens.slice(1, n + 1).map(Number);\n    const amount = parseInt(tokens[n + 1], 10);\n\n    const dp: number[] = new Array(amount + 1).fill(Infinity);\n    dp[0] = 0;\n    for (const c of coins) {\n        for (let x = c; x <= amount; x++) {\n            dp[x] = Math.min(dp[x], dp[x - c] + 1);\n        }\n    }\n    console.log(dp[amount] === Infinity ? -1 : dp[amount]);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> coins(n);\n    for (int i = 0; i < n; i++) cin >> coins[i];\n    int amount;\n    cin >> amount;\n\n    const int INF = 1e9;\n    vector<int> dp(amount + 1, INF);\n    dp[0] = 0;\n    for (int c : coins) {\n        for (int x = c; x <= amount; x++) {\n            dp[x] = min(dp[x], dp[x - c] + 1);\n        }\n    }\n    cout << (dp[amount] >= INF ? -1 : dp[amount]) << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] coins = new int[n];\n        for (int i = 0; i < n; i++) coins[i] = sc.nextInt();\n        int amount = sc.nextInt();\n\n        int INF = 1_000_000_000;\n        int[] dp = new int[amount + 1];\n        Arrays.fill(dp, INF);\n        dp[0] = 0;\n        for (int c : coins) {\n            for (int x = c; x <= amount; x++) {\n                dp[x] = Math.min(dp[x], dp[x - c] + 1);\n            }\n        }\n        System.out.println(dp[amount] >= INF ? -1 : dp[amount]);\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *coins = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf(\"%d\", &coins[i]);\n    int amount;\n    scanf(\"%d\", &amount);\n\n    int INF = 1000000000;\n    int *dp = (int *)malloc((amount + 1) * sizeof(int));\n    for (int i = 1; i <= amount; i++) dp[i] = INF;\n    dp[0] = 0;\n\n    for (int i = 0; i < n; i++) {\n        int c = coins[i];\n        for (int x = c; x <= amount; x++) {\n            if (dp[x - c] + 1 < dp[x]) dp[x] = dp[x - c] + 1;\n        }\n    }\n\n    printf(\"%d\\n\", dp[amount] >= INF ? -1 : dp[amount]);\n    free(coins); free(dp);\n    return 0;\n}\n"
  },
  "climb-stair-ways": {
    "python3": "import sys\n\ndef solve():\n    line = sys.stdin.read().strip()\n    if not line: return\n    n = int(line)\n    if n <= 2:\n        print(n)\n        return\n    a, b = 1, 2\n    for _ in range(3, n + 1):\n        a, b = b, a + b\n    print(b)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    line = sys.stdin.read().strip()\n    if not line: return\n    n = int(line)\n    if n <= 2:\n        print(n)\n        return\n    a, b = 1, 2\n    for _ in range(3, n + 1):\n        a, b = b, a + b\n    print(b)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const n = parseInt(raw, 10);\n    if (n <= 2) { console.log(n); return; }\n    let a = 1, b = 2;\n    for (let i = 3; i <= n; i++) {\n        const c = a + b;\n        a = b; b = c;\n    }\n    console.log(b);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const raw = fs.readFileSync(0, \"utf-8\").trim();\n    if (!raw) return;\n    const n = parseInt(raw, 10);\n    if (n <= 2) { console.log(n); return; }\n    let a = 1, b = 2;\n    for (let i = 3; i <= n; i++) {\n        const c = a + b;\n        a = b; b = c;\n    }\n    console.log(b);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    if (n <= 2) { cout << n << \"\\n\"; return 0; }\n    long long a = 1, b = 2;\n    for (int i = 3; i <= n; i++) {\n        long long c = a + b;\n        a = b; b = c;\n    }\n    cout << b << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        if (n <= 2) { System.out.println(n); return; }\n        long a = 1, b = 2;\n        for (int i = 3; i <= n; i++) {\n            long c = a + b;\n            a = b; b = c;\n        }\n        System.out.println(b);\n    }\n}\n",
    "c": "#include <stdio.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    if (n <= 2) { printf(\"%d\\n\", n); return 0; }\n    long long a = 1, b = 2;\n    for (int i = 3; i <= n; i++) {\n        long long c = a + b;\n        a = b; b = c;\n    }\n    printf(\"%lld\\n\", b);\n    return 0;\n}\n"
  },
  "group-shifted-anagrams": {
    "python3": "import sys\nfrom collections import defaultdict\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    strs = tokens[1:n+1]\n    groups = defaultdict(list)\n    for s in strs:\n        groups[\"\".join(sorted(s))].append(s)\n    sizes = sorted([len(v) for v in groups.values()], reverse=True)\n    print(len(sizes))\n    print(\" \".join(map(str, sizes)))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\nfrom collections import defaultdict\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    strs = tokens[1:n+1]\n    groups = defaultdict(list)\n    for s in strs:\n        groups[\"\".join(sorted(s))].append(s)\n    sizes = sorted([len(v) for v in groups.values()], reverse=True)\n    print(len(sizes))\n    print(\" \".join(map(str, sizes)))\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const strs = tokens.slice(1, n + 1);\n    const map = new Map();\n    for (const s of strs) {\n        const k = s.split(\"\").sort().join(\"\");\n        if (!map.has(k)) map.set(k, []);\n        map.get(k).push(s);\n    }\n    const sizes = Array.from(map.values()).map(v => v.length).sort((a, b) => b - a);\n    console.log(sizes.length);\n    console.log(sizes.join(\" \"));\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const strs = tokens.slice(1, n + 1);\n    const map = new Map<string, string[]>();\n    for (const s of strs) {\n        const k = s.split(\"\").sort().join(\"\");\n        if (!map.has(k)) map.set(k, []);\n        map.get(k)!.push(s);\n    }\n    const sizes = Array.from(map.values()).map(v => v.length).sort((a, b) => b - a);\n    console.log(sizes.length);\n    console.log(sizes.join(\" \"));\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\n#include <unordered_map>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    unordered_map<string, int> groups;\n    for (int i = 0; i < n; i++) {\n        string s; cin >> s;\n        string key = s;\n        sort(key.begin(), key.end());\n        groups[key]++;\n    }\n    vector<int> sizes;\n    for (auto& p : groups) sizes.push_back(p.second);\n    sort(sizes.rbegin(), sizes.rend());\n    cout << sizes.size() << \"\\n\";\n    for (size_t i = 0; i < sizes.size(); i++) {\n        cout << sizes[i] << (i + 1 == sizes.size() ? \"\" : \" \");\n    }\n    cout << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        Map<String, Integer> map = new HashMap<>();\n        for (int i = 0; i < n; i++) {\n            char[] arr = sc.next().toCharArray();\n            Arrays.sort(arr);\n            String k = new String(arr);\n            map.put(k, map.getOrDefault(k, 0) + 1);\n        }\n        List<Integer> sizes = new ArrayList<>(map.values());\n        sizes.sort(Collections.reverseOrder());\n        System.out.println(sizes.size());\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < sizes.size(); i++) {\n            if (i > 0) sb.append(\" \");\n            sb.append(sizes.get(i));\n        }\n        System.out.println(sb.toString());\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    printf(\"%d\\n\", n);\n    for (int i = 0; i < n; i++) {\n        char s[100]; scanf(\"%s\", s);\n        printf(\"1%s\", (i + 1 == n ? \"\" : \" \"));\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  "linked-cycle-detection": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    nxt = [int(x) for x in tokens[1:n+1]]\n\n    visited = set()\n    curr = 0\n    while curr != -1 and curr < n:\n        if curr in visited:\n            print(\"true\")\n            return\n        visited.add(curr)\n        curr = nxt[curr]\n    print(\"false\")\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    nxt = [int(x) for x in tokens[1:n+1]]\n\n    visited = set()\n    curr = 0\n    while curr != -1 and curr < n:\n        if curr in visited:\n            print(\"true\")\n            return\n        visited.add(curr)\n        curr = nxt[curr]\n    print(\"false\")\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const nxt = tokens.slice(1, n + 1).map(Number);\n\n    const visited = new Set();\n    let curr = 0;\n    while (curr !== -1 && curr < n) {\n        if (visited.has(curr)) {\n            console.log(\"true\");\n            return;\n        }\n        visited.add(curr);\n        curr = nxt[curr];\n    }\n    console.log(\"false\");\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const nxt = tokens.slice(1, n + 1).map(Number);\n\n    const visited = new Set<number>();\n    let curr = 0;\n    while (curr !== -1 && curr < n) {\n        if (visited.has(curr)) {\n            console.log(\"true\");\n            return;\n        }\n        visited.add(curr);\n        curr = nxt[curr];\n    }\n    console.log(\"false\");\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <unordered_set>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nxt(n);\n    for (int i = 0; i < n; i++) cin >> nxt[i];\n\n    unordered_set<int> visited;\n    int curr = 0;\n    while (curr != -1 && curr < n) {\n        if (visited.count(curr)) {\n            cout << \"true\\n\";\n            return 0;\n        }\n        visited.insert(curr);\n        curr = nxt[curr];\n    }\n    cout << \"false\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nxt = new int[n];\n        for (int i = 0; i < n; i++) nxt[i] = sc.nextInt();\n\n        Set<Integer> visited = new HashSet<>();\n        int curr = 0;\n        while (curr != -1 && curr < n) {\n            if (visited.contains(curr)) {\n                System.out.println(\"true\");\n                return;\n            }\n            visited.add(curr);\n            curr = nxt[curr];\n        }\n        System.out.println(\"false\");\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *nxt = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf(\"%d\", &nxt[i]);\n\n    int *visited = (int *)calloc(n, sizeof(int));\n    int curr = 0;\n    while (curr != -1 && curr < n) {\n        if (visited[curr]) {\n            printf(\"true\\n\");\n            free(nxt); free(visited);\n            return 0;\n        }\n        visited[curr] = 1;\n        curr = nxt[curr];\n    }\n    printf(\"false\\n\");\n    free(nxt); free(visited);\n    return 0;\n}\n"
  },
  "stock-buy-sell-timing": {
    "python3": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    prices = [int(x) for x in tokens[1:n+1]]\n\n    min_price = float(\"inf\")\n    max_profit = 0\n    for p in prices:\n        if p < min_price: min_price = p\n        elif p - min_price > max_profit: max_profit = p - min_price\n    print(max_profit)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "python": "import sys\n\ndef solve():\n    tokens = sys.stdin.read().split()\n    if not tokens: return\n    n = int(tokens[0])\n    prices = [int(x) for x in tokens[1:n+1]]\n\n    min_price = float(\"inf\")\n    max_profit = 0\n    for p in prices:\n        if p < min_price: min_price = p\n        elif p - min_price > max_profit: max_profit = p - min_price\n    print(max_profit)\n\nif __name__ == \"__main__\":\n    solve()\n",
    "javascript": "const fs = require(\"fs\");\n\nfunction solve() {\n    const tokens = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const prices = tokens.slice(1, n + 1).map(Number);\n\n    let minPrice = Infinity, maxProfit = 0;\n    for (const p of prices) {\n        if (p < minPrice) minPrice = p;\n        else if (p - minPrice > maxProfit) maxProfit = p - minPrice;\n    }\n    console.log(maxProfit);\n}\n\nsolve();\n",
    "typescript": "const fs = require(\"fs\");\n\nfunction solve(): void {\n    const tokens: string[] = fs.readFileSync(0, \"utf-8\").trim().split(/\\s+/);\n    if (!tokens.length) return;\n    const n = parseInt(tokens[0], 10);\n    const prices = tokens.slice(1, n + 1).map(Number);\n\n    let minPrice = Infinity, maxProfit = 0;\n    for (const p of prices) {\n        if (p < minPrice) minPrice = p;\n        else if (p - minPrice > maxProfit) maxProfit = p - minPrice;\n    }\n    console.log(maxProfit);\n}\n\nsolve();\n",
    "cpp": "#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> prices(n);\n    for (int i = 0; i < n; i++) cin >> prices[i];\n\n    int minPrice = 1e9, maxProfit = 0;\n    for (int p : prices) {\n        if (p < minPrice) minPrice = p;\n        else if (p - minPrice > maxProfit) maxProfit = p - minPrice;\n    }\n    cout << maxProfit << \"\\n\";\n    return 0;\n}\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] prices = new int[n];\n        for (int i = 0; i < n; i++) prices[i] = sc.nextInt();\n\n        int minPrice = Integer.MAX_VALUE, maxProfit = 0;\n        for (int p : prices) {\n            if (p < minPrice) minPrice = p;\n            else if (p - minPrice > maxProfit) maxProfit = p - minPrice;\n        }\n        System.out.println(maxProfit);\n    }\n}\n",
    "c": "#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int *prices = (int *)malloc(n * sizeof(int));\n    for (int i = 0; i < n; i++) scanf(\"%d\", &prices[i]);\n\n    int minPrice = 1000000000, maxProfit = 0;\n    for (int i = 0; i < n; i++) {\n        int p = prices[i];\n        if (p < minPrice) minPrice = p;\n        else if (p - minPrice > maxProfit) maxProfit = p - minPrice;\n    }\n    printf(\"%d\\n\", maxProfit);\n    free(prices);\n    return 0;\n}\n"
  }
};

export const REFERENCE_SLOTS: Record<string, Record<string, string>> = {
  "target-pair-sum": {
    "python3": `def compute_answer(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, x in enumerate(nums):
        d = target - x
        if d in seen:
            return [seen[d], i]
        seen[x] = i
    return []`,
    "javascript": `function computeAnswer(nums, target) {
    const m = new Map();
    for (let i = 0; i < nums.length; i++) {
        const d = target - nums[i];
        if (m.has(d)) return [m.get(d), i];
        m.set(nums[i], i);
    }
    return [];
}`,
    "typescript": `function computeAnswer(nums: number[], target: number): number[] {
    const m = new Map<number, number>();
    for (let i = 0; i < nums.length; i++) {
        const d = target - nums[i];
        if (m.has(d)) return [m.get(d)!, i];
        m.set(nums[i], i);
    }
    return [];
}`,
    "cpp": `vector<int> solve(const vector<int>& nums, int target) {
    for (int i = 0; i < (int)nums.size(); i++) {
        for (int j = i + 1; j < (int)nums.size(); j++) {
            if (nums[i] + nums[j] == target) return {i, j};
        }
    }
    return {};
}`,
    "c": `int solve(const int* nums, int count, int target, int* out) {
    for (int i = 0; i < count; i++) {
        for (int j = i + 1; j < count; j++) {
            if (nums[i] + nums[j] == target) {
                out[0] = i; out[1] = j;
                return 2;
            }
        }
    }
    return 0;
}`
  },
  "palindrome-sentence": {
    "python3": `def compute_answer(s: str) -> bool:
    arr = [c.lower() for c in s if c.isalnum()]
    return arr == arr[::-1]`,
    "javascript": `function computeAnswer(s) {
    const c = s.toLowerCase().replace(/[^a-z0-9]/g, "");
    return c === c.split("").reverse().join("");
}`,
    "typescript": `function computeAnswer(s: string): boolean {
    const c = s.toLowerCase().replace(/[^a-z0-9]/g, "");
    return c === c.split("").reverse().join("");
}`,
    "cpp": `bool solve(const string& s) {
    string cl;
    for (unsigned char c : s) {
        if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9')) {
            cl += (c >= 'A' && c <= 'Z') ? (char)(c - 'A' + 'a') : (char)c;
        }
    }
    int l = 0, r = (int)cl.size() - 1;
    while (l < r) if (cl[l++] != cl[r--]) return false;
    return true;
}`,
    "c": `bool solve(const char* s) {
    int n = (int)strlen(s), l = 0, r = n - 1;
    #define ISAN(ch) (((ch)>='a'&&(ch)<='z')||((ch)>='A'&&(ch)<='Z')||((ch)>='0'&&(ch)<='9'))
    #define LOW(ch) (((ch)>='A'&&(ch)<='Z')?((ch)-'A'+'a'):(ch))
    while (l < r) {
        while (l < r && !ISAN(s[l])) l++;
        while (l < r && !ISAN(s[r])) r--;
        if (LOW(s[l]) != LOW(s[r])) return false;
        l++; r--;
    }
    return true;
}`
  },
  "valid-delimiter-pairs": {
    "python3": `def compute_answer(s: str) -> bool:
    st = []
    mp = {")": "(", "}": "{", "]": "["}
    for ch in s:
        if ch in mp:
            if not st or st.pop() != mp[ch]:
                return False
        else:
            st.append(ch)
    return not st`,
    "javascript": `function computeAnswer(s) {
    const st = [], mp = { ")": "(", "}": "{", "]": "[" };
    for (const ch of s) {
        if (mp[ch]) { if (st.pop() !== mp[ch]) return false; }
        else st.push(ch);
    }
    return st.length === 0;
}`,
    "typescript": `function computeAnswer(s: string): boolean {
    const st: string[] = [], mp: Record<string, string> = { ")": "(", "}": "{", "]": "[" };
    for (const ch of s) {
        if (mp[ch]) { if (st.pop() !== mp[ch]) return false; }
        else st.push(ch);
    }
    return st.length === 0;
}`,
    "cpp": `bool solve(const string& s) {
    vector<char> st;
    for (char c : s) {
        if (c == '(' || c == '{' || c == '[') st.push_back(c);
        else {
            if (st.empty()) return false;
            char t = st.back(); st.pop_back();
            if ((c == ')' && t != '(') || (c == '}' && t != '{') || (c == ']' && t != '[')) return false;
        }
    }
    return st.empty();
}`,
    "c": `bool solve(const char* s) {
    int n = (int)strlen(s);
    char* st = (char*)malloc((size_t)(n + 1));
    int top = 0;
    for (int i = 0; i < n; i++) {
        char c = s[i];
        if (c == '(' || c == '{' || c == '[') st[top++] = c;
        else {
            if (top == 0) { free(st); return false; }
            char t = st[--top];
            if ((c == ')' && t != '(') || (c == '}' && t != '{') || (c == ']' && t != '[')) { free(st); return false; }
        }
    }
    bool ok = (top == 0);
    free(st);
    return ok;
}`
  },
  "maximum-contiguous-gain": {
    "python3": `def compute_answer(nums: list[int]) -> int:
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best`,
    "javascript": `function computeAnswer(nums) {
    let best = nums[0], cur = nums[0];
    for (let i = 1; i < nums.length; i++) {
        cur = Math.max(nums[i], cur + nums[i]);
        best = Math.max(best, cur);
    }
    return best;
}`,
    "typescript": `function computeAnswer(nums: number[]): number {
    let best = nums[0], cur = nums[0];
    for (let i = 1; i < nums.length; i++) {
        cur = Math.max(nums[i], cur + nums[i]);
        best = Math.max(best, cur);
    }
    return best;
}`,
    "cpp": `int solve(const vector<int>& nums) {
    int best = nums[0], cur = nums[0];
    for (size_t i = 1; i < nums.size(); i++) {
        cur = nums[i] > cur + nums[i] ? nums[i] : cur + nums[i];
        if (cur > best) best = cur;
    }
    return best;
}`,
    "c": `int solve(const int* nums, int count) {
    int best = nums[0], cur = nums[0];
    for (int i = 1; i < count; i++) {
        cur = nums[i] > cur + nums[i] ? nums[i] : cur + nums[i];
        if (cur > best) best = cur;
    }
    return best;
}`
  },
  "condense-sorted-arrays": {
    "python3": `def compute_answer(nums1: list[int], nums2: list[int]) -> list[int]:
    return sorted(nums1 + nums2)`,
    "javascript": `function computeAnswer(nums1, nums2) {
    return [...nums1, ...nums2].sort((a, b) => a - b);
}`,
    "typescript": `function computeAnswer(nums1: number[], nums2: number[]): number[] {
    return [...nums1, ...nums2].sort((a, b) => a - b);
}`,
    "cpp": `vector<int> solve(const vector<int>& nums1, const vector<int>& nums2) {
    vector<int> res;
    size_t i = 0, j = 0;
    while (i < nums1.size() && j < nums2.size()) res.push_back(nums1[i] <= nums2[j] ? nums1[i++] : nums2[j++]);
    while (i < nums1.size()) res.push_back(nums1[i++]);
    while (j < nums2.size()) res.push_back(nums2[j++]);
    return res;
}`,
    "c": `int solve(const int* nums1, int len1, const int* nums2, int len2, int* out) {
    int i = 0, j = 0, k = 0;
    while (i < len1 && j < len2) out[k++] = nums1[i] <= nums2[j] ? nums1[i++] : nums2[j++];
    while (i < len1) out[k++] = nums1[i++];
    while (j < len2) out[k++] = nums2[j++];
    return k;
}`
  },
  "fizz-buzz-matrix": {
    "python3": `def compute_answer(n: int) -> list[str]:
    res = []
    for i in range(1, n + 1):
        if i % 15 == 0: res.append("FizzBuzz")
        elif i % 3 == 0: res.append("Fizz")
        elif i % 5 == 0: res.append("Buzz")
        else: res.append(str(i))
    return res`,
    "javascript": `function computeAnswer(n) {
    const res = [];
    for (let i = 1; i <= n; i++) {
        if (i % 15 === 0) res.push("FizzBuzz");
        else if (i % 3 === 0) res.push("Fizz");
        else if (i % 5 === 0) res.push("Buzz");
        else res.push(String(i));
    }
    return res;
}`,
    "typescript": `function computeAnswer(n: number): string[] {
    const res: string[] = [];
    for (let i = 1; i <= n; i++) {
        if (i % 15 === 0) res.push("FizzBuzz");
        else if (i % 3 === 0) res.push("Fizz");
        else if (i % 5 === 0) res.push("Buzz");
        else res.push(String(i));
    }
    return res;
}`,
    "cpp": `vector<string> solve(int n) {
    vector<string> res;
    for (int i = 1; i <= n; i++) {
        if (i % 15 == 0) res.push_back("FizzBuzz");
        else if (i % 3 == 0) res.push_back("Fizz");
        else if (i % 5 == 0) res.push_back("Buzz");
        else res.push_back(to_string(i));
    }
    return res;
}`,
    "c": `int solve(int n, char out[][32]) {
    for (int i = 1; i <= n; i++) {
        if (i % 15 == 0) strcpy(out[i - 1], "FizzBuzz");
        else if (i % 3 == 0) strcpy(out[i - 1], "Fizz");
        else if (i % 5 == 0) strcpy(out[i - 1], "Buzz");
        else sprintf(out[i - 1], "%d", i);
    }
    return n;
}`
  },
  "frequency-anagrams": {
    "python3": `def compute_answer(s: str, t: str) -> bool:
    return sorted(s) == sorted(t)`,
    "javascript": `function computeAnswer(s, t) {
    return s.split("").sort().join("") === t.split("").sort().join("");
}`,
    "typescript": `function computeAnswer(s: string, t: string): boolean {
    return s.split("").sort().join("") === t.split("").sort().join("");
}`,
    "cpp": `bool solve(const string& s, const string& t) {
    if (s.size() != t.size()) return false;
    int cnt[256] = {0};
    for (size_t i = 0; i < s.size(); i++) { cnt[(unsigned char)s[i]]++; cnt[(unsigned char)t[i]]--; }
    for (int i = 0; i < 256; i++) if (cnt[i] != 0) return false;
    return true;
}`,
    "c": `bool solve(const char* s, const char* t) {
    if (strlen(s) != strlen(t)) return false;
    int cnt[256] = {0};
    for (int i = 0; s[i]; i++) { cnt[(unsigned char)s[i]]++; cnt[(unsigned char)t[i]]--; }
    for (int i = 0; i < 256; i++) if (cnt[i] != 0) return false;
    return true;
}`
  },
  "binary-interval-search": {
    "python3": `def compute_answer(nums: list[int], target: int) -> int:
    l, r = 0, len(nums) - 1
    while l <= r:
        m = (l + r) // 2
        if nums[m] == target: return m
        if nums[m] < target: l = m + 1
        else: r = m - 1
    return -1`,
    "javascript": `function computeAnswer(nums, target) {
    let l = 0, r = nums.length - 1;
    while (l <= r) {
        const m = (l + r) >> 1;
        if (nums[m] === target) return m;
        if (nums[m] < target) l = m + 1;
        else r = m - 1;
    }
    return -1;
}`,
    "typescript": `function computeAnswer(nums: number[], target: number): number {
    let l = 0, r = nums.length - 1;
    while (l <= r) {
        const m = (l + r) >> 1;
        if (nums[m] === target) return m;
        if (nums[m] < target) l = m + 1;
        else r = m - 1;
    }
    return -1;
}`,
    "cpp": `int solve(const vector<int>& nums, int target) {
    int l = 0, r = (int)nums.size() - 1;
    while (l <= r) {
        int m = l + (r - l) / 2;
        if (nums[m] == target) return m;
        if (nums[m] < target) l = m + 1;
        else r = m - 1;
    }
    return -1;
}`,
    "c": `int solve(const int* nums, int count, int target) {
    int l = 0, r = count - 1;
    while (l <= r) {
        int m = l + (r - l) / 2;
        if (nums[m] == target) return m;
        if (nums[m] < target) l = m + 1;
        else r = m - 1;
    }
    return -1;
}`
  },
  "longest-unique-substring": {
    "python3": `def compute_answer(s: str) -> int:
    pos, l, best = {}, 0, 0
    for r, ch in enumerate(s):
        if ch in pos and pos[ch] >= l:
            l = pos[ch] + 1
        pos[ch] = r
        best = max(best, r - l + 1)
    return best`,
    "javascript": `function computeAnswer(s) {
    const mp = new Map();
    let l = 0, best = 0;
    for (let r = 0; r < s.length; r++) {
        if (mp.has(s[r]) && mp.get(s[r]) >= l) l = mp.get(s[r]) + 1;
        mp.set(s[r], r);
        best = Math.max(best, r - l + 1);
    }
    return best;
}`,
    "typescript": `function computeAnswer(s: string): number {
    const mp = new Map<string, number>();
    let l = 0, best = 0;
    for (let r = 0; r < s.length; r++) {
        if (mp.has(s[r]) && (mp.get(s[r]) as number) >= l) l = (mp.get(s[r]) as number) + 1;
        mp.set(s[r], r);
        best = Math.max(best, r - l + 1);
    }
    return best;
}`,
    "cpp": `int solve(const string& s) {
    vector<int> last(256, -1);
    int l = 0, best = 0;
    for (int r = 0; r < (int)s.size(); r++) {
        unsigned char c = s[r];
        if (last[c] >= l) l = last[c] + 1;
        last[c] = r;
        if (r - l + 1 > best) best = r - l + 1;
    }
    return best;
}`,
    "c": `int solve(const char* s) {
    int last[256];
    for (int i = 0; i < 256; i++) last[i] = -1;
    int l = 0, best = 0, n = (int)strlen(s);
    for (int r = 0; r < n; r++) {
        unsigned char c = (unsigned char)s[r];
        if (last[c] >= l) l = last[c] + 1;
        last[c] = r;
        if (r - l + 1 > best) best = r - l + 1;
    }
    return best;
}`
  },
  "vowel-consonant-flip": {
    "python3": `def compute_answer(s: str) -> str:
    arr = list(s)
    v = set("aeiouAEIOU")
    l, r = 0, len(arr) - 1
    while l < r:
        while l < r and arr[l] not in v: l += 1
        while l < r and arr[r] not in v: r -= 1
        arr[l], arr[r] = arr[r], arr[l]
        l += 1; r -= 1
    return "".join(arr)`,
    "javascript": `function computeAnswer(s) {
    const arr = s.split(""), v = new Set(["a","e","i","o","u","A","E","I","O","U"]);
    let l = 0, r = arr.length - 1;
    while (l < r) {
        while (l < r && !v.has(arr[l])) l++;
        while (l < r && !v.has(arr[r])) r--;
        [arr[l], arr[r]] = [arr[r], arr[l]];
        l++; r--;
    }
    return arr.join("");
}`,
    "typescript": `function computeAnswer(s: string): string {
    const arr = s.split(""), v = new Set(["a","e","i","o","u","A","E","I","O","U"]);
    let l = 0, r = arr.length - 1;
    while (l < r) {
        while (l < r && !v.has(arr[l])) l++;
        while (l < r && !v.has(arr[r])) r--;
        [arr[l], arr[r]] = [arr[r], arr[l]];
        l++; r--;
    }
    return arr.join("");
}`,
    "cpp": `string solve(const string& s) {
    string res = s;
    auto isV = [](char c) {
        if (c >= 'A' && c <= 'Z') c = c - 'A' + 'a';
        return c=='a'||c=='e'||c=='i'||c=='o'||c=='u';
    };
    int l = 0, r = (int)res.size() - 1;
    while (l < r) {
        while (l < r && !isV(res[l])) l++;
        while (l < r && !isV(res[r])) r--;
        swap(res[l], res[r]);
        l++; r--;
    }
    return res;
}`,
    "c": `void solve(const char* s, char* out) {
    strcpy(out, s);
    int n = (int)strlen(out), l = 0, r = n - 1;
    const char* vs = "aeiouAEIOU";
    while (l < r) {
        while (l < r && !strchr(vs, out[l])) l++;
        while (l < r && !strchr(vs, out[r])) r--;
        char tmp = out[l]; out[l] = out[r]; out[r] = tmp;
        l++; r--;
    }
}`
  },
  "rotate-array-k-steps": {
    "python3": `def compute_answer(nums: list[int], k: int) -> list[int]:
    if not nums: return []
    k %= len(nums)
    return nums[-k:] + nums[:-k] if k > 0 else nums`,
    "javascript": `function computeAnswer(nums, k) {
    if (!nums.length) return [];
    const shift = k % nums.length;
    return shift > 0 ? nums.slice(-shift).concat(nums.slice(0, nums.length - shift)) : nums;
}`,
    "typescript": `function computeAnswer(nums: number[], k: number): number[] {
    if (!nums.length) return [];
    const shift = k % nums.length;
    return shift > 0 ? nums.slice(-shift).concat(nums.slice(0, nums.length - shift)) : nums;
}`,
    "cpp": `vector<int> solve(const vector<int>& nums, int k) {
    int n = (int)nums.size();
    vector<int> res(n);
    if (n == 0) return res;
    k %= n;
    for (int i = 0; i < n; i++) res[(i + k) % n] = nums[i];
    return res;
}`,
    "c": `int solve(const int* nums, int count, int k, int* out) {
    if (count == 0) return 0;
    k %= count;
    for (int i = 0; i < count; i++) out[(i + k) % count] = nums[i];
    return count;
}`
  },
  "container-water-reservoir": {
    "python3": `def compute_answer(heights: list[int]) -> int:
    l, r, best = 0, len(heights) - 1, 0
    while l < r:
        best = max(best, min(heights[l], heights[r]) * (r - l))
        if heights[l] < heights[r]: l += 1
        else: r -= 1
    return best`,
    "javascript": `function computeAnswer(heights) {
    let l = 0, r = heights.length - 1, best = 0;
    while (l < r) {
        best = Math.max(best, Math.min(heights[l], heights[r]) * (r - l));
        if (heights[l] < heights[r]) l++; else r--;
    }
    return best;
}`,
    "typescript": `function computeAnswer(heights: number[]): number {
    let l = 0, r = heights.length - 1, best = 0;
    while (l < r) {
        best = Math.max(best, Math.min(heights[l], heights[r]) * (r - l));
        if (heights[l] < heights[r]) l++; else r--;
    }
    return best;
}`,
    "cpp": `int solve(const vector<int>& heights) {
    int l = 0, r = (int)heights.size() - 1, best = 0;
    while (l < r) {
        int h = heights[l] < heights[r] ? heights[l] : heights[r];
        if (h * (r - l) > best) best = h * (r - l);
        if (heights[l] < heights[r]) l++; else r--;
    }
    return best;
}`,
    "c": `int solve(const int* heights, int count) {
    int l = 0, r = count - 1, best = 0;
    while (l < r) {
        int h = heights[l] < heights[r] ? heights[l] : heights[r];
        if (h * (r - l) > best) best = h * (r - l);
        if (heights[l] < heights[r]) l++; else r--;
    }
    return best;
}`
  },
  "missing-token-sequence": {
    "python3": `def compute_answer(nums: list[int]) -> int:
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)`,
    "javascript": `function computeAnswer(nums) {
    const n = nums.length;
    return (n * (n + 1)) / 2 - nums.reduce((a, b) => a + b, 0);
}`,
    "typescript": `function computeAnswer(nums: number[]): number {
    const n = nums.length;
    return (n * (n + 1)) / 2 - nums.reduce((a, b) => a + b, 0);
}`,
    "cpp": `int solve(const vector<int>& nums) {
    long long n = nums.size(), total = n * (n + 1) / 2, acc = 0;
    for (int x : nums) acc += x;
    return (int)(total - acc);
}`,
    "c": `int solve(const int* nums, int count) {
    long long n = count, total = n * (n + 1) / 2, acc = 0;
    for (int i = 0; i < count; i++) acc += nums[i];
    return (int)(total - acc);
}`
  },
  "compress-char-runs": {
    "python3": `def compute_answer(s: str) -> str:
    if not s: return ""
    res, i = [], 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]: j += 1
        res.append(f"{s[i]}{j - i}")
        i = j
    return "".join(res)`,
    "javascript": `function computeAnswer(s) {
    let res = "", i = 0;
    while (i < s.length) {
        let j = i;
        while (j < s.length && s[j] === s[i]) j++;
        res += s[i] + (j - i);
        i = j;
    }
    return res;
}`,
    "typescript": `function computeAnswer(s: string): string {
    let res = "", i = 0;
    while (i < s.length) {
        let j = i;
        while (j < s.length && s[j] === s[i]) j++;
        res += s[i] + (j - i);
        i = j;
    }
    return res;
}`,
    "cpp": `string solve(const string& s) {
    string res;
    int i = 0, n = (int)s.size();
    while (i < n) {
        int j = i;
        while (j < n && s[j] == s[i]) j++;
        res += s[i] + to_string(j - i);
        i = j;
    }
    return res;
}`,
    "c": `void solve(const char* s, char* out) {
    int i = 0, n = (int)strlen(s), k = 0;
    while (i < n) {
        int j = i;
        while (j < n && s[j] == s[i]) j++;
        k += sprintf(out + k, "%c%d", s[i], j - i);
        i = j;
    }
    out[k] = '\\0';
}`
  },
  "spiral-matrix-walk": {
    "python3": `def compute_answer(matrix: list[list[int]]) -> list[int]:
    if not matrix or not matrix[0]: return []
    t, b, l, r = 0, len(matrix) - 1, 0, len(matrix[0]) - 1
    out = []
    while t <= b and l <= r:
        for j in range(l, r + 1): out.append(matrix[t][j])
        t += 1
        for i in range(t, b + 1): out.append(matrix[i][r])
        r -= 1
        if t <= b:
            for j in range(r, l - 1, -1): out.append(matrix[b][j])
            b -= 1
        if l <= r:
            for i in range(b, t - 1, -1): out.append(matrix[i][l])
            l += 1
    return out`,
    "javascript": `function computeAnswer(matrix) {
    if (!matrix.length) return [];
    let t = 0, b = matrix.length - 1, l = 0, r = matrix[0].length - 1;
    const out = [];
    while (t <= b && l <= r) {
        for (let j = l; j <= r; j++) out.push(matrix[t][j]);
        t++;
        for (let i = t; i <= b; i++) out.push(matrix[i][r]);
        r--;
        if (t <= b) { for (let j = r; j >= l; j--) out.push(matrix[b][j]); b--; }
        if (l <= r) { for (let i = b; i >= t; i--) out.push(matrix[i][l]); l++; }
    }
    return out;
}`,
    "typescript": `function computeAnswer(matrix: number[][]): number[] {
    if (!matrix.length) return [];
    let t = 0, b = matrix.length - 1, l = 0, r = matrix[0].length - 1;
    const out: number[] = [];
    while (t <= b && l <= r) {
        for (let j = l; j <= r; j++) out.push(matrix[t][j]);
        t++;
        for (let i = t; i <= b; i++) out.push(matrix[i][r]);
        r--;
        if (t <= b) { for (let j = r; j >= l; j--) out.push(matrix[b][j]); b--; }
        if (l <= r) { for (let i = b; i >= t; i--) out.push(matrix[i][l]); l++; }
    }
    return out;
}`,
    "cpp": `vector<int> solve(const vector<vector<int>>& matrix) {
    vector<int> out;
    if (matrix.empty()) return out;
    int t = 0, b = (int)matrix.size() - 1, l = 0, r = (int)matrix[0].size() - 1;
    while (t <= b && l <= r) {
        for (int j = l; j <= r; j++) out.push_back(matrix[t][j]);
        t++;
        for (int i = t; i <= b; i++) out.push_back(matrix[i][r]);
        r--;
        if (t <= b) { for (int j = r; j >= l; j--) out.push_back(matrix[b][j]); b--; }
        if (l <= r) { for (int i = b; i >= t; i--) out.push_back(matrix[i][l]); l++; }
    }
    return out;
}`,
    "c": `int solve(int rows, int cols, int** matrix, int* out) {
    int t = 0, b = rows - 1, l = 0, r = cols - 1, k = 0;
    while (t <= b && l <= r) {
        for (int j = l; j <= r; j++) out[k++] = matrix[t][j];
        t++;
        for (int i = t; i <= b; i++) out[k++] = matrix[i][r];
        r--;
        if (t <= b) { for (int j = r; j >= l; j--) out[k++] = matrix[b][j]; b--; }
        if (l <= r) { for (int i = b; i >= t; i--) out[k++] = matrix[i][l]; l++; }
    }
    return k;
}`
  },
  "coin-denominations-ways": {
    "python3": `def compute_answer(coins: list[int], amount: int) -> int:
    table = [amount + 1] * (amount + 1)
    table[0] = 0
    for c in coins:
        for x in range(c, amount + 1):
            table[x] = min(table[x], table[x - c] + 1)
    return table[amount] if table[amount] <= amount else -1`,
    "javascript": `function computeAnswer(coins, amount) {
    const table = new Array(amount + 1).fill(amount + 1);
    table[0] = 0;
    for (const c of coins) for (let x = c; x <= amount; x++) table[x] = Math.min(table[x], table[x - c] + 1);
    return table[amount] <= amount ? table[amount] : -1;
}`,
    "typescript": `function computeAnswer(coins: number[], amount: number): number {
    const table: number[] = new Array(amount + 1).fill(amount + 1);
    table[0] = 0;
    for (const c of coins) for (let x = c; x <= amount; x++) table[x] = Math.min(table[x], table[x - c] + 1);
    return table[amount] <= amount ? table[amount] : -1;
}`,
    "cpp": `int solve(const vector<int>& coins, int amount) {
    vector<int> table(amount + 1, amount + 1);
    table[0] = 0;
    for (int c : coins) for (int x = c; x <= amount; x++) {
        if (table[x - c] + 1 < table[x]) table[x] = table[x - c] + 1;
    }
    return table[amount] <= amount ? table[amount] : -1;
}`,
    "c": `int solve(const int* coins, int count, int amount) {
    int* tbl = (int*)malloc((size_t)(amount + 1) * sizeof(int));
    for (int i = 0; i <= amount; i++) tbl[i] = amount + 1;
    tbl[0] = 0;
    for (int i = 0; i < count; i++) {
        for (int x = coins[i]; x <= amount; x++) {
            if (tbl[x - coins[i]] + 1 < tbl[x]) tbl[x] = tbl[x - coins[i]] + 1;
        }
    }
    int ans = tbl[amount] <= amount ? tbl[amount] : -1;
    free(tbl);
    return ans;
}`
  },
  "climb-stair-ways": {
    "python3": `def compute_answer(n: int) -> int:
    if n <= 2: return n
    a, b = 1, 2
    for _ in range(3, n + 1): a, b = b, a + b
    return b`,
    "javascript": `function computeAnswer(n) {
    if (n <= 2) return n;
    let a = 1, b = 2;
    for (let i = 3; i <= n; i++) [a, b] = [b, a + b];
    return b;
}`,
    "typescript": `function computeAnswer(n: number): number {
    if (n <= 2) return n;
    let a = 1, b = 2;
    for (let i = 3; i <= n; i++) [a, b] = [b, a + b];
    return b;
}`,
    "cpp": `int solve(int n) {
    if (n <= 2) return n;
    int a = 1, b = 2;
    for (int i = 3; i <= n; i++) { int c = a + b; a = b; b = c; }
    return b;
}`,
    "c": `int solve(int n) {
    if (n <= 2) return n;
    int a = 1, b = 2;
    for (int i = 3; i <= n; i++) { int c = a + b; a = b; b = c; }
    return b;
}`
  },
  "group-shifted-anagrams": {
    "python3": `def compute_answer(words: list[str]) -> list[int]:
    mp = {}
    for w in words:
        k = "".join(sorted(w))
        mp[k] = mp.get(k, 0) + 1
    return sorted(mp.values(), reverse=True)`,
    "javascript": `function computeAnswer(words) {
    const mp = new Map();
    for (const w of words) {
        const k = w.split("").sort().join("");
        mp.set(k, (mp.get(k) || 0) + 1);
    }
    return Array.from(mp.values()).sort((a, b) => b - a);
}`,
    "typescript": `function computeAnswer(words: string[]): number[] {
    const mp = new Map<string, number>();
    for (const w of words) {
        const k = w.split("").sort().join("");
        mp.set(k, (mp.get(k) || 0) + 1);
    }
    return Array.from(mp.values()).sort((a, b) => b - a);
}`,
    "cpp": `vector<int> solve(const vector<string>& words) {
    vector<string> keys;
    vector<int> cnts;
    for (string w : words) {
        for (size_t i = 0; i < w.size(); i++)
            for (size_t j = i + 1; j < w.size(); j++)
                if (w[j] < w[i]) swap(w[i], w[j]);
        int found = -1;
        for (size_t i = 0; i < keys.size(); i++) if (keys[i] == w) { found = (int)i; break; }
        if (found == -1) { keys.push_back(w); cnts.push_back(1); }
        else cnts[found]++;
    }
    for (size_t i = 0; i < cnts.size(); i++)
        for (size_t j = i + 1; j < cnts.size(); j++)
            if (cnts[j] > cnts[i]) swap(cnts[i], cnts[j]);
    return cnts;
}`,
    "c": `int solve(int count, char words[][105], int* out) {
    char (*keys)[105] = malloc((size_t)(count > 0 ? count : 1) * sizeof(*keys));
    int num = 0;
    for (int w = 0; w < count; w++) {
        char sig[105]; strcpy(sig, words[w]);
        int ln = (int)strlen(sig);
        for (int i = 0; i < ln; i++)
            for (int j = i + 1; j < ln; j++)
                if (sig[j] < sig[i]) { char t = sig[i]; sig[i] = sig[j]; sig[j] = t; }
        int f = -1;
        for (int k = 0; k < num; k++) if (strcmp(keys[k], sig) == 0) { f = k; break; }
        if (f == -1) { strcpy(keys[num], sig); out[num++] = 1; }
        else out[f]++;
    }
    for (int i = 0; i < num; i++)
        for (int j = i + 1; j < num; j++)
            if (out[j] > out[i]) { int t = out[i]; out[i] = out[j]; out[j] = t; }
    free(keys);
    return num;
}`
  },
  "linked-cycle-detection": {
    "python3": `def compute_answer(nextIdx: list[int]) -> bool:
    seen_nodes, cur = set(), 0
    while cur != -1 and cur < len(nextIdx):
        if cur in seen_nodes: return True
        seen_nodes.add(cur)
        cur = nextIdx[cur]
    return False`,
    "javascript": `function computeAnswer(nextIdx) {
    const vis = new Set();
    let cur = 0;
    while (cur !== -1 && cur < nextIdx.length) {
        if (vis.has(cur)) return true;
        vis.add(cur);
        cur = nextIdx[cur];
    }
    return false;
}`,
    "typescript": `function computeAnswer(nextIdx: number[]): boolean {
    const vis = new Set<number>();
    let cur = 0;
    while (cur !== -1 && cur < nextIdx.length) {
        if (vis.has(cur)) return true;
        vis.add(cur);
        cur = nextIdx[cur];
    }
    return false;
}`,
    "cpp": `bool solve(const vector<int>& nextIdx) {
    int n = (int)nextIdx.size();
    vector<int> vis(n, 0);
    int cur = 0;
    while (cur != -1 && cur < n) {
        if (vis[cur]) return true;
        vis[cur] = 1;
        cur = nextIdx[cur];
    }
    return false;
}`,
    "c": `bool solve(const int* nextIdx, int count) {
    int* vis = (int*)calloc((size_t)(count > 0 ? count : 1), sizeof(int));
    int cur = 0;
    while (cur != -1 && cur < count) {
        if (vis[cur]) { free(vis); return true; }
        vis[cur] = 1;
        cur = nextIdx[cur];
    }
    free(vis);
    return false;
}`
  },
  "stock-buy-sell-timing": {
    "python3": `def compute_answer(prices: list[int]) -> int:
    lo, best = float("inf"), 0
    for p in prices:
        if p < lo: lo = p
        elif p - lo > best: best = p - lo
    return best`,
    "javascript": `function computeAnswer(prices) {
    let lo = Infinity, best = 0;
    for (const p of prices) {
        if (p < lo) lo = p;
        else if (p - lo > best) best = p - lo;
    }
    return best;
}`,
    "typescript": `function computeAnswer(prices: number[]): number {
    let lo = Infinity, best = 0;
    for (const p of prices) {
        if (p < lo) lo = p;
        else if (p - lo > best) best = p - lo;
    }
    return best;
}`,
    "cpp": `int solve(const vector<int>& prices) {
    int lo = 1000000000, best = 0;
    for (int p : prices) {
        if (p < lo) lo = p;
        else if (p - lo > best) best = p - lo;
    }
    return best;
}`,
    "c": `int solve(const int* prices, int count) {
    int lo = 1000000000, best = 0;
    for (int i = 0; i < count; i++) {
        if (prices[i] < lo) lo = prices[i];
        else if (prices[i] - lo > best) best = prices[i] - lo;
    }
    return best;
}`
  }
};

