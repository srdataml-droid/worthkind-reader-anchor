import './styles.css';
import { startApp } from './app';

void startApp();
if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost')) {
  window.addEventListener('load',()=>{void navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(console.warn)});
}

