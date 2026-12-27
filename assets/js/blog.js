const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

setUpTheme();
setUpSidebar();
setUpFilters();
setUpSearch();
if ($('.post-body')) setUpPost($('.post-body'));

function setUpTheme() {
  const root = document.documentElement;
  $('#theme-toggle').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', root.dataset.theme);
  });
}

function setUpSidebar() {
  const root = document.documentElement;
  const narrow = matchMedia('(max-width: 860px)');
  const toggle = $('#sidebar-toggle');
  const isOpen = () => narrow.matches
    ? document.body.classList.contains('drawer-open')
    : root.dataset.sidebar !== 'closed';
  const sync = () => toggle.setAttribute('aria-expanded', isOpen());
  const closeDrawer = () => { document.body.classList.remove('drawer-open'); sync(); };

  toggle.addEventListener('click', () => {
    if (narrow.matches) {
      document.body.classList.toggle('drawer-open');
    } else {
      root.dataset.sidebar = isOpen() ? 'closed' : 'open';
      localStorage.setItem('sidebar', root.dataset.sidebar);
    }
    sync();
  });
  $('.backdrop').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeDrawer(); });
  narrow.addEventListener('change', closeDrawer);
  sync();
}

// 홈의 카테고리·태그 필터. 선택한 값은 ?category= 또는 ?tag=로 주소에 남는다.
function setUpFilters() {
  if (!$('.filters')) return;

  const show = (mode, value) => {
    $$('[data-mode]').forEach((button) => button.setAttribute('aria-pressed', button.dataset.mode === mode));
    $$('[data-chips]').forEach((group) => {
      group.hidden = group.dataset.chips !== mode;
      $$('.chip', group).forEach((chip) => chip.setAttribute('aria-pressed', chip.dataset.value === value));
    });
    $$('.year').forEach((year) => {
      const rows = $$('li', year);
      rows.forEach((row) => { row.hidden = value !== '' && !row.dataset[mode].split('|').includes(value); });
      year.hidden = rows.every((row) => row.hidden);
    });
  };
  const showFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const mode = params.has('tag') ? 'tag' : 'category';
    const value = params.get(mode) || '';
    const known = $$(`[data-chips="${mode}"] .chip`).some((chip) => chip.dataset.value === value);
    show(mode, known ? value : '');
  };
  const select = (mode, value) => {
    history.pushState(null, '', value ? `?${new URLSearchParams({ [mode]: value })}` : location.pathname);
    show(mode, value);
  };

  $$('[data-mode]').forEach((button) => button.addEventListener('click', () => select(button.dataset.mode, '')));
  $$('[data-chips]').forEach((group) => group.addEventListener('click', (event) => {
    const chip = event.target.closest('.chip');
    if (chip) select(group.dataset.chips, chip.dataset.value);
  }));
  addEventListener('popstate', showFromUrl);
  showFromUrl();
}

function setUpSearch() {
  const input = $('#search');
  const results = $('#search-results');
  const main = $('#main');
  let index;

  // 색인은 검색창을 처음 쓸 때 한 번만 받는다. 실패하면 다음 입력 때 다시 시도한다.
  const loadIndex = () => {
    index ??= fetch(input.dataset.index)
      .then((response) => {
        if (!response.ok) throw new Error(`search index: ${response.status}`);
        return response.json();
      })
      .then((posts) => posts.map((post) => ({ ...post, text: decode(post.text) })))
      .catch((error) => { index = undefined; throw error; });
    return index;
  };

  const search = async () => {
    const query = input.value.trim();
    main.hidden = query !== '';
    results.hidden = query === '';
    if (!query) return;

    let posts;
    try {
      posts = await loadIndex();
    } catch {
      results.replaceChildren(element('p', 'search-count', '검색 목록을 불러오지 못했어요. 잠시 뒤 다시 입력해 주세요.'));
      return;
    }
    if (query !== input.value.trim()) return;

    const words = query.toLowerCase().split(/\s+/);
    const score = (post) => words.filter((word) => post.title.toLowerCase().includes(word)).length;
    const found = posts
      .filter((post) => {
        const haystack = [post.title, post.category, post.tags, post.text].join(' ').toLowerCase();
        return words.every((word) => haystack.includes(word));
      })
      .sort((a, b) => score(b) - score(a));

    results.replaceChildren(
      element('p', 'search-count', found.length ? `검색 결과 ${found.length}개` : `‘${query}’에 맞는 글이 없어요.`),
      ...found.map((post) => resultItem(post, words)),
    );
  };

  input.addEventListener('focus', () => loadIndex().catch(() => {}));
  input.addEventListener('input', search);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { input.value = ''; search(); }
  });
}

function resultItem(post, words) {
  const item = element('article', 'search-item');
  const heading = element('h2');
  const link = element('a');
  link.href = post.url;
  link.append(...highlight(post.title, words));
  heading.append(link);

  const lower = post.text.toLowerCase();
  const hits = words.map((word) => lower.indexOf(word)).filter((at) => at >= 0);
  const start = Math.max(0, (hits.length ? Math.min(...hits) : 0) - 40);
  const snippet = element('p');
  snippet.append(...highlight(`${start ? '…' : ''}${post.text.slice(start, start + 160)}…`, words));

  item.append(heading, element('small', '', `${post.date} · ${post.category}`), snippet);
  return item;
}

function highlight(text, words) {
  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text.split(new RegExp(`(${escaped.join('|')})`, 'gi'))
    .map((part, i) => (i % 2 ? element('mark', '', part) : part));
}

function setUpPost(body) {
  $$('table', body).forEach((table) => {
    const wrapper = element('div', 'table');
    table.replaceWith(wrapper);
    wrapper.append(table);
  });

  $$('pre.highlight', body).forEach((pre) => {
    const wrapper = element('div', 'code');
    const button = element('button', 'copy', '복사');
    button.type = 'button';
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent.trimEnd());
        button.textContent = '복사됨';
      } catch {
        button.textContent = '복사 실패';
      }
      setTimeout(() => { button.textContent = '복사'; }, 1500);
    });
    pre.replaceWith(wrapper);
    wrapper.append(pre, button);
  });

  const headings = $$('h2[id], h3[id]', body);
  if (!headings.length) return;

  const links = headings.map((heading) => {
    const link = element('a', '', heading.textContent);
    link.href = `#${encodeURIComponent(heading.id)}`;
    const item = element('li', `depth-${heading.tagName[1]}`);
    item.append(link);
    $('.toc ul').append(item);

    const anchor = element('a', 'anchor', '#');
    anchor.href = link.href;
    anchor.setAttribute('aria-label', '이 제목으로 가는 링크');
    heading.append(anchor);
    return link;
  });
  $('.toc').hidden = false;

  // 화면 위쪽을 지나간 마지막 제목을 목차에 표시한다. 글 끝에 닿으면 마지막 제목을 표시한다.
  const markCurrent = () => {
    const atEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const passed = atEnd ? headings.length : headings.filter((heading) => heading.getBoundingClientRect().top < 120).length;
    links.forEach((link, i) => link.setAttribute('aria-current', i === Math.max(0, passed - 1)));
  };
  addEventListener('scroll', markCurrent, { passive: true });
  markCurrent();
}

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function decode(html) {
  return new DOMParser().parseFromString(html, 'text/html').body.textContent;
}
