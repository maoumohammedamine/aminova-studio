import cfg from "./firebase-config.js";
if (cfg.apiKey && cfg.projectId) {
  try {
    const V = "https://www.gstatic.com/firebasejs/11.0.2/";
    const [{ initializeApp }, fs, { getFunctions, httpsCallable }] = await Promise.all([
      import(V + "firebase-app.js"), import(V + "firebase-firestore.js"), import(V + "firebase-functions.js")]);
    const { getFirestore, collection, addDoc, serverTimestamp, getDocs, query, where, limit } = fs;
    const app = initializeApp(cfg);
    if (cfg.recaptchaSiteKey) {
      const { initializeAppCheck, ReCaptchaV3Provider } = await import(V + "firebase-app-check.js");
      initializeAppCheck(app, { provider: new ReCaptchaV3Provider(cfg.recaptchaSiteKey), isTokenAutoRefreshEnabled: true });
    }
    const db = getFirestore(app), fn = getFunctions(app, cfg.functionsRegion || "europe-west1");
    window.AMINOVA_FB = {
      submitRequest: (d) => addDoc(collection(db, "projectRequests"), {
        name: d.name.slice(0, 100), phone: d.phone.slice(0, 30), service: d.service.slice(0, 100),
        details: d.details.slice(0, 3000), status: "new", createdAt: serverTimestamp() }),
      submitReview: (d) => addDoc(collection(db, "reviews"), {
        name: d.name.slice(0, 80), rating: d.rating, message: d.message.slice(0, 1200),
        status: "pending", createdAt: serverTimestamp() }),
      track: async (code) => (await httpsCallable(fn, "lookupProjectStatus")({ trackingCode: code })).data,
    };
    try {
      const s = await getDocs(query(collection(db, "reviews"), where("status", "==", "approved"), limit(30)));
      window.FB_REVIEWS = s.docs.map((x) => x.data()).map((r) => ({ name: r.name, role: "", text: r.message, stars: r.rating }));
    } catch (e) {}
    window.dispatchEvent(new Event("aminova-fb"));
  } catch (e) { console.warn("Firebase disabled:", e); }
}
