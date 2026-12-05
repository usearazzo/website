// Mobile menu toggle
function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  menu.classList.toggle('open');
}

document.addEventListener('DOMContentLoaded', function() {
  // Lightbox for images
  const lightbox = document.createElement('div');
  lightbox.id = 'lightbox';
  lightbox.className = 'lightbox';
  lightbox.innerHTML = '<button class="lightbox-close">&times;</button><div class="lightbox-content"><img src="" alt=""></div>';
  document.body.appendChild(lightbox);

  const lightboxImg = lightbox.querySelector('img');
  const lightboxClose = lightbox.querySelector('.lightbox-close');

  // Make images with .lightbox-trigger clickable
  document.querySelectorAll('.lightbox-trigger').forEach(function(img) {
    img.style.cursor = 'pointer';
    img.addEventListener('click', function(e) {
      e.stopPropagation();
      lightboxImg.src = this.currentSrc || this.src;
      lightboxImg.alt = this.alt;
      lightbox.classList.add('active');
      document.documentElement.style.overflow = 'hidden';
    });
  });

  // Close lightbox
  function closeLightbox() {
    lightbox.classList.remove('active');
    document.documentElement.style.overflow = '';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.querySelector('.lightbox-content').addEventListener('click', function(e) {
    e.stopPropagation();
  });
  document.addEventListener('click', function() {
    if (lightbox.classList.contains('active')) closeLightbox();
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && lightbox.classList.contains('active')) {
      closeLightbox();
    }
  });

  // Add anchor links to headings with IDs or first heading in sections with IDs
  document.querySelectorAll('main h1[id], main h2[id], main h3[id], main h4[id]').forEach(function(heading) {
    if (heading.querySelector('.heading-anchor')) return;
    addAnchor(heading, heading.id);
  });

  document.querySelectorAll('main section[id]').forEach(function(section) {
    const heading = section.querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > div > h1, :scope > div > h2');
    if (heading && !heading.querySelector('.heading-anchor')) {
      addAnchor(heading, section.id);
    }
  });

  // Page sidebar: on mobile it collapses into a toggleable bar under the header
  document.querySelectorAll('.page-sidebar').forEach(function(sidebar) {
    const toggle = sidebar.querySelector('.page-sidebar-toggle');
    if (!toggle) return;

    function setOpen(open) {
      sidebar.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    toggle.addEventListener('click', function(e) {
      e.stopPropagation();
      setOpen(!sidebar.classList.contains('open'));
    });
    sidebar.querySelectorAll('.page-sidebar-nav a').forEach(function(link) {
      link.addEventListener('click', function() { setOpen(false); });
    });
    document.addEventListener('click', function(e) {
      if (!sidebar.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && sidebar.classList.contains('open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Bar height feeds the CSS that keeps anchors and the open menu clear of it
    function measureBar() {
      if (toggle.offsetHeight) {
        document.documentElement.style.setProperty('--page-sidebar-bar', (toggle.offsetHeight + 1) + 'px');
      }
    }
    measureBar();
    window.addEventListener('resize', measureBar);

    // The bar names the section in view (in-page sidebars) or the current page (ApiDOM)
    const current = sidebar.querySelector('.page-sidebar-current');
    function showCurrent(link) {
      if (!current) return;
      current.textContent = link ? link.textContent.trim() : '';
      current.hidden = !link;
    }

    const sections = Array.prototype.slice.call(sidebar.querySelectorAll('.page-sidebar-nav a[href^="#"]'))
      .map(function(link) {
        return { link: link, target: document.getElementById(link.getAttribute('href').slice(1)) };
      })
      .filter(function(section) { return section.target; });

    if (!sections.length) {
      showCurrent(sidebar.querySelector('.page-sidebar-nav a[aria-current="page"]'));
      return;
    }

    let active = null;
    function updateActive() {
      const offset = 82 + (toggle.offsetHeight ? toggle.offsetHeight + 1 : 0) + 8;
      let next = null;
      sections.forEach(function(section) {
        if (section.target.getBoundingClientRect().top <= offset) next = section.link;
      });
      // Short last sections never reach the offset; at the page bottom, the last one is in view
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        next = sections[sections.length - 1].link;
      }
      if (next === active) return;
      if (active) active.removeAttribute('aria-current');
      if (next) next.setAttribute('aria-current', 'location');
      active = next;
      showCurrent(next);
    }

    let ticking = false;
    window.addEventListener('scroll', function() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function() { ticking = false; updateActive(); });
    }, { passive: true });
    window.addEventListener('resize', updateActive);
    updateActive();
  });

  // Click-to-play videos: a thumbnail link becomes the YouTube player on click.
  // Without JS the link opens the video on YouTube.
  document.querySelectorAll('a.ecosystem-video[data-video]').forEach(function(link) {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      const iframe = document.createElement('iframe');
      iframe.className = 'ecosystem-video';
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + link.dataset.video + '?autoplay=1';
      iframe.title = link.querySelector('img').alt;
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      link.replaceWith(iframe);
      iframe.focus();
    });
  });

  // Collapsible FAQ: <dt><button aria-controls> toggles the matching <dd>.
  // Without JS every answer stays visible.
  document.querySelectorAll('.faq-toggle[aria-controls]').forEach(function(button) {
    const answer = document.getElementById(button.getAttribute('aria-controls'));
    if (!answer) return;
    answer.hidden = true;
    button.addEventListener('click', function() {
      const open = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!open));
      answer.hidden = open;
    });
  });

  // Line numbers for code blocks marked {: .numbered} in Markdown (an excerpt adds
  // data-start="27" to begin at its real line): a gutter element beside
  // the <code>, so Prism (which only rewrites the <code>) leaves it alone and a copy of the
  // code does not pick the numbers up. Without JS the block just has no numbers.
  document.querySelectorAll('pre.numbered').forEach(function(pre) {
    const code = pre.querySelector('code');
    if (!code) return;
    const count = code.textContent.replace(/\n$/, '').split('\n').length;
    const gutter = document.createElement('span');
    gutter.className = 'line-gutter';
    gutter.setAttribute('aria-hidden', 'true');
    const start = parseInt(pre.getAttribute('data-start'), 10) || 1;
    gutter.textContent = Array.from({ length: count }, function(_, i) { return i + start; }).join('\n');
    pre.insertBefore(gutter, code);
  });

  function addAnchor(heading, id) {
    const anchor = document.createElement('a');
    anchor.href = '#' + id;
    anchor.className = 'heading-anchor';
    anchor.setAttribute('aria-label', 'Link to this section');
    anchor.textContent = '#';
    heading.appendChild(anchor);
  }

});

// Terminal tabs (the homepage hero's demo switcher). Selecting a tab restarts its typewriter.
document.querySelectorAll('[data-terminal-tabs]').forEach(function (root) {
  var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (tab) {
    return document.getElementById(tab.getAttribute('aria-controls'));
  });
  function select(index) {
    tabs.forEach(function (tab, i) {
      var active = i === index;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    if (panels[index]._typewriter) panels[index]._typewriter.restart();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { select(i); });
    tab.addEventListener('keydown', function (e) {
      var next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
      if (next === null) return;
      e.preventDefault();
      next = (next + tabs.length) % tabs.length;
      select(next);
      tabs[next].focus();
    });
  });
});

// Terminal demos (ported from speclynx.com's hero): type each command, reveal its output, hold,
// then move to the next run, looping when a panel has several. Falls back to the static markup
// under reduced motion or without JS.
document.querySelectorAll('[data-terminal-typewriter]').forEach(function (panel) {
  var runs = Array.prototype.slice.call(panel.querySelectorAll('.terminal-run'));
  if (!runs.length) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  panel.classList.add('is-animating');

  // Keep the real runs for assistive tech; animate a mirrored, aria-hidden copy.
  var source = document.createElement('span');
  source.className = 'sr-only';
  runs.forEach(function (run) { source.appendChild(run); });
  var live = document.createElement('span');
  live.setAttribute('aria-hidden', 'true');
  panel.appendChild(source);
  panel.appendChild(live);

  var TYPE_MS = 25, LINE_MS = 40, AFTER_TYPE_MS = 300, HOLD_MS = 4000, BETWEEN_MS = 600;
  var generation = 0; // bumped on restart so timers from the previous pass stop themselves

  // Pause while the browser tab is in the background, or the panel sits behind another terminal
  // tab, instead of racing through runs unseen.
  function wait(ms, cb) {
    var gen = generation;
    setTimeout(function () {
      if (gen !== generation) return;
      if (panel.hidden || document.hidden) { wait(400, cb); return; }
      cb();
    }, ms);
  }

  // Clone `el` keeping only its first `n` characters of text, so coloured tokens inside the
  // prompt survive the character-by-character reveal.
  function clipClone(el, n) {
    var clone = el.cloneNode(true);
    var walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
    var remaining = n, node, doomed = [];
    while ((node = walker.nextNode())) {
      if (remaining <= 0) { doomed.push(node); continue; }
      if (node.data.length > remaining) node.data = node.data.slice(0, remaining);
      remaining -= node.data.length;
    }
    doomed.forEach(function (d) { d.parentNode.removeChild(d); });
    return clone;
  }

  function showRun(index) {
    var run = runs[index];
    var promptEl = run.querySelector('.terminal-prompt');
    var command = promptEl.textContent;
    // Everything after the prompt, which may span several lines (a command continued with \)
    var html = run.innerHTML;
    var promptHTML = promptEl.outerHTML;
    var lines = html.slice(html.indexOf(promptHTML) + promptHTML.length).split('\n').slice(1);

    live.innerHTML = '';
    panel.scrollTop = 0;
    var typed = clipClone(promptEl, 0);
    var cursor = document.createElement('span');
    cursor.className = 'terminal-cursor';
    live.appendChild(typed);
    live.appendChild(cursor);

    var pos = 0;
    function typeNext() {
      if (pos < command.length) {
        var next = clipClone(promptEl, ++pos);
        live.replaceChild(next, typed);
        typed = next;
        wait(TYPE_MS, typeNext);
        return;
      }
      wait(AFTER_TYPE_MS, function () {
        cursor.remove();
        var i = 0;
        function revealNext() {
          if (i < lines.length) {
            live.insertAdjacentHTML('beforeend', '\n' + lines[i++]);
            panel.scrollTop = panel.scrollHeight; // keep the newest line in view on narrow screens
            wait(LINE_MS, revealNext);
            return;
          }
          // Idle at a fresh prompt, like a real shell.
          var idle = document.createElement('span');
          idle.className = 'terminal-prompt';
          // A REPL panel idles at its own prompt (data-terminal-idle=">"), a shell at "$".
          var idleDollar = document.createElement('span');
          idleDollar.className = 't-dollar';
          idleDollar.textContent = panel.getAttribute('data-terminal-idle') || '$';
          idle.appendChild(idleDollar);
          idle.appendChild(document.createTextNode(' '));
          live.appendChild(document.createTextNode('\n'));
          live.appendChild(idle);
          live.appendChild(cursor);
          panel.scrollTop = panel.scrollHeight;
          if (runs.length < 2) return; // single run: stay at the prompt
          wait(HOLD_MS, function () {
            wait(BETWEEN_MS, function () { showRun((index + 1) % runs.length); });
          });
        }
        revealNext();
      });
    }
    typeNext();
  }

  panel._typewriter = {
    restart: function () { generation += 1; showRun(0); }
  };
  panel._typewriter.restart();
});
