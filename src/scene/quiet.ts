import { setConsoleFunction } from 'three';

/**
 * React Three Fiber 9.8 still builds a THREE.Clock, and three.js r183 marks Clock as deprecated.
 * Nothing in this site can change that, so that one notice is dropped. Every other message from
 * three.js still reaches the console. Remove this once React Three Fiber moves to THREE.Timer.
 */
const UPSTREAM = 'THREE.Clock: This module has been deprecated';

setConsoleFunction((type, message, ...params) => {
  if (type === 'warn' && message.startsWith(UPSTREAM)) return;
  console[type](message, ...params);
});
