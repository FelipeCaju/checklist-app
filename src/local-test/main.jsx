// This entry point runs only in a loopback Vite development server.
if (!import.meta.env.DEV || !['127.0.0.1', 'localhost'].includes(window.location.hostname)) {
  throw new Error('O teste local só pode ser executado no computador local.');
}
// No API, payment, upload, email or telemetry request may leave this mode.
window.fetch = async () => { throw new Error('Rede desativada no teste local.'); };
window.XMLHttpRequest = class { open() { throw new Error('Rede desativada no teste local.'); } };
const [{ default: React }, { createRoot }, { default: App }] = await Promise.all([
  import('react'), import('react-dom/client'), import('../App.jsx'), import('../index.css'),
]);
createRoot(document.getElementById('root')).render(React.createElement(App));
