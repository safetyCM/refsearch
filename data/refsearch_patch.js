/* ==========================================================================
   refsearch_patch.js  -  근거자료 검색 탭 (v3.3)
   - 데이터: window.REFSEARCH_REGISTRY (각 refsearch_*.js가 자기 자신을 등록)
   - 진입:   window.initRefSearchTab()
   - 마크업/CSS는 모두 #panelRefSearch 스코프
   ========================================================================== */
(function () {
  'use strict';

  // ---- 출처 메타 (라벨/색/우선순위) -------------------------------------
  // 위험성평가/감소대책은 사용자 요청으로 제외됨 (2026-04-28)
  const SOURCE_META = {
    law:   { label: '관계법령',         color: '#dc2626', prio: 1 },
    kosha: { label: 'KOSHA Guide',     color: '#059669', prio: 2 },
    kcs:   { label: '표준시방서 KCS',  color: '#1d4ed8', prio: 3 },
    kds:   { label: '설계기준 KDS',    color: '#0e7490', prio: 4 },
    nhcs:  { label: '전문시방서 NHCS', color: '#0891b2', prio: 5 },
  };

  function srcMeta(id) {
    return SOURCE_META[id] || { label: id, color: '#475569', prio: 99 };
  }

  // ---- CSS ---------------------------------------------------------------
  function injectCss() {
    if (document.getElementById('refsearch-css')) return;
    const css = `
      #panelRefSearch { padding: 16px 20px 28px; }
      #panelRefSearch .rs-head { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:12px; }
      #panelRefSearch .rs-search { flex:1 1 320px; min-width:280px; display:flex; gap:6px; }
      #panelRefSearch .rs-search input { flex:1; padding:9px 12px; font-size:14px; border:1px solid #cbd5e1; border-radius:6px; }
      #panelRefSearch .rs-search button { padding:9px 16px; background:#0f172a; color:#fff; border:0; border-radius:6px; cursor:pointer; font-weight:600; }
      #panelRefSearch .rs-search button:hover { background:#334155; }
      #panelRefSearch .rs-chips { display:flex; gap:6px; flex-wrap:wrap; }
      #panelRefSearch .rs-chip { padding:5px 10px; border-radius:999px; border:1px solid #cbd5e1; background:#fff; font-size:12px; cursor:pointer; user-select:none; transition:all .12s; }
      #panelRefSearch .rs-chip .rs-chip-cnt { font-weight:700; margin-left:4px; opacity:.85; }
      #panelRefSearch .rs-chip.active { background:#0f172a; color:#fff; border-color:#0f172a; }
      #panelRefSearch .rs-chip.dim { opacity:.4; }
      #panelRefSearch .rs-stat { font-size:12px; color:#64748b; margin:8px 2px 8px; display:flex; gap:14px; flex-wrap:wrap; align-items:center; }
      #panelRefSearch .rs-stat .rs-tip { color:#94a3b8; }
      #panelRefSearch .rs-stat .rs-tip kbd { background:#e2e8f0; border:1px solid #cbd5e1; padding:1px 5px; border-radius:3px; font-family:monospace; font-size:11px; color:#334155; }

      #panelRefSearch .rs-body { display:grid; grid-template-columns: minmax(340px, 1fr) minmax(420px, 1.5fr); gap:14px; min-height: 60vh; }
      #panelRefSearch .rs-list { border:1px solid #e2e8f0; border-radius:8px; overflow:auto; max-height: 72vh; background:#f8fafc; outline:none; }
      #panelRefSearch .rs-list:focus-within { border-color:#94a3b8; }
      #panelRefSearch .rs-detail { border:1px solid #e2e8f0; border-radius:8px; padding:14px 18px; overflow:auto; max-height: 72vh; background:#fff; }

      #panelRefSearch .rs-grouphdr {
        position: sticky; top: 0; z-index: 1;
        padding: 6px 12px; background: #f1f5f9;
        border-bottom: 1px solid #e2e8f0; border-top: 1px solid #e2e8f0;
        font-size: 11.5px; font-weight: 700; color: #334155;
        display:flex; gap:8px; align-items:center;
      }
      #panelRefSearch .rs-grouphdr:first-child { border-top: 0; }
      #panelRefSearch .rs-grouphdr .rs-grouphdr-cnt { font-weight:600; color:#64748b; }

      #panelRefSearch .rs-item { padding:9px 12px; border-bottom:1px solid #e2e8f0; cursor:pointer; }
      #panelRefSearch .rs-item:hover { background:#eef2ff; }
      #panelRefSearch .rs-item.active { background:#dbeafe; box-shadow: inset 3px 0 0 #1d4ed8; }
      #panelRefSearch .rs-badge { display:inline-block; padding:2px 7px; border-radius:4px; color:#fff; font-size:10.5px; font-weight:700; margin-right:6px; vertical-align:middle; letter-spacing:.2px; }
      #panelRefSearch .rs-code { color:#334155; font-weight:600; font-size:12px; margin-right:6px; }
      #panelRefSearch .rs-title { color:#0f172a; font-weight:600; font-size:13.5px; }
      #panelRefSearch .rs-snip { color:#475569; font-size:12.5px; line-height:1.55; margin-top:5px; }
      #panelRefSearch .rs-snip mark, #panelRefSearch .rs-detail mark { background:#fef08a; color:#7c2d12; padding:0 2px; border-radius:2px; font-weight:600; }

      #panelRefSearch .rs-detail h3 { margin:0 0 4px; font-size:15.5px; color:#0f172a; line-height:1.4; }
      #panelRefSearch .rs-detail .rs-meta { font-size:12px; color:#64748b; margin:6px 0 14px; padding-bottom:10px; border-bottom:1px dashed #e2e8f0; }
      #panelRefSearch .rs-detail .rs-segment {
        padding: 12px 14px; margin-bottom: 12px;
        border-left: 3px solid #fde047; background: #fffdf2;
        border-radius: 0 6px 6px 0;
        white-space: pre-wrap; word-break: break-word;
        font-family: -apple-system, BlinkMacSystemFont, "Malgun Gothic", "맑은 고딕", sans-serif;
        font-size: 13.5px; line-height: 1.75; color: #1f2937;
      }
      #panelRefSearch .rs-detail .rs-segment .rs-segidx {
        display:inline-block; font-size:10.5px; font-weight:700; color:#a16207;
        background:#fef9c3; padding:1px 6px; border-radius:3px; margin-right:6px; margin-bottom: 6px;
      }
      /* KCS/KDS/KOSHA 본문 들여쓰기 (hanging indent) */
      #panelRefSearch .rs-detail .rs-segment .rs-line { display:block; margin:0; padding:0; }
      #panelRefSearch .rs-detail .rs-segment .rs-h1 { font-weight:700; font-size:14.5px; color:#0f172a; margin-top:14px; margin-bottom:4px; }
      #panelRefSearch .rs-detail .rs-segment .rs-h2 { font-weight:600; font-size:13.8px; color:#1e293b; margin-top:10px; margin-bottom:3px; }
      #panelRefSearch .rs-detail .rs-segment .rs-h3 { font-weight:500; color:#1e293b; margin-top:6px; margin-bottom:2px; }
      #panelRefSearch .rs-detail .rs-segment .rs-l1 { padding-left:1.6em; text-indent:-1.4em; margin-top:4px; }
      #panelRefSearch .rs-detail .rs-segment .rs-l2 { padding-left:3.0em; text-indent:-1.4em; }
      #panelRefSearch .rs-detail .rs-segment .rs-l3 { padding-left:4.4em; text-indent:-1.4em; }
      #panelRefSearch .rs-detail .rs-segment .rs-spacer { height:6px; }

      /* 페이지 이미지 갤러리 (KOSHA 등) */
      #panelRefSearch .rs-images {
        margin: 8px 0 14px; padding: 10px 12px; background:#f8fafc;
        border:1px solid #e2e8f0; border-radius:6px;
      }
      #panelRefSearch .rs-images-title {
        font-size: 12px; font-weight: 700; color: #334155; margin-bottom: 8px;
      }
      #panelRefSearch .rs-images-grid {
        display: flex; gap: 8px; flex-wrap: wrap;
      }
      #panelRefSearch .rs-image-thumb {
        position: relative; cursor: pointer; border:1px solid #cbd5e1;
        border-radius: 4px; overflow: hidden; background:#fff; transition: transform .12s;
        flex: 0 0 auto;
      }
      #panelRefSearch .rs-image-thumb:hover { transform: scale(1.04); border-color:#1d4ed8; }
      #panelRefSearch .rs-image-thumb img {
        display: block; width: 140px; height: 200px; object-fit: cover;
      }
      #panelRefSearch .rs-image-thumb .rs-image-page {
        position: absolute; bottom: 0; left: 0; right: 0;
        background: rgba(15,23,42,0.78); color:#fff; font-size: 10.5px;
        text-align:center; padding: 2px 0; font-weight: 600;
      }

      /* 이미지 모달 (확대보기) */
      #rsImageModal {
        position: fixed; inset: 0; z-index: 9999; display: none;
        align-items: center; justify-content: center;
      }
      #rsImageModal.show { display: flex; }
      #rsImageModal .rs-modal-backdrop {
        position: absolute; inset: 0; background: rgba(15,23,42,0.85);
      }
      #rsImageModal .rs-modal-content {
        position: relative; max-width: 95vw; max-height: 95vh;
        display: flex; flex-direction: column; align-items: center;
      }
      #rsImageModal img {
        max-width: 95vw; max-height: 88vh; box-shadow: 0 8px 40px rgba(0,0,0,0.6);
        border-radius: 4px; background:#fff;
      }
      #rsImageModal .rs-modal-caption {
        margin-top: 8px; color: #fff; font-size: 13px; background: rgba(0,0,0,0.5);
        padding: 4px 12px; border-radius: 4px;
      }
      #rsImageModal .rs-modal-close {
        position: absolute; top: -36px; right: 0; background:#fff; border:0;
        width: 32px; height: 32px; border-radius: 16px; cursor:pointer;
        font-size: 18px; font-weight: 700; color: #0f172a;
      }
      #rsImageModal .rs-modal-nav {
        position: absolute; top: 50%; transform: translateY(-50%);
        background: rgba(255,255,255,0.85); border: 0; width: 44px; height: 64px;
        cursor: pointer; font-size: 24px; font-weight: 700; color: #0f172a;
        border-radius: 4px;
      }
      #rsImageModal .rs-modal-prev { left: -56px; }
      #rsImageModal .rs-modal-next { right: -56px; }
      @media (max-width: 900px) {
        #rsImageModal .rs-modal-prev { left: 4px; }
        #rsImageModal .rs-modal-next { right: 4px; }
      }

      #panelRefSearch .rs-empty { padding:32px 20px; text-align:center; color:#94a3b8; font-size:13px; }
      #panelRefSearch .rs-nav { display:flex; gap:6px; align-items:center; margin: 6px 0 12px; font-size:12px; color:#475569; }
      #panelRefSearch .rs-nav button { padding:3px 9px; border:1px solid #cbd5e1; background:#fff; border-radius:4px; cursor:pointer; }
      #panelRefSearch .rs-nav button:disabled { opacity:.4; cursor:default; }
      #panelRefSearch .rs-loading { padding:30px; text-align:center; color:#64748b; }
    `;
    const s = document.createElement('style');
    s.id = 'refsearch-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  // ---- 본문 정리 (가독성 개선용) ----------------------------------------
  // 페이지 헤더/푸터, 반복 마커, URL, 빈 페이지 마커 등 노이즈 제거
  function cleanForDisplay(s) {
    if (!s) return '';
    return s
      .replace(/\r/g, '')                                   // CR 제거 (\r\n → \n)
      // HTML 숫자 entity 디코드 (한컴 OLE GetTextFile이 ∙ 등 일부 문자를 entity로 추출)
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/https?:\/\/\S+/g, '')                       // URL 제거
      .replace(/[··]{4,}/g, '·· ')                     // 가운뎃점 반복
      .replace(/[\-─━—–]{5,}/g, '──────')                   // 대시류 반복
      .replace(/[=]{5,}/g, '======')                        // 등호 반복
      .replace(/[★☆◇◆◯●○]{2,}/g, m => m[0])
      .replace(/^[ \t]*\[p\.\d+\][ \t]*$/gm, '')            // 빈 페이지 마커 라인
      .replace(/^\s*Korean\s+Construction\s+Specification\s*$/gm, '')
      // KOSHA / KCS / KDS / NHCS 페이지 헤더·푸터 제거 (단독 라인일 때만)
      .replace(/^\s*KOSHA\s*GUIDE\s*$/gm, '')
      .replace(/^\s*[A-Z]\s*-\s*\d+\s*-\s*\d{4}\s*$/gm, '')
      .replace(/^\s*(KCS|KDS|NHCS)\s+\d+\s+\d+\s+\d+\s*(:\s*\d{4})?\s*$/gm, '')
      .replace(/^\s*-\s*\d+\s*-\s*$/gm, '')                 // - 1 - 페이지 번호
      .replace(/^[ \t]+/gm, '')                             // 줄 앞 공백 제거
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // 한 단락 안의 줄바꿈을 합쳐 문장이 자연스럽게 이어지게 만듦 (PDF 추출 reflow)
  // - 새 항목 마커((1)/①/(가)/N./N.N 등)로 시작하는 줄은 줄바꿈 유지
  // - 직전 줄이 종결부호(.!?:;)로 끝났으면 줄바꿈 유지
  // - 그 외에는 합쳐서 한 줄
  function isItemStart(t) {
    return /^\(\s*\d+\s*\)/.test(t) ||
           /^\(\s*[가-힣]\s*\)/.test(t) ||
           /^[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚]/.test(t) ||
           /^[가나다라마바사아자차카타파하]\.\s/.test(t) ||
           /^\d+\.\s+\D/.test(t) ||
           /^\d+(\.\d+){1,2}\s+\S/.test(t) ||
           /^[A-Z]\s*-\s*\d+\s*-\s*\d{4}/.test(t) ||
           /^[-—–]\s/.test(t) ||                              // dash bullet
           /^[•·∙⋅]\s/.test(t) ||                             // bullet (∙=U+2219, ⋅=U+22C5 포함)
           /^◦\s/.test(t) || /^▢/.test(t) || /^■/.test(t) || /^□/.test(t);
  }

  function reflowParagraphs(text) {
    if (!text) return '';
    const lines = text.split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const cur = lines[i];
      const t = cur.trim();
      if (out.length === 0) { out.push(cur); continue; }
      if (!t) { out.push(''); continue; }              // 빈 줄 = 단락 경계 유지
      const prevTrim = out[out.length - 1].trim();
      if (!prevTrim) { out.push(cur); continue; }     // 직전이 빈 줄이면 새 단락
      if (isItemStart(t)) { out.push(cur); continue; } // 새 항목 시작이면 줄바꿈 유지
      const last = prevTrim[prevTrim.length - 1];
      if (/[.。!?！？:;]/.test(last)) { out.push(cur); continue; }
      // 그 외 → 같은 문장의 연속이라 보고 합치기
      out[out.length - 1] = prevTrim + ' ' + t;
    }
    return out.join('\n');
  }

  // KCS/KDS/KOSHA 본문 들여쓰기 + 하이라이트 → HTML 직접 생성
  function formatStandardBody(text, tokens) {
    const reflowed = reflowParagraphs(text);
    const lines = reflowed.split('\n');
    const html = [];
    for (const raw of lines) {
      const t = raw.trim();
      if (!t) {
        if (html.length && !html[html.length - 1].includes('rs-spacer')) {
          html.push('<div class="rs-spacer"></div>');
        }
        continue;
      }
      let cls = 'rs-line';
      if (/^\d+\.\d+\.\d+\s/.test(t)) cls += ' rs-h3';
      else if (/^\d+\.\d+\s/.test(t)) cls += ' rs-h2';
      else if (/^\d+\.\s+\D/.test(t)) cls += ' rs-h1';
      else if (/^\(\s*\d+\s*\)/.test(t)) cls += ' rs-l1';
      else if (/^[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚]/.test(t)) cls += ' rs-l2';
      else if (/^\(\s*[가-힣]\s*\)/.test(t) || /^[가나다라마바사아자차카타파하]\.\s/.test(t)) cls += ' rs-l3';
      else if (/^[•·∙⋅◦]\s/.test(t)) cls += ' rs-l1';                     // 가운뎃점 / 불릿 → 1단 들여쓰기
      else if (/^[-—–]\s/.test(t)) cls += ' rs-l2';                        // dash → 2단
      html.push(`<div class="${cls}">${highlight(t, tokens)}</div>`);
    }
    return html.join('');
  }

  // 법령 항/목 번호 앞에 줄바꿈 추가 (가독성)
  function formatLawArticle(text) {
    let t = text;
    // 1) XML 추출 부산물 정리 — 호번호/항번호가 두 번 나오는 패턴
    t = t.replace(/([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚㉛㉜㉝㉞㉟㊱㊲㊳㊴㊵㊶㊷㊸㊹㊺㊻㊼㊽㊾㊿])\s+\1(?=\s)/g, '$1');
    t = t.replace(/(\d{1,2})\.\s+\1\.\s+/g, '$1. ');
    t = t.replace(/(?<![가-힣])([가-힣])\.\s+\1\.\s+/g, '$1. ');
    // 2) 항(원문자)은 새 단락
    t = t.replace(/\s*([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚㉛㉜㉝㉞㉟㊱㊲㊳㊴㊵㊶㊷㊸㊹㊺㊻㊼㊽㊾㊿])\s*/g, '\n\n$1 ');
    // 3) 호 "N." 새 줄
    t = t.replace(/(?:^|\s)(\d{1,2})\.\s+(?=[가-힣\(\"])/g, (m, n) => '\n  ' + n + '. ');
    // 4) 목 "가." 새 줄
    t = t.replace(/(?:^|\s)([가나다라마바사아자차카타파하])\.\s+(?=[가-힣\(\"])/g, (m, c) => '\n    ' + c + '. ');
    // 5) "다만," 새 줄
    t = t.replace(/\.\s*(다만,|단,)/g, '.\n  $1');
    return t.replace(/\n{3,}/g, '\n\n').trim();
  }

  // KCS/KDS/NHCS/KOSHA 챕터 구조 검출
  // 줄 시작에 "N." / "N.N" / "N.N.N" 패턴 검출, TOC 라인(끝에 페이지번호 있음)은 제외
  function findStandardSections(text) {
    const sections = [];
    const re = /^(\d+(?:\.\d+){0,2})\.?\s+(.+)$/gm;
    let m;
    while ((m = re.exec(text)) !== null) {
      let title = m[2].trim();
      // TOC 라인: 끝에 페이지 숫자 있음
      if (/\s+\d{1,3}$/.test(title)) continue;
      if (title.length < 2 || title.length > 80) continue;
      // 한글 글자 적어도 하나는 있어야 함 (날짜, 표 셀 오인 방지)
      if (!/[가-힣]/.test(title)) continue;
      sections.push({
        label: m[1] + ' ' + title,
        number: m[1],
        depth: m[1].split('.').length,
        start: m.index,
      });
    }
    for (let i = 0; i < sections.length; i++) {
      sections[i].end = (i + 1 < sections.length) ? sections[i + 1].start : text.length;
    }
    return sections;
  }

  function findContainingSection(sections, pos) {
    let cand = null;
    for (const s of sections) {
      if (s.start <= pos) cand = s;
      else break;
    }
    return cand;
  }

  // KOSHA 개요(p.2)에서 ◦ 제․개정경과 블록만 추출
  function findKoshaRevisionHistory(text) {
    const m = text.match(/◦\s*제[․⋅·]?\s*개정\s*[경과|이력|연혁|내역][^\n]*\n([\s\S]*?)(?=\n\s*◦|\n\s*\[p\.|\n{2,}공표|\n{2,}제\s*정\s*자|$)/);
    if (!m) return null;
    return ('◦ 제·개정경과\n' + m[1].trim()).slice(0, 1200);
  }

  // KOSHA 발행연월 찾기 (첫 페이지에 "YYYY. MM." 형식)
  function findKoshaPubDate(text) {
    const firstPageEnd = text.indexOf('[p.2]');
    const head = firstPageEnd > 0 ? text.slice(0, firstPageEnd) : text.slice(0, 800);
    const m = head.match(/(20\d{2})\.\s*(\d{1,2})\./);
    return m ? `${m[1]}. ${m[2].padStart(2, '0')}.` : '';
  }

  // ---- 페이지 이미지 매핑 -----------------------------------------------
  // 텍스트 범위(start..end) 안의 [p.N] 마커를 모두 찾아 페이지 번호 배열 반환
  function findPagesInRange(text, start, end) {
    const re = /\[p\.(\d+)\]/g;
    re.lastIndex = 0;
    const set = new Set();
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index < start) continue;
      if (m.index >= end) break;
      set.add(parseInt(m[1], 10));
    }
    return [...set].sort((a, b) => a - b);
  }

  // 출처 + 파일명에 매핑된 이미지 폴더 정보를 가져옴
  function getImageFolder(sourceId, filename) {
    const reg = window.REFSEARCH_PDF_IMAGES;
    if (!reg || !reg.sources || !reg.sources[sourceId]) return null;
    const entry = reg.sources[sourceId][filename];
    return entry || null;
  }

  function buildPagesGalleryHTML(sourceId, filename, pages, title) {
    const info = getImageFolder(sourceId, filename);
    if (!info || !pages || !pages.length) return '';
    const thumbs = pages.map(p => {
      const padded = String(p).padStart(3, '0');
      const path = `data/${info.folder}/p${padded}.webp`;
      return `<div class="rs-image-thumb" data-img="${escapeHtml(path)}" data-page="${p}" data-cap="${escapeHtml(filename)} · p.${p}">` +
             `<img src="${escapeHtml(path)}" loading="lazy" alt="p.${p}" />` +
             `<span class="rs-image-page">p.${p}</span></div>`;
    });
    return `<div class="rs-images">` +
           `<div class="rs-images-title">${escapeHtml(title)}</div>` +
           `<div class="rs-images-grid">${thumbs.join('')}</div></div>`;
  }

  // KOSHA: 매칭된 [p.N] 페이지만
  function buildImageGalleryHTML(sourceId, filename, pages) {
    return buildPagesGalleryHTML(sourceId, filename, pages, `📷 관련 페이지 (${pages.length})`);
  }

  // KCS/KDS/NHCS: 페이지 매칭 정보가 없으니 문서 전체 페이지
  function buildAllPagesGalleryHTML(sourceId, filename) {
    const info = getImageFolder(sourceId, filename);
    if (!info || !info.pages) return '';
    const pages = Array.from({length: info.pages}, (_, i) => i + 1);
    return buildPagesGalleryHTML(sourceId, filename, pages, `📷 이 문서의 페이지 (전체 ${info.pages}장)`);
  }

  // HWP에서 추출한 임베디드 그림 (페이지 정보 없음 → 파일 전체)
  function buildHwpImageGalleryHTML(sourceId, filename) {
    const reg = window.REFSEARCH_HWP_IMAGES;
    if (!reg || !reg.sources || !reg.sources[sourceId]) return '';
    const entry = reg.sources[sourceId][filename];
    if (!entry || !entry.count) return '';
    const thumbs = (entry.names || []).map((name, i) => {
      const path = `data/${entry.folder}/${encodeURIComponent(name)}`;
      return `<div class="rs-image-thumb" data-img="${escapeHtml(path)}" data-cap="${escapeHtml(filename)} · ${escapeHtml(name)}">` +
             `<img src="${escapeHtml(path)}" loading="lazy" alt="${escapeHtml(name)}" />` +
             `<span class="rs-image-page">${i + 1}</span>` +
             `</div>`;
    });
    return `<div class="rs-images">` +
           `<div class="rs-images-title">📷 이 문서의 그림 (${entry.count}장)</div>` +
           `<div class="rs-images-grid">${thumbs.join('')}</div>` +
           `</div>`;
  }

  // ---- 검색 엔진 ---------------------------------------------------------
  function tokenize(q) {
    return (q || '')
      .toLowerCase()
      .split(/\s+/)
      .map(s => s.trim())
      .filter(Boolean);
  }

  function searchItem(item, tokens) {
    const title = (item.title || '').toLowerCase();
    const code  = (item.code  || '').toLowerCase();
    const text  = item.text || '';
    const lower = text.toLowerCase();

    const matchAll = tokens.every(t => title.includes(t) || code.includes(t) || lower.includes(t));
    if (!matchAll) return null;

    let positions = [];
    for (const t of tokens) {
      let p = lower.indexOf(t);
      while (p !== -1 && positions.length < 30) {
        positions.push({ pos: p, len: t.length });
        p = lower.indexOf(t, p + 1);
      }
    }
    positions.sort((a, b) => a.pos - b.pos);

    const titleMatches = tokens.filter(t => title.includes(t)).length;
    const codeMatches  = tokens.filter(t => code.includes(t)).length;
    const bodyHits     = positions.length;

    const score = titleMatches * 50 + codeMatches * 30 + Math.min(bodyHits, 10) * 3;

    return { item, positions, score, titleMatches, bodyHits };
  }

  function buildSnippet(text, positions, tokens, radius) {
    const r = radius || 110;
    if (!positions.length) return escapeHtml(cleanForDisplay(text.slice(0, 220)));
    const p0 = positions[0].pos;
    const start = Math.max(0, p0 - r);
    const end   = Math.min(text.length, p0 + r + 60);
    let snip = text.slice(start, end);
    snip = cleanForDisplay(snip);
    if (start > 0) snip = '… ' + snip;
    if (end < text.length) snip = snip + ' …';
    return highlight(snip, tokens);
  }

  function highlight(s, tokens) {
    if (!tokens || !tokens.length) return escapeHtml(s);
    let html = escapeHtml(s);
    const sorted = [...tokens].sort((a, b) => b.length - a.length);
    for (const t of sorted) {
      if (!t) continue;
      const re = new RegExp(escapeRe(t), 'gi');
      html = html.replace(re, m => `<mark>${m}</mark>`);
    }
    return html;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // ---- 데이터 수집 -------------------------------------------------------
  // SOURCE_META에 등록된 출처만 검색 대상에 포함 (위험성평가/감소대책 자동 제외)
  function collectAllItems() {
    const reg = window.REFSEARCH_REGISTRY || {};
    const items = [];
    for (const sid of Object.keys(reg)) {
      if (!SOURCE_META[sid]) continue;
      const src = reg[sid];
      if (!src || !Array.isArray(src.items)) continue;
      for (const it of src.items) {
        items.push(Object.assign({ _source: sid }, it));
      }
    }
    return items;
  }

  // ---- 상태 ---------------------------------------------------------------
  let _state = {
    query: '',
    activeSources: null,
    results: [],
    countsBySource: {},   // 검색 후 출처별 카운트
    selectedIdx: -1,
    page: 0,
    pageSize: 50,
  };

  let _keyBound = false;

  // ---- 렌더링 -------------------------------------------------------------
  function render() {
    const root = document.getElementById('panelRefSearch');
    if (!root) return;
    root.innerHTML = `
      <div class="rs-head">
        <div class="rs-search">
          <input id="rsQuery" type="text" lang="ko" inputmode="text" autocomplete="off" style="ime-mode:active" placeholder="공정 / 키워드 검색  (예: 거푸집, 굴착, 비계, 안전난간)" value="${escapeHtml(_state.query)}" />
          <button id="rsSearchBtn" type="button">검색</button>
        </div>
      </div>
      <div class="rs-chips" id="rsChips"></div>
      <div class="rs-stat" id="rsStat"></div>
      <div class="rs-nav" id="rsNav"></div>
      <div class="rs-body">
        <div class="rs-list" id="rsList" tabindex="0"><div class="rs-empty">키워드를 입력하고 검색을 눌러주세요.</div></div>
        <div class="rs-detail" id="rsDetail"><div class="rs-empty">결과를 선택하면 여기에 본문 발췌가 표시됩니다.</div></div>
      </div>
    `;
    renderChips();
    bindEvents();
    ensureKeyBindings();
    if (_state.results.length) renderResults();
  }

  function renderChips() {
    const chipsRoot = document.getElementById('rsChips');
    const reg = window.REFSEARCH_REGISTRY || {};
    const sources = Object.keys(SOURCE_META).filter(sid => sid === 'risk_data' || reg[sid]);
    if (!sources.length) {
      chipsRoot.innerHTML = '<span style="color:#94a3b8;font-size:12px">로드된 데이터가 없습니다.</span>';
      return;
    }
    const counts = _state.countsBySource;
    const hasResults = _state.results.length > 0;
    const chips = [
      `<span class="rs-chip ${_state.activeSources === null ? 'active' : ''}" data-src="__all">전체${hasResults ? `<span class="rs-chip-cnt">${_state.results.length}</span>` : ''}</span>`
    ];
    for (const sid of sources) {
      const m = srcMeta(sid);
      const isActiveFilter = _state.activeSources && _state.activeSources.has(sid);
      const cnt = counts[sid] || 0;
      const dim = hasResults && cnt === 0;
      const cls = ['rs-chip'];
      if (isActiveFilter) cls.push('active');
      if (dim) cls.push('dim');
      const style = isActiveFilter
        ? `background:${m.color};color:#fff;border-color:${m.color}`
        : `border-color:${m.color}; color:${m.color}`;
      chips.push(
        `<span class="${cls.join(' ')}" data-src="${sid}" style="${style}">` +
        `${m.label}${hasResults ? `<span class="rs-chip-cnt">${cnt}</span>` : ''}</span>`
      );
    }
    chipsRoot.innerHTML = chips.join('');
    chipsRoot.onclick = (e) => {
      const t = e.target.closest('.rs-chip'); if (!t) return;
      const sid = t.dataset.src;
      if (sid === '__all') {
        _state.activeSources = null;
      } else {
        if (!_state.activeSources) _state.activeSources = new Set();
        if (_state.activeSources.has(sid)) _state.activeSources.delete(sid);
        else _state.activeSources.add(sid);
        if (_state.activeSources.size === 0) _state.activeSources = null;
      }
      if (_state.query) doSearch();
      else renderChips();
    };
  }

  function bindEvents() {
    const input = document.getElementById('rsQuery');
    const btn   = document.getElementById('rsSearchBtn');
    if (btn) btn.onclick = () => { _state.query = input.value.trim(); doSearch(); };
    if (input) input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        _state.query = input.value.trim();
        doSearch();
        // 엔터 후 input blur → 방향키 입력이 결과 navigation 으로 이동
        setTimeout(() => { input.blur(); if (_state.results.length) setSelection(0); }, 50);
      } else if (e.key === 'ArrowDown' && _state.results.length) {
        e.preventDefault(); input.blur(); moveSelection(+1);
      } else if (e.key === 'ArrowUp' && _state.results.length) {
        e.preventDefault(); input.blur(); moveSelection(-1);
      }
    };
  }

  // 키보드 네비게이션 (탭이 활성일 때만)
  function ensureKeyBindings() {
    if (_keyBound) return;
    document.addEventListener('keydown', onKeyDown);
    _keyBound = true;
  }
  function isPanelActive() {
    const p = document.getElementById('panelRefSearch');
    return p && p.style.display !== 'none' && p.classList.contains('active');
  }
  function onKeyDown(e) {
    if (!isPanelActive()) return;
    if (!_state.results.length) return;
    const tgt = e.target;
    const inInput = tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA');
    // 입력창 안에서는 화살표를 텍스트 커서 이동에 양보
    if (inInput) return;
    let handled = true;
    switch (e.key) {
      case 'ArrowDown': moveSelection(+1); break;
      case 'ArrowUp':   moveSelection(-1); break;
      case 'PageDown':  moveSelection(+10); break;
      case 'PageUp':    moveSelection(-10); break;
      case 'Home':      setSelection(0); break;
      case 'End':       setSelection(_state.results.length - 1); break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  }
  function setSelection(idx) {
    idx = Math.max(0, Math.min(_state.results.length - 1, idx));
    if (idx === _state.selectedIdx) return;
    _state.selectedIdx = idx;
    const newPage = Math.floor(idx / _state.pageSize);
    if (newPage !== _state.page) { _state.page = newPage; renderResults(); }
    else updateActiveItemHighlight();
    renderDetail();
    scrollSelectionIntoView();
  }
  function moveSelection(delta) {
    setSelection((_state.selectedIdx < 0 ? 0 : _state.selectedIdx) + delta);
  }
  function updateActiveItemHighlight() {
    const list = document.getElementById('rsList');
    if (!list) return;
    list.querySelectorAll('.rs-item.active').forEach(el => el.classList.remove('active'));
    const el = list.querySelector(`.rs-item[data-idx="${_state.selectedIdx}"]`);
    if (el) el.classList.add('active');
  }
  function scrollSelectionIntoView() {
    const list = document.getElementById('rsList');
    if (!list) return;
    const el = list.querySelector(`.rs-item[data-idx="${_state.selectedIdx}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }

  // ---- 검색 실행 ---------------------------------------------------------
  function doSearch() {
    if (!_state.query) {
      _state.results = [];
      _state.countsBySource = {};
      _state.selectedIdx = -1;
      _state.page = 0;
      renderChips();
      renderResults();
      return;
    }
    const tokens = tokenize(_state.query);
    if (!tokens.length) return;

    document.getElementById('rsList').innerHTML = '<div class="rs-loading">검색 중…</div>';
    document.getElementById('rsDetail').innerHTML = '';
    document.getElementById('rsStat').textContent = '';

    setTimeout(() => {
      const items = collectAllItems();
      const filtered = _state.activeSources ? items.filter(it => _state.activeSources.has(it._source)) : items;

      // 모든 출처별 카운트는 (필터 여부와 무관하게) 칩에 표시하기 위해 전체 기준으로 계산
      const allMatched = [];
      for (const it of items) {
        const r = searchItem(it, tokens);
        if (r) allMatched.push(r);
      }
      const counts = {};
      for (const r of allMatched) {
        counts[r.item._source] = (counts[r.item._source] || 0) + 1;
      }
      _state.countsBySource = counts;

      // 실제 표시할 결과는 필터 적용 후
      const results = _state.activeSources
        ? allMatched.filter(r => _state.activeSources.has(r.item._source))
        : allMatched;

      // 출처 우선순위 → 같은 출처 내 점수 내림차순
      results.sort((a, b) => {
        const pa = srcMeta(a.item._source).prio;
        const pb = srcMeta(b.item._source).prio;
        if (pa !== pb) return pa - pb;
        return b.score - a.score;
      });

      _state.results = results;
      _state.selectedIdx = results.length ? 0 : -1;
      _state.page = 0;
      renderChips();
      renderResults();
    }, 10);
  }

  function renderResults() {
    const list   = document.getElementById('rsList');
    const detail = document.getElementById('rsDetail');
    const stat   = document.getElementById('rsStat');
    const nav    = document.getElementById('rsNav');

    const total = _state.results.length;
    if (!total) {
      list.innerHTML = '<div class="rs-empty">' + (_state.query ? '검색 결과가 없습니다.' : '키워드를 입력하고 검색을 눌러주세요.') + '</div>';
      detail.innerHTML = '<div class="rs-empty">결과를 선택하면 여기에 본문 발췌가 표시됩니다.</div>';
      stat.innerHTML = '';
      nav.innerHTML = '';
      return;
    }

    const pageSize = _state.pageSize;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    if (_state.page >= pages) _state.page = pages - 1;
    const start = _state.page * pageSize;
    const end   = Math.min(total, start + pageSize);
    const slice = _state.results.slice(start, end);

    stat.innerHTML = `
      <span><strong>${total.toLocaleString()}</strong>건 매칭 · 페이지 ${_state.page + 1}/${pages}</span>
      <span class="rs-tip">⌨ <kbd>↑</kbd>/<kbd>↓</kbd> 이동, <kbd>PgUp</kbd>/<kbd>PgDn</kbd> 빠른 이동, <kbd>Home</kbd>/<kbd>End</kbd> 처음/끝</span>
    `;

    nav.innerHTML = `
      <button id="rsPrev" ${_state.page===0?'disabled':''}>← 이전</button>
      <button id="rsNext" ${_state.page>=pages-1?'disabled':''}>다음 →</button>
      <span style="margin-left:8px">상위 ${pageSize}건씩 표시</span>
    `;
    document.getElementById('rsPrev').onclick = () => { if (_state.page>0) { _state.page--; renderResults(); } };
    document.getElementById('rsNext').onclick = () => { if (_state.page<pages-1) { _state.page++; renderResults(); } };

    const tokens = tokenize(_state.query);
    const html = [];
    let lastSource = null;
    let groupCount = 0;
    let groupStart = 0;

    // 그룹 헤더용: 페이지 내에서 같은 출처 묶음의 카운트
    function flushGroupHeader(srcId, count) {
      const m = srcMeta(srcId);
      html.push(
        `<div class="rs-grouphdr">` +
        `<span class="rs-badge" style="background:${m.color}">${m.label}</span>` +
        `<span class="rs-grouphdr-cnt">이 페이지 ${count}건 / 전체 ${(_state.countsBySource[srcId]||0).toLocaleString()}건</span>` +
        `</div>`
      );
    }

    // 한번 미리 슬라이스를 돌며 그룹 카운트 누적
    const groupCounts = {};
    for (const r of slice) groupCounts[r.item._source] = (groupCounts[r.item._source] || 0) + 1;

    for (let i = 0; i < slice.length; i++) {
      const r = slice[i];
      const it = r.item;
      const sid = it._source;
      if (sid !== lastSource) {
        flushGroupHeader(sid, groupCounts[sid]);
        lastSource = sid;
      }
      const m = srcMeta(sid);
      const snip = buildSnippet(it.text, r.positions, tokens, 110);
      const globalIdx = start + i;
      const active = (globalIdx === _state.selectedIdx) ? 'active' : '';
      html.push(
        `<div class="rs-item ${active}" data-idx="${globalIdx}">` +
        `<div>` +
          `<span class="rs-badge" style="background:${m.color}">${m.label}</span>` +
          (it.code ? `<span class="rs-code">${escapeHtml(it.code)}</span>` : '') +
          `<span class="rs-title">${escapeHtml(it.title || it.filename || '')}</span>` +
        `</div>` +
        `<div class="rs-snip">${snip}</div>` +
        `</div>`
      );
    }
    list.innerHTML = html.join('');

    list.onclick = (e) => {
      const t = e.target.closest('.rs-item'); if (!t) return;
      _state.selectedIdx = parseInt(t.dataset.idx, 10);
      updateActiveItemHighlight();
      renderDetail();
    };

    if (_state.selectedIdx >= 0) renderDetail();
  }

  function renderDetail() {
    const detail = document.getElementById('rsDetail');
    const r = _state.results[_state.selectedIdx];
    if (!r) { detail.innerHTML = '<div class="rs-empty">선택된 결과가 없습니다.</div>'; return; }
    const it = r.item;
    const m  = srcMeta(it._source);
    const tokens = tokenize(_state.query);

    let body;
    if (it._source === 'law') {
      body = renderDetailLaw(it, tokens);
    } else if (it._source === 'kosha' || it._source === 'kcs' || it._source === 'kds' || it._source === 'nhcs') {
      body = renderDetailStandard(it, r, tokens);
    } else {
      body = renderDetailDefault(it, r, tokens);
    }

    detail.innerHTML = `
      <h3>
        <span class="rs-badge" style="background:${m.color}">${m.label}</span>
        ${it.code ? escapeHtml(it.code) + ' &nbsp;' : ''}${escapeHtml(it.title || it.filename || '')}
      </h3>
      <div class="rs-meta">
        파일: ${escapeHtml(it.filename || '')} · 본문 매칭 ${r.bodyHits}곳
      </div>
      ${body}
    `;
    detail.scrollTop = 0;
  }

  // 관계법령: 조문 전체 표시 (item.text가 이미 한 조문 단위) + 항/목 줄바꿈
  function renderDetailLaw(it, tokens) {
    const cleaned = cleanForDisplay(it.text);
    const formatted = formatLawArticle(cleaned);
    return `<div class="rs-segment">${highlight(formatted, tokens)}</div>`;
  }

  // KCS/KDS/NHCS/KOSHA: 매칭이 속한 소제목 단위 전체 발췌
  function renderDetailStandard(it, r, tokens) {
    const text = it.text;
    const sections = findStandardSections(text);

    // KOSHA 전용: 헤더 + 개정이력
    let extras = '';
    if (it._source === 'kosha') {
      const pub = findKoshaPubDate(text);
      if (pub) {
        extras += `<div style="font-size:12.5px;color:#475569;margin:0 0 12px;padding:6px 12px;background:#ecfdf5;border-radius:4px;border-left:3px solid #10b981;">📒 발행: <strong>${escapeHtml(pub)}</strong></div>`;
      }
      const rev = findKoshaRevisionHistory(text);
      if (rev) {
        const revBody = formatStandardBody(cleanForDisplay(rev), tokens);
        extras += `<div class="rs-segment" style="border-left-color:#10b981;background:#f0fdf4;"><span class="rs-segidx" style="color:#065f46;background:#d1fae5;">개정이력</span>${revBody}</div>`;
      }
    }

    if (!sections.length) {
      // 챕터 검출 실패 — 기본 슬라이딩 윈도우 발췌로 fallback
      return extras + renderDetailDefault(it, r, tokens);
    }

    // 매칭이 속한 섹션 모음 (중복 제거, 등장 순서 유지)
    const matchedSecs = [];
    const seen = new Set();
    for (const p of r.positions) {
      const sec = findContainingSection(sections, p.pos);
      if (!sec) continue;
      if (seen.has(sec.start)) continue;
      seen.add(sec.start);
      matchedSecs.push(sec);
    }

    // KOSHA: 1.1, 1.2 등 개요 하위 섹션 제외 (1.3 개정이력은 위에 별도 표시되므로 본문 발췌에서도 빼기)
    const filtered = it._source === 'kosha'
      ? matchedSecs.filter(s => !/^1(\.\d+)?$/.test(s.number))
      : matchedSecs;

    if (!filtered.length) {
      // 매칭이 모두 1.x에 있을 때: 개정이력만 표시되고 끝, 안내 추가
      if (matchedSecs.length && it._source === 'kosha') {
        return extras + `<div class="rs-empty" style="text-align:left;padding:10px 14px;color:#64748b;font-size:13px;">매칭이 개요(1.x)에서만 발견됨 — 개정이력만 표시합니다.</div>`;
      }
      return extras + renderDetailDefault(it, r, tokens);
    }

    const segs = filtered.map(sec => {
      const chunk = cleanForDisplay(text.slice(sec.start, sec.end));
      const body = formatStandardBody(chunk, tokens);
      let gallery = '';
      if (it._source === 'kosha') {
        // KOSHA: 본문 [p.N] 마커들로 매칭된 페이지
        const pages = findPagesInRange(text, sec.start, sec.end);
        gallery = buildImageGalleryHTML('kosha', it.filename, pages);
      } else if (it._source === 'kcs' || it._source === 'kds' || it._source === 'nhcs') {
        // KCS/KDS/NHCS: section_pages 매핑(섹션번호 → 페이지)
        const info = getImageFolder(it._source, it.filename);
        if (info && info.section_pages) {
          // 가장 깊은 섹션 우선 → 없으면 상위 섹션
          const numCandidates = [];
          const parts = sec.number.split('.');
          for (let i = parts.length; i > 0; i--) numCandidates.push(parts.slice(0, i).join('.'));
          let foundPage = null;
          for (const num of numCandidates) {
            if (info.section_pages[num]) { foundPage = info.section_pages[num]; break; }
          }
          if (foundPage) {
            gallery = buildPagesGalleryHTML(it._source, it.filename, [foundPage], `📷 p.${foundPage} (${sec.number})`);
          }
        }
      }
      return `<div class="rs-segment"><span class="rs-segidx">${escapeHtml(sec.label)}</span>${body}${gallery}</div>`;
    });

    // KCS/KDS/NHCS: 매핑 데이터 자체가 없으면 BinData 임베디드 그림으로 fallback (이전 빌드)
    let extraGallery = '';
    if (it._source === 'kcs' || it._source === 'kds' || it._source === 'nhcs') {
      const info = getImageFolder(it._source, it.filename);
      if (!info || !info.section_pages) {
        extraGallery = buildHwpImageGalleryHTML(it._source, it.filename);
      }
    }

    return extras + segs.join('') + extraGallery;
  }

  // 기본 슬라이딩 윈도우 발췌 (위험성평가, 감소대책, 챕터 검출 실패시 fallback)
  function renderDetailDefault(it, r, tokens) {
    const used = [];
    const radius = 200;
    for (const p of r.positions.slice(0, 6)) {
      const s = Math.max(0, p.pos - radius);
      const e = Math.min(it.text.length, p.pos + p.len + radius + 60);
      const last = used[used.length-1];
      if (last && s <= last[1] + 30) last[1] = Math.max(last[1], e);
      else used.push([s, e]);
    }
    const segments = [];
    for (let i = 0; i < used.length; i++) {
      const [s, e] = used[i];
      let chunk = it.text.slice(s, e);
      chunk = cleanForDisplay(chunk);
      if (s > 0) chunk = '… ' + chunk;
      if (e < it.text.length) chunk = chunk + ' …';
      const idxLbl = used.length > 1 ? `<span class="rs-segidx">발췌 ${i+1}/${used.length}</span>` : '';
      segments.push(`<div class="rs-segment">${idxLbl}${highlight(chunk, tokens)}</div>`);
    }
    return segments.join('');
  }

  // ---- 이미지 모달 -------------------------------------------------------
  let _modalImages = [];   // [{path, caption}]
  let _modalIdx = 0;
  let _modalBound = false;

  function ensureModal() {
    if (document.getElementById('rsImageModal')) return;
    const div = document.createElement('div');
    div.id = 'rsImageModal';
    div.innerHTML = `
      <div class="rs-modal-backdrop"></div>
      <div class="rs-modal-content">
        <button class="rs-modal-close" type="button" title="닫기 (Esc)">×</button>
        <button class="rs-modal-nav rs-modal-prev" type="button" title="이전 (←)">‹</button>
        <button class="rs-modal-nav rs-modal-next" type="button" title="다음 (→)">›</button>
        <img alt="" />
        <div class="rs-modal-caption"></div>
      </div>
    `;
    document.body.appendChild(div);
    div.querySelector('.rs-modal-backdrop').onclick = closeModal;
    div.querySelector('.rs-modal-close').onclick = closeModal;
    div.querySelector('.rs-modal-prev').onclick = (e) => { e.stopPropagation(); modalNav(-1); };
    div.querySelector('.rs-modal-next').onclick = (e) => { e.stopPropagation(); modalNav(+1); };
  }
  function openModal(images, startIdx) {
    ensureModal();
    _modalImages = images;
    _modalIdx = Math.max(0, Math.min(images.length - 1, startIdx || 0));
    const m = document.getElementById('rsImageModal');
    m.classList.add('show');
    updateModalImage();
  }
  function closeModal() {
    const m = document.getElementById('rsImageModal');
    if (m) m.classList.remove('show');
  }
  function modalNav(delta) {
    if (!_modalImages.length) return;
    _modalIdx = (_modalIdx + delta + _modalImages.length) % _modalImages.length;
    updateModalImage();
  }
  function updateModalImage() {
    const m = document.getElementById('rsImageModal');
    if (!m) return;
    const cur = _modalImages[_modalIdx];
    const img = m.querySelector('img');
    const cap = m.querySelector('.rs-modal-caption');
    if (cur) {
      img.src = cur.path;
      cap.textContent = `${cur.caption}  (${_modalIdx + 1}/${_modalImages.length})`;
    }
    const prev = m.querySelector('.rs-modal-prev');
    const next = m.querySelector('.rs-modal-next');
    if (prev) prev.style.visibility = _modalImages.length > 1 ? 'visible' : 'hidden';
    if (next) next.style.visibility = _modalImages.length > 1 ? 'visible' : 'hidden';
  }
  function bindModalKeys() {
    if (_modalBound) return;
    document.addEventListener('keydown', (e) => {
      const m = document.getElementById('rsImageModal');
      if (!m || !m.classList.contains('show')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      else if (e.key === 'ArrowLeft')  { e.preventDefault(); modalNav(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); modalNav(+1); }
    });
    _modalBound = true;
  }
  // rsDetail 안의 .rs-image-thumb 클릭 → 모달 열기 (위임)
  function bindGalleryClicks() {
    const detail = document.getElementById('rsDetail');
    if (!detail || detail.__rsGalleryBound) return;
    detail.addEventListener('click', (e) => {
      const t = e.target.closest('.rs-image-thumb');
      if (!t) return;
      // 같은 detail 안의 모든 thumb 모음 → 모달 nav 가능
      const all = [...detail.querySelectorAll('.rs-image-thumb')].map(el => ({
        path: el.dataset.img, caption: el.dataset.cap || ''
      }));
      const idx = [...detail.querySelectorAll('.rs-image-thumb')].indexOf(t);
      openModal(all, idx);
    });
    detail.__rsGalleryBound = true;
  }

  // ---- 외부 진입점 -------------------------------------------------------
  window.initRefSearchTab = function () {
    injectCss();
    render();
    ensureModal();
    bindModalKeys();
    bindGalleryClicks();
  };
})();
