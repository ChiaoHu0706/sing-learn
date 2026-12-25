// 服務：使用者的音檔。只存在這個瀏覽器的 IndexedDB，不會上傳。
function run(mode, work) {
  return new Promise(done => {
    try {
      const open = indexedDB.open("sing-learn-audio", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("a");
      open.onerror = () => done(null);
      open.onsuccess = () => { try { const q = work(open.result.transaction("a", mode).objectStore("a")); q.onsuccess = () => done(q.result ?? true); q.onerror = () => done(null); } catch { done(null); } };
    } catch { done(null); }
  });
}
export const getAudio = async id => { const f = await run("readonly", s => s.get(id)); return f instanceof Blob ? f : null; };
export const putAudio = (id, file) => run("readwrite", s => s.put(file, id));
export const dropAudio = id => run("readwrite", s => s.delete(id));
