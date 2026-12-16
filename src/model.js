import chapters from './content.json' with { type: 'json' };
export { chapters };
export const allQuestions = chapters.flatMap(c => c.questions);
export const freshState = () => ({completed:[],answers:{},attempts:[],notes:{},bookmarks:[],activity:{},study:{},target:'',lastChapter:1});
export function loadState(){try{const d=JSON.parse(localStorage.getItem('greenbelt.v1'));return d&&Array.isArray(d.completed)&&typeof d.answers==='object'&&Array.isArray(d.attempts)?{...freshState(),...d}:freshState()}catch{return freshState()}}
export function shuffled(list){const result=[...list];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}return result}
export function grade(questions, responses){return {correct:questions.filter(q=>responses[q.id]===q.answer).length,total:questions.length}}
export function wrongQuestions(state){return allQuestions.filter(q=>state.answers[q.id]&&state.answers[q.id].choice!==q.answer)}
export function recommended(state){return chapters.find(c=>!state.completed.includes(c.id))||chapters[0]}
export function recordAnswers(state,questions,responses){const today=new Date().toLocaleDateString('en-CA');const answers={...state.answers};for(const q of questions)answers[q.id]={choice:responses[q.id]??null,date:Date.now()};return {...state,answers,attempts:[...state.attempts,{date:Date.now(),...grade(questions,responses)}],activity:{...state.activity,[today]:(state.activity[today]||0)+questions.length}}}
