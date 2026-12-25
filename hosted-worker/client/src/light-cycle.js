import {environmentFor} from '/shared/environment.js';
let settings=environmentFor();
export function lightPeriod(h=new Date().getHours()){return h>=6&&h<9?'morning':h>=9&&h<17?'day':h>=17&&h<20?'evening':'night'}
export function applyLightPeriod(){const period=settings.time==='auto'?lightPeriod():settings.time;document.body.dataset.light=period;return period}
export function setEnvironment(value){settings=environmentFor(value);document.body.dataset.weather=settings.weather;document.body.dataset.weatherIntensity=String(settings.intensity);document.documentElement.style.setProperty('--realm-light',String(settings.light/100));applyLightPeriod();return settings}
export function getEnvironment(){return {...settings}}
