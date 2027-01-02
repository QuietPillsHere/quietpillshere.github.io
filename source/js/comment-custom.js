(function () {
  var TAG = '[giscus-theme]';

  function log() {
    var args = Array.prototype.slice.call(arguments);
    args.unshift(TAG);
    console.log.apply(console, args);
  }

  function warn() {
    var args = Array.prototype.slice.call(arguments);
    args.unshift(TAG);
    console.warn.apply(console, args);
  }

  if (typeof MutationObserver === 'undefined') {
    warn('MutationObserver not available');
    return;
  }

  var lastTheme = null;
  var observedIcon = null;

  function getBtn() {
    return document.querySelector('.appearance-toggle');
  }

  function getIframe() {
    return document.querySelector('iframe.giscus-frame');
  }

  function getCurrentTheme() {
    var btn = getBtn();
    var icon = btn ? btn.querySelector('i') : null;
    var iconClasses = icon ? Array.from(icon.classList) : [];

    log('inspect button:', {
      btnFound: !!btn,
      ariaPressed: btn ? btn.getAttribute('aria-pressed') : null,
      iconFound: !!icon,
      iconClasses: iconClasses
    });

    if (icon) {
      if (icon.classList.contains('fa-sun')) return 'dark';
      if (icon.classList.contains('fa-moon')) return 'light';
    }

    var html = document.documentElement;
    var fallback =
      html.classList.contains('dark') || html.getAttribute('data-theme') === 'dark'
        ? 'dark'
        : 'light';
    warn('icon fallback used:', fallback, {
      htmlClass: html.className,
      dataTheme: html.getAttribute('data-theme')
    });
    return fallback;
  }

  function syncGiscusTheme(reason, force) {
    var theme = getCurrentTheme();
    var iframe = getIframe();

    if (!force && theme === lastTheme && iframe && iframe.contentWindow) {
      log('skip duplicate sync:', { reason: reason, theme: theme });
      return;
    }

    if (!iframe || !iframe.contentWindow) {
      warn('iframe not ready:', {
        reason: reason,
        targetTheme: theme,
        allIframes: Array.from(document.querySelectorAll('iframe')).map(function (f) {
          return { id: f.id, className: f.className, src: f.src };
        })
      });
      return;
    }

    lastTheme = theme;
    var payload = { giscus: { setConfig: { theme: theme } } };
    log('posting message:', { reason: reason, theme: theme, payload: payload });
    iframe.contentWindow.postMessage(payload, 'https://giscus.app');
  }

  var iconObserver = new MutationObserver(function (mutations) {
    var classes = mutations.map(function (m) {
      return m.target && m.target.className;
    });
    log('icon class mutated:', classes);
    syncGiscusTheme('icon-mutation');
  });

  function bindIconObserver() {
    var btn = getBtn();
    var icon = btn ? btn.querySelector('i') : null;
    if (icon && icon !== observedIcon) {
      iconObserver.disconnect();
      observedIcon = icon;
      iconObserver.observe(icon, {
        attributes: true,
        attributeFilter: ['class']
      });
      log('bound iconObserver to:', icon.className);
    }
  }

  new MutationObserver(function () {
    if (!observedIcon && getBtn()) {
      bindIconObserver();
    }
  }).observe(document.body || document.documentElement, {
    childList: true,
    subtree: true
  });

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.appearance-toggle') : null;
    if (!btn) return;
    log('button clicked, before delay:', {
      ariaPressed: btn.getAttribute('aria-pressed'),
      iconClass: btn.querySelector('i') ? btn.querySelector('i').className : null
    });
    setTimeout(function () {
      bindIconObserver();
      syncGiscusTheme('click-50ms');
    }, 50);
  });

  window.addEventListener('message', function (event) {
    if (event.origin === 'https://giscus.app') {
      log('message from giscus.app:', event.data);
      if (event.data && event.data.giscus) {
        bindIconObserver();
        syncGiscusTheme('giscus-message', true);
      }
    }
  });

  function init(reason) {
    log('init:', {
      reason: reason,
      readyState: document.readyState,
      scriptLoaded: true
    });
    bindIconObserver();
    syncGiscusTheme(reason, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      init('DOMContentLoaded');
    });
  } else {
    init('immediate');
  }
})();