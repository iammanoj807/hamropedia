package hp;

/** The page's terminal. Each method is implemented in JavaScript by the compiler page. */
public final class Term {
  private Term() {}
  /** One line typed in the terminal, without its line break; null when input is closed. */
  public static native String readLine();
  /** Text for the terminal: fd 1 is standard output, fd 2 is standard error. */
  public static native void write(int fd, String text);
  /** One compiler message, for the editor: kind is "error", "warning" or "note"; line and column start at 1, 0 when unknown. */
  public static native void diagnostic(String kind, String file, int line, int column, String message);
  /** Progress for the page: "compiled" with the time in ms, "run" with the class that starts. */
  public static native void phase(String name, String detail);
}
