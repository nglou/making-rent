import '@fontsource/vt323/latin-400.css';
import './ui/theme.css';
import { App } from './ui/app';
import { browserStore } from './save/storage';

new App(document.getElementById('app')!, browserStore()).start();
