"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Viewer } from "@/lib/app-model";
import type { Venue } from "@/lib/catalog";
import { quizQuestions, quizScore } from "@/lib/quiz";
import { Intro, type RunAction, VenueList } from "./common";

export function QuizView({ viewer, venues, clock, run, onOpen, onSave, onExplore }: {
  viewer: Viewer; venues: Venue[]; clock: string; run: RunAction;
  onOpen: (id: string) => void; onSave: (id: string) => void; onExplore: () => void;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[][]>(() => viewer.answers ?? quizQuestions.map(() => []));
  const [taking, setTaking] = useState(!viewer.answers);
  const question = quizQuestions[step];
  const last = step === quizQuestions.length - 1;
  const percent = Math.round(step * 100 / quizQuestions.length);

  if (!taking && viewer.answers) {
    const results = [...venues].sort((a, b) => quizScore(b, answers) - quizScore(a, answers)).slice(0, 3);
    const namedTaste = viewer.answers[0].length === 1 ? `Hội mê ${viewer.answers[0][0].toLowerCase()}` : "Kẻ lang thang đa vị";
    return (
      <section className="inner-view">
        <Intro tag="Kết quả quiz" title={namedTaste}><p>Gu đã lưu. Khám phá sẽ ưu tiên các món, ngân sách và khoảng cách bạn chọn.</p></Intro>
        <div className="panel quiz-result">
          <Sparkles size={24} />
          <div><h2 className="display-title">3 quán hợp gu nhất lúc này</h2><p>{viewer.answers.flat().slice(0, 8).join(" · ") || "Món gì cũng thử."}</p></div>
        </div>
        <VenueList venues={results} saved={viewer.saved} clock={clock} onOpen={onOpen} onSave={onSave} />
        <div className="action-row"><Button className="brand-button" onClick={onExplore}>Khám phá quán hợp gu <ArrowRight size={17} /></Button>
          <Button variant="outline" className="soft-button" onClick={() => { setStep(0); setTaking(true); }}>Làm lại quiz</Button></div>
      </section>
    );
  }
  return (
    <section className="inner-view">
      <Intro tag="Quiz tìm gu ăn uống" title="Gu ăn của bạn"><p>7 câu nhanh để app gợi ý đúng quán, đúng lúc. Có thể làm lại bất cứ lúc nào.</p></Intro>
      <progress className="quiz-progress" max={100} value={percent} aria-label="Tiến độ quiz" />
      <div className="panel quiz-panel">
        <div className="quiz-step"><span className="pill pill-mint">Câu {step + 1}/{quizQuestions.length}</span><span>{percent}%</span></div>
        <h2 className="display-title">{question.title}</h2>
        <p className="muted">{question.note}</p>
        <div className="option-grid">
          {question.options.map((option) => {
            const selected = answers[step].includes(option);
            return <button key={option} className="quiz-option" aria-pressed={selected} onClick={() => setAnswers(answers.map((items, i) => {
              if (i !== step) return items;
              if (selected) return items.filter((item) => item !== option);
              return question.multiple ? [...items, option] : [option];
            }))}>{option}{selected && <Check size={18} />}</button>;
          })}
        </div>
        <div className="quiz-buttons">
          {step > 0 && <Button className="soft-button" variant="outline" onClick={() => setStep(step - 1)}><ArrowLeft size={17} /> Quay lại</Button>}
          <Button className="brand-button" onClick={async () => {
            if (!last) setStep(step + 1);
            else if (await run({ type: "quiz", answers }, "Đã lưu gu ăn uống.")) setTaking(false);
          }}>{last ? "Xem kết quả" : "Tiếp"} <ArrowRight size={17} /></Button>
        </div>
      </div>
    </section>
  );
}
