package hp;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.PrintStream;
import java.io.StringWriter;
import java.lang.reflect.Constructor;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.tools.FileObject;
import javax.tools.ForwardingJavaFileManager;
import javax.tools.JavaCompiler;
import javax.tools.JavaFileManager;
import javax.tools.JavaFileObject;
import javax.tools.SimpleJavaFileObject;
import javax.tools.StandardJavaFileManager;
import javax.tools.ToolProvider;

/**
 * Compiles the Java files it is given, in memory, and runs the program with the page's
 * terminal as System.in, System.out and System.err.
 *
 * Arguments: the class to run ("-" to find one with a main method), the folder the source
 * files are in, the number of source files, their names, then the program's own arguments.
 * Source file number i is stored in that folder as "f" + i, because the page's in-memory
 * folder has no sub-folders; its real name (for example shapes/Circle.java) is the argument.
 *
 * Built into public/vendor/java/hp-launcher.jar by `npm run java-launcher`.
 */
public final class Launcher {
  private Launcher() {}

  /** System.in: asks the page for a line each time the program has read everything typed so far. */
  static final class TermIn extends InputStream {
    private byte[] buf = new byte[0];
    private int pos = 0;
    private boolean eof = false;

    private boolean fill() {
      if (eof) return false;
      System.out.flush();
      System.err.flush();
      String line = Term.readLine();
      if (line == null) { eof = true; return false; }
      buf = (line + "\n").getBytes(StandardCharsets.UTF_8);
      pos = 0;
      return true;
    }
    @Override public synchronized int read() {
      if (pos >= buf.length && !fill()) return -1;
      return buf[pos++] & 0xff;
    }
    @Override public synchronized int read(byte[] b, int off, int len) {
      if (len == 0) return 0;
      if (pos >= buf.length && !fill()) return -1;
      int n = Math.min(len, buf.length - pos);
      System.arraycopy(buf, pos, b, off, n);
      pos += n;
      return n;
    }
    @Override public synchronized int available() { return buf.length - pos; }
  }

  /** System.out and System.err: sends text to the page, never splitting a UTF-8 character. */
  static final class TermOut extends OutputStream {
    private final int fd;
    private final byte[] buf = new byte[8192];
    private int n = 0;
    TermOut(int fd) { this.fd = fd; }
    @Override public synchronized void write(int b) {
      if (n == buf.length) flush();
      buf[n++] = (byte) b;
    }
    @Override public synchronized void write(byte[] b, int off, int len) {
      while (len > 0) {
        if (n == buf.length) flush();
        int k = Math.min(len, buf.length - n);
        System.arraycopy(b, off, buf, n, k);
        n += k; off += k; len -= k;
      }
    }
    @Override public synchronized void flush() {
      if (n == 0) return;
      int end = n;
      int i = n - 1;
      int back = 0;
      while (i >= 0 && back < 3 && (buf[i] & 0xC0) == 0x80) { i--; back++; }
      if (i >= 0) {
        int lead = buf[i] & 0xff;
        int need = lead >= 0xF0 ? 4 : lead >= 0xE0 ? 3 : lead >= 0xC0 ? 2 : 1;
        if (need > 1 && n - i < need) end = i;
      }
      if (end == 0) return;
      String s = new String(buf, 0, end, StandardCharsets.UTF_8);
      System.arraycopy(buf, end, buf, 0, n - end);
      n -= end;
      Term.write(fd, s);
    }
  }

  /** A source file held in memory. */
  static final class Source extends SimpleJavaFileObject {
    private final String code;
    Source(String name, String code) {
      super(URI.create("mem:///" + name), Kind.SOURCE);
      this.code = code;
    }
    @Override public CharSequence getCharContent(boolean ignoreEncodingErrors) { return code; }
  }

  /** A compiled class held in memory. */
  static final class Compiled extends SimpleJavaFileObject {
    final ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    Compiled(String className) {
      super(URI.create("mem:///" + className.replace('.', '/') + ".class"), Kind.CLASS);
    }
    @Override public OutputStream openOutputStream() { return bytes; }
  }

  static final class MemManager extends ForwardingJavaFileManager<StandardJavaFileManager> {
    final Map<String, Compiled> classes = new TreeMap<String, Compiled>();
    final Map<String, String> sourceOf = new TreeMap<String, String>();
    MemManager(StandardJavaFileManager m) { super(m); }
    @Override public JavaFileObject getJavaFileForOutput(JavaFileManager.Location location, String className, JavaFileObject.Kind kind, FileObject sibling) {
      Compiled c = new Compiled(className);
      classes.put(className, c);
      if (sibling != null) {
        String n = sibling.getName();
        sourceOf.put(className, n.substring(n.lastIndexOf('/') + 1));
      }
      return c;
    }
  }

  static final class MemLoader extends ClassLoader {
    private final Map<String, Compiled> classes;
    MemLoader(Map<String, Compiled> classes, ClassLoader parent) { super(parent); this.classes = classes; }
    @Override protected Class<?> findClass(String name) throws ClassNotFoundException {
      Compiled c = classes.get(name);
      if (c == null) throw new ClassNotFoundException(name);
      byte[] b = c.bytes.toByteArray();
      return defineClass(name, b, 0, b.length);
    }
  }

  public static void main(String[] a) {
    PrintStream out, err;
    try {
      out = new PrintStream(new TermOut(1), true, "UTF-8");
      err = new PrintStream(new TermOut(2), true, "UTF-8");
    } catch (java.io.UnsupportedEncodingException e) { throw new RuntimeException(e); }
    System.setOut(out);
    System.setErr(err);
    System.setIn(new TermIn());
    int code;
    try {
      code = compileAndRun(a, out, err);
    } catch (Throwable t) {
      err.println("The compiler page hit an internal error: " + t);
      code = 70;
    }
    out.flush();
    err.flush();
    // After a normal return the JVM waits for the threads the program started, as the java
    // command does. Only a failure ends it at once.
    if (code != 0) System.exit(code);
  }

  private static int compileAndRun(String[] a, PrintStream out, PrintStream err) throws IOException {
    String wanted = a[0];
    String dir = a[1];
    int count = Integer.parseInt(a[2]);
    List<JavaFileObject> units = new ArrayList<JavaFileObject>();
    for (int i = 0; i < count; i++) {
      String name = a[3 + i];
      String text = new String(Files.readAllBytes(new File(dir, "f" + i).toPath()), StandardCharsets.UTF_8);
      units.add(new Source(name, text));
    }
    String[] args = Arrays.copyOfRange(a, 3 + count, a.length);

    long t0 = System.currentTimeMillis();
    JavaCompiler javac = ToolProvider.getSystemJavaCompiler();
    if (javac == null) { err.println("error: this Java runtime has no compiler"); return 70; }
    // javac prints its messages as it always does; they are read back here so that errors go
    // to the terminal unchanged and every message also reaches the editor with its line and column.
    StringWriter printed = new StringWriter();
    MemManager files = new MemManager(javac.getStandardFileManager(null, Locale.ENGLISH, StandardCharsets.UTF_8));
    List<String> options = Arrays.asList("-Xlint:cast,deprecation,divzero,empty,fallthrough,finally,overrides,rawtypes,removal,static,unchecked,varargs", "-proc:none", "-g");
    boolean ok;
    try {
      ok = javac.getTask(printed, files, null, options, null, units).call();
    } catch (RuntimeException e) {
      err.println("error: the compiler stopped unexpectedly: " + e);
      return 70;
    }
    int[] counts = publish(printed.toString(), err);
    int errors = counts[0], warnings = counts[1];
    long took = System.currentTimeMillis() - t0;
    if (errors > 0 || !ok) {
      err.println(errors + (errors == 1 ? " error" : " errors"));
      err.flush();
      Term.phase("compiled", "error " + took + " " + warnings);
      return 1;
    }
    Term.phase("compiled", "ok " + took + " " + warnings);

    MemLoader loader = new MemLoader(files.classes, Launcher.class.getClassLoader());
    Thread.currentThread().setContextClassLoader(loader);
    Method main = null;
    Class<?> owner = null;
    List<String> names = new ArrayList<String>();
    if (!wanted.equals("-")) names.add(wanted);
    for (String n : files.classes.keySet()) if (n.indexOf('$') < 0 && !names.contains(n)) names.add(n);
    for (String n : names) {
      if (!files.classes.containsKey(n)) continue;
      try {
        Class<?> c = Class.forName(n, false, loader);
        Method m = findMain(c);
        if (m != null) { main = m; owner = c; break; }
      } catch (Throwable e) { /* try the next class */ }
    }
    if (main == null) {
      err.println("error: no main method found. Add this to one of your classes:");
      err.println("    public static void main(String[] args) { ... }");
      return 1;
    }
    Term.phase("run", owner.getName());
    try {
      main.setAccessible(true);
      Object target = null;
      if (!Modifier.isStatic(main.getModifiers())) {
        Constructor<?> k = owner.getDeclaredConstructor();
        k.setAccessible(true);
        target = k.newInstance();
      }
      if (main.getParameterTypes().length == 1) main.invoke(target, (Object) args);
      else main.invoke(target);
    } catch (InvocationTargetException e) {
      out.flush();
      report(e.getCause() != null ? e.getCause() : e, err, files.sourceOf);
      return 1;
    } catch (Throwable e) {
      out.flush();
      report(e, err, files.sourceOf);
      return 1;
    }
    return 0;
  }

  private static final Pattern HEADER = Pattern.compile("^/?(.+?\\.java):(\\d+): (error|warning): (.*)$");
  private static final Pattern CARET = Pattern.compile("^\\s*\\^\\s*$");
  private static final Pattern SUMMARY = Pattern.compile("^\\d+ (error|warning)s?$");

  /**
   * Reads javac's printed messages. Each one goes to the editor; errors are also printed, so a
   * program that compiles shows nothing but its own output. Returns the error and warning counts.
   */
  private static int[] publish(String printed, PrintStream err) {
    String[] lines = printed.split("\n", -1);
    int errors = 0, warnings = 0;
    int i = 0;
    while (i < lines.length) {
      String line = lines[i].replace("\r", "");
      Matcher m = HEADER.matcher(line);
      if (!m.matches()) {
        // Messages with no position, such as "error: class Foo is public, should be declared in a file named Foo.java".
        if (line.startsWith("error: ")) { errors++; err.println(line); Term.diagnostic("error", "", 0, 0, line.substring(7)); }
        i++;
        continue;
      }
      String file = m.group(1);
      int lineNo = Integer.parseInt(m.group(2));
      String kind = m.group(3);
      StringBuilder message = new StringBuilder(m.group(4));
      List<String> block = new ArrayList<String>();
      block.add(file + ":" + lineNo + ": " + kind + ": " + m.group(4));
      int col = 0;
      boolean seenCaret = false;
      i++;
      while (i < lines.length) {
        String next = lines[i].replace("\r", "");
        if (HEADER.matcher(next).matches() || SUMMARY.matcher(next).matches() || next.startsWith("Note: ") || next.startsWith("error: ")) break;
        if (!seenCaret && CARET.matcher(next).matches()) { seenCaret = true; col = next.indexOf('^') + 1; }
        else if (seenCaret && !next.trim().isEmpty()) message.append('\n').append(next.trim());
        if (!(next.isEmpty() && i == lines.length - 1)) block.add(next);
        i++;
      }
      if (kind.equals("error")) {
        errors++;
        for (String b : block) err.println(b);
      } else {
        warnings++;
      }
      Term.diagnostic(kind, file, lineNo, col, message.toString());
    }
    return new int[] { errors, warnings };
  }

  /** The main method the java command would pick: main(String[]) first, then main(), static or not. */
  private static Method findMain(Class<?> c) {
    for (int pass = 0; pass < 2; pass++) {
      for (Class<?> k = c; k != null && k != Object.class; k = k.getSuperclass()) {
        try {
          Method m = pass == 0 ? k.getDeclaredMethod("main", String[].class) : k.getDeclaredMethod("main");
          if (m.getReturnType() == void.class && !Modifier.isPrivate(m.getModifiers())) return m;
        } catch (NoSuchMethodException e) { /* keep looking */ }
      }
    }
    return null;
  }

  private static boolean internal(String cn) {
    return cn.startsWith("sun.reflect.") || cn.startsWith("jdk.internal.") || cn.startsWith("java.lang.reflect.") || cn.startsWith("java.lang.invoke.");
  }

  /**
   * Prints the exception the way the java command does, without this launcher's own frames
   * and with the source file name of each of the user's classes.
   */
  private static void report(Throwable t, PrintStream err, Map<String, String> sourceOf) {
    for (Throwable x = t; x != null; x = x.getCause()) {
      StackTraceElement[] st = x.getStackTrace();
      int end = st.length;
      for (int i = 0; i < st.length; i++) {
        if (st[i].getClassName().startsWith("hp.Launcher")) { end = i; break; }
      }
      while (end > 0 && internal(st[end - 1].getClassName())) end--;
      StackTraceElement[] keep = new StackTraceElement[end];
      for (int i = 0; i < end; i++) {
        StackTraceElement e = st[i];
        String cn = e.getClassName();
        String file = sourceOf.get(cn);
        if (file == null && cn.indexOf('$') > 0) file = sourceOf.get(cn.substring(0, cn.indexOf('$')));
        // This JVM does not record line numbers, so show the file alone: "at Main.main(Main.java)".
        keep[i] = file != null && (e.getFileName() == null || e.getLineNumber() <= 0) ? new StackTraceElement(cn, e.getMethodName(), file, -1) : e;
      }
      x.setStackTrace(keep);
    }
    err.print("Exception in thread \"main\" ");
    t.printStackTrace(err);
    err.flush();
  }
}
