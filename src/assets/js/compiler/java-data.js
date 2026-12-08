// What the Java editor knows about the Java library: which package each common class is in
// (for auto import) and the members it suggests after a dot. A hand-picked list of the
// classes used in school, college and interview programs, not the whole JDK.

/** Class name → package. Classes in java.lang need no import, so they are not listed. */
export const JAVA_CLASSES = {
  // java.util
  Scanner: 'java.util', ArrayList: 'java.util', List: 'java.util', LinkedList: 'java.util', HashMap: 'java.util',
  Map: 'java.util', HashSet: 'java.util', Set: 'java.util', TreeMap: 'java.util', TreeSet: 'java.util',
  LinkedHashMap: 'java.util', LinkedHashSet: 'java.util', Queue: 'java.util', Deque: 'java.util',
  ArrayDeque: 'java.util', PriorityQueue: 'java.util', Stack: 'java.util', Vector: 'java.util',
  Iterator: 'java.util', ListIterator: 'java.util', Collection: 'java.util', Collections: 'java.util',
  Arrays: 'java.util', Random: 'java.util', Objects: 'java.util', Optional: 'java.util',
  StringJoiner: 'java.util', StringTokenizer: 'java.util', Comparator: 'java.util', Date: 'java.util',
  Calendar: 'java.util', GregorianCalendar: 'java.util', Locale: 'java.util', UUID: 'java.util',
  InputMismatchException: 'java.util', NoSuchElementException: 'java.util', Hashtable: 'java.util',
  BitSet: 'java.util', EnumMap: 'java.util', Timer: 'java.util', TimerTask: 'java.util',
  // java.util.stream and java.util.function
  Collectors: 'java.util.stream', Stream: 'java.util.stream', IntStream: 'java.util.stream',
  Function: 'java.util.function', Predicate: 'java.util.function', Consumer: 'java.util.function',
  Supplier: 'java.util.function', BiFunction: 'java.util.function', UnaryOperator: 'java.util.function',
  BinaryOperator: 'java.util.function',
  // java.io and java.nio.file
  File: 'java.io', FileReader: 'java.io', FileWriter: 'java.io', BufferedReader: 'java.io',
  BufferedWriter: 'java.io', InputStreamReader: 'java.io', PrintWriter: 'java.io', IOException: 'java.io',
  FileNotFoundException: 'java.io', FileInputStream: 'java.io', FileOutputStream: 'java.io',
  ObjectInputStream: 'java.io', ObjectOutputStream: 'java.io', Serializable: 'java.io',
  InputStream: 'java.io', OutputStream: 'java.io', EOFException: 'java.io', UncheckedIOException: 'java.io',
  Files: 'java.nio.file', Paths: 'java.nio.file', Path: 'java.nio.file',
  // java.math, java.time, java.text, java.util.regex
  BigInteger: 'java.math', BigDecimal: 'java.math', RoundingMode: 'java.math',
  LocalDate: 'java.time', LocalDateTime: 'java.time', LocalTime: 'java.time', Duration: 'java.time',
  Period: 'java.time', Instant: 'java.time', DayOfWeek: 'java.time', Month: 'java.time', Year: 'java.time',
  DateTimeFormatter: 'java.time.format', ChronoUnit: 'java.time.temporal',
  DecimalFormat: 'java.text', SimpleDateFormat: 'java.text', NumberFormat: 'java.text', ParseException: 'java.text',
  Pattern: 'java.util.regex', Matcher: 'java.util.regex',
  // java.util.concurrent
  ExecutorService: 'java.util.concurrent', Executors: 'java.util.concurrent', TimeUnit: 'java.util.concurrent',
  ConcurrentHashMap: 'java.util.concurrent', CompletableFuture: 'java.util.concurrent',
  Callable: 'java.util.concurrent', Future: 'java.util.concurrent', ThreadLocalRandom: 'java.util.concurrent',
  CountDownLatch: 'java.util.concurrent', AtomicInteger: 'java.util.concurrent.atomic',
  AtomicLong: 'java.util.concurrent.atomic', ReentrantLock: 'java.util.concurrent.locks', Lock: 'java.util.concurrent.locks',
};

/** Classes of java.lang that the editor also suggests (no import needed). */
export const JAVA_LANG = [
  'String', 'StringBuilder', 'StringBuffer', 'Math', 'System', 'Integer', 'Double', 'Long', 'Float', 'Boolean',
  'Character', 'Byte', 'Short', 'Object', 'Thread', 'Runnable', 'Exception', 'RuntimeException',
  'ArithmeticException', 'NullPointerException', 'ArrayIndexOutOfBoundsException', 'IllegalArgumentException',
  'IllegalStateException', 'NumberFormatException', 'ClassCastException', 'InterruptedException',
  'UnsupportedOperationException', 'Comparable', 'Iterable', 'Override', 'Number', 'Record', 'Enum',
];

export const JAVA_KEYWORDS = [
  'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'continue', 'default', 'do', 'double',
  'else', 'enum', 'extends', 'final', 'finally', 'float', 'for', 'if', 'implements', 'import', 'instanceof', 'int',
  'interface', 'long', 'new', 'null', 'package', 'private', 'protected', 'public', 'record', 'return', 'short',
  'static', 'super', 'switch', 'this', 'throw', 'throws', 'true', 'false', 'try', 'var', 'void', 'while',
];

// Member lists: "name" is a field or constant, "name()" a method.
const LIST = ['add()', 'get()', 'set()', 'remove()', 'size()', 'isEmpty()', 'contains()', 'indexOf()', 'clear()', 'addAll()', 'sort()', 'forEach()', 'stream()', 'iterator()', 'toArray()'];
const MAP = ['put()', 'get()', 'getOrDefault()', 'containsKey()', 'containsValue()', 'remove()', 'keySet()', 'values()', 'entrySet()', 'size()', 'isEmpty()', 'putIfAbsent()', 'clear()', 'forEach()'];
const SET = ['add()', 'contains()', 'remove()', 'size()', 'isEmpty()', 'clear()', 'addAll()', 'iterator()', 'stream()', 'forEach()'];
const QUEUE = ['add()', 'offer()', 'poll()', 'peek()', 'remove()', 'size()', 'isEmpty()', 'clear()', 'push()', 'pop()', 'addFirst()', 'addLast()', 'pollFirst()', 'pollLast()'];
const SB = ['append()', 'insert()', 'reverse()', 'toString()', 'length()', 'charAt()', 'deleteCharAt()', 'setCharAt()', 'delete()', 'indexOf()', 'setLength()'];
const STREAM = ['print()', 'println()', 'printf()', 'flush()'];

/** Members of an object of this type (what to suggest after "variable."). */
export const JAVA_MEMBERS = {
  String: ['length()', 'charAt()', 'substring()', 'indexOf()', 'lastIndexOf()', 'equals()', 'equalsIgnoreCase()', 'compareTo()', 'toUpperCase()', 'toLowerCase()', 'trim()', 'strip()', 'split()', 'contains()', 'replace()', 'isEmpty()', 'isBlank()', 'startsWith()', 'endsWith()', 'toCharArray()', 'concat()', 'repeat()', 'chars()', 'hashCode()'],
  Scanner: ['nextInt()', 'nextLine()', 'nextDouble()', 'next()', 'nextBoolean()', 'nextLong()', 'nextFloat()', 'hasNext()', 'hasNextInt()', 'hasNextLine()', 'hasNextDouble()', 'close()'],
  StringBuilder: SB, StringBuffer: SB,
  ArrayList: LIST, List: LIST, LinkedList: [...LIST, 'addFirst()', 'addLast()', 'getFirst()', 'getLast()', 'removeFirst()', 'removeLast()'], Vector: LIST,
  Stack: [...LIST, 'push()', 'pop()', 'peek()', 'empty()', 'search()'],
  HashMap: MAP, Map: MAP, TreeMap: [...MAP, 'firstKey()', 'lastKey()', 'headMap()', 'tailMap()'], LinkedHashMap: MAP, Hashtable: MAP,
  HashSet: SET, Set: SET, TreeSet: [...SET, 'first()', 'last()', 'floor()', 'ceiling()'], LinkedHashSet: SET,
  Queue: QUEUE, Deque: QUEUE, ArrayDeque: QUEUE, PriorityQueue: QUEUE,
  Random: ['nextInt()', 'nextDouble()', 'nextBoolean()', 'nextLong()', 'nextGaussian()'],
  Thread: ['start()', 'join()', 'run()', 'interrupt()', 'isAlive()', 'setName()', 'getName()', 'setDaemon()'],
  Iterator: ['hasNext()', 'next()', 'remove()'],
  BufferedReader: ['readLine()', 'read()', 'close()', 'lines()', 'ready()'],
  PrintWriter: [...STREAM, 'close()'],
  FileWriter: ['write()', 'append()', 'flush()', 'close()'],
  File: ['exists()', 'getName()', 'getPath()', 'length()', 'delete()', 'createNewFile()', 'isDirectory()', 'isFile()', 'mkdir()', 'listFiles()'],
  BigInteger: ['add()', 'subtract()', 'multiply()', 'divide()', 'mod()', 'pow()', 'compareTo()', 'toString()', 'intValue()', 'longValue()'],
  BigDecimal: ['add()', 'subtract()', 'multiply()', 'divide()', 'setScale()', 'compareTo()', 'toString()', 'doubleValue()'],
  LocalDate: ['plusDays()', 'plusMonths()', 'plusYears()', 'minusDays()', 'getYear()', 'getMonthValue()', 'getDayOfMonth()', 'getDayOfWeek()', 'isBefore()', 'isAfter()', 'format()', 'isLeapYear()'],
  Optional: ['isPresent()', 'isEmpty()', 'get()', 'orElse()', 'ifPresent()', 'map()'],
  Matcher: ['matches()', 'find()', 'group()', 'start()', 'end()'],
};

/** Static members of a class (what to suggest after "ClassName."). */
export const JAVA_STATICS = {
  'System.out': STREAM, 'System.err': STREAM,
  System: ['out', 'in', 'err', 'currentTimeMillis()', 'nanoTime()', 'exit()', 'arraycopy()', 'lineSeparator()', 'getProperty()'],
  Math: ['abs()', 'max()', 'min()', 'pow()', 'sqrt()', 'cbrt()', 'round()', 'floor()', 'ceil()', 'random()', 'sin()', 'cos()', 'tan()', 'log()', 'log10()', 'exp()', 'hypot()', 'floorMod()', 'PI', 'E'],
  Integer: ['parseInt()', 'valueOf()', 'toString()', 'toBinaryString()', 'toHexString()', 'compare()', 'max()', 'min()', 'sum()', 'MAX_VALUE', 'MIN_VALUE'],
  Double: ['parseDouble()', 'valueOf()', 'toString()', 'compare()', 'isNaN()', 'MAX_VALUE', 'MIN_VALUE'],
  Long: ['parseLong()', 'valueOf()', 'toString()', 'compare()', 'MAX_VALUE', 'MIN_VALUE'],
  Boolean: ['parseBoolean()', 'valueOf()', 'toString()'],
  Character: ['isDigit()', 'isLetter()', 'isLetterOrDigit()', 'isUpperCase()', 'isLowerCase()', 'isWhitespace()', 'toUpperCase()', 'toLowerCase()', 'getNumericValue()', 'valueOf()'],
  String: ['valueOf()', 'format()', 'join()'],
  Arrays: ['sort()', 'toString()', 'fill()', 'asList()', 'copyOf()', 'copyOfRange()', 'stream()', 'equals()', 'binarySearch()', 'deepToString()'],
  Collections: ['sort()', 'reverse()', 'shuffle()', 'max()', 'min()', 'swap()', 'frequency()', 'unmodifiableList()', 'emptyList()', 'reverseOrder()', 'addAll()'],
  Objects: ['equals()', 'hash()', 'requireNonNull()', 'isNull()', 'nonNull()', 'toString()'],
  Thread: ['sleep()', 'currentThread()'],
  LocalDate: ['now()', 'of()', 'parse()'], LocalDateTime: ['now()', 'of()', 'parse()'], LocalTime: ['now()', 'of()', 'parse()'],
  List: ['of()'], Set: ['of()'], Map: ['of()', 'entry()'],
  Files: ['readAllLines()', 'readString()', 'writeString()', 'write()', 'exists()', 'lines()', 'delete()'],
  Paths: ['get()'], Path: ['of()'],
  Pattern: ['compile()', 'matches()'],
  Optional: ['of()', 'ofNullable()', 'empty()'],
  Collectors: ['toList()', 'toSet()', 'toMap()', 'joining()', 'groupingBy()', 'counting()'],
  Comparator: ['comparing()', 'comparingInt()', 'naturalOrder()', 'reverseOrder()'],
  Executors: ['newFixedThreadPool()', 'newSingleThreadExecutor()', 'newCachedThreadPool()'],
  BigInteger: ['valueOf()', 'ZERO', 'ONE', 'TEN'], BigDecimal: ['valueOf()', 'ZERO', 'ONE', 'TEN'],
};
