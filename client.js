/* 更新时间：2026-11-29 02:57:34 */
window.__ModuleLoader__.load({
  id: 'dsh-gpt-sidebar',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const ID = 'dsh-gpt-sidebar';
    const KIND = 'gpt-sidebar';
    const HOME = 'https://chatgpt.com/';
    const WORKSPACE = 'dsh-gpt-sidebar:v1';
    const PARTITION = 'persist:dsh-gpt-sidebar-v1';
    const NS = 'gptSidebar';
    const copy = {
      zh: { title: 'ChatGPT', open: '打开 ChatGPT 侧边聊天', description: '与 GPT 聊天，保留本机登录状态', loading: '正在加载…', failed: '网页加载失败，请重试。', retry: '重试', reload: '刷新', newChat: '新对话', desktop: '持久化聊天需要 DeepSeek Harness 桌面版。', adapter: '请先安装插件目录中的桌面持久化适配，然后彻底退出并重新打开 Harness。' },
      en: { title: 'ChatGPT', open: 'Open ChatGPT sidebar chat', description: 'Chat with GPT with local sign-in persistence', loading: 'Loading…', failed: 'Page failed to load. Please retry.', retry: 'Retry', reload: 'Reload', newChat: 'New chat', desktop: 'Persistent chat requires DeepSeek Harness Desktop.', adapter: 'Install the desktop persistence adapter from the plugin directory, then fully quit and reopen Harness.' },
    };
    function log(event) {
      const now = new Date();
      console.info('[' + now.toLocaleString() + '.' + String(now.getMilliseconds()).padStart(3, '0') + ']', ID, event);
    }
    function Icon(props) {
      return h('svg', { ...props, width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M5 3.5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2Z', stroke: 'currentColor', strokeWidth: 1.5 }),
        h('path', { d: 'M8 8h8M8 12h5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }));
    }
    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, copy));
        const t = ctx.locale.bind(NS);
        const buttonStyle = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '5px 9px', borderRadius: 'var(--dsw-radius-md, 8px)', cursor: 'pointer', border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-base)', color: 'var(--dsw-alias-label-primary)', font: 'inherit', fontSize: 13 };
        function HeaderButton() {
          return h('button', { type: 'button', title: t('open'), 'aria-label': t('open'), style: buttonStyle, onClick: () => ctx.sidebarRight.openTab(KIND) }, h(Icon), t('title'));
        }
        function ChatPage({ useTabInfo }) {
          const { tab } = useTabInfo();
          const host = React.useRef(null);
          const frame = React.useRef(null);
          const ready = React.useRef(false);
          const [generation, setGeneration] = React.useState(0);
          const [loading, setLoading] = React.useState(true);
          const [error, setError] = React.useState('');
          const navigate = url => {
            if (!frame.current || !ready.current) return;
            setError('');
            setLoading(true);
            frame.current.loadURL(url).catch(() => {}); // did-fail-load reports actual failures.
          };
          React.useEffect(() => {
            const bridge = globalThis.dshDesktop?.protocolVersion === 1 ? globalThis.dshDesktop.browser : undefined;
            if (!bridge) { setError(t('desktop')); setLoading(false); return; }
            let disposed = false;
            let lease;
            let element;
            let unsubscribe;
            const listeners = [];
            const on = (name, handler) => { element.addEventListener(name, handler); listeners.push([name, handler]); };
            const report = message => { if (!disposed) { setLoading(false); setError(message); } };
            const release = async id => {
              try { await bridge.release(id); log('guest released'); }
              catch { log('guest release failed'); }
            };
            setError('');
            setLoading(true);
            log('guest acquire requested');
            bridge.acquire(WORKSPACE).then(async reservation => {
              if (disposed) { await release(reservation.lease); return; }
              lease = reservation.lease;
              if (reservation.partition !== PARTITION) {
                await release(lease);
                lease = undefined;
                report(t('adapter'));
                return;
              }
              log('persistent guest acquired');
              element = document.createElement('webview');
              element.dataset.sidebarBrowserFrame = 'webview';
              element.setAttribute('name', lease);
              element.setAttribute('partition', reservation.partition);
              element.setAttribute('allowpopups', '');
              element.setAttribute('src', 'about:blank#' + lease);
              element.setAttribute('aria-label', 'ChatGPT');
              Object.assign(element.style, { display: 'flex', width: '100%', height: '100%', flex: '1 1 auto' });
              let initial = true;
              on('dom-ready', () => {
                if (disposed) return;
                ready.current = true;
                if (initial) { initial = false; navigate(HOME); }
              });
              on('did-start-loading', () => { log('page load started'); if (!disposed) setLoading(true); });
              on('did-stop-loading', () => { log('page load stopped'); if (!disposed) setLoading(false); });
              on('did-fail-load', event => {
                if (event.isMainFrame && event.errorCode !== -3) { log('page load failed: ' + event.errorCode); report(t('failed')); }
              });
              on('render-process-gone', () => { log('page process stopped'); ready.current = false; report(t('failed')); });
              unsubscribe = bridge.onOpenRequested(lease, url => {
                try {
                  const target = new URL(url);
                  if (target.protocol === 'https:' && !target.username && !target.password) navigate(target.href);
                } catch { /* Ignore malformed popup targets. */ }
              });
              frame.current = element;
              host.current.append(element);
            }).catch(() => { log('guest acquire failed'); report(t('failed')); });
            return () => {
              disposed = true;
              ready.current = false;
              frame.current = null;
              unsubscribe?.();
              if (element) { for (const [name, handler] of listeners) element.removeEventListener(name, handler); element.remove(); }
              if (lease) void release(lease);
            };
          }, [tab.id, generation]);
          React.useEffect(() => tab.actions.bindCommands({ refresh: () => {
            if (frame.current && ready.current) frame.current.reload();
          } }), [tab.id, generation]);
          return h('section', { style: { height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-base)' } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderBottom: '1px solid var(--dsw-alias-border-l1)' } },
              h(Icon), h('strong', { style: { flex: 1 } }, t('title')),
              h('button', { type: 'button', style: buttonStyle, onClick: () => { if (frame.current && ready.current) frame.current.reload(); else setGeneration(value => value + 1); } }, t('reload')),
              h('button', { type: 'button', style: buttonStyle, onClick: () => navigate(HOME) }, t('newChat'))),
            error && h('div', { role: 'alert', style: { padding: 16 } }, error, h('button', { type: 'button', style: { ...buttonStyle, marginLeft: 8 }, onClick: () => setGeneration(value => value + 1) }, t('retry'))),
            loading && !error && h('div', { role: 'status', style: { padding: 8, fontSize: 12 } }, t('loading')),
            h('div', { ref: host, style: { minHeight: 0, flex: '1 1 auto', display: 'flex' } }));
        }
        ctx.effect(() => ctx.sidebarRightTabs.register({ id: ID, kind: KIND, keepMounted: true, title: () => t('title'), guide: [{ id: 'chat', order: 5, title: () => t('title'), description: () => t('description'), icon: Icon }] }));
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: ID }, ChatPage));
        ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({ name: 'conversation.session.header.actions', id: ID, order: 5 }, HeaderButton));
      },
    };
  },
});
