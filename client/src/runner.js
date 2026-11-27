// Runs the student's JavaScript in a Web Worker so an infinite loop cannot freeze the page.
export function runTests(code, fn, tests) {
  return new Promise((resolve) => {
    const src = `self.onmessage = (e) => {
      const { code, fn, tests } = e.data;
      try {
        const f = new Function(code + "\\nreturn typeof " + fn + " === 'function' ? " + fn + " : null;")();
        if (!f) { self.postMessage({ error: "Keep a function named " + fn + " in your code." }); return; }
        const out = tests.map((t) => {
          try { return { got: f(...JSON.parse(JSON.stringify(t.input))) }; } catch (x) { return { err: String(x) }; }
        });
        self.postMessage({ out });
      } catch (x) { self.postMessage({ error: String(x) }); }
    };`;
    const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
    const w = new Worker(url);
    const done = (v) => { clearTimeout(timer); w.terminate(); URL.revokeObjectURL(url); resolve(v); };
    const timer = setTimeout(() => done({ error: "Time limit exceeded. Your code may have an infinite loop or be too slow." }), 4000);
    w.onmessage = (e) => done(e.data);
    w.onerror = (e) => done({ error: e.message || "Your code could not run." });
    w.postMessage({ code, fn, tests });
  });
}
