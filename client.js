/* 更新时间：2026-11-29 01:57:54 */
window.__ModuleLoader__.load({
  id: 'dsh-gpt-sidebar',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const ID = 'dsh-gpt-sidebar';
    const URL = 'https://chatgpt.com/';
    const NS = 'gptSidebar';
    const copy = {
      zh: { title: 'ChatGPT', open: '打开 ChatGPT 侧边聊天', description: '在右侧与 GPT 聊天', opening: '正在打开 ChatGPT…', failed: '无法打开 ChatGPT，请重试。', retry: '重试' },
      en: { title: 'ChatGPT', open: 'Open ChatGPT sidebar chat', description: 'Chat with GPT alongside Harness', opening: 'Opening ChatGPT…', failed: 'Could not open ChatGPT. Please retry.', retry: 'Retry' },
    };
    function Icon(props) {
      return h('svg', { ...props, width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M5 3.5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2Z', stroke: 'currentColor', strokeWidth: 1.5 }),
        h('path', { d: 'M8 8h8M8 12h5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }));
    }
    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, copy));
        const t = ctx.locale.bind(NS);
        // Each session owns its own tab. Reopening focuses it without reloading a draft.
        const opened = new Map();
        const pending = new Map();
        ctx.effect(() => ctx.sidebarRight.openTabs.subscribe(() => {
          for (const [sessionId, before] of pending) {
            const created = ctx.sidebarRight.openTabs.getSnapshot().find(item => item.sessionId === sessionId && !before.has(item.tabId) && item.kind === 'browser');
            if (created) {
              opened.set(sessionId, created.tabId);
              pending.delete(sessionId);
            }
          }
        }));
        function open(actions = ctx.sidebarRight, sessionId = ctx.sidebarRight.mounted.getSnapshot(), replaceTab) {
          const existing = opened.get(sessionId);
          if (existing && ctx.sidebarRight.openTabs.getSnapshot().some(item => item.sessionId === sessionId && item.tabId === existing)) {
            ctx.sidebarRight.focus(existing);
            if (!ctx.sidebarRight.isExpanded()) ctx.sidebarRight.toggleExpanded();
            if (replaceTab && replaceTab !== existing) actions.close();
            return;
          }
          if (pending.has(sessionId)) return;
          pending.set(sessionId, new Set(ctx.sidebarRight.openTabs.getSnapshot().map(item => item.tabId)));
          try {
            actions.openTab('browser', { params: { url: URL }, ...(replaceTab ? { replaceTab: true } : {}) });
          } catch (error) {
            pending.delete(sessionId);
            throw error;
          }
        }
        const buttonStyle = {
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          padding: '5px 9px', borderRadius: 'var(--dsw-radius-md, 8px)', cursor: 'pointer',
          border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-base)',
          color: 'var(--dsw-alias-label-primary)', font: 'inherit', fontSize: 13,
        };
        function HeaderButton() {
          const [error, setError] = React.useState('');
          return h('span', null, h('button', {
            type: 'button', title: error || t('open'), 'aria-label': t('open'), style: buttonStyle,
            onClick: () => { try { open(); setError(''); } catch { setError(t('failed')); } },
          }, h(Icon), t('title')), error && h('span', { role: 'alert' }, error));
        }
        // Delegate the actual page to Harness's maintained, sandboxed Desktop browser.
        // It owns leases, navigation, popup handling and teardown; no iframe/header bypass.
        function ChatPage({ useTabInfo, sessionId }) {
          const { tab } = useTabInfo();
          const [error, setError] = React.useState('');
          const launch = () => {
            try { open(tab.actions, sessionId, tab.id); }
            catch { setError(t('failed')); }
          };
          // Navigation runs from the user action, after the guide has committed.
          return h('div', { style: { padding: 20, color: 'var(--dsw-alias-label-primary)' } },
            error && h('span', { role: 'alert' }, error), h('button', { type: 'button', style: buttonStyle, onClick: launch }, t('open')));
        }
        function GuideEntry({ useTabInfo }) {
          const { tab } = useTabInfo();
          const [error, setError] = React.useState('');
          return h('div', null, h('button', {
            type: 'button', style: { ...buttonStyle, padding: 16, borderRadius: 20, width: '100%' },
            onClick: () => {
              try { open(tab.actions, ctx.sidebarRight.mounted.getSnapshot(), tab.id); }
              catch { setError(t('failed')); }
            },
          }, h(Icon), h('span', null, h('strong', null, t('title')), h('span', { style: { display: 'block', fontSize: 12 } }, t('description')))), error && h('span', { role: 'alert' }, error));
        }
        ctx.slots.inject('sidebar.right.tab.guide.entry', () => ctx.slots.register({ name: 'sidebar.right.tab.guide.entry', key: ID }, GuideEntry));
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID, kind: 'gpt-sidebar', title: () => t('title'),
          guide: [{ id: 'chat', order: 5, title: () => t('title'), description: () => t('description'), icon: Icon }],
        }));
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: ID, inject: sessionId => ({ sessionId }) }, ChatPage));
        ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({ name: 'conversation.session.header.actions', id: ID, order: 5 }, HeaderButton));
        ctx.effect(() => () => { opened.clear(); pending.clear(); });
      },
    };
  },
});



