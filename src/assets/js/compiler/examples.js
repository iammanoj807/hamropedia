// Example programs for the compiler pages. Each one runs as it is; `stdin` is what a test
// types when the program asks for input (tests/compiler-examples run every example).

const py = (id, group, title, content, extra = {}) => ({ id, group, title, files: [{ name: 'main.py', content }, ...(extra.files || [])], stdin: extra.stdin || '' });
const java = (id, group, title, content, extra = {}) => ({ id, group, title, files: [{ name: extra.name || 'Main.java', content }, ...(extra.files || [])], stdin: extra.stdin || '', minJava: extra.minJava || 0 });

export const EXAMPLES = {
  python: [
    py('hello', 'Basics', 'Hello, World', `# Press Run (or Ctrl + Enter) to run this program.
print("Hello, World!")
print("नमस्ते, संसार!")   # Nepali and every other language works

name = input("What is your name? ")
print(f"Nice to meet you, {name}.")
`, { stdin: 'Manoj' }),
    py('input', 'Basics', 'Input and numbers', `# input() always gives text, so turn it into a number with int() or float().
length = float(input("Length of the room in metres: "))
width = float(input("Width of the room in metres: "))

area = length * width
print(f"Area: {area:.2f} square metres")
print(f"Perimeter: {2 * (length + width):.2f} metres")
`, { stdin: '4.5\n3' }),
    py('grade', 'Basics', 'If, elif, else: grade from marks', `marks = float(input("Enter your percentage: "))

if marks >= 90:
    grade = "A+"
elif marks >= 80:
    grade = "A"
elif marks >= 70:
    grade = "B+"
elif marks >= 60:
    grade = "B"
elif marks >= 50:
    grade = "C+"
elif marks >= 40:
    grade = "C"
else:
    grade = "Not graded"

print(f"{marks}% is grade {grade}")
`, { stdin: '78.5' }),
    py('table', 'Basics', 'Loops: multiplication table', `n = int(input("Which table? "))

for i in range(1, 11):
    print(f"{n} x {i:2} = {n * i}")

# The same with a while loop
total = 0
i = 1
while i <= 10:
    total += n * i
    i += 1
print("Sum of the table:", total)
`, { stdin: '7' }),
    py('functions', 'Basics', 'Functions: factorial, Fibonacci, prime', `def factorial(n):
    """n! = n x (n - 1) x ... x 1"""
    return 1 if n <= 1 else n * factorial(n - 1)


def fibonacci(count):
    numbers = []
    a, b = 0, 1
    for _ in range(count):
        numbers.append(a)
        a, b = b, a + b
    return numbers


def is_prime(n):
    if n < 2:
        return False
    for d in range(2, int(n ** 0.5) + 1):
        if n % d == 0:
            return False
    return True


print("5! =", factorial(5))
print("First 10 Fibonacci numbers:", fibonacci(10))
print("Primes below 50:", [n for n in range(50) if is_prime(n)])
`),
    py('strings', 'Basics', 'Strings: palindrome and vowels', `text = input("Type a word or sentence: ")

letters = [c.lower() for c in text if c.isalnum()]
print("Palindrome!" if letters == letters[::-1] else "Not a palindrome.")

vowels = sum(1 for c in text.lower() if c in "aeiou")
print("Vowels:", vowels)
print("Words:", len(text.split()))
print("Reversed:", text[::-1])
print("Upper case:", text.upper())
`, { stdin: 'A man a plan a canal Panama' }),
    py('lists', 'Basics', 'Lists and dictionaries', `marks = {"Aarav": 82, "Sita": 91, "Bibek": 67, "Maya": 74}

for name, mark in marks.items():
    print(f"{name:8} {mark}")

values = list(marks.values())
print("Average:", sum(values) / len(values))
print("Highest:", max(marks, key=marks.get), max(values))

# Sort by marks, highest first
ranking = sorted(marks.items(), key=lambda item: item[1], reverse=True)
for position, (name, mark) in enumerate(ranking, start=1):
    print(position, name, mark)
`),
    py('classes', 'Basics', 'Classes and objects', `class Student:
    def __init__(self, name, marks):
        self.name = name
        self.marks = marks

    def average(self):
        return sum(self.marks) / len(self.marks)

    def __str__(self):
        return f"{self.name}: average {self.average():.1f}"


class Monitor(Student):          # inheritance
    def __str__(self):
        return super().__str__() + " (class monitor)"


students = [Student("Aarav", [80, 72, 91]), Monitor("Sita", [95, 88, 92])]
for s in students:
    print(s)
`),
    py('errors', 'Basics', 'Handling errors: try and except', `while True:
    text = input("Enter a whole number (or q to stop): ")
    if text == "q":
        break
    try:
        number = int(text)
        print("100 divided by it is", 100 / number)
    except ValueError:
        print("That is not a whole number. Try again.")
    except ZeroDivisionError:
        print("You cannot divide by zero.")

print("Bye!")
`, { stdin: '8\nabc\n0\nq' }),
    py('files', 'Basics', 'Files: write and read', `# Files you create live in this browser tab's memory while the page is open.
with open("notes.txt", "w") as f:
    f.write("First line\\n")
    f.write("Second line\\n")

with open("notes.txt") as f:
    for number, line in enumerate(f, start=1):
        print(number, line.strip())

# marks.csv is the second tab of this example
import csv

with open("marks.csv") as f:
    rows = list(csv.DictReader(f))
print("Average:", sum(int(r["marks"]) for r in rows) / len(rows))
`, { files: [{ name: 'marks.csv', content: 'name,marks\nAarav,82\nSita,91\nBibek,67\n' }] }),
    py('modules', 'Basics', 'Two files: import your own module', `# main.py uses the functions written in shapes.py (the second tab).
import shapes

print("Circle area:", round(shapes.circle_area(3), 2))
print("Rectangle area:", shapes.rectangle_area(4, 5))
`, { files: [{ name: 'shapes.py', content: 'import math\n\n\ndef circle_area(radius):\n    return math.pi * radius ** 2\n\n\ndef rectangle_area(length, width):\n    return length * width\n' }] }),
    py('numpy', 'Libraries', 'NumPy: arrays', `# NumPy is downloaded the first time you run this (a few MB), then cached.
import numpy as np

a = np.array([[1, 2, 3], [4, 5, 6]])
print("Array:\\n", a)
print("Shape:", a.shape)
print("Times 2:\\n", a * 2)
print("Column totals:", a.sum(axis=0))
print("Mean:", a.mean())
print("Transpose:\\n", a.T)
print("Dot product:\\n", a @ a.T)
`),
    py('pandas', 'Libraries', 'pandas: a table of data', `import pandas as pd

df = pd.DataFrame({
    "student": ["Aarav", "Sita", "Bibek", "Maya", "Kiran"],
    "maths": [82, 91, 67, 74, 58],
    "science": [78, 88, 72, 69, 64],
})
df["total"] = df["maths"] + df["science"]

print(df)
print()
print(df.describe().round(1))
print()
print("Top student:", df.loc[df["total"].idxmax(), "student"])
`),
    py('plot', 'Libraries', 'Matplotlib: charts', `import matplotlib.pyplot as plt

subjects = ["Maths", "Science", "English", "Nepali", "Social"]
marks = [82, 78, 74, 88, 69]

plt.bar(subjects, marks, color="#2453c4")
plt.title("Marks by subject")
plt.ylabel("Marks")
plt.ylim(0, 100)
plt.show()        # the chart appears in the output panel

import numpy as np

x = np.linspace(0, 2 * np.pi, 200)
plt.plot(x, np.sin(x), label="sin(x)")
plt.plot(x, np.cos(x), label="cos(x)")
plt.legend()
plt.grid(True)
plt.show()
`),
    py('turtle-star', 'Turtle', 'Turtle: square and star', `import turtle

t = turtle.Turtle()
t.speed(6)

t.color("blue")
for _ in range(4):
    t.forward(120)
    t.left(90)

t.penup()
t.goto(-160, 40)
t.pendown()

t.color("red", "gold")
t.begin_fill()
for _ in range(5):
    t.forward(140)
    t.right(144)
t.end_fill()

turtle.done()
`),
    py('turtle-spiral', 'Turtle', 'Turtle: colour spiral', `import turtle

turtle.bgcolor("black")
t = turtle.Turtle()
t.speed(0)          # 0 is the fastest
t.width(2)

colours = ["red", "orange", "yellow", "green", "cyan", "violet"]
for i in range(180):
    t.color(colours[i % 6])
    t.forward(i * 1.5)
    t.left(59)

t.hideturtle()
turtle.done()
`),
  ],

  java: [
    java('hello', 'Basics', 'Hello, World', `// Press Run (or Ctrl + Enter) to compile and run this program.
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        System.out.println("नमस्ते, संसार!");   // Nepali and every other language works

        Scanner sc = new Scanner(System.in);
        System.out.print("What is your name? ");
        String name = sc.nextLine();
        System.out.println("Nice to meet you, " + name + ".");
    }
}
`, { stdin: 'Manoj' }),
    java('input', 'Basics', 'Scanner input and numbers', `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        System.out.print("Length of the room in metres: ");
        double length = sc.nextDouble();
        System.out.print("Width of the room in metres: ");
        double width = sc.nextDouble();

        double area = length * width;
        System.out.printf("Area: %.2f square metres%n", area);
        System.out.printf("Perimeter: %.2f metres%n", 2 * (length + width));
    }
}
`, { stdin: '4.5\n3' }),
    java('grade', 'Basics', 'If and else: grade from marks', `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Enter your percentage: ");
        double marks = sc.nextDouble();

        String grade;
        if (marks >= 90) grade = "A+";
        else if (marks >= 80) grade = "A";
        else if (marks >= 70) grade = "B+";
        else if (marks >= 60) grade = "B";
        else if (marks >= 50) grade = "C+";
        else if (marks >= 40) grade = "C";
        else grade = "Not graded";

        System.out.println(marks + "% is grade " + grade);
    }
}
`, { stdin: '78.5' }),
    java('calculator', 'Basics', 'Switch: a simple calculator', `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("First number: ");
        double a = sc.nextDouble();
        System.out.print("Operator (+ - * /): ");
        char op = sc.next().charAt(0);
        System.out.print("Second number: ");
        double b = sc.nextDouble();

        switch (op) {
            case '+': System.out.println(a + b); break;
            case '-': System.out.println(a - b); break;
            case '*': System.out.println(a * b); break;
            case '/':
                if (b == 0) System.out.println("You cannot divide by zero.");
                else System.out.println(a / b);
                break;
            default: System.out.println("Unknown operator: " + op);
        }
    }
}
`, { stdin: '12\n*\n3.5' }),
    java('table', 'Basics', 'Loops: multiplication table', `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Which table? ");
        int n = sc.nextInt();

        for (int i = 1; i <= 10; i++) {
            System.out.printf("%d x %2d = %d%n", n, i, n * i);
        }

        // The same with a while loop
        int total = 0;
        int i = 1;
        while (i <= 10) {
            total += n * i;
            i++;
        }
        System.out.println("Sum of the table: " + total);
    }
}
`, { stdin: '7' }),
    java('methods', 'Basics', 'Methods: factorial, Fibonacci, prime', `public class Main {
    static long factorial(int n) {
        return n <= 1 ? 1 : n * factorial(n - 1);   // recursion
    }

    static boolean isPrime(int n) {
        if (n < 2) return false;
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.println("5! = " + factorial(5));

        System.out.print("First 10 Fibonacci numbers:");
        int a = 0, b = 1;
        for (int i = 0; i < 10; i++) {
            System.out.print(" " + a);
            int next = a + b;
            a = b;
            b = next;
        }
        System.out.println();

        System.out.print("Primes below 50:");
        for (int n = 0; n < 50; n++) {
            if (isPrime(n)) System.out.print(" " + n);
        }
        System.out.println();
    }
}
`),
    java('arrays', 'Basics', 'Arrays: sum, largest, sorting', `import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] marks = {82, 91, 67, 74, 58};

        int sum = 0;
        int largest = marks[0];
        for (int m : marks) {
            sum += m;
            if (m > largest) largest = m;
        }
        System.out.println("Sum: " + sum);
        System.out.println("Average: " + (double) sum / marks.length);
        System.out.println("Largest: " + largest);

        Arrays.sort(marks);
        System.out.println("Sorted: " + Arrays.toString(marks));

        int[][] grid = {{1, 2, 3}, {4, 5, 6}};
        for (int[] row : grid) {
            System.out.println(Arrays.toString(row));
        }
    }
}
`),
    java('strings', 'Basics', 'Strings: palindrome and vowels', `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Type a word or sentence: ");
        String text = sc.nextLine();

        String letters = text.toLowerCase().replaceAll("[^a-z0-9]", "");
        String reversed = new StringBuilder(letters).reverse().toString();
        System.out.println(letters.equals(reversed) ? "Palindrome!" : "Not a palindrome.");

        int vowels = 0;
        for (char c : text.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(c) >= 0) vowels++;
        }
        System.out.println("Vowels: " + vowels);
        System.out.println("Words: " + text.trim().split("\\\\s+").length);
        System.out.println("Upper case: " + text.toUpperCase());
    }
}
`, { stdin: 'A man a plan a canal Panama' }),
    java('classes', 'Object-oriented', 'Classes and objects', `public class Main {
    static class Student {
        private final String name;
        private final int[] marks;

        Student(String name, int... marks) {
            this.name = name;
            this.marks = marks;
        }

        double average() {
            int sum = 0;
            for (int m : marks) sum += m;
            return (double) sum / marks.length;
        }

        @Override
        public String toString() {
            return String.format("%s: average %.1f", name, average());
        }
    }

    public static void main(String[] args) {
        Student[] students = { new Student("Aarav", 80, 72, 91), new Student("Sita", 95, 88, 92) };
        for (Student s : students) {
            System.out.println(s);
        }
    }
}
`),
    java('inheritance', 'Object-oriented', 'Inheritance and interfaces', `interface Shape {
    double area();
}

abstract class Named implements Shape {
    private final String name;
    Named(String name) { this.name = name; }
    @Override public String toString() { return String.format("%s with area %.2f", name, area()); }
}

class Circle extends Named {
    private final double radius;
    Circle(double radius) { super("Circle"); this.radius = radius; }
    @Override public double area() { return Math.PI * radius * radius; }
}

class Rectangle extends Named {
    private final double length, width;
    Rectangle(double length, double width) { super("Rectangle"); this.length = length; this.width = width; }
    @Override public double area() { return length * width; }
}

public class Main {
    public static void main(String[] args) {
        Shape[] shapes = { new Circle(3), new Rectangle(4, 5) };
        for (Shape s : shapes) {
            System.out.println(s);       // the same call runs different code: polymorphism
        }
    }
}
`),
    java('collections', 'Object-oriented', 'ArrayList and HashMap', `import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>();
        names.add("Sita");
        names.add("Aarav");
        names.add("Maya");
        Collections.sort(names);
        System.out.println(names + " has " + names.size() + " names");

        Map<String, Integer> marks = new HashMap<>();
        marks.put("Aarav", 82);
        marks.put("Sita", 91);
        marks.put("Maya", 74);

        int total = 0;
        for (Map.Entry<String, Integer> e : marks.entrySet()) {
            total += e.getValue();
        }
        System.out.println("Average: " + (double) total / marks.size());
        System.out.println("Sita scored " + marks.get("Sita"));
        System.out.println("Bibek scored " + marks.getOrDefault("Bibek", 0));
    }
}
`),
    java('exceptions', 'Object-oriented', 'Exceptions: try, catch, finally', `import java.util.InputMismatchException;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        try {
            System.out.print("Enter a whole number: ");
            int number = sc.nextInt();
            System.out.println("100 divided by it is " + 100 / number);
        } catch (InputMismatchException e) {
            System.out.println("That is not a whole number.");
        } catch (ArithmeticException e) {
            System.out.println("You cannot divide by zero.");
        } finally {
            System.out.println("This line always runs.");
        }
    }
}
`, { stdin: '0' }),
    java('twofiles', 'Object-oriented', 'Two files: a class in its own file', `// Main.java uses the Student class written in Student.java (the second tab).
public class Main {
    public static void main(String[] args) {
        Student s = new Student("Sita", 91);
        s.addMarks(5);
        System.out.println(s.describe());
    }
}
`, { files: [{ name: 'Student.java', content: `public class Student {
    private final String name;
    private int marks;

    public Student(String name, int marks) {
        this.name = name;
        this.marks = marks;
    }

    public void addMarks(int extra) {
        marks += extra;
    }

    public String describe() {
        return name + " has " + marks + " marks";
    }
}
` }] }),
    java('threads', 'More', 'Threads', `public class Main {
    private static int counter = 0;

    private static synchronized void add() {
        counter++;
    }

    public static void main(String[] args) throws InterruptedException {
        Runnable work = () -> {
            for (int i = 0; i < 1000; i++) add();
            System.out.println(Thread.currentThread().getName() + " finished");
        };

        Thread a = new Thread(work, "Thread A");
        Thread b = new Thread(work, "Thread B");
        a.start();
        b.start();
        a.join();
        b.join();

        System.out.println("Counter: " + counter);   // 2000, because add() is synchronized
    }
}
`),
    java('modern', 'More', 'Records, var and switch (Java 21)', `import java.util.List;

public class Main {
    sealed interface Shape permits Circle, Rectangle {}
    record Circle(double radius) implements Shape {}
    record Rectangle(double length, double width) implements Shape {}

    static double area(Shape shape) {
        return switch (shape) {                       // pattern matching for switch
            case Circle c -> Math.PI * c.radius() * c.radius();
            case Rectangle r -> r.length() * r.width();
        };
    }

    public static void main(String[] args) {
        var shapes = List.of(new Circle(3), new Rectangle(4, 5));
        for (var shape : shapes) {
            System.out.printf("%s has area %.2f%n", shape, area(shape));
        }

        String message = """
            Text blocks keep
            line breaks as they are.
            """;
        System.out.print(message);
    }
}
`, { minJava: 21 }),
  ],
};
