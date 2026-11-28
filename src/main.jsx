import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { registerSW } from './mobile.jsx';
import { startTableFit } from './fit.js';
import { startModeText } from './modeText.js';

registerSW();
startTableFit();
startModeText();

createRoot(document.getElementById('root')).render(<App />);
