import { QuizQuestion } from "@/types/testLab";

export const OUTPUT_PREDICTION_QUESTIONS: QuizQuestion[] = [
  // Python (5)
  {
    id: "bank-out-py-1",
    type: "output",
    topic: "Python",
    presetGroup: "output",
    language: "python",
    difficulty: "Easy",
    question: "What will be the exact output printed by this Python program?",
    code: `nums = [1, 2, 3, 4]
res = nums[1:3]
res.append(9)
print(len(nums), res)`,
    options: ["4 [2, 3, 9]", "5 [2, 3, 9]", "4 [1, 2, 9]", "4 [2, 3, 4, 9]"],
    correctIndex: 0,
    explanation: "List slicing nums[1:3] creates a shallow copy [2, 3]. Appending 9 modifies res without changing the original nums (length stays 4).",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-py-2",
    type: "output",
    topic: "Python",
    presetGroup: "output",
    language: "python",
    difficulty: "Medium",
    question: "Predict the exact stdout produced by the following Python snippet:",
    code: `def add_item(val, bucket=[]):
    bucket.append(val)
    return bucket

a = add_item(10)
b = add_item(20)
print(a, b)`,
    options: ["[10] [20]", "[10, 20] [10, 20]", "[10] [10, 20]", "TypeError"],
    correctIndex: 1,
    explanation: "Default mutable arguments in Python are evaluated once when the function is defined. Both calls mutate and return the same list object.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-py-3",
    type: "output",
    topic: "Python",
    presetGroup: "output",
    language: "python",
    difficulty: "Medium",
    question: "What does this Python dictionary snippet print?",
    code: `d = {True: "yes", 1: "one", 1.0: "float"}
print(len(d), d[True])`,
    options: ["3 yes", "1 float", "2 one", "3 float"],
    correctIndex: 1,
    explanation: "In Python, True == 1 == 1.0 and all three share the same hash value, so they map to the single key True whose value gets overwritten to 'float'.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-py-4",
    type: "output",
    topic: "Python",
    presetGroup: "output",
    language: "python",
    difficulty: "Easy",
    question: "Determine the output of this Python loop with else:",
    code: `for i in range(3):
    if i == 5:
        break
else:
    print("done")`,
    options: ["Nothing is printed", "done", "0 1 2 done", "SyntaxError"],
    correctIndex: 1,
    explanation: "A Python for-else block runs its else branch whenever the loop finishes normally without hitting a break statement.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-py-5",
    type: "output",
    topic: "Python",
    presetGroup: "output",
    language: "python",
    difficulty: "Hard",
    question: "What will this Python tuple assignment print?",
    code: `x = (1, 2, [3, 4])
x[2].append(5)
print(x[2])`,
    options: ["TypeError", "[3, 4]", "[3, 4, 5]", "(3, 4, 5)"],
    correctIndex: 2,
    explanation: "Although tuples are immutable (you cannot reassign x[2]), the list stored inside x[2] itself remains mutable and can be appended to in place.",
    aiVerified: "bank",
    source: "bank",
  },

  // JavaScript (5)
  {
    id: "bank-out-js-1",
    type: "output",
    topic: "JavaScript",
    presetGroup: "output",
    language: "javascript",
    difficulty: "Easy",
    question: "What will be logged to the console by this JavaScript code?",
    code: `const arr = [10, 2, 1];
arr.sort();
console.log(arr.join(","));`,
    options: ["1,2,10", "1,10,2", "10,2,1", "2,1,10"],
    correctIndex: 1,
    explanation: "Without a comparator function, Array.prototype.sort() converts elements to strings and sorts lexicographically: '1' < '10' < '2'.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-js-2",
    type: "output",
    topic: "JavaScript",
    presetGroup: "output",
    language: "javascript",
    difficulty: "Medium",
    question: "Predict the exact console output of this JavaScript snippet:",
    code: `let a = 5;
function test() {
  console.log(typeof a);
  let a = 10;
}
try {
  test();
} catch (e) {
  console.log(e.name);
}`,
    options: ["number", "undefined", "ReferenceError", "SyntaxError"],
    correctIndex: 2,
    explanation: "The inner 'let a = 10' creates a block-scoped binding hoisted into the Temporal Dead Zone (TDZ) of test(). Accessing 'a' before initialization throws ReferenceError.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-js-3",
    type: "output",
    topic: "JavaScript",
    presetGroup: "output",
    language: "javascript",
    difficulty: "Medium",
    question: "What does this JavaScript coercion expression print?",
    code: `console.log([] == ![]);`,
    options: ["true", "false", "TypeError", "undefined"],
    correctIndex: 0,
    explanation: "![] evaluates to false (empty array is truthy). Then [] == false coerces both sides to numbers: ToNumber('') is 0 and ToNumber(false) is 0, so 0 == 0 is true.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-js-4",
    type: "output",
    topic: "JavaScript",
    presetGroup: "output",
    language: "javascript",
    difficulty: "Easy",
    question: "What will be printed by the following closure loop?",
    code: `const fns = [];
for (var i = 0; i < 3; i++) {
  fns.push(() => i);
}
console.log(fns.map(fn => fn()).join(" "));`,
    options: ["0 1 2", "3 3 3", "2 2 2", "0 0 0"],
    correctIndex: 1,
    explanation: "'var' is function/global-scoped rather than block-scoped, so all three closures capture the same 'i', which equals 3 after the loop finishes.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-js-5",
    type: "output",
    topic: "JavaScript",
    presetGroup: "output",
    language: "javascript",
    difficulty: "Hard",
    question: "What is the output of this object spread and mutation snippet?",
    code: `const base = { count: 1, meta: { tag: "a" } };
const copy = { ...base };
copy.count = 9;
copy.meta.tag = "b";
console.log(base.count, base.meta.tag);`,
    options: ["1 a", "9 b", "1 b", "9 a"],
    correctIndex: 2,
    explanation: "Object spread ({ ...base }) performs a shallow copy. Primitive count is copied by value (base.count remains 1), while nested object meta is shared by reference (base.meta.tag becomes 'b').",
    aiVerified: "bank",
    source: "bank",
  },

  // C (5)
  {
    id: "bank-out-c-1",
    type: "output",
    topic: "C",
    presetGroup: "output",
    language: "c",
    difficulty: "Easy",
    question: "What does this C program print?",
    code: `#include <stdio.h>
int main() {
    int a = 5;
    printf("%d %d", a++, ++a);
    return 0;
}`,
    options: ["5 7", "6 7", "5 6", "Undefined behavior (unsequenced modification)"],
    correctIndex: 3,
    explanation: "Modifying the same variable twice (a++ and ++a) as arguments to printf without a sequence point between evaluations produces undefined behavior in the C standard.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-c-2",
    type: "output",
    topic: "C",
    presetGroup: "output",
    language: "c",
    difficulty: "Easy",
    question: "Predict the output of this C pointer arithmetic snippet:",
    code: `#include <stdio.h>
int main() {
    int arr[] = {10, 20, 30, 40};
    int *p = arr + 1;
    printf("%d", *(p + 2));
    return 0;
}`,
    options: ["20", "30", "40", "Garbage value"],
    correctIndex: 2,
    explanation: "p points to arr[1] (20). Adding 2 advances by 2 int elements to arr[3], whose value is 40.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-c-3",
    type: "output",
    topic: "C",
    presetGroup: "output",
    language: "c",
    difficulty: "Medium",
    question: "What will this C static variable program output?",
    code: `#include <stdio.h>
int counter() {
    static int c = 1;
    return c++;
}
int main() {
    printf("%d %d %d", counter(), counter(), counter());
    return 0;
}`,
    options: [
      "1 1 1",
      "1 2 3 (evaluated left to right, or order-dependent across compilers)",
      "2 3 4",
      "Compilation error",
    ],
    correctIndex: 1,
    explanation: "Static local variable c persists across function calls and starts at 1, returning 1, 2, and 3 across three invocations (unlike unsequenced writes to the same variable, each call has an internal sequence point, though argument evaluation order in C is unspecified between 1 2 3 and 3 2 1).",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-c-4",
    type: "output",
    topic: "C",
    presetGroup: "output",
    language: "c",
    difficulty: "Medium",
    question: "What is printed by this C sizeof array parameter check?",
    code: `#include <stdio.h>
int main() {
    char s[] = "hello";
    printf("%zu", sizeof(s));
    return 0;
}`,
    options: ["4", "5", "6", "8"],
    correctIndex: 2,
    explanation: "String literal \"hello\" includes 5 characters plus the implicit null terminator '\\0', so array s has 6 bytes.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-c-5",
    type: "output",
    topic: "C",
    presetGroup: "output",
    language: "c",
    difficulty: "Hard",
    question: "What will this C macro snippet print?",
    code: `#include <stdio.h>
#define SQ(x) x * x
int main() {
    printf("%d", SQ(2 + 3));
    return 0;
}`,
    options: ["25", "11", "10", "13"],
    correctIndex: 1,
    explanation: "Macros perform textual substitution without parentheses. SQ(2 + 3) expands to 2 + 3 * 2 + 3 = 2 + 6 + 3 = 11.",
    aiVerified: "bank",
    source: "bank",
  },

  // C++ (5)
  {
    id: "bank-out-cpp-1",
    type: "output",
    topic: "C++",
    presetGroup: "output",
    language: "cpp",
    difficulty: "Easy",
    question: "What does this C++ reference snippet print?",
    code: `#include <iostream>
int main() {
    int x = 10;
    int &ref = x;
    ref += 5;
    std::cout << x << " " << ref;
    return 0;
}`,
    options: ["10 15", "15 15", "15 10", "Compilation error"],
    correctIndex: 1,
    explanation: "ref is an alias for x. Incrementing ref by 5 mutates x directly, so both x and ref print 15.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-cpp-2",
    type: "output",
    topic: "C++",
    presetGroup: "output",
    language: "cpp",
    difficulty: "Medium",
    question: "Predict the output of this C++ virtual vs non-virtual dispatch example:",
    code: `#include <iostream>
struct Base {
    virtual void show() { std::cout << "B"; }
};
struct Derived : Base {
    void show() override { std::cout << "D"; }
};
int main() {
    Derived d;
    Base b = d;
    Base *ptr = &d;
    b.show();
    ptr->show();
    return 0;
}`,
    options: ["DD", "BD", "BB", "DB"],
    correctIndex: 1,
    explanation: "Assigning d to value 'Base b' causes object slicing, so b.show() prints 'B'. Calling through pointer 'Base *ptr = &d' uses virtual dispatch and prints 'D'.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-cpp-3",
    type: "output",
    topic: "C++",
    presetGroup: "output",
    language: "cpp",
    difficulty: "Medium",
    question: "What does this C++ vector capacity/size snippet output?",
    code: `#include <iostream>
#include <vector>
int main() {
    std::vector<int> v(3, 7);
    v.push_back(2);
    std::cout << v.size() << " " << v[1] + v[3];
    return 0;
}`,
    options: ["4 9", "4 5", "3 9", "2 9"],
    correctIndex: 0,
    explanation: "std::vector<int> v(3, 7) creates [7, 7, 7]. Pushing 2 gives [7, 7, 7, 2] (size 4). v[1] + v[3] = 7 + 2 = 9.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-cpp-4",
    type: "output",
    topic: "C++",
    presetGroup: "output",
    language: "cpp",
    difficulty: "Hard",
    question: "What is the printed output order of constructors and destructors here?",
    code: `#include <iostream>
struct Box {
    int id;
    Box(int i) : id(i) { std::cout << "+" << id; }
    ~Box() { std::cout << "-" << id; }
};
int main() {
    Box a(1);
    { Box b(2); }
    return 0;
}`,
    options: ["+1+2-1-2", "+1+2-2-1", "+1-1+2-2", "+2+1-2-1"],
    correctIndex: 1,
    explanation: "a(1) constructs (+1), inner block constructs b(2) (+2) and immediately destroys b at scope exit (-2), then main exits destroying a (-1).",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-cpp-5",
    type: "output",
    topic: "C++",
    presetGroup: "output",
    language: "cpp",
    difficulty: "Easy",
    question: "What does this C++ integer division expression output?",
    code: `#include <iostream>
int main() {
    std::cout << 7 / 2 << " " << 7 / 2.0;
    return 0;
}`,
    options: ["3.5 3.5", "3 3", "3 3.5", "3.0 3.5"],
    correctIndex: 2,
    explanation: "7 / 2 divides two ints, truncating to 3. 7 / 2.0 promotes 7 to double, giving 3.5.",
    aiVerified: "bank",
    source: "bank",
  },

  // Java (5)
  {
    id: "bank-out-java-1",
    type: "output",
    topic: "Java",
    presetGroup: "output",
    language: "java",
    difficulty: "Easy",
    question: "What does this Java String comparison snippet print?",
    code: `public class Main {
    public static void main(String[] args) {
        String a = "code";
        String b = new String("code");
        System.out.println((a == b) + " " + a.equals(b));
    }
}`,
    options: ["true true", "false true", "false false", "true false"],
    correctIndex: 1,
    explanation: "new String(\"code\") creates a separate heap object outside the string pool reference of 'a', so a == b is false while a.equals(b) compares characters and returns true.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-java-2",
    type: "output",
    topic: "Java",
    presetGroup: "output",
    language: "java",
    difficulty: "Medium",
    question: "What is printed by this Java Integer caching check?",
    code: `public class Main {
    public static void main(String[] args) {
        Integer x = 100, y = 100;
        Integer p = 200, q = 200;
        System.out.println((x == y) + " " + (p == q));
    }
}`,
    options: ["true true", "false false", "true false", "false true"],
    correctIndex: 2,
    explanation: "Java caches boxed Integer objects in the range [-128, 127]. 100 reuses the same cached object (true), whereas 200 boxes into two distinct objects (false).",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-java-3",
    type: "output",
    topic: "Java",
    presetGroup: "output",
    language: "java",
    difficulty: "Medium",
    question: "Predict the output of this Java try-finally snippet:",
    code: `public class Main {
    static int calc() {
        try {
            return 10;
        } finally {
            return 20;
        }
    }
    public static void main(String[] args) {
        System.out.println(calc());
    }
}`,
    options: ["10", "20", "30", "Compilation error"],
    correctIndex: 1,
    explanation: "The finally block executes before calc() returns to the caller. A return inside finally overrides any pending return value from try, so 20 is returned.",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-java-4",
    type: "output",
    topic: "Java",
    presetGroup: "output",
    language: "java",
    difficulty: "Easy",
    question: "What will this Java operator precedence expression print?",
    code: `public class Main {
    public static void main(String[] args) {
        System.out.println(1 + 2 + "3" + 4 + 5);
    }
}`,
    options: ["15", "339", "3345", "12345"],
    correctIndex: 2,
    explanation: "Addition associates left to right: 1 + 2 = 3 (int), then 3 + \"3\" = \"33\" (String), then \"33\" + 4 = \"334\", then \"334\" + 5 = \"3345\".",
    aiVerified: "bank",
    source: "bank",
  },
  {
    id: "bank-out-java-5",
    type: "output",
    topic: "Java",
    presetGroup: "output",
    language: "java",
    difficulty: "Hard",
    question: "What does this Java inheritance field vs method access snippet print?",
    code: `class Parent {
    int val = 10;
    int getVal() { return val; }
}
class Child extends Parent {
    int val = 20;
    @Override int getVal() { return val; }
}
public class Main {
    public static void main(String[] args) {
        Parent p = new Child();
        System.out.println(p.val + " " + p.getVal());
    }
}`,
    options: ["10 10", "20 20", "10 20", "20 10"],
    correctIndex: 2,
    explanation: "In Java, fields are resolved statically using the reference type (Parent.val = 10), whereas instance methods are dispatched dynamically at runtime (Child.getVal() = 20).",
    aiVerified: "bank",
    source: "bank",
  },
];
