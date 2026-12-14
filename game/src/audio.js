// WebAudio synth feedback, fully offline.
let ctx=null;
function ac(){if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();return ctx;}
function tone(f,d=0.14,type='sine',g=0.12,slide=0){try{const a=ac(),o=a.createOscillator(),v=a.createGain();
 o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),a.currentTime+d);
 v.gain.setValueAtTime(g,a.currentTime);v.gain.exponentialRampToValueAtTime(0.001,a.currentTime+d);
 o.connect(v).connect(a.destination);o.start();o.stop(a.currentTime+d);}catch(e){}}
export const sfx={
 select:()=>tone(720,0.07,'sine',0.06),move:()=>tone(320,0.12,'triangle',0.07,120),
 shoot:()=>tone(980,0.16,'sawtooth',0.09,-700),hit:()=>tone(160,0.18,'square',0.1,-60),
 hijack:()=>{tone(520,0.3,'sine',0.1,760);setTimeout(()=>tone(1180,0.22,'sine',0.09),90);},
 echo:()=>tone(880,0.4,'sine',0.09,-420),boom:()=>tone(90,0.45,'sawtooth',0.16,-40),
 win:()=>{[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,0.3,'triangle',0.11),i*130));},
 lose:()=>{[392,330,262,196].forEach((f,i)=>setTimeout(()=>tone(f,0.34,'triangle',0.11),i*150));},
};
