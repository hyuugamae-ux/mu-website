import { GRADE_LABEL, UNITS, getUnit, selectableUnits } from "../src/data/units.ts";
import { answerQuestion, continueAfterFeedback, shuffle, startRun, stepCount } from "../src/logic.ts";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(message);
  }
}

for (const unit of UNITS) {
  if (unit.prerequisiteId) {
    getUnit(unit.prerequisiteId);
  }
  assert(unit.choices.length === 3, `${unit.id} の選択肢は3つ`);
  assert(unit.choices.some((choice) => choice.id === unit.correctChoiceId), `${unit.id} の正解`);
}

for (const subject of ["math", "english"] as const) {
  for (const unit of selectableUnits(subject)) {
    assert(unit.grade !== "e", "小学校は最初の選択肢に出ない");
  }
}

let phase = startRun("m-signed");
phase = answerQuestion(phase as Extract<typeof phase, { type: "question" }>, true, getUnit("m-signed").prerequisiteId);
assert(phase.type === "result" && phase.result.status === "clear", "1問目正解で終了");
assert(phase.type === "result" && stepCount(phase.result) === 0, "1問目正解は段なし");

phase = startRun("m-signed");
phase = answerQuestion(phase as Extract<typeof phase, { type: "question" }>, false, "m-frac");
assert(phase.type === "feedback" && phase.nextId === "m-frac", "1回間違えると主前提だけ");
phase = continueAfterFeedback(phase);
phase = answerQuestion(phase as Extract<typeof phase, { type: "question" }>, true, null);
assert(phase.type === "result" && phase.result.status === "restudy", "前提が正解なら学び直し");
if (phase.type === "result" && phase.result.status === "restudy") {
  assert(phase.result.pathIds.join(",") === "m-signed", "順路は選んだ単元だけ");
  assert(stepCount(phase.result) === 1, "1回間違えたら1段");
  assert(phase.result.foundationOkId === "m-frac", "正解した土台");
}

phase = startRun("m-linear");
for (const id of ["m-linear", "m-expr", "m-signed"]) {
  const current = phase.type === "question" ? phase : null;
  assert(current?.currentId === id, `いまの単元は ${id}`);
  phase = answerQuestion(current!, false, getUnit(id).prerequisiteId);
  assert(phase.type === "feedback", "不正解は解説へ");
  phase = continueAfterFeedback(phase);
}
assert(phase.type === "question" && phase.currentId === "m-frac", "中1から小学校まで戻る");
phase = answerQuestion(phase, true, null);
if (phase.type === "result" && phase.result.status === "restudy") {
  assert(phase.result.pathIds.join(" → ") === "m-signed → m-expr → m-linear", "勉強順路");
  assert(stepCount(phase.result) === phase.result.pathIds.length, "段数と順路が一致");
  assert(phase.result.pathIds.at(-1) === "m-linear", "一番上は最初の単元");
  assert(phase.result.foundationOkId === "m-frac", "分数は段に入らない");
}

phase = startRun("m-frac");
phase = answerQuestion(phase as Extract<typeof phase, { type: "question" }>, false, null);
assert(phase.type === "feedback" && phase.nextId === null, "土台に次の問題はない");
phase = continueAfterFeedback(phase);
assert(phase.type === "result" && phase.result.status === "restudy" && phase.result.foundationOkId === null, "土台で終了");

const order = shuffle(["a", "b", "c"], (() => {
  const values = [0.9, 0.1];
  return () => values.shift() ?? 0;
})());
assert(order.join(",") !== "a,b,c", "選択肢の順が変わる");

for (const unit of selectableUnits("math").filter((item) => item.grade === "j1")) {
  let cursor: string | null = unit.id;
  let guard = 0;
  while (cursor && getUnit(cursor).grade !== "e" && guard < 12) {
    cursor = getUnit(cursor).prerequisiteId;
    guard += 1;
  }
  assert(cursor !== null && getUnit(cursor).grade === "e", `${unit.name} は小学校まで戻れる`);
}

console.log(`ok ${UNITS.length} units / grades ${Object.keys(GRADE_LABEL).length}`);
