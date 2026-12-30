/* שכבת שמירה ב-localStorage, עם גיבוי לזיכרון אם הדפדפן חוסם אחסון. */
const Store = (() => {
  const KEY = "recursionQuiz.v1";
  let memory = null;
  let usingMemory = false;

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      usingMemory = true;
      return memory;
    }
  }

  function write(data) {
    memory = data;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      usingMemory = true;
    }
  }

  function clear() {
    memory = null;
    try {
      localStorage.removeItem(KEY);
    } catch (e) {
      usingMemory = true;
    }
  }

  return { read, write, clear, isMemoryOnly: () => usingMemory };
})();
