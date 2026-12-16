import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, FlaskConical } from 'lucide-react';
import { lessons } from './lessons';

const format = (value, digits = 2) => new Intl.NumberFormat('ko-KR', { maximumFractionDigits: digits }).format(value);

export function appliedCount(state) {
  return lessons.filter((_, index) => state.study?.[index + 1]?.applied).length;
}

export function isMastered(chapter, state) {
  return Boolean(state.study?.[chapter.id]?.applied &&
    chapter.questions.every(question => state.answers[question.id]?.choice === question.answer));
}

export default function LessonStudy({ chapter, record = {}, onUpdate }) {
  const lesson = lessons[chapter.id - 1];
  const [visibleSteps, setVisibleSteps] = useState(record.steps ?? 1);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [prompt, raw, solutionOrIndex, reason] = lesson.task;
  const choices = Array.isArray(raw) ? raw : null;
  const solution = choices ? reason : solutionOrIndex;

  function check(event) {
    event.preventDefault();
    if (answer === '') return;
    const value = Number(String(answer).trim().replaceAll(',', '').replaceAll('−', '-'));
    const correct = choices ? value === solutionOrIndex : Math.abs(value - raw) < 0.001;
    setFeedback(correct);
    if (correct) onUpdate({ applied: true });
  }

  function revealNext() {
    const next = visibleSteps + 1;
    setVisibleSteps(next);
    onUpdate({ steps: next });
  }

  return <article className="study">
    <ol className="study-map" aria-label="챕터 학습 순서">
      <li><a href="#study-concepts">개념 배우기</a></li>
      <li><a href="#study-example">예제 따라가기</a></li>
      <li><a href="#study-apply">직접 적용하기</a></li>
    </ol>

    <section id="study-concepts" className="study-section">
      <h3><BookOpen size={20}/>개념 배우기</h3>
      <p className="study-intro">개념을 펼쳐 언제, 왜, 어떻게 쓰는지 확인하세요.</p>
      {lesson.topics.map(([title, text], index) => <details key={title} open={index === 0 ? true : undefined}>
        <summary>{title}<ChevronDown size={16}/></summary>
        <p>{text}</p>
      </details>)}
    </section>

    <section id="study-example" className="study-section">
      <h3>예제 따라가기</h3>
      <div className="worked-example">
        <h4>{lesson.example[0]}</h4>
        <ol>{lesson.example[1].slice(0, visibleSteps).map(step => <li key={step}>{step}</li>)}</ol>
        {visibleSteps < lesson.example[1].length && <button className="outline-btn" onClick={revealNext}>다음 단계 보기 <ArrowRight size={15}/></button>}
      </div>
    </section>

    {lesson.lab && <Experiment type={lesson.lab}/>}

    <section id="study-apply" className="study-section">
      <h3>직접 적용하기 {record.applied && <span className="study-done"><Check size={14}/> 실습 완료</span>}</h3>
      <form className="applied-task" onSubmit={check}>
        <p id="study-task">{prompt}</p>
        {choices ? <div className="study-choices" role="group" aria-labelledby="study-task">
          {choices.map((choice, index) => <label key={choice}>
            <input type="radio" name="application-answer" checked={answer === index}
              onChange={() => { setAnswer(index); setFeedback(null); }}/>
            {choice}
          </label>)}
        </div> : <input className="study-number" aria-label="계산 결과" inputMode="decimal" placeholder="숫자를 입력하세요"
          value={answer} onChange={event => { setAnswer(event.target.value); setFeedback(null); }}/>}
        <div className="task-actions">
          <button type="submit" className="primary-btn" disabled={answer === ''}>풀이 확인</button>
          <button type="button" className="outline-btn" onClick={() => setShowHint(!showHint)} aria-expanded={showHint}>{showHint ? '풀이 가리기' : '해설 펼치기'}</button>
        </div>
        <div aria-live="polite">
          {feedback === false && <p className="answer-wrong">다시 생각해 보세요. 위 예제나 해설을 참고할 수 있어요.</p>}
          {feedback === true && <p className="answer-right">맞았습니다. {solution}</p>}
          {showHint && feedback !== true && <p className="study-hint">{solution}</p>}
        </div>
      </form>
    </section>
  </article>;
}

const labs = {
  dpmo: {
    title: '결함 기회 수와 DPMO',
    fields: [['검사 단위 수', 100, 1000, 100, 400], ['단위당 기회 수', 1, 10, 1, 4], ['결함 수', 0, 100, 1, 8]],
    view: ([units, opportunities, defects]) => [
      [['전체 기회', format(units * opportunities, 0)], ['DPMO', format(defects / (units * opportunities) * 1e6)]],
      '결함 수를 고정하고 검사 단위나 단위당 기회 수를 늘려 보세요. 같은 결함 수라도 분모가 크면 DPMO는 낮아집니다.',
    ],
  },
  takt: {
    title: '수요를 따라갈 수 있을까?',
    fields: [['순가용 시간 (분)', 240, 480, 15, 420], ['수요 (건)', 50, 300, 10, 150], ['사이클 타임 (분/건)', 1, 6, 0.1, 3]],
    view: ([time, demand, cycle]) => [
      [['택트 타임', `${format(time / demand)}분/건`], ['추정 처리량', `${Math.floor(time / cycle)}건`]],
      cycle <= time / demand ? '이론상 현재 작업 속도로 수요를 따라갈 수 있습니다. 실제 운영에서는 변동과 비가동 시간도 확인하세요.' : '사이클 타임이 택트 타임보다 깁니다. 병목 속도를 낮추거나 담당 작업을 나누는 방안을 검토하세요.',
    ],
  },
  capability: {
    title: '규격 90~110에서 Cp와 Cpk 비교',
    fields: [['공정 평균', 90, 110, 0.5, 104], ['공정 표준편차', 1, 6, 0.1, 2]],
    view: ([mean, sigma]) => [
      [['Cp', format(20 / (6 * sigma))], ['Cpk', format(Math.min(110 - mean, mean - 90) / (3 * sigma))]],
      '표준편차를 그대로 두고 평균을 100에서 멀리 옮겨 보세요. Cp는 유지되지만 가까운 규격 경계까지의 여유가 줄어 Cpk는 낮아집니다.',
    ],
  },
  fmea: {
    title: '고장 위험 점수 바꾸기',
    fields: [['심각도', 1, 10, 1, 8], ['발생도', 1, 10, 1, 4], ['검출도', 1, 10, 1, 5]],
    view: ([severity, occurrence, detection]) => [
      [['전통적 RPN', severity * occurrence * detection]],
      '기존 관리 방법을 개선해 검출도 점수를 낮춰 보세요. RPN이 작아져도 고장이 발생했을 때의 영향인 심각도는 따로 봐야 합니다.',
    ],
  },
  normal: {
    title: 'z 점수와 상한 초과 확률',
    fields: [['평균', 90, 110, 1, 100], ['표준편차', 1, 10, 0.5, 4], ['상한', 90, 125, 1, 108]],
    view: ([mean, sigma, limit]) => {
      const z = (limit - mean) / sigma;
      const t = 1 / (1 + 0.2316419 * Math.abs(z));
      const tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t *
        (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
      const percent = 100 * (z < 0 ? 1 - tail : tail);
      return [
        [['z', format(z)], ['상한 초과 확률', percent < 0.005 ? '< 0.01%' : `${format(percent)}%`]],
        '정규분포를 가정한 근사값입니다. 상한을 고정한 상태에서 평균이나 표준편차를 바꿔 오른쪽 꼬리가 얼마나 달라지는지 보세요.',
        percent,
      ];
    },
  },
  hypothesis: {
    title: 'p값과 사전 유의수준 비교',
    fields: [['유의수준 α', 0.01, 0.1, 0.01, 0.05], ['p값', 0.001, 0.15, 0.001, 0.03]],
    view: ([alpha, p]) => [
      [['판정', p <= alpha ? '귀무가설 기각' : '기각할 근거 부족']],
      '실제 연구에서는 데이터를 보기 전에 유의수준을 정합니다. 귀무가설을 기각하더라도 차이가 현장에서 충분히 큰지 따로 평가합니다.',
    ],
  },
};

function Experiment({ type }) {
  const config = labs[type];
  const [values, setValues] = useState(() => config?.fields.map(field => field[4]));
  const [kind, setKind] = useState('defectives');
  const [fixed, setFixed] = useState(false);
  if (type === 'chart') {
    const chart = kind === 'defectives' ? (fixed ? 'np' : 'p') : (fixed ? 'c' : 'u');
    return <section className="study-section"><h3><FlaskConical size={20}/> 관리도 선택 실습</h3>
      <div className="experiment"><label>무엇을 세나요?
        <select value={kind} onChange={event => setKind(event.target.value)}>
          <option value="defectives">불량 단위 수</option><option value="defects">발견된 결함 개수</option>
        </select></label>
        <label className="experiment-checkbox"><input type="checkbox" checked={fixed} onChange={event => setFixed(event.target.checked)}/> 검사 단위 수·기회가 일정함</label>
        <div className="lab-results" aria-live="polite"><div><small>고려할 관리도</small><strong>{chart} 관리도</strong></div></div>
        <p>{kind === 'defectives' ? (fixed ? '고정된 검사 수량에서 불량품 개수를 표시합니다.' : '검사 수량이 달라도 불량품의 비율을 표시합니다.') : (fixed ? '고정된 검사 기회에서 결함 개수를 표시합니다.' : '검사 기회가 달라지므로 단위당 결함을 표시합니다.')}</p>
      </div>
    </section>;
  }
  const [results, explanation, percent] = config.view(values);
  return <section className="study-section">
    <h3><FlaskConical size={20}/> {config.title}</h3>
    <div className="experiment">
      {config.fields.map(([label, min, max, step], index) => <label key={label}>
        <span>{label}<b>{format(values[index], 3)}</b></span>
        <input type="range" min={min} max={max} step={step} value={values[index]}
          onChange={event => {
            const value = Number(event.target.value);
            setValues(previous => previous.map((current, position) => position === index ? value : current));
          }}/>
      </label>)}
      <div className="lab-results">{results.map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
      {percent !== undefined && <div className="probability-bar" aria-hidden="true"><i style={{width: `${percent}%`}}/></div>}
      <p>{explanation}</p>
    </div>
  </section>;
}
