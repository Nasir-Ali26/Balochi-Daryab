import React, { useCallback, useEffect, useState } from "react";
import { apiRequest } from "./api.js";

const originalCards = [
  {
    id: "taqti",
    icon: "✒️",
    title: "شئیرانی تقطیع",
    description: "وتی بلوچی شئیرانی سنگ ءُ دریابانی درگیج ءُ تقطیع کنگ ءِ ھاتر ءَ اد ءَ دستے بہ جن",
    action: "شئیر نبشتہ کن",
  },
  {
    id: "islah",
    icon: "🖋️",
    title: "شئیرانی اصلاح",
    description: "وتی بلوچی شئیرانی نزیک تریں سنگ ءُ دریابانی دریانی کشگ ءُ راست کنگ ءِ ھاتر ءَ اد ءَ دستے بہ جن",
    action: "شئیر ءَ درگیج کن",
  },
  {
    id: "word",
    icon: "📖",
    title: "گالانی تقطیع",
    description: "وتی گچینی گال ءِ تقطیع ءِ ھاتر ءَ اد ءَ دستے بہ جن",
    action: "گال نبشتہ کن",
  },
  {
    id: "pajar",
    icon: "📚",
    title: "سنگ ءُ دریاب ءِ پجار",
    description: "سنگ ، دریاب ، رد ءُ پیشرد ءِ زانگ ءِ ھاتر ءَ اد ءَ دستے بہ جن",
    action: "پجار ءَ وان",
  },
  {
    id: "bahrs",
    icon: "🌊",
    title: "دریابانی لڑ",
    description: "بلوچی عروضی دریابانی لڑ ءُ آوانی توارانی ارکان",
    action: "دریابانی لڑ ءَ وان",
  },
  {
    id: "dictionary",
    icon: "📘",
    title: "لبز بلد",
    description: "وتی گال ءَ اد ءَ نبشتہ کن ۔",
    action: "گال درگیج کن",
  },
];

const blankWord = { word: "", syllables: "", code: "", hija: "", usool: "", meaning: "" };
const blankBahr = { name: "", arkan: "", arkanHija: "", pattern: "", usool: "", example: "" };

function App() {
  const [section, setSection] = useState("home");
  const [bahrs, setBahrs] = useState([]);
  const [settings, setSettings] = useState({
    siteTitle: "بلوچی دریاب",
    noticeText: "",
    maintenanceMode: false,
    maintenanceMessage: "اے ویب سائیٹ ھالے مرمت ءِ ھاتر ءَ بند انت۔ مھربانی کن پدا وھدے بہ آزما۔",
  });
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [adminOpen, setAdminOpen] = useState(false);
  const [token, setToken] = useState("");
  const [username, setUsername] = useState("");
  const isAdmin = Boolean(token);

  const loadPublicData = useCallback(async () => {
    try {
      const [nextBahrs, nextSettings] = await Promise.all([
        apiRequest("/bahrs"),
        apiRequest("/settings"),
      ]);
      setBahrs(nextBahrs);
      setSettings((current) => ({ ...current, ...nextSettings }));
      setLoadError("");
    } catch (error) {
      setLoadError(error.message);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const updateSetting = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const signOut = () => {
    setToken("");
    setUsername("");
    setAdminOpen(false);
    setNotice("یوزر موڑ فعال بوت!");
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <button className="brand" onClick={() => setSection("home")} aria-label="گھر">
          <span className="brand-mark" aria-hidden="true">د</span>
          <span>
            <strong>{settings.siteTitle || "بلوچی دریاب"}</strong>
            <small>بلوچی لبز ءُ عروض</small>
          </span>
        </button>
        <div className="header-actions">
          <span className="header-note">بلوچی زبان ءِ ھاتر ءَ</span>
          <button
            className={`admin-trigger ${isAdmin ? "is-admin" : ""}`}
            onClick={() => (isAdmin ? signOut() : setAdminOpen((open) => !open))}
          >
            {isAdmin ? `ایڈمین: ${username} · درچ` : "ایڈمین لاگ ان"}
          </button>
        </div>
      </header>

      <main className="page-wrap">
        {loadError && (
          <div className="notice notice-error" role="alert">
            {loadError} — بیک اینڈ ءُ MongoDB ءَ چال کن ءُ پدا کوشش کن۔
          </div>
        )}

        {adminOpen && !isAdmin && (
          <LoginPanel
            onLogin={(nextToken, nextUsername) => {
              setToken(nextToken);
              setUsername(nextUsername);
              setAdminOpen(false);
              setNotice("مراد بہ بیت تو ایڈمین بوت ئے");
            }}
            onError={setNotice}
          />
        )}

        {isAdmin && (
          <AdminPanel
            token={token}
            settings={settings}
            onSettingsChange={updateSetting}
            onRefresh={loadPublicData}
            onNotice={setNotice}
          />
        )}

        {settings.maintenanceMode && !isAdmin ? (
          <MaintenanceScreen
            siteTitle={settings.siteTitle}
            message={settings.maintenanceMessage}
          />
        ) : section === "home" ? (
          <HomePage cards={originalCards} onOpen={setSection} />
        ) : (
          <section className="content-page">
            <button className="back-link" onClick={() => setSection("home")}>← پشتر ءَ</button>
            {section === "taqti" && <PoetryTool mode="taqti" />}
            {section === "islah" && <PoetryTool mode="islah" />}
            {section === "word" && <WordTool />}
            {section === "dictionary" && <DictionaryTool />}
            {section === "bahrs" && <BahrList bahrs={bahrs} />}
            {section === "pajar" && <PajarSection noticeText={settings.noticeText} />}
          </section>
        )}
      </main>
      <footer className="site-footer">
        <span>بلوچی دریاب</span>
        <span>بلوچی لبز ءُ عروضی زانگ ءِ پٹ</span>
      </footer>
      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );
}

function HomePage({ cards, onOpen }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">بلوچی لبز ءُ عروض</p>
          <h1>بلوچی دریاب</h1>
          <p className="hero-text">وتی بلوچی گال ءُ شئیر ءَ درگیج کن، لبزانی ہجا ءَ وان، ءُ دریابانی لڑ ءَ زان۔</p>
        </div>
        <div className="hero-emblem" aria-hidden="true">د</div>
      </section>
      <div className="section-heading">
        <div>
          <span className="eyebrow">دریاب ءَ دسترس</span>
          <h2>وتی کار گچین کن</h2>
        </div>
        <span className="tools-count">۶ کار</span>
      </div>
      <div className="tool-grid">
        {cards.map((card, index) => (
          <button className="tool-card" key={card.id} onClick={() => onOpen(card.id)}>
            <span className={`tool-icon icon-${index}`} aria-hidden="true">{card.icon}</span>
            <span className="tool-card-title">{card.title}</span>
            <span className="tool-card-description">{card.description}</span>
            <span className="tool-card-link">{card.action}<span aria-hidden="true"> ←</span></span>
          </button>
        ))}
      </div>
      <div className="home-note">
        <span aria-hidden="true">✦</span>
        <p>دریاب ءَ وزن صرف لبز بلد ءَ محفوظ کُتگیں گالانی بنیاد ءَ درگیج بیت۔ نزانگیں گال ءَ زبردستی وزن نہ دئین۔</p>
      </div>
    </>
  );
}

function LoginPanel({ onLogin, onError }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      setPassword("");
      onLogin(result.token, result.username);
    } catch (error) {
      onError(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="login-panel" onSubmit={submit}>
      <div>
        <h2>ایڈمین لاگ ان</h2>
        <p>ایڈمین پاس ورڈ سرور ءَ محفوظ انت؛ ویب پیج ءَ نہ۔</p>
      </div>
      <label>یوزر نام<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required /></label>
      <label>پاس ورڈ<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "درگیج..." : "لاگ ان"}</button>
    </form>
  );
}

function PoetryTool({ mode }) {
  const [text, setText] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isIslah = mode === "islah";

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setAnalysis(null);
    try {
      setAnalysis(await apiRequest("/taqti", {
        method: "POST",
        body: JSON.stringify({ text }),
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tool-content">
      <div className="page-title-row">
        <span className="page-icon">{isIslah ? "🖋️" : "✒️"}</span>
        <div>
          <p className="eyebrow">{isIslah ? "دریاب ءُ اصلاح" : "شئیرانی تقطیع"}</p>
          <h1>{isIslah ? "شئیرانی اصلاح" : "شئیرانی تقطیع"}</h1>
        </div>
      </div>
      <p className="intro">
        {isIslah
          ? "بلوچی شئیر نبشتہ کن۔ اے پٹ لبز بلد ءُ محفوظ کُتگیں دریابانی پتر ءَ درگیج کنیت؛ اصلاح ءِ فیصلہ شاعر ءُ زاناک ءِ دست ءَ انت۔"
          : "وتی سرجمیں بلوچی شئیر ءَ اد ءَ نبشتہ کن۔"}
      </p>
      <form className="form-card" onSubmit={submit}>
        <label htmlFor={`poetry-${mode}`}>شئیر ءَ نبشتہ کن</label>
        <textarea
          id={`poetry-${mode}`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="اد ءَ نبشتہ کن..."
          rows={5}
          required
        />
        <div className="form-foot">
          <span>ہر مصرعہ نوکیں لائین ءَ نبشتہ کن</span>
          <button className="button button-primary" disabled={busy}>
            {busy ? "تقطیع ءَ انت..." : isIslah ? "دریاب ءَ درگیج کن" : "وزن ءَ کن"}
          </button>
        </div>
      </form>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {analysis && <AnalysisResult result={analysis} mode={mode} />}
    </div>
  );
}

function AnalysisResult({ result, mode }) {
  return (
    <div className="result-stack">
      {mode === "islah" && (
        <div className="notice notice-warm">
          اے پٹ صرف لغات ءِ ثبت کُتگیں وزن ءُ دریابانی بنیاد ءَ پتر پیش کنیت۔ اے خودکار اصلاح نہ انت؛ آخری زانگ ءُ راستی ءِ تصدیق زاناک کننت۔
        </div>
      )}
      {result.lines.map((line, index) => (
        <article className="result-card" key={`${index}-${line.text}`}>
          <div className="result-line-heading">
            <span>مصرعہ {index + 1}</span>
            <p>{line.text}</p>
          </div>
          <div className="word-analysis-list">
            {line.words.map(({ text: token, entry }, wordIndex) => (
              <div className={`word-analysis ${entry ? "" : "word-unknown"}`} key={`${wordIndex}-${token}`}>
                <strong>{token}</strong>
                {entry ? (
                  <>
                    <span className="word-syllables">{entry.syllables.join(" · ") || "—"}</span>
                    <code dir="ltr">{entry.code}</code>
                  </>
                ) : (
                  <span className="unknown-label">لبز بلد ءَ ثبت نہ انت</span>
                )}
              </div>
            ))}
          </div>
          <div className="pattern-row">
            <span>ثبت کُتگیں ٹکرانی زنجیر</span>
            <code dir="ltr">{line.pattern || "—"}</code>
          </div>
          {line.unknownWords.length > 0 ? (
            <div className="notice notice-warm compact">
              اے گال ءِ وزن گچین کنگ نہ بوت: {line.unknownWords.join("، ")}۔ ایڈمین ءَ لبز بلد ءَ ثبت کن۔
            </div>
          ) : line.candidate ? (
            <div className={`bahr-match ${line.candidate.exactMatch ? "match-exact" : ""}`}>
              <span className="match-label">{line.candidate.exactMatch ? "دریاب ءِ ٹکر یکسان انت" : "نزیک تریں محفوظ دریاب (تصدیق بہ کن)"}</span>
              <strong>{line.candidate.name}</strong>
              <span>{line.candidate.arkan}</span>
              <code dir="ltr">{line.candidate.pattern}</code>
              {!line.candidate.exactMatch && <small>ٹکر ءِ فرق: {line.candidate.distance}</small>}
            </div>
          ) : (
            <div className="notice compact">دریابانی ٹکر ءِ معلومات دسترس ءَ نہ انت۔</div>
          )}
        </article>
      ))}
      <p className="saved-hint">اے تقطیع ءُ نبشتہ کُتگیں شئیر MongoDB ءَ محفوظ بوتگ۔</p>
    </div>
  );
}

function WordTool() {
  const [term, setTerm] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const search = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await apiRequest(`/words/lookup?term=${encodeURIComponent(term)}`));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tool-content">
      <div className="page-title-row">
        <span className="page-icon">📖</span>
        <div><p className="eyebrow">گال ءِ ہجا</p><h1>گالانی تقطیع</h1></div>
      </div>
      <p className="intro">لبز بلد ءَ محفوظ کُتگیں گال ءَ درگیج کن۔ اے پٹ نزانگیں گال ءِ وزن نہ ساذیت۔</p>
      <form className="form-card search-form" onSubmit={search}>
        <label htmlFor="word-query">گال (لفظ)</label>
        <div className="search-row">
          <input id="word-query" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="گال اد ءَ نبشتہ کن..." required />
          <button className="button button-primary" disabled={busy}>{busy ? "درگیج..." : "تلاش کن"}</button>
        </div>
      </form>
      {error && <div className="notice notice-error">{error}</div>}
      {result && <WordDetail entry={result.entry} word={result.query} />}
    </div>
  );
}

function DictionaryTool() {
  const [query, setQuery] = useState("");
  const [words, setWords] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  const search = async (value) => {
    setBusy(true);
    try {
      const result = await apiRequest(`/words?search=${encodeURIComponent(value)}`);
      setWords(result);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => search(query), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="tool-content">
      <div className="page-title-row">
        <span className="page-icon">📘</span>
        <div><p className="eyebrow">بلوچی گالانی لغت</p><h1>لبز بلد</h1></div>
      </div>
      <p className="intro">بلوچی گال ءَ درگیج کن ءُ آئی ءِ محفوظ کُتگیں ٹکر، وزن ءُ معنیٰ ءَ وان۔</p>
      <div className="form-card">
        <label htmlFor="dictionary-search">گال (لفظ) درگیج ات</label>
        <input id="dictionary-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="گال اد ءَ نبشتہ کن..." />
      </div>
      {error && <div className="notice notice-error">{error}</div>}
      {busy ? <p className="loading">لغت ءَ وانگ ءَ انت...</p> : (
        <div className="dictionary-list">
          {words.map((word) => <WordDetail entry={word} key={word._id} />)}
          {words.length === 0 && <div className="notice">اے گال لبز بلد ءَ دسترس ءَ نہ انت۔</div>}
        </div>
      )}
    </div>
  );
}

function WordDetail({ entry, word }) {
  return (
    <article className="word-detail">
      <div className="word-detail-title">
        <strong>{entry.word || word}</strong>
        <code dir="ltr">{entry.code}</code>
      </div>
      <dl>
        <div><dt>گالانی ہجا / ٹکر</dt><dd>{entry.syllables?.join(" | ") || "—"}</dd></div>
        <div><dt>ہجائے کوتاہ ءُ بلند</dt><dd>{entry.hija || "—"}</dd></div>
        <div><dt>سبب ءُ وتد</dt><dd>{entry.usool || "—"}</dd></div>
        <div><dt>معنیٰ</dt><dd>{entry.meaning || "—"}</dd></div>
      </dl>
    </article>
  );
}

function BahrList({ bahrs }) {
  return (
    <div className="tool-content">
      <div className="page-title-row">
        <span className="page-icon">🌊</span>
        <div><p className="eyebrow">بلوچی عروض</p><h1>دریابانی لڑ</h1></div>
      </div>
      <p className="intro">بلوچی عروض ءِ بنکی دریاب ءُ آوانی توارانی ارکان۔</p>
      <div className="bahr-list">
        {bahrs.map((bahr, index) => (
          <article className="bahr-card" key={bahr._id || bahr.name}>
            <div className="bahr-title"><span>{String(index + 1).padStart(2, "0")}</span><h2>{bahr.name}</h2></div>
            <div className="bahr-info"><span>ارکان</span><strong>{bahr.arkan}</strong></div>
            {bahr.arkanHija && <div className="bahr-info"><span>ارکانانی ہجا</span><strong>{bahr.arkanHija}</strong></div>}
            <div className="bahr-info"><span>ہجائے کوتاہ ءُ بلند</span><code dir="ltr">{bahr.pattern}</code></div>
            {bahr.usool && <div className="bahr-info"><span>سبب ءُ وتد</span><strong>{bahr.usool}</strong></div>}
            {bahr.example && <blockquote>{bahr.example}</blockquote>}
          </article>
        ))}
        {bahrs.length === 0 && <div className="notice">دریابانی لڑ دسترس ءَ نہ انت۔</div>}
      </div>
    </div>
  );
}

function PajarSection({ noticeText }) {
  return (
    <div className="tool-content">
      <div className="page-title-row">
        <span className="page-icon">📚</span>
        <div><p className="eyebrow">سنگ ءُ دریاب</p><h1>سنگ ءُ دریاب ءِ پجار</h1></div>
      </div>
      <div className="notice notice-warm pajar-notice">
        {noticeText || "تنیگہ کار سرجم نہ انت ھر وھد ءَ سرجم بیت گڑا ھمد ءَ وانگ ءَ دست کپیت"}
      </div>
    </div>
  );
}

function AdminPanel({ token, settings, onSettingsChange, onRefresh, onNotice }) {
  const [tab, setTab] = useState("words");
  const [words, setWords] = useState([]);
  const [bahrs, setBahrs] = useState([]);
  const [filter, setFilter] = useState("");
  const [wordForm, setWordForm] = useState(blankWord);
  const [bahrForm, setBahrForm] = useState(blankBahr);
  const [editingWord, setEditingWord] = useState("");
  const [editingBahr, setEditingBahr] = useState("");
  const [error, setError] = useState("");

  const loadAdminData = useCallback(async () => {
    try {
      const [nextWords, nextBahrs] = await Promise.all([
        apiRequest(`/words?search=${encodeURIComponent(filter)}`),
        apiRequest("/bahrs"),
      ]);
      setWords(nextWords);
      setBahrs(nextBahrs);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [filter]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const submitWord = async (event) => {
    event.preventDefault();
    setError("");
    const payload = {
      ...wordForm,
      syllables: wordForm.syllables.split(/\s+/).filter(Boolean),
    };
    try {
      await apiRequest(editingWord ? `/admin/words/${editingWord}` : "/admin/words", {
        method: editingWord ? "PUT" : "POST",
        token,
        body: JSON.stringify(payload),
      });
      setWordForm(blankWord);
      setEditingWord("");
      await loadAdminData();
      onRefresh();
      onNotice("گال لبز بلد ءَ محفوظ بوت۔");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const submitBahr = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await apiRequest(editingBahr ? `/admin/bahrs/${editingBahr}` : "/admin/bahrs", {
        method: editingBahr ? "PUT" : "POST",
        token,
        body: JSON.stringify(bahrForm),
      });
      setBahrForm(blankBahr);
      setEditingBahr("");
      await loadAdminData();
      onRefresh();
      onNotice("دریاب محفوظ بوت۔");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const deleteRecord = async (kind, record) => {
    if (!window.confirm(`آیا ${record.word || record.name} ءَ ہٹائیت؟`)) return;
    try {
      await apiRequest(`/admin/${kind}/${record._id}`, { method: "DELETE", token });
      await loadAdminData();
      onRefresh();
      onNotice("ریکارڈ ہٹا دیگ بوت۔");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const downloadBackup = async () => {
    try {
      const backup = await apiRequest("/admin/backup", { token });
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "balochi-daryab-backup.json";
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const saveNotice = async (event) => {
    event.preventDefault();
    try {
      await apiRequest("/admin/settings", {
        method: "PUT",
        token,
        body: JSON.stringify({
          noticeText: settings.noticeText,
          siteTitle: settings.siteTitle,
          maintenanceMode: Boolean(settings.maintenanceMode),
          maintenanceMessage: settings.maintenanceMessage,
        }),
      });
      onRefresh();
      onNotice("ویب سائیٹ ءِ سیٹنگ محفوظ بوت۔");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const startWordEdit = (word) => {
    setTab("words");
    setEditingWord(word._id);
    setWordForm({
      word: word.word,
      syllables: word.syllables.join(" "),
      code: word.code,
      hija: word.hija,
      usool: word.usool,
      meaning: word.meaning,
    });
  };

  const startBahrEdit = (bahr) => {
    setTab("bahrs");
    setEditingBahr(bahr._id);
    setBahrForm({
      name: bahr.name,
      arkan: bahr.arkan,
      arkanHija: bahr.arkanHija,
      pattern: bahr.pattern,
      usool: bahr.usool,
      example: bahr.example,
    });
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div><p className="eyebrow">دریاب ءِ اختیار</p><h2>ایڈمین پینل</h2></div>
        <button className="button button-outline" onClick={downloadBackup}>JSON بیک اپ</button>
      </div>
      <div className="admin-tabs" role="tablist">
        <button className={tab === "words" ? "active" : ""} onClick={() => setTab("words")}>لبز بلد</button>
        <button className={tab === "bahrs" ? "active" : ""} onClick={() => setTab("bahrs")}>دریاب</button>
        <button className={tab === "settings" ? "active" : ""} onClick={() => setTab("settings")}>سیٹنگ</button>
        <button className={tab === "password" ? "active" : ""} onClick={() => setTab("password")}>پاس ورڈ</button>
      </div>
      {error && <div className="notice notice-error">{error}</div>}

      {tab === "words" && (
        <div className="admin-tab-content">
          <form className="admin-form" onSubmit={submitWord}>
            <h3>{editingWord ? "گال ءَ ایڈٹ کن" : "نوکیں گال جوڑ کن"}</h3>
            <label>گال<input value={wordForm.word} onChange={(event) => setWordForm({ ...wordForm, word: event.target.value })} required /></label>
            <label>ٹکر / ہجا<input value={wordForm.syllables} onChange={(event) => setWordForm({ ...wordForm, syllables: event.target.value })} placeholder="خالی ءَ جُدا کنگ" /></label>
            <label>ہجائے ٹکر (= ءُ -)<input dir="ltr" value={wordForm.code} onChange={(event) => setWordForm({ ...wordForm, code: event.target.value })} required /></label>
            <label>ہجائے کوتاہ ءُ بلند<input value={wordForm.hija} onChange={(event) => setWordForm({ ...wordForm, hija: event.target.value })} /></label>
            <label>سبب ءُ وتد<input value={wordForm.usool} onChange={(event) => setWordForm({ ...wordForm, usool: event.target.value })} /></label>
            <label>معنیٰ<input value={wordForm.meaning} onChange={(event) => setWordForm({ ...wordForm, meaning: event.target.value })} /></label>
            <div className="form-actions">
              <button className="button button-primary">{editingWord ? "تبدیلی محفوظ کن" : "گال محفوظ کن"}</button>
              {editingWord && <button type="button" className="button button-outline" onClick={() => { setEditingWord(""); setWordForm(blankWord); }}>منسوخ</button>}
            </div>
          </form>
          <div className="admin-list">
            <label>لبز بلد ءَ درگیج کن<input value={filter} onChange={(event) => setFilter(event.target.value)} /></label>
            {words.map((word) => (
              <div className="admin-record" key={word._id}>
                <div><strong>{word.word}</strong><code dir="ltr">{word.code}</code></div>
                <span>{word.meaning}</span>
                <div className="record-actions">
                  <button onClick={() => startWordEdit(word)}>ایڈٹ</button>
                  <button className="danger-text" onClick={() => deleteRecord("words", word)}>ہٹائیں</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "bahrs" && (
        <div className="admin-tab-content">
          <form className="admin-form" onSubmit={submitBahr}>
            <h3>{editingBahr ? "دریاب ءَ ایڈٹ کن" : "نوکیں دریاب جوڑ کن"}</h3>
            <label>دریاب ءِ نام<input value={bahrForm.name} onChange={(event) => setBahrForm({ ...bahrForm, name: event.target.value })} required /></label>
            <label>ارکان<input value={bahrForm.arkan} onChange={(event) => setBahrForm({ ...bahrForm, arkan: event.target.value })} required /></label>
            <label>ارکانانی ہجا<input value={bahrForm.arkanHija} onChange={(event) => setBahrForm({ ...bahrForm, arkanHija: event.target.value })} /></label>
            <label>ہجائے کوتاہ ءُ بلند<input dir="ltr" value={bahrForm.pattern} onChange={(event) => setBahrForm({ ...bahrForm, pattern: event.target.value })} required /></label>
            <label>سبب ءُ وتد<input value={bahrForm.usool} onChange={(event) => setBahrForm({ ...bahrForm, usool: event.target.value })} /></label>
            <label>مثال<input value={bahrForm.example} onChange={(event) => setBahrForm({ ...bahrForm, example: event.target.value })} /></label>
            <div className="form-actions">
              <button className="button button-primary">{editingBahr ? "تبدیلی محفوظ کن" : "دریاب محفوظ کن"}</button>
              {editingBahr && <button type="button" className="button button-outline" onClick={() => { setEditingBahr(""); setBahrForm(blankBahr); }}>منسوخ</button>}
            </div>
          </form>
          <div className="admin-list">
            {bahrs.map((bahr) => (
              <div className="admin-record" key={bahr._id}>
                <div><strong>{bahr.name}</strong><code dir="ltr">{bahr.pattern}</code></div>
                <span>{bahr.arkan}</span>
                <div className="record-actions">
                  <button onClick={() => startBahrEdit(bahr)}>ایڈٹ</button>
                  <button className="danger-text" onClick={() => deleteRecord("bahrs", bahr)}>ہٹائیں</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "settings" && (
        <form className="admin-form settings-form" onSubmit={saveNotice}>
          <h3>ویب سائیٹ سیٹنگ</h3>
          <label>سائیٹ ءِ نام<input value={settings.siteTitle || ""} onChange={(event) => onSettingsChange("siteTitle", event.target.value)} /></label>
          <label>پجار ءِ نوٹ<textarea rows={3} value={settings.noticeText || ""} onChange={(event) => onSettingsChange("noticeText", event.target.value)} /></label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={Boolean(settings.maintenanceMode)}
              onChange={(event) => onSettingsChange("maintenanceMode", event.target.checked)}
            />
            <span>مرمت موڑ فعال کن (یوزرانی ھاتر ءَ ویب سائیٹ بند بہ بیت)</span>
          </label>
          <label>مرمت ءِ وھد ءَ زاھر کنگیں پیغام<textarea rows={3} value={settings.maintenanceMessage || ""} onChange={(event) => onSettingsChange("maintenanceMessage", event.target.value)} /></label>
          <button className="button button-primary">سیٹنگ محفوظ کن</button>
        </form>
      )}

      {tab === "password" && <ChangePasswordForm token={token} onNotice={onNotice} />}
    </section>
  );
}

function ChangePasswordForm({ token, onNotice }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("نوکیں پاس ورڈ ءُ آئی ءِ پدا نبشتہ کنگ یکسان نہ انت۔");
      return;
    }

    setBusy(true);
    try {
      await apiRequest("/admin/password", {
        method: "PUT",
        token,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onNotice("پاس ورڈ محفوظ بوت۔");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="admin-form password-form" onSubmit={submit}>
      <h3>ایڈمین پاس ورڈ بدل کن</h3>
      <p className="password-help">نوکیں پاس ورڈ کم از کم 8 حرف بہ بیت۔ اے MongoDB ءَ محفوظ بیت۔</p>
      <label>پرانیں پاس ورڈ<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label>
      <label>نوکیں پاس ورڈ<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label>
      <label>نوکیں پاس ورڈ ءَ پدا لکھ<input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <button className="button button-primary" disabled={busy}>{busy ? "محفوظ کنگ ءَ انت..." : "پاس ورڈ محفوظ کن"}</button>
    </form>
  );
}

function MaintenanceScreen({ siteTitle, message }) {
  return (
    <section className="maintenance-screen" role="status">
      <div className="maintenance-mark" aria-hidden="true">⚒</div>
      <p className="eyebrow">مرمت موڑ</p>
      <h1>{siteTitle || "بلوچی دریاب"}</h1>
      <p>{message || "اے ویب سائیٹ ھالے مرمت ءِ ھاتر ءَ بند انت۔ مھربانی کن پدا وھدے بہ آزما۔"}</p>
    </section>
  );
}

export default App;
