import {exercise,submitExercise,awardAchievement,ACHIEVEMENTS} from "./exercises.js";
import {withProgressLock,OWN_KEY,browserStorage,readAchievements,saveAchievements,clearAchievements,syncSummary} from "./progress.js";

function confirmRemoval(message, remove) {
  if (!window.HTMLDialogElement?.prototype.showModal) {
    if (window.confirm(message)) remove();
    return;
  }
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-labelledby", "removal-question");
  const question = document.createElement("p");
  question.id = "removal-question";
  question.textContent = message;
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "취소";
  cancel.autofocus = true;
  cancel.onclick = () => dialog.close();
  const accept = document.createElement("button");
  accept.type = "button";
  accept.textContent = "전체 삭제";
  accept.onclick = () => { dialog.close(); remove(); };
  dialog.append(question, cancel, accept);
  document.body.append(dialog);
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  dialog.showModal();
}


const $=s=>document.querySelector(s);
export function createExercises(randomSeed) {
  const storage=browserStorage(),loaded=readAchievements(storage);
  let valid=loaded.valid,completed=loaded.completed,challenge=null,outcome=null,active="axis";
  const locked=action=>withProgressLock(action,()=>{
    $("#exerciseResult").textContent="기록을 갱신하지 못했습니다. 다시 시도하세요.";
  });
  if(loaded.valid)locked(()=>syncSummary(storage));
  function recordStatus(){
    $("#clearProgress").disabled=!storage || (!completed.length && valid);
    $("#exerciseProgress").textContent=`기기에 기록된 항목 ${completed.length}/${ACHIEVEMENTS.length}`;
  }
  function refresh() {
    const latest = readAchievements(storage);
    valid = latest.valid;
    completed = latest.completed;
    recordStatus();
  }
  window.addEventListener("storage", e => { if (e.key === OWN_KEY || e.key === null) refresh(); });
  window.addEventListener("focus", refresh);
  window.addEventListener("pageshow", refresh);
  function reset(){
    challenge=null;outcome=null;$("#exerciseForm").hidden=true;
    $("#exerciseResult").textContent="";$("#exerciseInput").value="";
    $("#exerciseInput").removeAttribute("aria-invalid");
  }
  // Keep one exercise per experiment in this tab, including grading and validation.
  const sessions=new Map();
  function select(mission){
    if(mission!==active){
      if(challenge)sessions.set(active,{challenge,outcome,value:$("#exerciseInput").value,
        invalid:$("#exerciseInput").hasAttribute("aria-invalid"),message:$("#exerciseResult").textContent});
      active=mission;
      reset();
      const prior=sessions.get(active);
      if(prior){
        ({challenge,outcome}=prior);
        $("#exercisePrompt").textContent=challenge.prompt;
        $("#exerciseUnit").textContent=challenge.unit;
        $("#exerciseForm").hidden=false;
        $("#exerciseInput").value=prior.value;
        $("#exerciseInput").disabled=$("#submitExercise").disabled=Boolean(outcome);
        if(prior.invalid)$("#exerciseInput").setAttribute("aria-invalid","true");
        $("#exerciseResult").textContent=prior.message;
      }
    }
    recordStatus();
  }
  $("#startExercise").addEventListener("click",()=>{
    reset();challenge=exercise(active,randomSeed());
    $("#exercisePrompt").textContent=challenge.prompt;$("#exerciseUnit").textContent=challenge.unit;
    $("#exerciseForm").hidden=false;$("#submitExercise").disabled=false;$("#exerciseInput").disabled=false;
    $("#exerciseInput").focus();
  });
  $("#exerciseForm").addEventListener("submit",event=>{
    event.preventDefault();if(!challenge||outcome)return;
    try{
      outcome=submitExercise(challenge,$("#exerciseInput").value);
      $("#exerciseInput").removeAttribute("aria-invalid");
      $("#submitExercise").disabled=true;$("#exerciseInput").disabled=true;
      let message=(outcome.correct?"맞습니다. ":"오답입니다. ")+outcome.explanation;
      refresh();
      if(outcome.correct&&!completed.includes(active)){
        const next=awardAchievement([],outcome), submitted=outcome;
        $("#exerciseResult").textContent=message;
        locked(()=>{
          const saved=saveAchievements(storage,next);
          if(saved.durable){completed=readAchievements(storage).completed;message+=" 항목을 기록했습니다.";}
          else message+=" 기기에 저장할 수 없습니다.";
          if(saved.durable&&!saved.summary)message+=" 갤러리 요약을 저장할 수 없습니다.";
          if(outcome===submitted)$("#exerciseResult").textContent=message;
          recordStatus();
        });
        return;
      }
      $("#exerciseResult").textContent=message;recordStatus();
    }catch{
      $("#exerciseInput").setAttribute("aria-invalid","true");
      $("#exerciseResult").textContent="−1000부터 1000까지 숫자를 입력하세요.";
    }
  });
  $("#clearProgress").addEventListener("click",()=>{
    $("#clearProgress").focus({preventScroll:true});
    refresh();
    const before=JSON.stringify({valid,completed});
    const label=valid?`실험 완료 기록 ${completed.length}개`:"읽을 수 없는 완료 기록";
    confirmRemoval(label+" 전체를 지울까요?",()=>locked(()=>{
      refresh();
      if (before!==JSON.stringify({valid,completed})) {
        $("#exerciseResult").textContent="기록이 변경되어 삭제하지 않았습니다.";
        return;
      }
      const cleared=clearAchievements(storage);sessions.clear();reset();
      refresh();
      $("#exerciseResult").textContent=cleared.durable?(cleared.summary?"이 앱의 기록을 지웠습니다.":"문제 기록은 지웠으나 갤러리 요약을 갱신할 수 없습니다."):"기기 기록에 접근할 수 없습니다.";
    }));
  });
  recordStatus();
  return {select};
}
