export type IOParamType = "int" | "string" | "int[]" | "string[]" | "int[][]";
export type IOReturnType = "int" | "bool" | "string" | "int[]" | "string[]" | "int_clusters";

export type IOInputMode =
  | "single_int"
  | "single_line_string"
  | "single_token_string"
  | "two_token_strings"
  | "count_and_int_array"
  | "count_int_array_and_int"
  | "two_counted_int_arrays"
  | "count_and_string_array"
  | "matrix_int";

export interface ProblemIOSchema {
  inputMode: IOInputMode;
  params: Array<{ name: string; type: IOParamType }>;
  returnType: IOReturnType;
  doc: string;
}

export interface StarterTemplateParts {
  head: string;
  slot: string;
  tail: string;
  fullCode: string;
  hasLockableRegions: boolean;
  /** Character offset inside `slot` where the cursor should start (inside the stub body). */
  cursorOffsetInSlot: number;
}

export const STRUCTURED_IO_LANGUAGES = new Set<string>([
  "python3",
  "python",
  "javascript",
  "typescript",
  "cpp",
  "java",
  "c",
  "go",
  "rust",
  "csharp",
  "kotlin",
  "swift",
  "ruby",
  "php",
  "dart",
  "perl",
  "lua",
  "haskell",
]);

function computeCursorOffsetInSlot(slot: string): number {
  const markerIdx = slot.indexOf("Write your solution here");
  if (markerIdx === -1) return 0;
  const lineEnd = slot.indexOf("\n", markerIdx);
  return lineEnd === -1 ? slot.length : lineEnd;
}

function finalizeParts(head: string, slot: string, tail: string): StarterTemplateParts {
  const fullCode = head + slot + tail;
  return {
    head,
    slot,
    tail,
    fullCode,
    hasLockableRegions: head.length > 0 || tail.length > 0,
    cursorOffsetInSlot: computeCursorOffsetInSlot(slot),
  };
}

// ============================================================================
// Python 3 / Python
// ============================================================================
function pyType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int":
      return "int";
    case "bool":
      return "bool";
    case "string":
      return "str";
    case "int[]":
    case "int_clusters":
      return "list[int]";
    case "string[]":
      return "list[str]";
    case "int[][]":
      return "list[list[int]]";
  }
}

function pyDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "0";
    case "bool":
      return "False";
    case "string":
      return '""';
    case "int[]":
    case "string[]":
    case "int_clusters":
      return "[]";
  }
}

function buildPythonParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "import sys\n\n\n";
  const args = schema.params.map((p) => `${p.name}: ${pyType(p.type)}`).join(", ");
  const ret = pyType(schema.returnType);
  const slot =
    `def compute_answer(${args}) -> ${ret}:\n` +
    `    """${schema.doc}"""\n` +
    `    # Write your solution here\n` +
    `    return ${pyDefaultReturn(schema.returnType)}`;

  let readerLines: string[] = [];
  const callArgs = schema.params.map((p) => p.name).join(", ");
  switch (schema.inputMode) {
    case "single_int": {
      const p0 = schema.params[0].name;
      readerLines = [
        "    tokens = sys.stdin.read().split()",
        "    if not tokens:",
        "        return",
        `    ${p0} = int(tokens[0])`,
      ];
      break;
    }
    case "single_line_string":
    case "single_token_string": {
      const p0 = schema.params[0].name;
      readerLines = [`    ${p0} = sys.stdin.read().rstrip("\\r\\n")`];
      break;
    }
    case "two_token_strings": {
      const [p0, p1] = schema.params;
      readerLines = [
        "    tokens = sys.stdin.read().split()",
        "    if len(tokens) < 2:",
        "        return",
        `    ${p0.name}, ${p1.name} = tokens[0], tokens[1]`,
      ];
      break;
    }
    case "count_and_int_array": {
      const p0 = schema.params[0].name;
      readerLines = [
        "    tokens = sys.stdin.read().split()",
        "    if not tokens:",
        "        return",
        "    count = int(tokens[0])",
        `    ${p0} = [int(x) for x in tokens[1:count + 1]]`,
      ];
      break;
    }
    case "count_int_array_and_int": {
      const [p0, p1] = schema.params;
      readerLines = [
        "    tokens = sys.stdin.read().split()",
        "    if not tokens:",
        "        return",
        "    count = int(tokens[0])",
        `    ${p0.name} = [int(x) for x in tokens[1:count + 1]]`,
        `    ${p1.name} = int(tokens[count + 1])`,
      ];
      break;
    }
    case "two_counted_int_arrays": {
      const [p0, p1] = schema.params;
      readerLines = [
        "    tokens = sys.stdin.read().split()",
        "    if not tokens:",
        "        return",
        "    pos = 0",
        "    len1 = int(tokens[pos]); pos += 1",
        `    ${p0.name} = [int(x) for x in tokens[pos:pos + len1]]; pos += len1`,
        "    len2 = int(tokens[pos]); pos += 1",
        `    ${p1.name} = [int(x) for x in tokens[pos:pos + len2]]`,
      ];
      break;
    }
    case "count_and_string_array": {
      const p0 = schema.params[0].name;
      readerLines = [
        "    tokens = sys.stdin.read().split()",
        "    if not tokens:",
        "        return",
        "    count = int(tokens[0])",
        `    ${p0} = tokens[1:count + 1]`,
      ];
      break;
    }
    case "matrix_int": {
      const p0 = schema.params[0].name;
      readerLines = [
        "    tokens = sys.stdin.read().split()",
        "    if len(tokens) < 2:",
        "        return",
        "    rows, cols = int(tokens[0]), int(tokens[1])",
        "    pos = 2",
        `    ${p0} = []`,
        "    for _ in range(rows):",
        `        ${p0}.append([int(tokens[pos + j]) for j in range(cols)])`,
        "        pos += cols",
      ];
      break;
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
      printLines = ["    print(result)"];
      break;
    case "bool":
      printLines = ['    print("true" if result else "false")'];
      break;
    case "int[]":
    case "string[]":
      printLines = ['    print(" ".join(str(x) for x in result))'];
      break;
    case "int_clusters":
      printLines = [
        "    if result:",
        "        print(len(result))",
        '        print(" ".join(str(x) for x in result))',
      ];
      break;
  }

  const tail =
    `\n\n\ndef solve() -> None:\n` +
    readerLines.join("\n") +
    `\n    result = compute_answer(${callArgs})\n` +
    printLines.join("\n") +
    `\n\n\nif __name__ == "__main__":\n    solve()\n`;

  return finalizeParts(head, slot, tail);
}

// ============================================================================
// JavaScript / TypeScript
// ============================================================================
function tsType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int":
      return "number";
    case "bool":
      return "boolean";
    case "string":
      return "string";
    case "int[]":
    case "int_clusters":
      return "number[]";
    case "string[]":
      return "string[]";
    case "int[][]":
      return "number[][]";
  }
}

function jsDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "0";
    case "bool":
      return "false";
    case "string":
      return '""';
    case "int[]":
    case "string[]":
    case "int_clusters":
      return "[]";
  }
}

function buildJsTsParts(schema: ProblemIOSchema, isTs: boolean): StarterTemplateParts {
  const head = isTs
    ? 'declare const require: any;\nconst fs = require("fs");\n\n'
    : 'const fs = require("fs");\n\n';
  const args = schema.params
    .map((p) => (isTs ? `${p.name}: ${tsType(p.type)}` : p.name))
    .join(", ");
  const retAnno = isTs ? `: ${tsType(schema.returnType)}` : "";
  const slot =
    `// ${schema.doc}\n` +
    `function computeAnswer(${args})${retAnno} {\n` +
    `    // Write your solution here\n` +
    `    return ${jsDefaultReturn(schema.returnType)};\n` +
    `}`;

  const rawDecl = isTs ? "const raw: string" : "const raw";
  const tokDecl = isTs ? "const tokens: string[]" : "const tokens";
  const callArgs = schema.params.map((p) => p.name).join(", ");
  let readerLines: string[] = [];

  switch (schema.inputMode) {
    case "single_int": {
      const p0 = schema.params[0].name;
      readerLines = [
        `    ${rawDecl} = fs.readFileSync(0, "utf-8").trim();`,
        "    if (!raw) return;",
        `    const ${p0} = parseInt(raw, 10);`,
      ];
      break;
    }
    case "single_line_string":
    case "single_token_string": {
      const p0 = schema.params[0].name;
      readerLines = [
        `    const ${p0}${isTs ? ": string" : ""} = fs.readFileSync(0, "utf-8").replace(/\\r?\\n$/, "");`,
      ];
      break;
    }
    case "two_token_strings": {
      const [p0, p1] = schema.params;
      readerLines = [
        `    ${rawDecl} = fs.readFileSync(0, "utf-8").trim();`,
        "    if (!raw) return;",
        `    ${tokDecl} = raw.split(/\\s+/);`,
        "    if (tokens.length < 2) return;",
        `    const ${p0.name} = tokens[0], ${p1.name} = tokens[1];`,
      ];
      break;
    }
    case "count_and_int_array": {
      const p0 = schema.params[0].name;
      readerLines = [
        `    ${rawDecl} = fs.readFileSync(0, "utf-8").trim();`,
        "    if (!raw) return;",
        `    ${tokDecl} = raw.split(/\\s+/);`,
        "    const count = parseInt(tokens[0], 10);",
        `    const ${p0}${isTs ? ": number[]" : ""} = tokens.slice(1, count + 1).map(Number);`,
      ];
      break;
    }
    case "count_int_array_and_int": {
      const [p0, p1] = schema.params;
      readerLines = [
        `    ${rawDecl} = fs.readFileSync(0, "utf-8").trim();`,
        "    if (!raw) return;",
        `    ${tokDecl} = raw.split(/\\s+/);`,
        "    const count = parseInt(tokens[0], 10);",
        `    const ${p0.name}${isTs ? ": number[]" : ""} = tokens.slice(1, count + 1).map(Number);`,
        `    const ${p1.name} = parseInt(tokens[count + 1], 10);`,
      ];
      break;
    }
    case "two_counted_int_arrays": {
      const [p0, p1] = schema.params;
      readerLines = [
        `    ${rawDecl} = fs.readFileSync(0, "utf-8").trim();`,
        "    if (!raw) return;",
        `    ${tokDecl} = raw.split(/\\s+/);`,
        "    let pos = 0;",
        "    const len1 = parseInt(tokens[pos++], 10);",
        `    const ${p0.name}${isTs ? ": number[]" : ""} = tokens.slice(pos, pos + len1).map(Number);`,
        "    pos += len1;",
        "    const len2 = parseInt(tokens[pos++], 10);",
        `    const ${p1.name}${isTs ? ": number[]" : ""} = tokens.slice(pos, pos + len2).map(Number);`,
      ];
      break;
    }
    case "count_and_string_array": {
      const p0 = schema.params[0].name;
      readerLines = [
        `    ${rawDecl} = fs.readFileSync(0, "utf-8").trim();`,
        "    if (!raw) return;",
        `    ${tokDecl} = raw.split(/\\s+/);`,
        "    const count = parseInt(tokens[0], 10);",
        `    const ${p0}${isTs ? ": string[]" : ""} = tokens.slice(1, count + 1);`,
      ];
      break;
    }
    case "matrix_int": {
      const p0 = schema.params[0].name;
      readerLines = [
        `    ${rawDecl} = fs.readFileSync(0, "utf-8").trim();`,
        "    if (!raw) return;",
        `    ${tokDecl} = raw.split(/\\s+/);`,
        "    const rows = parseInt(tokens[0], 10), cols = parseInt(tokens[1], 10);",
        "    let pos = 2;",
        `    const ${p0}${isTs ? ": number[][]" : ""} = [];`,
        "    for (let r = 0; r < rows; r++) {",
        `        const row${isTs ? ": number[]" : ""} = [];`,
        "        for (let c = 0; c < cols; c++) row.push(Number(tokens[pos++]));",
        `        ${p0}.push(row);`,
        "    }",
      ];
      break;
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
      printLines = ["    console.log(result);"];
      break;
    case "bool":
      printLines = ['    console.log(result ? "true" : "false");'];
      break;
    case "int[]":
    case "string[]":
      printLines = ['    console.log(result.join(" "));'];
      break;
    case "int_clusters":
      printLines = [
        "    if (result.length > 0) {",
        "        console.log(result.length);",
        '        console.log(result.join(" "));',
        "    }",
      ];
      break;
  }

  const tail =
    `\n\nfunction solve()${isTs ? ": void" : ""} {\n` +
    readerLines.join("\n") +
    `\n    const result = computeAnswer(${callArgs});\n` +
    printLines.join("\n") +
    `\n}\n\nsolve();\n`;

  return finalizeParts(head, slot, tail);
}

// ============================================================================
// C++
// ============================================================================
function cppParamType(t: IOParamType): string {
  switch (t) {
    case "int":
      return "int";
    case "string":
      return "const string&";
    case "int[]":
      return "const vector<int>&";
    case "string[]":
      return "const vector<string>&";
    case "int[][]":
      return "const vector<vector<int>>&";
  }
}

function cppReturnType(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "int";
    case "bool":
      return "bool";
    case "string":
      return "string";
    case "int[]":
    case "int_clusters":
      return "vector<int>";
    case "string[]":
      return "vector<string>";
  }
}

function cppDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "0";
    case "bool":
      return "false";
    case "string":
      return '""';
    case "int[]":
    case "string[]":
    case "int_clusters":
      return "{}";
  }
}

function buildCppParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n";
  const args = schema.params.map((p) => `${cppParamType(p.type)} ${p.name}`).join(", ");
  const ret = cppReturnType(schema.returnType);
  const slot =
    `// ${schema.doc}\n` +
    `${ret} solve(${args}) {\n` +
    `    // Write your solution here\n` +
    `    return ${cppDefaultReturn(schema.returnType)};\n` +
    `}`;

  let readerLines: string[] = [];
  const callArgs = schema.params.map((p) => p.name).join(", ");
  switch (schema.inputMode) {
    case "single_int": {
      const p0 = schema.params[0].name;
      readerLines = [`    int ${p0};`, `    if (!(cin >> ${p0})) return 0;`];
      break;
    }
    case "single_line_string": {
      const p0 = schema.params[0].name;
      readerLines = [
        `    string ${p0};`,
        `    getline(cin, ${p0});`,
        `    if (!${p0}.empty() && ${p0}.back() == '\\r') ${p0}.pop_back();`,
      ];
      break;
    }
    case "single_token_string": {
      const p0 = schema.params[0].name;
      readerLines = [`    string ${p0};`, `    if (!(cin >> ${p0})) return 0;`];
      break;
    }
    case "two_token_strings": {
      const [p0, p1] = schema.params;
      readerLines = [
        `    string ${p0.name}, ${p1.name};`,
        `    if (!(cin >> ${p0.name} >> ${p1.name})) return 0;`,
      ];
      break;
    }
    case "count_and_int_array": {
      const p0 = schema.params[0].name;
      readerLines = [
        "    int count;",
        "    if (!(cin >> count)) return 0;",
        `    vector<int> ${p0}(count);`,
        `    for (int i = 0; i < count; i++) cin >> ${p0}[i];`,
      ];
      break;
    }
    case "count_int_array_and_int": {
      const [p0, p1] = schema.params;
      readerLines = [
        "    int count;",
        "    if (!(cin >> count)) return 0;",
        `    vector<int> ${p0.name}(count);`,
        `    for (int i = 0; i < count; i++) cin >> ${p0.name}[i];`,
        `    int ${p1.name};`,
        `    if (!(cin >> ${p1.name})) return 0;`,
      ];
      break;
    }
    case "two_counted_int_arrays": {
      const [p0, p1] = schema.params;
      readerLines = [
        "    int len1;",
        "    if (!(cin >> len1)) return 0;",
        `    vector<int> ${p0.name}(len1);`,
        `    for (int i = 0; i < len1; i++) cin >> ${p0.name}[i];`,
        "    int len2;",
        "    if (!(cin >> len2)) return 0;",
        `    vector<int> ${p1.name}(len2);`,
        `    for (int i = 0; i < len2; i++) cin >> ${p1.name}[i];`,
      ];
      break;
    }
    case "count_and_string_array": {
      const p0 = schema.params[0].name;
      readerLines = [
        "    int count;",
        "    if (!(cin >> count)) return 0;",
        `    vector<string> ${p0}(count);`,
        `    for (int i = 0; i < count; i++) cin >> ${p0}[i];`,
      ];
      break;
    }
    case "matrix_int": {
      const p0 = schema.params[0].name;
      readerLines = [
        "    int rows, cols;",
        "    if (!(cin >> rows >> cols)) return 0;",
        `    vector<vector<int>> ${p0}(rows, vector<int>(cols));`,
        "    for (int r = 0; r < rows; r++)",
        `        for (int c = 0; c < cols; c++) cin >> ${p0}[r][c];`,
      ];
      break;
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
      printLines = [`    ${ret} result = solve(${callArgs});`, '    cout << result << "\\n";'];
      break;
    case "bool":
      printLines = [
        `    bool result = solve(${callArgs});`,
        '    cout << (result ? "true" : "false") << "\\n";',
      ];
      break;
    case "int[]":
    case "string[]":
      printLines = [
        `    ${ret} result = solve(${callArgs});`,
        "    for (size_t i = 0; i < result.size(); i++) {",
        '        if (i > 0) cout << " ";',
        "        cout << result[i];",
        "    }",
        '    cout << "\\n";',
      ];
      break;
    case "int_clusters":
      printLines = [
        `    vector<int> result = solve(${callArgs});`,
        "    if (!result.empty()) {",
        '        cout << result.size() << "\\n";',
        "        for (size_t i = 0; i < result.size(); i++) {",
        '            if (i > 0) cout << " ";',
        "            cout << result[i];",
        "        }",
        '        cout << "\\n";',
        "    }",
      ];
      break;
  }

  const tail =
    "\n\nint main() {\n" +
    "    ios_base::sync_with_stdio(false);\n" +
    "    cin.tie(NULL);\n\n" +
    readerLines.join("\n") +
    "\n" +
    printLines.join("\n") +
    "\n    return 0;\n}\n";

  return finalizeParts(head, slot, tail);
}

// ============================================================================
// Java
// ============================================================================
function javaType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int":
      return "int";
    case "bool":
      return "boolean";
    case "string":
      return "String";
    case "int[]":
    case "int_clusters":
      return "int[]";
    case "string[]":
      return "String[]";
    case "int[][]":
      return "int[][]";
  }
}

function javaDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "0";
    case "bool":
      return "false";
    case "string":
      return '""';
    case "int[]":
    case "int_clusters":
      return "new int[0]";
    case "string[]":
      return "new String[0]";
  }
}

function buildJavaParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n";
  const args = schema.params.map((p) => `${javaType(p.type)} ${p.name}`).join(", ");
  const ret = javaType(schema.returnType);
  const slot =
    `    // ${schema.doc}\n` +
    `    public static ${ret} solve(${args}) {\n` +
    `        // Write your solution here\n` +
    `        return ${javaDefaultReturn(schema.returnType)};\n` +
    `    }`;

  let readerLines: string[] = [];
  const callArgs = schema.params.map((p) => p.name).join(", ");
  switch (schema.inputMode) {
    case "single_int": {
      const p0 = schema.params[0].name;
      readerLines = [
        "        Scanner sc = new Scanner(System.in);",
        "        if (!sc.hasNextInt()) return;",
        `        int ${p0} = sc.nextInt();`,
      ];
      break;
    }
    case "single_line_string": {
      const p0 = schema.params[0].name;
      readerLines = [
        "        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));",
        "        String line = br.readLine();",
        `        String ${p0} = line == null ? "" : line;`,
      ];
      break;
    }
    case "single_token_string": {
      const p0 = schema.params[0].name;
      readerLines = [
        "        Scanner sc = new Scanner(System.in);",
        `        String ${p0} = sc.hasNext() ? sc.next() : "";`,
      ];
      break;
    }
    case "two_token_strings": {
      const [p0, p1] = schema.params;
      readerLines = [
        "        Scanner sc = new Scanner(System.in);",
        "        if (!sc.hasNext()) return;",
        `        String ${p0.name} = sc.next();`,
        "        if (!sc.hasNext()) return;",
        `        String ${p1.name} = sc.next();`,
      ];
      break;
    }
    case "count_and_int_array": {
      const p0 = schema.params[0].name;
      readerLines = [
        "        Scanner sc = new Scanner(System.in);",
        "        if (!sc.hasNextInt()) return;",
        "        int count = sc.nextInt();",
        `        int[] ${p0} = new int[count];`,
        `        for (int i = 0; i < count; i++) ${p0}[i] = sc.nextInt();`,
      ];
      break;
    }
    case "count_int_array_and_int": {
      const [p0, p1] = schema.params;
      readerLines = [
        "        Scanner sc = new Scanner(System.in);",
        "        if (!sc.hasNextInt()) return;",
        "        int count = sc.nextInt();",
        `        int[] ${p0.name} = new int[count];`,
        `        for (int i = 0; i < count; i++) ${p0.name}[i] = sc.nextInt();`,
        "        if (!sc.hasNextInt()) return;",
        `        int ${p1.name} = sc.nextInt();`,
      ];
      break;
    }
    case "two_counted_int_arrays": {
      const [p0, p1] = schema.params;
      readerLines = [
        "        Scanner sc = new Scanner(System.in);",
        "        if (!sc.hasNextInt()) return;",
        "        int len1 = sc.nextInt();",
        `        int[] ${p0.name} = new int[len1];`,
        `        for (int i = 0; i < len1; i++) ${p0.name}[i] = sc.nextInt();`,
        "        if (!sc.hasNextInt()) return;",
        "        int len2 = sc.nextInt();",
        `        int[] ${p1.name} = new int[len2];`,
        `        for (int i = 0; i < len2; i++) ${p1.name}[i] = sc.nextInt();`,
      ];
      break;
    }
    case "count_and_string_array": {
      const p0 = schema.params[0].name;
      readerLines = [
        "        Scanner sc = new Scanner(System.in);",
        "        if (!sc.hasNextInt()) return;",
        "        int count = sc.nextInt();",
        `        String[] ${p0} = new String[count];`,
        `        for (int i = 0; i < count; i++) ${p0}[i] = sc.next();`,
      ];
      break;
    }
    case "matrix_int": {
      const p0 = schema.params[0].name;
      readerLines = [
        "        Scanner sc = new Scanner(System.in);",
        "        if (!sc.hasNextInt()) return;",
        "        int rows = sc.nextInt(), cols = sc.nextInt();",
        `        int[][] ${p0} = new int[rows][cols];`,
        "        for (int r = 0; r < rows; r++)",
        `            for (int c = 0; c < cols; c++) ${p0}[r][c] = sc.nextInt();`,
      ];
      break;
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
      printLines = [`        ${ret} result = solve(${callArgs});`, "        System.out.println(result);"];
      break;
    case "bool":
      printLines = [
        `        boolean result = solve(${callArgs});`,
        '        System.out.println(result ? "true" : "false");',
      ];
      break;
    case "int[]":
    case "string[]":
      printLines = [
        `        ${ret} result = solve(${callArgs});`,
        "        StringBuilder out = new StringBuilder();",
        "        for (int i = 0; i < result.length; i++) {",
        '            if (i > 0) out.append(" ");',
        "            out.append(result[i]);",
        "        }",
        "        System.out.println(out.toString());",
      ];
      break;
    case "int_clusters":
      printLines = [
        `        int[] result = solve(${callArgs});`,
        "        if (result.length > 0) {",
        "            System.out.println(result.length);",
        "            StringBuilder out = new StringBuilder();",
        "            for (int i = 0; i < result.length; i++) {",
        '                if (i > 0) out.append(" ");',
        "                out.append(result[i]);",
        "            }",
        "            System.out.println(out.toString());",
        "        }",
      ];
      break;
  }

  const tail =
    "\n\n    public static void main(String[] args) throws IOException {\n" +
    readerLines.join("\n") +
    "\n" +
    printLines.join("\n") +
    "\n    }\n}\n";

  return finalizeParts(head, slot, tail);
}

// ============================================================================
// Pure C
// ============================================================================
function buildCParts(schema: ProblemIOSchema): StarterTemplateParts {
  const needsBool = schema.returnType === "bool";
  const needsStringH =
    schema.inputMode === "single_line_string" ||
    schema.inputMode === "single_token_string" ||
    schema.inputMode === "two_token_strings" ||
    schema.inputMode === "count_and_string_array" ||
    schema.returnType === "string" ||
    schema.returnType === "string[]";

  const head =
    "#include <stdio.h>\n#include <stdlib.h>\n" +
    (needsStringH ? "#include <string.h>\n" : "") +
    (needsBool ? "#include <stdbool.h>\n" : "") +
    "\n";

  // Build C slot signature + main
  let sigParams: string[] = [];
  let cReturn = "int";
  let cBody = "    // Write your solution here\n    return 0;";
  let callExpr = "";

  if (schema.inputMode === "single_int" && schema.returnType === "int") {
    const p0 = schema.params[0].name;
    sigParams = [`int ${p0}`];
    callExpr = `solve(${p0})`;
  } else if (schema.inputMode === "single_int" && schema.returnType === "string[]") {
    const p0 = schema.params[0].name;
    cReturn = "int";
    sigParams = [`int ${p0}`, "char out[][32]"];
    callExpr = `solve(${p0}, out)`;
  } else if (
    (schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string") &&
    schema.returnType === "bool"
  ) {
    const p0 = schema.params[0].name;
    cReturn = "bool";
    sigParams = [`const char* ${p0}`];
    cBody = "    // Write your solution here\n    return false;";
    callExpr = `solve(${p0})`;
  } else if (
    (schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string") &&
    schema.returnType === "int"
  ) {
    const p0 = schema.params[0].name;
    cReturn = "int";
    sigParams = [`const char* ${p0}`];
    callExpr = `solve(${p0})`;
  } else if (
    (schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string") &&
    schema.returnType === "string"
  ) {
    const p0 = schema.params[0].name;
    cReturn = "void";
    sigParams = [`const char* ${p0}`, "char* out"];
    cBody = "    // Write your solution here\n    out[0] = '\\0';";
    callExpr = `solve(${p0}, out)`;
  } else if (schema.inputMode === "two_token_strings" && schema.returnType === "bool") {
    const [p0, p1] = schema.params;
    cReturn = "bool";
    sigParams = [`const char* ${p0.name}`, `const char* ${p1.name}`];
    cBody = "    // Write your solution here\n    return false;";
    callExpr = `solve(${p0.name}, ${p1.name})`;
  } else if (schema.inputMode === "count_and_int_array" && schema.returnType === "int") {
    const p0 = schema.params[0].name;
    sigParams = [`const int* ${p0}`, "int count"];
    callExpr = `solve(${p0}, count)`;
  } else if (schema.inputMode === "count_and_int_array" && schema.returnType === "bool") {
    const p0 = schema.params[0].name;
    cReturn = "bool";
    sigParams = [`const int* ${p0}`, "int count"];
    cBody = "    // Write your solution here\n    return false;";
    callExpr = `solve(${p0}, count)`;
  } else if (schema.inputMode === "count_int_array_and_int" && schema.returnType === "int") {
    const [p0, p1] = schema.params;
    sigParams = [`const int* ${p0.name}`, "int count", `int ${p1.name}`];
    callExpr = `solve(${p0.name}, count, ${p1.name})`;
  } else if (schema.inputMode === "count_int_array_and_int" && schema.returnType === "int[]") {
    const [p0, p1] = schema.params;
    sigParams = [`const int* ${p0.name}`, "int count", `int ${p1.name}`, "int* out"];
    callExpr = `solve(${p0.name}, count, ${p1.name}, out)`;
  } else if (schema.inputMode === "two_counted_int_arrays" && schema.returnType === "int[]") {
    const [p0, p1] = schema.params;
    sigParams = [`const int* ${p0.name}`, "int len1", `const int* ${p1.name}`, "int len2", "int* out"];
    callExpr = `solve(${p0.name}, len1, ${p1.name}, len2, out)`;
  } else if (schema.inputMode === "count_and_string_array" && schema.returnType === "int_clusters") {
    const p0 = schema.params[0].name;
    sigParams = ["int count", `char ${p0}[][105]`, "int* out"];
    callExpr = `solve(count, ${p0}, out)`;
  } else if (schema.inputMode === "matrix_int" && schema.returnType === "int[]") {
    const p0 = schema.params[0].name;
    sigParams = ["int rows", "int cols", `int** ${p0}`, "int* out"];
    callExpr = `solve(rows, cols, ${p0}, out)`;
  }

  const slot =
    `// ${schema.doc}\n` +
    `${cReturn} solve(${sigParams.join(", ")}) {\n` +
    `${cBody}\n` +
    `}`;

  let mainBody: string[] = [];
  switch (schema.inputMode) {
    case "single_int": {
      const p0 = schema.params[0].name;
      if (schema.returnType === "string[]") {
        mainBody = [
          `    int ${p0};`,
          `    if (scanf("%d", &${p0}) != 1) return 0;`,
          `    char (*out)[32] = calloc((size_t)(${p0} > 0 ? ${p0} : 1), sizeof(*out));`,
          `    int out_len = ${callExpr};`,
          "    for (int i = 0; i < out_len; i++) {",
          '        if (i > 0) printf(" ");',
          '        printf("%s", out[i]);',
          "    }",
          '    printf("\\n");',
          "    free(out);",
        ];
      } else {
        mainBody = [
          `    int ${p0};`,
          `    if (scanf("%d", &${p0}) != 1) return 0;`,
          `    printf("%d\\n", ${callExpr});`,
        ];
      }
      break;
    }
    case "single_line_string": {
      const p0 = schema.params[0].name;
      mainBody = [
        `    char ${p0}[100005];`,
        `    if (!fgets(${p0}, sizeof(${p0}), stdin)) ${p0}[0] = '\\0';`,
        `    size_t len = strlen(${p0});`,
        `    while (len > 0 && (${p0}[len - 1] == '\\n' || ${p0}[len - 1] == '\\r')) ${p0}[--len] = '\\0';`,
      ];
      if (schema.returnType === "bool") {
        mainBody.push(`    printf("%s\\n", ${callExpr} ? "true" : "false");`);
      } else if (schema.returnType === "string") {
        mainBody.push(
          "    char* out = (char*)calloc(len * 2 + 64, sizeof(char));",
          `    ${callExpr};`,
          '    printf("%s\\n", out);',
          "    free(out);"
        );
      } else {
        mainBody.push(`    printf("%d\\n", ${callExpr});`);
      }
      break;
    }
    case "single_token_string": {
      const p0 = schema.params[0].name;
      mainBody = [
        `    char ${p0}[100005];`,
        `    if (scanf("%100000s", ${p0}) != 1) ${p0}[0] = '\\0';`,
      ];
      if (schema.returnType === "bool") {
        mainBody.push(`    printf("%s\\n", ${callExpr} ? "true" : "false");`);
      } else if (schema.returnType === "string") {
        mainBody.push(
          "    char* out = (char*)calloc(200010, sizeof(char));",
          `    ${callExpr};`,
          '    printf("%s\\n", out);',
          "    free(out);"
        );
      } else {
        mainBody.push(`    printf("%d\\n", ${callExpr});`);
      }
      break;
    }
    case "two_token_strings": {
      const [p0, p1] = schema.params;
      mainBody = [
        `    char ${p0.name}[100005], ${p1.name}[100005];`,
        `    if (scanf("%100000s %100000s", ${p0.name}, ${p1.name}) != 2) return 0;`,
        `    printf("%s\\n", ${callExpr} ? "true" : "false");`,
      ];
      break;
    }
    case "count_and_int_array": {
      const p0 = schema.params[0].name;
      mainBody = [
        "    int count;",
        '    if (scanf("%d", &count) != 1) return 0;',
        `    int* ${p0} = (int*)malloc((size_t)(count > 0 ? count : 1) * sizeof(int));`,
        `    for (int i = 0; i < count; i++) scanf("%d", &${p0}[i]);`,
        schema.returnType === "bool"
          ? `    printf("%s\\n", ${callExpr} ? "true" : "false");`
          : `    printf("%d\\n", ${callExpr});`,
        `    free(${p0});`,
      ];
      break;
    }
    case "count_int_array_and_int": {
      const [p0, p1] = schema.params;
      if (schema.returnType === "int[]") {
        mainBody = [
          "    int count;",
          '    if (scanf("%d", &count) != 1) return 0;',
          `    int* ${p0.name} = (int*)malloc((size_t)(count > 0 ? count : 1) * sizeof(int));`,
          `    for (int i = 0; i < count; i++) scanf("%d", &${p0.name}[i]);`,
          `    int ${p1.name};`,
          `    if (scanf("%d", &${p1.name}) != 1) { free(${p0.name}); return 0; }`,
          "    int* out = (int*)malloc((size_t)(count > 0 ? count : 1) * sizeof(int));",
          `    int out_len = ${callExpr};`,
          "    for (int i = 0; i < out_len; i++) {",
          '        if (i > 0) printf(" ");',
          '        printf("%d", out[i]);',
          "    }",
          '    printf("\\n");',
          `    free(${p0.name});`,
          "    free(out);",
        ];
      } else {
        mainBody = [
          "    int count;",
          '    if (scanf("%d", &count) != 1) return 0;',
          `    int* ${p0.name} = (int*)malloc((size_t)(count > 0 ? count : 1) * sizeof(int));`,
          `    for (int i = 0; i < count; i++) scanf("%d", &${p0.name}[i]);`,
          `    int ${p1.name};`,
          `    if (scanf("%d", &${p1.name}) != 1) { free(${p0.name}); return 0; }`,
          `    printf("%d\\n", ${callExpr});`,
          `    free(${p0.name});`,
        ];
      }
      break;
    }
    case "two_counted_int_arrays": {
      const [p0, p1] = schema.params;
      mainBody = [
        "    int len1;",
        '    if (scanf("%d", &len1) != 1) return 0;',
        `    int* ${p0.name} = (int*)malloc((size_t)(len1 > 0 ? len1 : 1) * sizeof(int));`,
        `    for (int i = 0; i < len1; i++) scanf("%d", &${p0.name}[i]);`,
        "    int len2;",
        '    if (scanf("%d", &len2) != 1) { free(' + p0.name + "); return 0; }",
        `    int* ${p1.name} = (int*)malloc((size_t)(len2 > 0 ? len2 : 1) * sizeof(int));`,
        `    for (int i = 0; i < len2; i++) scanf("%d", &${p1.name}[i]);`,
        "    int total = len1 + len2;",
        "    int* out = (int*)malloc((size_t)(total > 0 ? total : 1) * sizeof(int));",
        `    int out_len = ${callExpr};`,
        "    for (int i = 0; i < out_len; i++) {",
        '        if (i > 0) printf(" ");',
        '        printf("%d", out[i]);',
        "    }",
        '    printf("\\n");',
        `    free(${p0.name});`,
        `    free(${p1.name});`,
        "    free(out);",
      ];
      break;
    }
    case "count_and_string_array": {
      const p0 = schema.params[0].name;
      mainBody = [
        "    int count;",
        '    if (scanf("%d", &count) != 1) return 0;',
        `    char (*${p0})[105] = malloc((size_t)(count > 0 ? count : 1) * sizeof(*${p0}));`,
        `    for (int i = 0; i < count; i++) scanf("%100s", ${p0}[i]);`,
        "    int* out = (int*)malloc((size_t)(count > 0 ? count : 1) * sizeof(int));",
        `    int out_len = ${callExpr};`,
        "    if (out_len > 0) {",
        '        printf("%d\\n", out_len);',
        "        for (int i = 0; i < out_len; i++) {",
        '            if (i > 0) printf(" ");',
        '            printf("%d", out[i]);',
        "        }",
        '        printf("\\n");',
        "    }",
        `    free(${p0});`,
        "    free(out);",
      ];
      break;
    }
    case "matrix_int": {
      const p0 = schema.params[0].name;
      mainBody = [
        "    int rows, cols;",
        '    if (scanf("%d %d", &rows, &cols) != 2) return 0;',
        `    int** ${p0} = (int**)malloc((size_t)(rows > 0 ? rows : 1) * sizeof(int*));`,
        "    for (int r = 0; r < rows; r++) {",
        `        ${p0}[r] = (int*)malloc((size_t)(cols > 0 ? cols : 1) * sizeof(int));`,
        `        for (int c = 0; c < cols; c++) scanf("%d", &${p0}[r][c]);`,
        "    }",
        "    int* out = (int*)malloc((size_t)(rows * cols > 0 ? rows * cols : 1) * sizeof(int));",
        `    int out_len = ${callExpr};`,
        "    for (int i = 0; i < out_len; i++) {",
        '        if (i > 0) printf(" ");',
        '        printf("%d", out[i]);',
        "    }",
        '    printf("\\n");',
        `    for (int r = 0; r < rows; r++) free(${p0}[r]);`,
        `    free(${p0});`,
        "    free(out);",
      ];
      break;
    }
  }

  const tail = "\n\nint main() {\n" + mainBody.join("\n") + "\n    return 0;\n}\n";
  return finalizeParts(head, slot, tail);
}

// ============================================================================
// Go
// ============================================================================
function goType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int":
      return "int";
    case "bool":
      return "bool";
    case "string":
      return "string";
    case "int[]":
    case "int_clusters":
      return "[]int";
    case "string[]":
      return "[]string";
    case "int[][]":
      return "[][]int";
  }
}

function goDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "0";
    case "bool":
      return "false";
    case "string":
      return '""';
    case "int[]":
    case "int_clusters":
      return "[]int{}";
    case "string[]":
      return "[]string{}";
  }
}

function buildGoParts(schema: ProblemIOSchema): StarterTemplateParts {
  const args = schema.params.map((p) => `${p.name} ${goType(p.type)}`).join(", ");
  const ret = goType(schema.returnType);
  const slot =
    `// ${schema.doc}\n` +
    `func computeAnswer(${args}) ${ret} {\n` +
    `\t// Write your solution here\n` +
    `\treturn ${goDefaultReturn(schema.returnType)}\n` +
    `}`;

  let bodyLines: string[] = [];
  const callArgs = schema.params.map((p) => p.name).join(", ");
  const scanTokensSetup = [
    "\tscanner := bufio.NewScanner(os.Stdin)",
    "\tscanner.Split(bufio.ScanWords)",
    "\tvar tokens []string",
    "\tfor scanner.Scan() {",
    "\t\ttokens = append(tokens, scanner.Text())",
    "\t}",
  ];

  switch (schema.inputMode) {
    case "single_int": {
      const p0 = schema.params[0].name;
      bodyLines = [
        ...scanTokensSetup,
        "\tif len(tokens) == 0 { return }",
        `\t${p0}, _ := strconv.Atoi(tokens[0])`,
      ];
      break;
    }
    case "single_line_string": {
      const p0 = schema.params[0].name;
      bodyLines = [
        "\tscanner := bufio.NewScanner(os.Stdin)",
        "\tscanner.Buffer(make([]byte, 1024*1024), 1024*1024)",
        `\t${p0} := ""`,
        "\tif scanner.Scan() {",
        `\t\t${p0} = strings.TrimRight(scanner.Text(), "\\r")`,
        "\t}",
      ];
      break;
    }
    case "single_token_string": {
      const p0 = schema.params[0].name;
      bodyLines = [
        ...scanTokensSetup,
        `\t${p0} := ""`,
        "\tif len(tokens) > 0 {",
        `\t\t${p0} = tokens[0]`,
        "\t}",
      ];
      break;
    }
    case "two_token_strings": {
      const [p0, p1] = schema.params;
      bodyLines = [
        ...scanTokensSetup,
        "\tif len(tokens) < 2 { return }",
        `\t${p0.name}, ${p1.name} := tokens[0], tokens[1]`,
      ];
      break;
    }
    case "count_and_int_array": {
      const p0 = schema.params[0].name;
      bodyLines = [
        ...scanTokensSetup,
        "\tif len(tokens) == 0 { return }",
        "\tcount, _ := strconv.Atoi(tokens[0])",
        `\t${p0} := make([]int, count)`,
        "\tfor i := 0; i < count; i++ {",
        `\t\t${p0}[i], _ = strconv.Atoi(tokens[i+1])`,
        "\t}",
      ];
      break;
    }
    case "count_int_array_and_int": {
      const [p0, p1] = schema.params;
      bodyLines = [
        ...scanTokensSetup,
        "\tif len(tokens) == 0 { return }",
        "\tcount, _ := strconv.Atoi(tokens[0])",
        `\t${p0.name} := make([]int, count)`,
        "\tfor i := 0; i < count; i++ {",
        `\t\t${p0.name}[i], _ = strconv.Atoi(tokens[i+1])`,
        "\t}",
        `\t${p1.name}, _ := strconv.Atoi(tokens[count+1])`,
      ];
      break;
    }
    case "two_counted_int_arrays": {
      const [p0, p1] = schema.params;
      bodyLines = [
        ...scanTokensSetup,
        "\tif len(tokens) == 0 { return }",
        "\tpos := 0",
        "\tlen1, _ := strconv.Atoi(tokens[pos]); pos++",
        `\t${p0.name} := make([]int, len1)`,
        `\tfor i := 0; i < len1; i++ { ${p0.name}[i], _ = strconv.Atoi(tokens[pos]); pos++ }`,
        "\tlen2, _ := strconv.Atoi(tokens[pos]); pos++",
        `\t${p1.name} := make([]int, len2)`,
        `\tfor i := 0; i < len2; i++ { ${p1.name}[i], _ = strconv.Atoi(tokens[pos]); pos++ }`,
      ];
      break;
    }
    case "count_and_string_array": {
      const p0 = schema.params[0].name;
      bodyLines = [
        ...scanTokensSetup,
        "\tif len(tokens) == 0 { return }",
        "\tcount, _ := strconv.Atoi(tokens[0])",
        `\t${p0} := tokens[1 : count+1]`,
      ];
      break;
    }
    case "matrix_int": {
      const p0 = schema.params[0].name;
      bodyLines = [
        ...scanTokensSetup,
        "\tif len(tokens) < 2 { return }",
        "\trows, _ := strconv.Atoi(tokens[0])",
        "\tcols, _ := strconv.Atoi(tokens[1])",
        "\tpos := 2",
        `\t${p0} := make([][]int, rows)`,
        "\tfor r := 0; r < rows; r++ {",
        `\t\t${p0}[r] = make([]int, cols)`,
        `\t\tfor c := 0; c < cols; c++ { ${p0}[r][c], _ = strconv.Atoi(tokens[pos]); pos++ }`,
        "\t}",
      ];
      break;
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
    case "bool":
      printLines = [`\tresult := computeAnswer(${callArgs})`, "\tfmt.Println(result)"];
      break;
    case "int[]":
      printLines = [
        `\tresult := computeAnswer(${callArgs})`,
        "\tparts := make([]string, len(result))",
        "\tfor i, v := range result { parts[i] = strconv.Itoa(v) }",
        '\tfmt.Println(strings.Join(parts, " "))',
      ];
      break;
    case "string[]":
      printLines = [
        `\tresult := computeAnswer(${callArgs})`,
        '\tfmt.Println(strings.Join(result, " "))',
      ];
      break;
    case "int_clusters":
      printLines = [
        `\tresult := computeAnswer(${callArgs})`,
        "\tif len(result) > 0 {",
        "\t\tfmt.Println(len(result))",
        "\t\tparts := make([]string, len(result))",
        "\t\tfor i, v := range result { parts[i] = strconv.Itoa(v) }",
        '\t\tfmt.Println(strings.Join(parts, " "))',
        "\t}",
      ];
      break;
  }

  const tailBody = bodyLines.join("\n") + "\n" + printLines.join("\n");
  const imports = ['\t"bufio"', '\t"fmt"', '\t"os"'];
  if (tailBody.includes("strconv.")) imports.push('\t"strconv"');
  if (tailBody.includes("strings.")) imports.push('\t"strings"');

  const head = `package main\n\nimport (\n${imports.join("\n")}\n)\n\n`;
  const tail = `\n\nfunc main() {\n${tailBody}\n}\n`;
  return finalizeParts(head, slot, tail);
}

// ============================================================================
// Rust
// ============================================================================
function rustParamType(t: IOParamType): string {
  switch (t) {
    case "int":
      return "i32";
    case "string":
      return "String";
    case "int[]":
      return "Vec<i32>";
    case "string[]":
      return "Vec<String>";
    case "int[][]":
      return "Vec<Vec<i32>>";
  }
}

function rustReturnType(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "i32";
    case "bool":
      return "bool";
    case "string":
      return "String";
    case "int[]":
    case "int_clusters":
      return "Vec<i32>";
    case "string[]":
      return "Vec<String>";
  }
}

function rustDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "0";
    case "bool":
      return "false";
    case "string":
      return "String::new()";
    case "int[]":
    case "string[]":
    case "int_clusters":
      return "Vec::new()";
  }
}

function buildRustParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "use std::io::{self, Read};\n\n";
  const args = schema.params.map((p) => `${p.name}: ${rustParamType(p.type)}`).join(", ");
  const ret = rustReturnType(schema.returnType);
  const slot =
    `// ${schema.doc}\n` +
    `#[allow(unused_variables)]\n` +
    `fn compute_answer(${args}) -> ${ret} {\n` +
    `    // Write your solution here\n` +
    `    ${rustDefaultReturn(schema.returnType)}\n` +
    `}`;

  const callArgs = schema.params.map((p) => p.name).join(", ");
  let readerLines: string[] = [];

  if (schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string") {
    const p0 = schema.params[0].name;
    readerLines = [
      `    let mut ${p0} = String::new();`,
      `    io::stdin().read_to_string(&mut ${p0}).unwrap();`,
      `    while ${p0}.ends_with('\\n') || ${p0}.ends_with('\\r') { ${p0}.pop(); }`,
    ];
  } else {
    readerLines = [
      "    let mut buf = String::new();",
      "    io::stdin().read_to_string(&mut buf).unwrap();",
      "    let mut it = buf.split_whitespace();",
    ];
    switch (schema.inputMode) {
      case "single_int": {
        const p0 = schema.params[0].name;
        readerLines.push(`    let ${p0}: i32 = match it.next() { Some(v) => v.parse().unwrap(), None => return };`);
        break;
      }
      case "two_token_strings": {
        const [p0, p1] = schema.params;
        readerLines.push(
          `    let ${p0.name} = match it.next() { Some(v) => v.to_string(), None => return };`,
          `    let ${p1.name} = match it.next() { Some(v) => v.to_string(), None => return };`
        );
        break;
      }
      case "count_and_int_array": {
        const p0 = schema.params[0].name;
        readerLines.push(
          "    let count: usize = match it.next() { Some(v) => v.parse().unwrap(), None => return };",
          `    let ${p0}: Vec<i32> = (0..count).map(|_| it.next().unwrap().parse().unwrap()).collect();`
        );
        break;
      }
      case "count_int_array_and_int": {
        const [p0, p1] = schema.params;
        readerLines.push(
          "    let count: usize = match it.next() { Some(v) => v.parse().unwrap(), None => return };",
          `    let ${p0.name}: Vec<i32> = (0..count).map(|_| it.next().unwrap().parse().unwrap()).collect();`,
          `    let ${p1.name}: i32 = it.next().unwrap().parse().unwrap();`
        );
        break;
      }
      case "two_counted_int_arrays": {
        const [p0, p1] = schema.params;
        readerLines.push(
          "    let len1: usize = match it.next() { Some(v) => v.parse().unwrap(), None => return };",
          `    let ${p0.name}: Vec<i32> = (0..len1).map(|_| it.next().unwrap().parse().unwrap()).collect();`,
          "    let len2: usize = it.next().unwrap().parse().unwrap();",
          `    let ${p1.name}: Vec<i32> = (0..len2).map(|_| it.next().unwrap().parse().unwrap()).collect();`
        );
        break;
      }
      case "count_and_string_array": {
        const p0 = schema.params[0].name;
        readerLines.push(
          "    let count: usize = match it.next() { Some(v) => v.parse().unwrap(), None => return };",
          `    let ${p0}: Vec<String> = (0..count).map(|_| it.next().unwrap().to_string()).collect();`
        );
        break;
      }
      case "matrix_int": {
        const p0 = schema.params[0].name;
        readerLines.push(
          "    let rows: usize = match it.next() { Some(v) => v.parse().unwrap(), None => return };",
          "    let cols: usize = it.next().unwrap().parse().unwrap();",
          `    let ${p0}: Vec<Vec<i32>> = (0..rows).map(|_| (0..cols).map(|_| it.next().unwrap().parse().unwrap()).collect()).collect();`
        );
        break;
      }
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
    case "bool":
      printLines = [`    let result = compute_answer(${callArgs});`, '    println!("{}", result);'];
      break;
    case "int[]":
      printLines = [
        `    let result = compute_answer(${callArgs});`,
        '    let out: Vec<String> = result.iter().map(|x| x.to_string()).collect();',
        '    println!("{}", out.join(" "));',
      ];
      break;
    case "string[]":
      printLines = [`    let result = compute_answer(${callArgs});`, '    println!("{}", result.join(" "));'];
      break;
    case "int_clusters":
      printLines = [
        `    let result = compute_answer(${callArgs});`,
        "    if !result.is_empty() {",
        '        println!("{}", result.len());',
        '        let out: Vec<String> = result.iter().map(|x| x.to_string()).collect();',
        '        println!("{}", out.join(" "));',
        "    }",
      ];
      break;
  }

  const tail = `\n\nfn main() {\n${readerLines.join("\n")}\n${printLines.join("\n")}\n}\n`;
  return finalizeParts(head, slot, tail);
}

// ============================================================================
// C# (Mono)
// ============================================================================
function csType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int":
      return "int";
    case "bool":
      return "bool";
    case "string":
      return "string";
    case "int[]":
    case "int_clusters":
      return "int[]";
    case "string[]":
      return "string[]";
    case "int[][]":
      return "int[][]";
  }
}

function csDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int":
      return "0";
    case "bool":
      return "false";
    case "string":
      return '""';
    case "int[]":
    case "int_clusters":
      return "new int[0]";
    case "string[]":
      return "new string[0]";
  }
}

function buildCSharpParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "using System;\nusing System.Collections.Generic;\n\npublic class Solution {\n";
  const args = schema.params.map((p) => `${csType(p.type)} ${p.name}`).join(", ");
  const ret = csType(schema.returnType);
  const slot =
    `    // ${schema.doc}\n` +
    `    public static ${ret} ComputeAnswer(${args}) {\n` +
    `        // Write your solution here\n` +
    `        return ${csDefaultReturn(schema.returnType)};\n` +
    `    }`;

  const callArgs = schema.params.map((p) => p.name).join(", ");
  let readerLines: string[] = [];

  if (schema.inputMode === "single_line_string") {
    const p0 = schema.params[0].name;
    readerLines = [
      '        string line = Console.ReadLine() ?? "";',
      `        string ${p0} = line;`,
    ];
  } else {
    readerLines = [
      "        string raw = Console.In.ReadToEnd();",
      "        if (string.IsNullOrWhiteSpace(raw)) return;",
      "        string[] tokens = raw.Split(new[] { ' ', '\\t', '\\n', '\\r' }, StringSplitOptions.RemoveEmptyEntries);",
    ];
    switch (schema.inputMode) {
      case "single_int": {
        const p0 = schema.params[0].name;
        readerLines.push(`        int ${p0} = int.Parse(tokens[0]);`);
        break;
      }
      case "single_token_string": {
        const p0 = schema.params[0].name;
        readerLines.push(`        string ${p0} = tokens[0];`);
        break;
      }
      case "two_token_strings": {
        const [p0, p1] = schema.params;
        readerLines.push(
          "        if (tokens.Length < 2) return;",
          `        string ${p0.name} = tokens[0], ${p1.name} = tokens[1];`
        );
        break;
      }
      case "count_and_int_array": {
        const p0 = schema.params[0].name;
        readerLines.push(
          "        int count = int.Parse(tokens[0]);",
          `        int[] ${p0} = new int[count];`,
          `        for (int i = 0; i < count; i++) ${p0}[i] = int.Parse(tokens[i + 1]);`
        );
        break;
      }
      case "count_int_array_and_int": {
        const [p0, p1] = schema.params;
        readerLines.push(
          "        int count = int.Parse(tokens[0]);",
          `        int[] ${p0.name} = new int[count];`,
          `        for (int i = 0; i < count; i++) ${p0.name}[i] = int.Parse(tokens[i + 1]);`,
          `        int ${p1.name} = int.Parse(tokens[count + 1]);`
        );
        break;
      }
      case "two_counted_int_arrays": {
        const [p0, p1] = schema.params;
        readerLines.push(
          "        int pos = 0;",
          "        int len1 = int.Parse(tokens[pos++]);",
          `        int[] ${p0.name} = new int[len1];`,
          `        for (int i = 0; i < len1; i++) ${p0.name}[i] = int.Parse(tokens[pos++]);`,
          "        int len2 = int.Parse(tokens[pos++]);",
          `        int[] ${p1.name} = new int[len2];`,
          `        for (int i = 0; i < len2; i++) ${p1.name}[i] = int.Parse(tokens[pos++]);`
        );
        break;
      }
      case "count_and_string_array": {
        const p0 = schema.params[0].name;
        readerLines.push(
          "        int count = int.Parse(tokens[0]);",
          `        string[] ${p0} = new string[count];`,
          `        for (int i = 0; i < count; i++) ${p0}[i] = tokens[i + 1];`
        );
        break;
      }
      case "matrix_int": {
        const p0 = schema.params[0].name;
        readerLines.push(
          "        int rows = int.Parse(tokens[0]), cols = int.Parse(tokens[1]), pos = 2;",
          `        int[][] ${p0} = new int[rows][];`,
          "        for (int r = 0; r < rows; r++) {",
          `            ${p0}[r] = new int[cols];`,
          `            for (int c = 0; c < cols; c++) ${p0}[r][c] = int.Parse(tokens[pos++]);`,
          "        }"
        );
        break;
      }
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
      printLines = [`        ${ret} result = ComputeAnswer(${callArgs});`, "        Console.WriteLine(result);"];
      break;
    case "bool":
      printLines = [
        `        bool result = ComputeAnswer(${callArgs});`,
        '        Console.WriteLine(result ? "true" : "false");',
      ];
      break;
    case "int[]":
    case "string[]":
      printLines = [
        `        ${ret} result = ComputeAnswer(${callArgs});`,
        '        Console.WriteLine(string.Join(" ", result));',
      ];
      break;
    case "int_clusters":
      printLines = [
        `        int[] result = ComputeAnswer(${callArgs});`,
        "        if (result.Length > 0) {",
        "            Console.WriteLine(result.Length);",
        '            Console.WriteLine(string.Join(" ", result));',
        "        }",
      ];
      break;
  }

  const tail =
    "\n\n    public static void Main(string[] args) {\n" +
    readerLines.join("\n") +
    "\n" +
    printLines.join("\n") +
    "\n    }\n}\n";

  return finalizeParts(head, slot, tail);
}

// ============================================================================
// Kotlin, Swift, Dart, Ruby, PHP, Perl, Lua, Haskell Generators
// ============================================================================
function ktType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int": return "Int";
    case "bool": return "Boolean";
    case "string": return "String";
    case "int[]":
    case "int_clusters": return "IntArray";
    case "string[]": return "Array<String>";
    case "int[][]": return "Array<IntArray>";
  }
}

function ktDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int": return "0";
    case "bool": return "false";
    case "string": return '""';
    case "int[]":
    case "int_clusters": return "intArrayOf()";
    case "string[]": return "emptyArray()";
  }
}

function buildKotlinParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "import java.util.Scanner\n\n";
  const args = schema.params.map((p) => `${p.name}: ${ktType(p.type)}`).join(", ");
  const ret = ktType(schema.returnType);
  const slot =
    `// ${schema.doc}\n` +
    `fun computeAnswer(${args}): ${ret} {\n` +
    `    // Write your solution here\n` +
    `    return ${ktDefaultReturn(schema.returnType)}\n` +
    `}`;

  const callArgs = schema.params.map((p) => p.name).join(", ");
  let readerLines: string[] = [];
  if (schema.inputMode === "single_line_string") {
    readerLines = [
      "    val sc = Scanner(System.`in`)",
      `    val ${schema.params[0].name} = if (sc.hasNextLine()) sc.nextLine() else ""`,
    ];
  } else {
    readerLines = ["    val sc = Scanner(System.`in`)"];
    switch (schema.inputMode) {
      case "single_int":
        readerLines.push(`    if (!sc.hasNextInt()) return`, `    val ${schema.params[0].name} = sc.nextInt()`);
        break;
      case "single_token_string":
        readerLines.push(`    val ${schema.params[0].name} = if (sc.hasNext()) sc.next() else ""`);
        break;
      case "two_token_strings":
        readerLines.push(
          "    if (!sc.hasNext()) return",
          `    val ${schema.params[0].name} = sc.next()`,
          "    if (!sc.hasNext()) return",
          `    val ${schema.params[1].name} = sc.next()`
        );
        break;
      case "count_and_int_array":
        readerLines.push(
          "    if (!sc.hasNextInt()) return",
          "    val count = sc.nextInt()",
          `    val ${schema.params[0].name} = IntArray(count) { sc.nextInt() }`
        );
        break;
      case "count_int_array_and_int":
        readerLines.push(
          "    if (!sc.hasNextInt()) return",
          "    val count = sc.nextInt()",
          `    val ${schema.params[0].name} = IntArray(count) { sc.nextInt() }`,
          "    if (!sc.hasNextInt()) return",
          `    val ${schema.params[1].name} = sc.nextInt()`
        );
        break;
      case "two_counted_int_arrays":
        readerLines.push(
          "    if (!sc.hasNextInt()) return",
          "    val len1 = sc.nextInt()",
          `    val ${schema.params[0].name} = IntArray(len1) { sc.nextInt() }`,
          "    if (!sc.hasNextInt()) return",
          "    val len2 = sc.nextInt()",
          `    val ${schema.params[1].name} = IntArray(len2) { sc.nextInt() }`
        );
        break;
      case "count_and_string_array":
        readerLines.push(
          "    if (!sc.hasNextInt()) return",
          "    val count = sc.nextInt()",
          `    val ${schema.params[0].name} = Array(count) { sc.next() }`
        );
        break;
      case "matrix_int":
        readerLines.push(
          "    if (!sc.hasNextInt()) return",
          "    val rows = sc.nextInt()",
          "    val cols = sc.nextInt()",
          `    val ${schema.params[0].name} = Array(rows) { IntArray(cols) { sc.nextInt() } }`
        );
        break;
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
    case "bool":
      printLines = [`    val result = computeAnswer(${callArgs})`, "    println(result)"];
      break;
    case "int[]":
    case "string[]":
      printLines = [`    val result = computeAnswer(${callArgs})`, '    println(result.joinToString(" "))'];
      break;
    case "int_clusters":
      printLines = [
        `    val result = computeAnswer(${callArgs})`,
        "    if (result.isNotEmpty()) {",
        "        println(result.size)",
        '        println(result.joinToString(" "))',
        "    }",
      ];
      break;
  }

  const tail = `\n\nfun main() {\n${readerLines.join("\n")}\n${printLines.join("\n")}\n}\n`;
  return finalizeParts(head, slot, tail);
}

function swiftType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int": return "Int";
    case "bool": return "Bool";
    case "string": return "String";
    case "int[]":
    case "int_clusters": return "[Int]";
    case "string[]": return "[String]";
    case "int[][]": return "[[Int]]";
  }
}

function swiftDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int": return "0";
    case "bool": return "false";
    case "string": return '""';
    case "int[]":
    case "string[]":
    case "int_clusters": return "[]";
  }
}

function buildSwiftParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "import Foundation\n\n";
  const args = schema.params.map((p) => `_ ${p.name}: ${swiftType(p.type)}`).join(", ");
  const ret = swiftType(schema.returnType);
  const slot =
    `// ${schema.doc}\n` +
    `func computeAnswer(${args}) -> ${ret} {\n` +
    `    // Write your solution here\n` +
    `    return ${swiftDefaultReturn(schema.returnType)}\n` +
    `}`;

  const callArgs = schema.params.map((p) => p.name).join(", ");
  let readerLines: string[] = [
    "    let rawData = FileHandle.standardInput.readDataToEndOfFile()",
    '    let raw = String(data: rawData, encoding: .utf8) ?? ""',
  ];

  if (schema.inputMode === "single_line_string") {
    readerLines.push(
      `    var ${schema.params[0].name} = raw`,
      `    while ${schema.params[0].name}.last == "\\n" || ${schema.params[0].name}.last == "\\r" { ${schema.params[0].name}.removeLast() }`
    );
  } else {
    readerLines.push("    let tokens = raw.split { $0.isWhitespace }.map(String.init)");
    switch (schema.inputMode) {
      case "single_int":
        readerLines.push("    guard let tok = tokens.first, let " + schema.params[0].name + " = Int(tok) else { return }");
        break;
      case "single_token_string":
        readerLines.push(`    let ${schema.params[0].name} = tokens.first ?? ""`);
        break;
      case "two_token_strings":
        readerLines.push(
          "    if tokens.count < 2 { return }",
          `    let ${schema.params[0].name} = tokens[0], ${schema.params[1].name} = tokens[1]`
        );
        break;
      case "count_and_int_array":
        readerLines.push(
          "    guard let first = tokens.first, let count = Int(first) else { return }",
          `    let ${schema.params[0].name} = (0..<count).map { Int(tokens[$0 + 1]) ?? 0 }`
        );
        break;
      case "count_int_array_and_int":
        readerLines.push(
          "    guard let first = tokens.first, let count = Int(first) else { return }",
          `    let ${schema.params[0].name} = (0..<count).map { Int(tokens[$0 + 1]) ?? 0 }`,
          `    let ${schema.params[1].name} = Int(tokens[count + 1]) ?? 0`
        );
        break;
      case "two_counted_int_arrays":
        readerLines.push(
          "    if tokens.isEmpty { return }",
          "    var pos = 0",
          "    let len1 = Int(tokens[pos]) ?? 0; pos += 1",
          `    let ${schema.params[0].name} = (0..<len1).map { Int(tokens[pos + $0]) ?? 0 }; pos += len1`,
          "    let len2 = Int(tokens[pos]) ?? 0; pos += 1",
          `    let ${schema.params[1].name} = (0..<len2).map { Int(tokens[pos + $0]) ?? 0 }`
        );
        break;
      case "count_and_string_array":
        readerLines.push(
          "    guard let first = tokens.first, let count = Int(first) else { return }",
          `    let ${schema.params[0].name} = Array(tokens[1..<(count + 1)])`
        );
        break;
      case "matrix_int":
        readerLines.push(
          "    if tokens.count < 2 { return }",
          "    let rows = Int(tokens[0]) ?? 0, cols = Int(tokens[1]) ?? 0",
          "    var pos = 2",
          `    var ${schema.params[0].name}: [[Int]] = []`,
          "    for _ in 0..<rows {",
          "        let row = (0..<cols).map { Int(tokens[pos + $0]) ?? 0 }",
          "        pos += cols",
          `        ${schema.params[0].name}.append(row)`,
          "    }"
        );
        break;
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
      printLines = [`    let result = computeAnswer(${callArgs})`, "    print(result)"];
      break;
    case "bool":
      printLines = [`    let result = computeAnswer(${callArgs})`, '    print(result ? "true" : "false")'];
      break;
    case "int[]":
      printLines = [`    let result = computeAnswer(${callArgs})`, '    print(result.map(String.init).joined(separator: " "))'];
      break;
    case "string[]":
      printLines = [`    let result = computeAnswer(${callArgs})`, '    print(result.joined(separator: " "))'];
      break;
    case "int_clusters":
      printLines = [
        `    let result = computeAnswer(${callArgs})`,
        "    if !result.isEmpty {",
        "        print(result.count)",
        '        print(result.map(String.init).joined(separator: " "))',
        "    }",
      ];
      break;
  }

  const tail = `\n\nfunc solve() {\n${readerLines.join("\n")}\n${printLines.join("\n")}\n}\n\nsolve()\n`;
  return finalizeParts(head, slot, tail);
}

function dartType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int": return "int";
    case "bool": return "bool";
    case "string": return "String";
    case "int[]":
    case "int_clusters": return "List<int>";
    case "string[]": return "List<String>";
    case "int[][]": return "List<List<int>>";
  }
}

function dartDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int": return "0";
    case "bool": return "false";
    case "string": return "''";
    case "int[]":
    case "string[]":
    case "int_clusters": return "[]";
  }
}

function buildDartParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "import 'dart:convert';\nimport 'dart:io';\n\n";
  const args = schema.params.map((p) => `${dartType(p.type)} ${p.name}`).join(", ");
  const ret = dartType(schema.returnType);
  const slot =
    `// ${schema.doc}\n` +
    `${ret} computeAnswer(${args}) {\n` +
    `  // Write your solution here\n` +
    `  return ${dartDefaultReturn(schema.returnType)};\n` +
    `}`;

  const callArgs = schema.params.map((p) => p.name).join(", ");
  let readerLines: string[] = [
    "  final raw = utf8.decode(stdin.readBytesSync() ?? <int>[]);",
  ];
  // Wait: stdin.readLineSync vs File("/dev/stdin") in Dart 2.19: readByteSync loop works everywhere cleanly without extra imports
  readerLines = [
    "  final bytes = <int>[];",
    "  while (true) {",
    "    final b = stdin.readByteSync();",
    "    if (b == -1) break;",
    "    bytes.add(b);",
    "  }",
    "  final raw = utf8.decode(bytes);",
  ];

  if (schema.inputMode === "single_line_string") {
    readerLines.push(`  final ${schema.params[0].name} = raw.replaceAll(RegExp(r'\\r?\\n\$'), '');`);
  } else {
    readerLines.push(
      "  final trimmed = raw.trim();",
      "  if (trimmed.isEmpty) return;",
      "  final tokens = trimmed.split(RegExp(r'\\s+'));"
    );
    switch (schema.inputMode) {
      case "single_int":
        readerLines.push(`  final ${schema.params[0].name} = int.parse(tokens[0]);`);
        break;
      case "single_token_string":
        readerLines.push(`  final ${schema.params[0].name} = tokens[0];`);
        break;
      case "two_token_strings":
        readerLines.push(
          "  if (tokens.length < 2) return;",
          `  final ${schema.params[0].name} = tokens[0], ${schema.params[1].name} = tokens[1];`
        );
        break;
      case "count_and_int_array":
        readerLines.push(
          "  final count = int.parse(tokens[0]);",
          `  final ${schema.params[0].name} = tokens.sublist(1, count + 1).map(int.parse).toList();`
        );
        break;
      case "count_int_array_and_int":
        readerLines.push(
          "  final count = int.parse(tokens[0]);",
          `  final ${schema.params[0].name} = tokens.sublist(1, count + 1).map(int.parse).toList();`,
          `  final ${schema.params[1].name} = int.parse(tokens[count + 1]);`
        );
        break;
      case "two_counted_int_arrays":
        readerLines.push(
          "  int pos = 0;",
          "  final len1 = int.parse(tokens[pos++]);",
          `  final ${schema.params[0].name} = tokens.sublist(pos, pos + len1).map(int.parse).toList();`,
          "  pos += len1;",
          "  final len2 = int.parse(tokens[pos++]);",
          `  final ${schema.params[1].name} = tokens.sublist(pos, pos + len2).map(int.parse).toList();`
        );
        break;
      case "count_and_string_array":
        readerLines.push(
          "  final count = int.parse(tokens[0]);",
          `  final ${schema.params[0].name} = tokens.sublist(1, count + 1);`
        );
        break;
      case "matrix_int":
        readerLines.push(
          "  final rows = int.parse(tokens[0]), cols = int.parse(tokens[1]);",
          "  int pos = 2;",
          `  final ${schema.params[0].name} = <List<int>>[];`,
          "  for (int r = 0; r < rows; r++) {",
          `    ${schema.params[0].name}.add(tokens.sublist(pos, pos + cols).map(int.parse).toList());`,
          "    pos += cols;",
          "  }"
        );
        break;
    }
  }

  let printLines: string[] = [];
  switch (schema.returnType) {
    case "int":
    case "string":
      printLines = [`  final result = computeAnswer(${callArgs});`, "  print(result);"];
      break;
    case "bool":
      printLines = [`  final result = computeAnswer(${callArgs});`, "  print(result ? 'true' : 'false');"];
      break;
    case "int[]":
    case "string[]":
      printLines = [`  final result = computeAnswer(${callArgs});`, "  print(result.join(' '));"];
      break;
    case "int_clusters":
      printLines = [
        `  final result = computeAnswer(${callArgs});`,
        "  if (result.isNotEmpty) {",
        "    print(result.length);",
        "    print(result.join(' '));",
        "  }",
      ];
      break;
  }

  const tail = `\n\nvoid main() {\n${readerLines.join("\n")}\n${printLines.join("\n")}\n}\n`;
  return finalizeParts(head, slot, tail);
}

function buildDynamicScriptParts(
  schema: ProblemIOSchema,
  lang: "ruby" | "php" | "perl" | "lua"
): StarterTemplateParts {
  const argsList = schema.params.map((p) => p.name);
  const defaultRet =
    schema.returnType === "int"
      ? "0"
      : schema.returnType === "bool"
      ? "false"
      : schema.returnType === "string"
      ? '""'
      : lang === "lua"
      ? "{}"
      : "[]";

  if (lang === "ruby") {
    const head = "# Ruby 2.7 Standard IO Harness\n\n";
    const slot =
      `# ${schema.doc}\n` +
      `def compute_answer(${argsList.join(", ")})\n` +
      `  # Write your solution here\n` +
      `  ${defaultRet}\n` +
      `end`;
    const reader =
      schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string"
        ? [`  ${argsList[0]} = STDIN.read.sub(/\\r?\\n\\z/, "")`]
        : [
            "  tokens = STDIN.read.split",
            "  return if tokens.empty?",
            ...(schema.inputMode === "single_int"
              ? [`  ${argsList[0]} = tokens[0].to_i`]
              : schema.inputMode === "two_token_strings"
              ? ["  return if tokens.length < 2", `  ${argsList[0]}, ${argsList[1]} = tokens[0], tokens[1]`]
              : schema.inputMode === "count_and_int_array"
              ? ["  count = tokens[0].to_i", `  ${argsList[0]} = tokens[1, count].map(&:to_i)`]
              : schema.inputMode === "count_int_array_and_int"
              ? [
                  "  count = tokens[0].to_i",
                  `  ${argsList[0]} = tokens[1, count].map(&:to_i)`,
                  `  ${argsList[1]} = tokens[count + 1].to_i`,
                ]
              : schema.inputMode === "two_counted_int_arrays"
              ? [
                  "  pos = 0",
                  "  len1 = tokens[pos].to_i; pos += 1",
                  `  ${argsList[0]} = tokens[pos, len1].map(&:to_i); pos += len1`,
                  "  len2 = tokens[pos].to_i; pos += 1",
                  `  ${argsList[1]} = tokens[pos, len2].map(&:to_i)`,
                ]
              : schema.inputMode === "count_and_string_array"
              ? ["  count = tokens[0].to_i", `  ${argsList[0]} = tokens[1, count]`]
              : [
                  "  rows, cols = tokens[0].to_i, tokens[1].to_i",
                  "  pos = 2",
                  `  ${argsList[0]} = Array.new(rows) { row = tokens[pos, cols].map(&:to_i); pos += cols; row }`,
                ]),
          ];
    const printer =
      schema.returnType === "int" || schema.returnType === "string"
        ? "  puts result"
        : schema.returnType === "bool"
        ? '  puts(result ? "true" : "false")'
        : schema.returnType === "int[]" || schema.returnType === "string[]"
        ? '  puts result.join(" ")'
        : '  unless result.empty?\n    puts result.length\n    puts result.join(" ")\n  end';
    const tail = `\n\ndef solve\n${reader.join("\n")}\n  result = compute_answer(${argsList.join(", ")})\n${printer}\nend\n\nsolve\n`;
    return finalizeParts(head, slot, tail);
  }

  if (lang === "php") {
    const head = "<?php\n\n";
    const phpArgs = argsList.map((a) => `$${a}`).join(", ");
    const slot =
      `// ${schema.doc}\n` +
      `function computeAnswer(${phpArgs}) {\n` +
      `    // Write your solution here\n` +
      `    return ${defaultRet};\n` +
      `}`;
    const reader =
      schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string"
        ? [`    $${argsList[0]} = preg_replace('/\\r?\\n$/', '', file_get_contents("php://stdin"));`]
        : [
            '    $raw = trim(file_get_contents("php://stdin"));',
            '    if ($raw === "") return;',
            "    $tokens = preg_split('/\\s+/', $raw);",
            ...(schema.inputMode === "single_int"
              ? [`    $${argsList[0]} = intval($tokens[0]);`]
              : schema.inputMode === "two_token_strings"
              ? ["    if (count($tokens) < 2) return;", `    $${argsList[0]} = $tokens[0]; $${argsList[1]} = $tokens[1];`]
              : schema.inputMode === "count_and_int_array"
              ? ["    $count = intval($tokens[0]);", `    $${argsList[0]} = array_map('intval', array_slice($tokens, 1, $count));`]
              : schema.inputMode === "count_int_array_and_int"
              ? [
                  "    $count = intval($tokens[0]);",
                  `    $${argsList[0]} = array_map('intval', array_slice($tokens, 1, $count));`,
                  `    $${argsList[1]} = intval($tokens[$count + 1]);`,
                ]
              : schema.inputMode === "two_counted_int_arrays"
              ? [
                  "    $pos = 0;",
                  "    $len1 = intval($tokens[$pos++]);",
                  `    $${argsList[0]} = array_map('intval', array_slice($tokens, $pos, $len1));`,
                  "    $pos += $len1;",
                  "    $len2 = intval($tokens[$pos++]);",
                  `    $${argsList[1]} = array_map('intval', array_slice($tokens, $pos, $len2));`,
                ]
              : schema.inputMode === "count_and_string_array"
              ? ["    $count = intval($tokens[0]);", `    $${argsList[0]} = array_slice($tokens, 1, $count);`]
              : [
                  "    $rows = intval($tokens[0]); $cols = intval($tokens[1]); $pos = 2;",
                  `    $${argsList[0]} = [];`,
                  "    for ($r = 0; $r < $rows; $r++) {",
                  `        $${argsList[0]}[] = array_map('intval', array_slice($tokens, $pos, $cols));`,
                  "        $pos += $cols;",
                  "    }",
                ]),
          ];
    const printer =
      schema.returnType === "int" || schema.returnType === "string"
        ? '    echo $result . "\\n";'
        : schema.returnType === "bool"
        ? '    echo ($result ? "true" : "false") . "\\n";'
        : schema.returnType === "int[]" || schema.returnType === "string[]"
        ? '    echo implode(" ", $result) . "\\n";'
        : '    if (count($result) > 0) {\n        echo count($result) . "\\n";\n        echo implode(" ", $result) . "\\n";\n    }';
    const tail = `\n\nfunction solve(): void {\n${reader.join("\n")}\n    $result = computeAnswer(${phpArgs});\n${printer}\n}\n\nsolve();\n`;
    return finalizeParts(head, slot, tail);
  }

  if (lang === "perl") {
    const head = "use strict;\nuse warnings;\n\n";
    const perlDefault =
      schema.returnType === "int" || schema.returnType === "bool"
        ? "0"
        : schema.returnType === "string"
        ? '""'
        : "()";
    const slot =
      `# ${schema.doc}\n` +
      `sub compute_answer {\n` +
      `    my (${argsList.map((a) => `$${a}`).join(", ")}) = @_;\n` +
      `    # Write your solution here\n` +
      `    return ${perlDefault};\n` +
      `}`;
    const reader =
      schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string"
        ? ['my $raw = do { local $/; <STDIN> } // "";', '$raw =~ s/\\r?\\n\\z//;', `my $${argsList[0]} = $raw;`]
        : [
            'my $raw = do { local $/; <STDIN> } // "";',
            'my @tokens = split(/\\s+/, $raw);',
            "shift @tokens if @tokens && $tokens[0] eq '';",
            "exit 0 unless @tokens;",
            ...(schema.inputMode === "single_int"
              ? [`my $${argsList[0]} = int($tokens[0]);`]
              : schema.inputMode === "two_token_strings"
              ? ["exit 0 if @tokens < 2;", `my ($${argsList[0]}, $${argsList[1]}) = ($tokens[0], $tokens[1]);`]
              : schema.inputMode === "count_and_int_array"
              ? ["my $count = int($tokens[0]);", `my $${argsList[0]} = [map { int($_) } @tokens[1 .. $count]];`]
              : schema.inputMode === "count_int_array_and_int"
              ? [
                  "my $count = int($tokens[0]);",
                  `my $${argsList[0]} = [map { int($_) } @tokens[1 .. $count]];`,
                  `my $${argsList[1]} = int($tokens[$count + 1]);`,
                ]
              : schema.inputMode === "two_counted_int_arrays"
              ? [
                  "my $pos = 0;",
                  "my $len1 = int($tokens[$pos++]);",
                  `my $${argsList[0]} = [map { int($_) } @tokens[$pos .. $pos + $len1 - 1]]; $pos += $len1;`,
                  "my $len2 = int($tokens[$pos++]);",
                  `my $${argsList[1]} = [map { int($_) } @tokens[$pos .. $pos + $len2 - 1]];`,
                ]
              : schema.inputMode === "count_and_string_array"
              ? ["my $count = int($tokens[0]);", `my $${argsList[0]} = [@tokens[1 .. $count]];`]
              : [
                  "my ($rows, $cols) = (int($tokens[0]), int($tokens[1]));",
                  "my $pos = 2;",
                  `my $${argsList[0]} = [];`,
                  "for (1 .. $rows) {",
                  `    push @$${argsList[0]}, [map { int($_) } @tokens[$pos .. $pos + $cols - 1]];`,
                  "    $pos += $cols;",
                  "}",
                ]),
          ];
    const perlCall = `compute_answer(${argsList.map((a) => `$${a}`).join(", ")})`;
    const printer =
      schema.returnType === "int" || schema.returnType === "string"
        ? `my $result = ${perlCall};\nprint "$result\\n";`
        : schema.returnType === "bool"
        ? `my $result = ${perlCall};\nprint(($result ? "true" : "false") . "\\n");`
        : schema.returnType === "int[]" || schema.returnType === "string[]"
        ? `my @result = ${perlCall};\nprint join(" ", @result) . "\\n";`
        : `my @result = ${perlCall};\nif (@result) {\n    print scalar(@result) . "\\n";\n    print join(" ", @result) . "\\n";\n}`;
    const tail = `\n\n${reader.join("\n")}\n${printer}\n`;
    return finalizeParts(head, slot, tail);
  }

  // Lua
  const head = "-- Lua 5.3 Standard IO Harness\n\n";
  const luaDefault =
    schema.returnType === "int"
      ? "0"
      : schema.returnType === "bool"
      ? "false"
      : schema.returnType === "string"
      ? '""'
      : "{}";
  const slot =
    `-- ${schema.doc}\n` +
    `local function compute_answer(${argsList.join(", ")})\n` +
    `    -- Write your solution here\n` +
    `    return ${luaDefault}\n` +
    `end`;
  const reader =
    schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string"
      ? [`    local ${argsList[0]} = (io.read("*a") or ""):gsub("\\r?\\n$", "")`]
      : [
          '    local raw = io.read("*a") or ""',
          "    local tokens = {}",
          '    for word in raw:gmatch("%S+") do tokens[#tokens + 1] = word end',
          "    if #tokens == 0 then return end",
          ...(schema.inputMode === "single_int"
            ? [`    local ${argsList[0]} = tonumber(tokens[1])`]
            : schema.inputMode === "two_token_strings"
            ? ["    if #tokens < 2 then return end", `    local ${argsList[0]}, ${argsList[1]} = tokens[1], tokens[2]`]
            : schema.inputMode === "count_and_int_array"
            ? [
                "    local count = tonumber(tokens[1])",
                `    local ${argsList[0]} = {}`,
                `    for i = 1, count do ${argsList[0]}[i] = tonumber(tokens[i + 1]) end`,
              ]
            : schema.inputMode === "count_int_array_and_int"
            ? [
                "    local count = tonumber(tokens[1])",
                `    local ${argsList[0]} = {}`,
                `    for i = 1, count do ${argsList[0]}[i] = tonumber(tokens[i + 1]) end`,
                `    local ${argsList[1]} = tonumber(tokens[count + 2])`,
              ]
            : schema.inputMode === "two_counted_int_arrays"
            ? [
                "    local pos = 1",
                "    local len1 = tonumber(tokens[pos]); pos = pos + 1",
                `    local ${argsList[0]} = {}`,
                `    for i = 1, len1 do ${argsList[0]}[i] = tonumber(tokens[pos]); pos = pos + 1 end`,
                "    local len2 = tonumber(tokens[pos]); pos = pos + 1",
                `    local ${argsList[1]} = {}`,
                `    for i = 1, len2 do ${argsList[1]}[i] = tonumber(tokens[pos]); pos = pos + 1 end`,
              ]
            : schema.inputMode === "count_and_string_array"
            ? [
                "    local count = tonumber(tokens[1])",
                `    local ${argsList[0]} = {}`,
                `    for i = 1, count do ${argsList[0]}[i] = tokens[i + 1] end`,
              ]
            : [
                "    local rows, cols = tonumber(tokens[1]), tonumber(tokens[2])",
                "    local pos = 3",
                `    local ${argsList[0]} = {}`,
                "    for r = 1, rows do",
                "        local row = {}",
                "        for c = 1, cols do row[c] = tonumber(tokens[pos]); pos = pos + 1 end",
                `        ${argsList[0]}[r] = row`,
                "    end",
              ]),
        ];
  const printer =
    schema.returnType === "int" || schema.returnType === "string"
      ? "    print(result)"
      : schema.returnType === "bool"
      ? '    print(result and "true" or "false")'
      : schema.returnType === "int[]" || schema.returnType === "string[]"
      ? '    local out = {}; for i, v in ipairs(result) do out[i] = tostring(v) end; print(table.concat(out, " "))'
      : '    if #result > 0 then\n        print(#result)\n        local out = {}; for i, v in ipairs(result) do out[i] = tostring(v) end; print(table.concat(out, " "))\n    end';
  const tail = `\n\nlocal function solve()\n${reader.join("\n")}\n    local result = compute_answer(${argsList.join(", ")})\n${printer}\nend\n\nsolve()\n`;
  return finalizeParts(head, slot, tail);
}

// ============================================================================
// Haskell
// ============================================================================
function hsType(t: IOParamType | IOReturnType): string {
  switch (t) {
    case "int": return "Int";
    case "bool": return "Bool";
    case "string": return "String";
    case "int[]":
    case "int_clusters": return "[Int]";
    case "string[]": return "[String]";
    case "int[][]": return "[[Int]]";
  }
}

function hsDefaultReturn(r: IOReturnType): string {
  switch (r) {
    case "int": return "0";
    case "bool": return "False";
    case "string": return '""';
    case "int[]":
    case "string[]":
    case "int_clusters": return "[]";
  }
}

function buildHaskellParts(schema: ProblemIOSchema): StarterTemplateParts {
  const head = "module Main where\n\nimport System.IO\n\n";
  const sig = [...schema.params.map((p) => hsType(p.type)), hsType(schema.returnType)].join(" -> ");
  const argNames = schema.params.map((p) => p.name).join(" ");
  const slot =
    `-- ${schema.doc}\n` +
    `computeAnswer :: ${sig}\n` +
    `computeAnswer ${argNames} =\n` +
    `    -- Write your solution here\n` +
    `    ${hsDefaultReturn(schema.returnType)}`;

  let parseBlock = "";
  switch (schema.inputMode) {
    case "single_line_string":
    case "single_token_string":
      parseBlock =
        "    contents <- getContents\n" +
        '    let sVal = reverse (dropWhile (\\ch -> ch == \'\\n\' || ch == \'\\r\') (reverse contents))\n' +
        "        result = computeAnswer sVal";
      break;
    case "single_int":
      parseBlock =
        "    contents <- getContents\n" +
        "    case words contents of\n" +
        "        (t0:_) -> do\n" +
        "            let result = computeAnswer (read t0 :: Int)";
      break;
    case "two_token_strings":
      parseBlock =
        "    contents <- getContents\n" +
        "    case words contents of\n" +
        "        (s0:t0:_) -> do\n" +
        "            let result = computeAnswer s0 t0";
      break;
    case "count_and_int_array":
      parseBlock =
        "    contents <- getContents\n" +
        "    case words contents of\n" +
        "        (nTok:rest) -> do\n" +
        "            let cnt = read nTok :: Int\n" +
        "                arr = map read (take cnt rest) :: [Int]\n" +
        "                result = computeAnswer arr";
      break;
    case "count_int_array_and_int":
      parseBlock =
        "    contents <- getContents\n" +
        "    case words contents of\n" +
        "        (nTok:rest) -> do\n" +
        "            let cnt = read nTok :: Int\n" +
        "                arr = map read (take cnt rest) :: [Int]\n" +
        "                extra = read (rest !! cnt) :: Int\n" +
        "                result = computeAnswer arr extra";
      break;
    case "two_counted_int_arrays":
      parseBlock =
        "    contents <- getContents\n" +
        "    case words contents of\n" +
        "        (nTok:rest1) -> do\n" +
        "            let cnt1 = read nTok :: Int\n" +
        "                arr1 = map read (take cnt1 rest1) :: [Int]\n" +
        "                (mTok:rest2) = drop cnt1 rest1\n" +
        "                cnt2 = read mTok :: Int\n" +
        "                arr2 = map read (take cnt2 rest2) :: [Int]\n" +
        "                result = computeAnswer arr1 arr2";
      break;
    case "count_and_string_array":
      parseBlock =
        "    contents <- getContents\n" +
        "    case words contents of\n" +
        "        (nTok:rest) -> do\n" +
        "            let cnt = read nTok :: Int\n" +
        "                arr = take cnt rest\n" +
        "                result = computeAnswer arr";
      break;
    case "matrix_int":
      parseBlock =
        "    contents <- getContents\n" +
        "    case words contents of\n" +
        "        (rTok:cTok:rest) -> do\n" +
        "            let rows = read rTok :: Int\n" +
        "                cols = read cTok :: Int\n" +
        "                nums = map read rest :: [Int]\n" +
        "                chunk [] = []\n" +
        "                chunk xs = take cols xs : chunk (drop cols xs)\n" +
        "                mat = take rows (chunk nums)\n" +
        "                result = computeAnswer mat";
      break;
  }

  const indent = schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string" ? "    " : "            ";
  let printLine = "";
  switch (schema.returnType) {
    case "int":
      printLine = `${indent}print result`;
      break;
    case "string":
      printLine = `${indent}putStrLn result`;
      break;
    case "bool":
      printLine = `${indent}putStrLn (if result then "true" else "false")`;
      break;
    case "int[]":
      printLine = `${indent}putStrLn (unwords (map show result))`;
      break;
    case "string[]":
      printLine = `${indent}putStrLn (unwords result)`;
      break;
    case "int_clusters":
      printLine = `${indent}if null result then return () else do\n${indent}    print (length result)\n${indent}    putStrLn (unwords (map show result))`;
      break;
  }

  const fallbackBranch =
    schema.inputMode === "single_line_string" || schema.inputMode === "single_token_string"
      ? ""
      : "\n        _ -> return ()";

  const tail = `\n\nmain :: IO ()\nmain = do\n${parseBlock}\n${printLine}${fallbackBranch}\n`;
  return finalizeParts(head, slot, tail);
}

// ============================================================================
// Public Dispatcher
// ============================================================================
export function generateStructuredStarterParts(
  schema: ProblemIOSchema,
  language: string
): StarterTemplateParts | null {
  const lang = language.toLowerCase();
  if (lang === "python3" || lang === "python") return buildPythonParts(schema);
  if (lang === "javascript" || lang === "js") return buildJsTsParts(schema, false);
  if (lang === "typescript" || lang === "ts") return buildJsTsParts(schema, true);
  if (lang === "cpp") return buildCppParts(schema);
  if (lang === "java") return buildJavaParts(schema);
  if (lang === "c") return buildCParts(schema);
  if (lang === "go") return buildGoParts(schema);
  if (lang === "rust" || lang === "rs") return buildRustParts(schema);
  if (lang === "csharp" || lang === "cs") return buildCSharpParts(schema);
  if (lang === "kotlin") return buildKotlinParts(schema);
  if (lang === "swift") return buildSwiftParts(schema);
  if (lang === "dart") return buildDartParts(schema);
  if (lang === "ruby") return buildDynamicScriptParts(schema, "ruby");
  if (lang === "php") return buildDynamicScriptParts(schema, "php");
  if (lang === "perl") return buildDynamicScriptParts(schema, "perl");
  if (lang === "lua") return buildDynamicScriptParts(schema, "lua");
  if (lang === "haskell") return buildHaskellParts(schema);
  return null;
}

export function generateAllStructuredStarters(
  schema: ProblemIOSchema
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const lang of STRUCTURED_IO_LANGUAGES) {
    const parts = generateStructuredStarterParts(schema, lang);
    if (parts) {
      out[lang] = parts.fullCode;
    }
  }
  return out;
}
