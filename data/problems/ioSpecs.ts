import { SupportedLanguage } from "@/types/problem";
import {
  ProblemIOSchema,
  generateAllStructuredStarters,
} from "@/lib/runners/structuredTemplates";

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
  ioSchema: ProblemIOSchema;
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

// Generates clean three-part starters (head + slot with "# Write your solution here" stub + tail)
function defineIOSpec(spec: {
  inputFormat: string;
  outputFormat: string;
  tests: IOTestCase[];
  numericTolerance?: number;
  ioSchema: ProblemIOSchema;
}): ProblemIOSpec {
  return {
    ...spec,
    starterTemplates: generateAllStructuredStarters(spec.ioSchema),
  };
}

export const PROBLEM_IO_SPECS: Record<string, ProblemIOSpec> = {
  "target-pair-sum": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_int_array_and_int",
      "params": [
        {
          "name": "nums",
          "type": "int[]"
        },
        {
          "name": "target",
          "type": "int"
        }
      ],
      "returnType": "int[]",
      "doc": "Return two 0-based indices whose values sum to target."
    }
  }),
  "palindrome-sentence": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "single_line_string",
      "params": [
        {
          "name": "s",
          "type": "string"
        }
      ],
      "returnType": "bool",
      "doc": "Return true if alphanumeric characters in s form a palindrome, false otherwise."
    }
  }),
  "valid-delimiter-pairs": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "single_line_string",
      "params": [
        {
          "name": "s",
          "type": "string"
        }
      ],
      "returnType": "bool",
      "doc": "Return true if brackets in s are balanced and valid, false otherwise."
    }
  }),
  "maximum-contiguous-gain": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_and_int_array",
      "params": [
        {
          "name": "nums",
          "type": "int[]"
        }
      ],
      "returnType": "int",
      "doc": "Return the maximum sum of any contiguous subarray in nums."
    }
  }),
  "condense-sorted-arrays": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "two_counted_int_arrays",
      "params": [
        {
          "name": "nums1",
          "type": "int[]"
        },
        {
          "name": "nums2",
          "type": "int[]"
        }
      ],
      "returnType": "int[]",
      "doc": "Return a single sorted array merging nums1 and nums2."
    }
  }),
  "fizz-buzz-matrix": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "single_int",
      "params": [
        {
          "name": "n",
          "type": "int"
        }
      ],
      "returnType": "string[]",
      "doc": "Return the n-element FizzBuzz sequence from 1 to n as strings."
    }
  }),
  "frequency-anagrams": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "two_token_strings",
      "params": [
        {
          "name": "s",
          "type": "string"
        },
        {
          "name": "t",
          "type": "string"
        }
      ],
      "returnType": "bool",
      "doc": "Return true if strings s and t are anagrams, false otherwise."
    }
  }),
  "binary-interval-search": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_int_array_and_int",
      "params": [
        {
          "name": "nums",
          "type": "int[]"
        },
        {
          "name": "target",
          "type": "int"
        }
      ],
      "returnType": "int",
      "doc": "Return the 0-based index of target in nums, or -1 if absent."
    }
  }),
  "longest-unique-substring": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "single_line_string",
      "params": [
        {
          "name": "s",
          "type": "string"
        }
      ],
      "returnType": "int",
      "doc": "Return the length of the longest substring without repeating characters."
    }
  }),
  "vowel-consonant-flip": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "single_line_string",
      "params": [
        {
          "name": "s",
          "type": "string"
        }
      ],
      "returnType": "string",
      "doc": "Return string s with all vowels reversed in order."
    }
  }),
  "rotate-array-k-steps": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_int_array_and_int",
      "params": [
        {
          "name": "nums",
          "type": "int[]"
        },
        {
          "name": "k",
          "type": "int"
        }
      ],
      "returnType": "int[]",
      "doc": "Return array nums rotated right by k steps."
    }
  }),
  "container-water-reservoir": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_and_int_array",
      "params": [
        {
          "name": "heights",
          "type": "int[]"
        }
      ],
      "returnType": "int",
      "doc": "Return the maximum water area formed by two vertical lines in heights."
    }
  }),
  "missing-token-sequence": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_and_int_array",
      "params": [
        {
          "name": "nums",
          "type": "int[]"
        }
      ],
      "returnType": "int",
      "doc": "Return the single missing integer in [0..n] from nums."
    }
  }),
  "compress-char-runs": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "single_line_string",
      "params": [
        {
          "name": "s",
          "type": "string"
        }
      ],
      "returnType": "string",
      "doc": "Return the run-length compressed string for s."
    }
  }),
  "spiral-matrix-walk": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "matrix_int",
      "params": [
        {
          "name": "matrix",
          "type": "int[][]"
        }
      ],
      "returnType": "int[]",
      "doc": "Return all elements of matrix in clockwise spiral order."
    }
  }),
  "coin-denominations-ways": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_int_array_and_int",
      "params": [
        {
          "name": "coins",
          "type": "int[]"
        },
        {
          "name": "amount",
          "type": "int"
        }
      ],
      "returnType": "int",
      "doc": "Return minimum coins needed to form amount, or -1 if impossible."
    }
  }),
  "climb-stair-ways": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "single_int",
      "params": [
        {
          "name": "n",
          "type": "int"
        }
      ],
      "returnType": "int",
      "doc": "Return number of distinct ways to climb n stairs."
    }
  }),
  "group-shifted-anagrams": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_and_string_array",
      "params": [
        {
          "name": "words",
          "type": "string[]"
        }
      ],
      "returnType": "int_clusters",
      "doc": "Return sorted cluster sizes after grouping anagrams in words."
    }
  }),
  "linked-cycle-detection": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_and_int_array",
      "params": [
        {
          "name": "nextIdx",
          "type": "int[]"
        }
      ],
      "returnType": "bool",
      "doc": "Return true if nextIdx pointer chain contains a cycle, false otherwise."
    }
  }),
  "stock-buy-sell-timing": defineIOSpec({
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
    "ioSchema": {
      "inputMode": "count_and_int_array",
      "params": [
        {
          "name": "prices",
          "type": "int[]"
        }
      ],
      "returnType": "int",
      "doc": "Return the maximum profit from one buy and one sell in prices."
    }
  })
};

export function getProblemIOSpec(slug: string): ProblemIOSpec | undefined {
  return PROBLEM_IO_SPECS[slug];
}
