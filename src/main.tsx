import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { PopoutTerminalView } from './components/PopoutTerminalView.tsx';
import './index.css';

const isPopoutTerminal =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('popout') === 'terminal';

createRoot(document.getElementById('root')!).render(
  isPopoutTerminal ? <PopoutTerminalView /> : <App />
);

