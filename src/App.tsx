import { useEffect, useState } from "react";
import { GRADE_LABEL, SUBJECT_LABEL, getUnit, selectableUnits } from "./data/units";
import { answerQuestion, continueAfterFeedback, shuffle, startRun } from "./logic";
import { loadResult, saveResult } from "./storage";
import type { Diagnosis, Phase, SavedResult, Subject, Unit } from "./types";

const HOME_COPY =
  "単元を選ぶと、その単元の問題が出ます。正解すれば終わり。間違えたら、必要な1つ前の単元へ戻ります。これを繰り返して、学び直しのスタートを見つけます。中1の単元では、小学校の範囲まで戻ることもあります。";

type Screen = "splash" | "home" | "pick" | "history" | "quiz";

export function App() {
  const [screen, setScreen] = useState<Screen>("splash");
  const [saved, setSaved] = useState<SavedResult | null>(() => loadResult());
  const [phase, setPhase] = useState<Phase | null>(null);
  const [choiceOrder, setChoiceOrder] = useState<string[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setScreen((current) => (current === "splash" ? "home" : current));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, phase]);

  function openScreen(next: Screen) {
    setPhase(null);
    setScreen(next);
  }

  function begin(unitId: string) {
    const unit = getUnit(unitId);
    setPhase(startRun(unit.id));
    setChoiceOrder(shuffle(unit.choices.map((choice) => choice.id)));
    setScreen("quiz");
  }

  function store(result: Diagnosis) {
    const selected = getUnit(result.selectedUnitId);
    const record: SavedResult = {
      selectedUnitId: selected.id,
      selectedUnitName: selected.name,
      subject: selected.subject,
      startUnitId: result.startUnitId,
      startUnitName: result.startUnitId ? getUnit(result.startUnitId).name : null,
      path: result.pathIds.map((id) => ({ id, name: getUnit(id).name })),
      status: result.status,
      savedAt: new Date().toISOString(),
    };
    saveResult(record);
    setSaved(record);
  }

  function choose(choiceId: string) {
    if (!phase || phase.type !== "question") {
      return;
    }
    const unit = getUnit(phase.currentId);
    const next = answerQuestion(phase, choiceId === unit.correctChoiceId, unit.prerequisiteId);
    if (next.type === "result") {
      store(next.result);
    }
    setPhase(next);
  }

  function proceed() {
    if (!phase || phase.type !== "feedback") {
      return;
    }
    const next = continueAfterFeedback(phase);
    if (next.type === "question") {
      setChoiceOrder(shuffle(getUnit(next.currentId).choices.map((choice) => choice.id)));
    }
    if (next.type === "result") {
      store(next.result);
    }
    setPhase(next);
  }

  const showTabs = screen === "home" || screen === "pick" || screen === "history";

  return (
    <div className={screen === "splash" ? "app splash-mode" : "app"}>
      {screen === "splash" ? (
        <Splash />
      ) : (
        <>
          <Header />
          <main className={showTabs ? "main with-tabs" : "main"}>
            {screen === "home" && <Home saved={saved} onStart={() => openScreen("pick")} />}
            {screen === "pick" && <Picker onPick={begin} />}
            {screen === "history" && <History saved={saved} onStart={() => openScreen("pick")} />}
            {screen === "quiz" && phase?.type === "question" && (
              <Question unit={getUnit(phase.currentId)} order={choiceOrder} onChoose={choose} />
            )}
            {screen === "quiz" && phase?.type === "feedback" && (
              <Feedback unit={getUnit(phase.currentId)} hasNext={phase.nextId !== null} onNext={proceed} />
            )}
            {screen === "quiz" && phase?.type === "result" && phase.result.status === "clear" && (
              <ClearResult onHome={() => openScreen("home")} onPick={() => openScreen("pick")} />
            )}
            {screen === "quiz" && phase?.type === "result" && phase.result.status === "restudy" && (
              <RestudyResult result={phase.result} onHome={() => openScreen("home")} onPick={() => openScreen("pick")} />
            )}
          </main>
          {showTabs && (
            <nav className="tabs" aria-label="メイン">
              <button type="button" className={screen === "home" ? "tab active" : "tab"} onClick={() => openScreen("home")}>
                ホーム
              </button>
              <button type="button" className={screen === "pick" ? "tab active" : "tab"} onClick={() => openScreen("pick")}>
                単元を選ぶ
              </button>
              <button type="button" className={screen === "history" ? "tab active" : "tab"} onClick={() => openScreen("history")}>
                前回の記録
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

function Logo({ large = false }: { large?: boolean }) {
  return (
    <svg className={large ? "logo large" : "logo"} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 34h18M14 26l-8 8 8 8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 46h26V34H40V22H30v24z" fill="currentColor" />
      <path d="M48 18l4 6h-8l4-6z" fill="currentColor" />
      <path d="M52 18V10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Splash() {
  return (
    <div className="splash">
      <Logo large />
      <p className="splash-title">Re:Learn（リラーン）</p>
    </div>
  );
}

function Header() {
  return (
    <header className="header">
      <Logo />
      <p className="header-title">Re:Learn（リラーン）</p>
    </header>
  );
}

function Home({ saved, onStart }: { saved: SavedResult | null; onStart: () => void }) {
  return (
    <section>
      <p className="lead">{HOME_COPY}</p>
      <div className="panel">
        <h2>前回の結果</h2>
        {saved ? <ResultSummary saved={saved} /> : <p>まだありません。</p>}
      </div>
      <button type="button" className="primary" onClick={onStart}>
        単元を選ぶ
      </button>
    </section>
  );
}

function ResultSummary({ saved }: { saved: SavedResult }) {
  if (saved.status === "clear") {
    return (
      <p>
        {saved.selectedUnitName}：戻る必要なし
      </p>
    );
  }
  return (
    <p>
      {saved.selectedUnitName}
      <br />
      学び直しのスタート：{saved.startUnitName}
      <br />
      勉強順路：{saved.path.map((item) => item.name).join(" → ")}
    </p>
  );
}

function Picker({ onPick }: { onPick: (id: string) => void }) {
  const [subject, setSubject] = useState<Subject>("math");
  const units = selectableUnits(subject);
  const grades = ["j1", "j2", "j3"] as const;

  return (
    <section>
      <div className="switch" role="tablist" aria-label="教科">
        {(["math", "english"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={subject === item ? "chip active" : "chip"}
            onClick={() => setSubject(item)}
          >
            {SUBJECT_LABEL[item]}
          </button>
        ))}
      </div>
      {grades.map((grade) => (
        <div key={grade} className="grade-block">
          <h2>{GRADE_LABEL[grade]}</h2>
          <div className="unit-list">
            {units
              .filter((item) => item.grade === grade)
              .map((item) => (
                <button key={item.id} type="button" className="unit" onClick={() => onPick(item.id)}>
                  {item.name}
                </button>
              ))}
          </div>
        </div>
      ))}
      <ConnectionMap subject={subject} />
    </section>
  );
}

function ConnectionMap({ subject }: { subject: Subject }) {
  const related = ["e", "j1", "j2", "j3"] as const;
  const rows = related.flatMap((grade) =>
    selectableUnits(subject)
      .concat(getElementary(subject))
      .filter((item) => item.grade === grade)
      .filter((item, index, list) => list.findIndex((candidate) => candidate.id === item.id) === index),
  );

  return (
    <div className="panel map">
      <h2>つながり</h2>
      <p className="hint">矢印の先が、間違えたときに戻る単元です。小学校の単元は、ここからは選べません。</p>
      {rows.map((item) => (
        <p key={item.id} className="map-row">
          <span className="map-grade">{GRADE_LABEL[item.grade]}</span>
          {item.name}
          {item.prerequisiteId ? ` ← ${getUnit(item.prerequisiteId).name}` : " ← なし"}
        </p>
      ))}
    </div>
  );
}

function getElementary(subject: Subject): Unit[] {
  return selectableUnits(subject).length >= 0
    ? (["m-frac", "m-dec", "m-ratio", "m-area", "e-alpha", "e-greet"]
        .map((id) => getUnit(id))
        .filter((item) => item.subject === subject))
    : [];
}

function History({ saved, onStart }: { saved: SavedResult | null; onStart: () => void }) {
  return (
    <section>
      <h2>前回の記録</h2>
      {!saved && (
        <>
          <p>まだ記録はありません。</p>
          <button type="button" className="primary" onClick={onStart}>
            単元を選ぶ
          </button>
        </>
      )}
      {saved && (
        <div className="panel">
          <p>最初に選んだ単元：{saved.selectedUnitName}</p>
          <p>学び直しのスタート：{saved.startUnitName ?? "なし"}</p>
          <p>勉強順路：{saved.path.length > 0 ? saved.path.map((item) => item.name).join(" → ") : "なし"}</p>
          <p>完了状態：{saved.status === "clear" ? "戻る必要なし" : "学び直しの順路を確認した"}</p>
        </div>
      )}
    </section>
  );
}

function Question({ unit, order, onChoose }: { unit: Unit; order: string[]; onChoose: (id: string) => void }) {
  const choices = order
    .map((id) => unit.choices.find((choice) => choice.id === id))
    .filter((choice): choice is Unit["choices"][number] => Boolean(choice));

  return (
    <section>
      <p className="eyebrow">
        {SUBJECT_LABEL[unit.subject]} {GRADE_LABEL[unit.grade]}
      </p>
      <h1>{unit.name}</h1>
      <p className="question">{unit.question}</p>
      <div className="choices">
        {choices.map((choice) => (
          <button key={choice.id} type="button" className="choice" onClick={() => onChoose(choice.id)}>
            {choice.text}
          </button>
        ))}
      </div>
    </section>
  );
}

function Feedback({ unit, hasNext, onNext }: { unit: Unit; hasNext: boolean; onNext: () => void }) {
  const correct = unit.choices.find((choice) => choice.id === unit.correctChoiceId);
  return (
    <section>
      {hasNext && <h1>次の問題を解いてみよう</h1>}
      <p className="judge wrong">不正解</p>
      <p>
        正解：<strong>{correct?.text}</strong>
      </p>
      <p>{unit.explanation}</p>
      <button type="button" className="primary" onClick={onNext}>
        {hasNext ? "次の問題へ" : "結果を見る"}
      </button>
    </section>
  );
}

function ClearResult({ onHome, onPick }: { onHome: () => void; onPick: () => void }) {
  return (
    <section className="clear-result">
      <h1>戻る必要なし！</h1>
      <button type="button" className="primary" onClick={onHome}>
        ホームへ戻る
      </button>
      <button type="button" className="secondary" onClick={onPick}>
        別の単元を選ぶ
      </button>
    </section>
  );
}

function RestudyResult({
  result,
  onHome,
  onPick,
}: {
  result: Extract<Diagnosis, { status: "restudy" }>;
  onHome: () => void;
  onPick: () => void;
}) {
  const path = result.pathIds.map((id) => getUnit(id));
  const foundation = result.foundationOkId ? getUnit(result.foundationOkId) : null;

  return (
    <section>
      <Stairs path={path} />
      {foundation && <p className="foundation">土台はOK：{foundation.name}</p>}
      <div className="cards">
        {path.map((unit, index) => (
          <article key={unit.id} className={index === 0 ? "card today" : "card"}>
            {index === 0 && <p className="badge">今日の15分</p>}
            <h2>{unit.name}</h2>
            <p>{unit.summary}</p>
            {unit.resource.kind === "link" ? (
              <a href={unit.resource.url} target="_blank" rel="noreferrer">
                {unit.resource.label}
              </a>
            ) : (
              <ol>
                {unit.resource.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
          </article>
        ))}
      </div>
      <button type="button" className="primary" onClick={onHome}>
        ホームへ戻る
      </button>
      <button type="button" className="secondary" onClick={onPick}>
        別の単元を選ぶ
      </button>
    </section>
  );
}

function Stairs({ path }: { path: Unit[] }) {
  const topFirst = [...path].reverse();
  const lastIndex = path.length - 1;

  return (
    <div className="scene" aria-label={`地面に立っている人と、${path.length}段の階段。一番上はゴール`}>
      <div className="person" aria-hidden="true">
        <svg viewBox="0 0 64 100">
          <circle cx="32" cy="18" r="12" fill="#1c2b27" />
          <path d="M32 32v34M18 48h28M22 96l10-30 10 30" fill="none" stroke="#1c2b27" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="stair-column">
        <div className="flag" style={{ marginLeft: `${lastIndex * 18}px` }}>
          <span className="flag-mark" aria-hidden="true" />
          ゴール
        </div>
        {topFirst.map((unit, index) => (
          <div
            key={unit.id}
            className="step"
            style={{ marginLeft: `${(lastIndex - index) * 18}px`, width: `calc(100% - ${(lastIndex - index) * 18}px)` }}
          >
            {unit.name}
          </div>
        ))}
        <div className="ground" />
      </div>
    </div>
  );
}
