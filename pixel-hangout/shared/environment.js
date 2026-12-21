// Campaign-wide environment display controls. Defaults preserve real-world time,
// original lighting and no ambient music; settings are server authoritative.
export const WEATHER=['clear','rain','storm','snow','mist'];
export const TIMES=['auto','morning','day','evening','night'];
export const AMBIENCE=['off','auto','rain','wind','ocean','forest'];
export const DEFAULT_ENVIRONMENT=Object.freeze({time:'auto',weather:'clear',intensity:50,light:100,ambient:'off',volume:35});
export function validateEnvironment(d){if(!d||!TIMES.includes(d.time)||!WEATHER.includes(d.weather)||!AMBIENCE.includes(d.ambient)||!Number.isInteger(d.intensity)||d.intensity<0||d.intensity>100||!Number.isInteger(d.light)||d.light<60||d.light>120||!Number.isInteger(d.volume)||d.volume<0||d.volume>100)return null;return {time:d.time,weather:d.weather,intensity:d.intensity,light:d.light,ambient:d.ambient,volume:d.volume}}
export const environmentFor=d=>validateEnvironment(d)||{...DEFAULT_ENVIRONMENT};
