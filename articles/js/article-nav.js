document.addEventListener('DOMContentLoaded', async () => {
    const articleContainer = document.querySelector('.article-container');
    if (!articleContainer) return;

    const refCard = document.querySelector('.article-references-card');
    const currentFile = window.location.pathname.split('/').pop() || '';
    if (!currentFile || currentFile === 'index.html') return;

    try {
        // ดึงรายการบทความทั้งหมดจากหน้ารวมบทความ (articles/index.html)
        const res = await fetch('./index.html', { cache: 'no-cache' });
        if (!res.ok) return;

        const htmlText = await res.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlText, 'text/html');

        const cards = Array.from(doc.querySelectorAll('.articles .article-card'));
        if (cards.length === 0) return;

        const articles = cards.map(card => {
            const onclickAttr = card.getAttribute('onclick') || '';
            const match = onclickAttr.match(/window\.location\.href=['"]([^'"]+)['"]/);
            const href = match ? match[1] : '';
            const fileName = href.split('/').pop();

            const imgEl = card.querySelector('img');
            const tagEl = card.querySelector('.article-tag');
            const dateEl = card.querySelector('.article-date');
            const titleEl = card.querySelector('.article-title');

            return {
                href,
                fileName,
                imgSrc: imgEl ? imgEl.getAttribute('src') : '',
                imgAlt: imgEl ? imgEl.getAttribute('alt') : '',
                tag: tagEl ? tagEl.textContent.trim() : '',
                date: dateEl ? dateEl.textContent.trim() : '',
                title: titleEl ? titleEl.textContent.trim() : ''
            };
        }).filter(a => a.href);

        const currentIndex = articles.findIndex(a => a.fileName === currentFile);
        const nextArticle = currentIndex > 0 ? articles[currentIndex - 1] : null;
        const prevArticle = (currentIndex !== -1 && currentIndex < articles.length - 1) ? articles[currentIndex + 1] : null;
        const latestThree = articles.filter(a => a.fileName !== currentFile).slice(0, 3);

        // เตรียมตัวแปรเก็บ Wrapper และแคช Dictionary ภาษาอังกฤษ
        const navWrapper = document.createElement('section');
        navWrapper.className = 'article-bottom-nav-wrapper reveal-on-scroll visible';

        if (refCard && refCard.parentNode) {
            refCard.parentNode.insertBefore(navWrapper, refCard.nextSibling);
        } else {
            articleContainer.appendChild(navWrapper);
        }

        let cachedEnDict = null;
        const loadEnDict = async () => {
            if (cachedEnDict) return cachedEnDict;
            const mergedDict = {};
            if (window.__cwI18n) {
                try {
                    await window.__cwI18n.helper;
                    const dicts = await window.__cwI18n.dicts;
                    if (Array.isArray(dicts)) Object.assign(mergedDict, dicts[0], dicts[1]);
                } catch (e) {}
            }
            try {
                const idxRes = await fetch('/i18n/en/articles__index.json', { cache: 'no-cache' });
                if (idxRes.ok) Object.assign(mergedDict, await idxRes.json());
            } catch (e) {}
            cachedEnDict = mergedDict;
            return cachedEnDict;
        };

        const cleanKey = (str) => (str || '').replace(/\s+/g, ' ').trim();
        const findEnText = (dict, thText) => {
            if (!dict) return thText;
            const k = cleanKey(thText);
            if (dict[k]) return dict[k];
            for (const dictKey of Object.keys(dict)) {
                if (cleanKey(dictKey) === k) return dict[dictKey];
            }
            return thText;
        };

        // ฟังก์ชันวาดเนื้อหาใหม่ตามภาษาปัจจุบัน
        const renderNav = async () => {
            const isEnglish = document.documentElement.lang === 'en';
            const dict = isEnglish ? await loadEnDict() : null;

            const prevLabel = isEnglish ? 'Previous Article' : 'บทความก่อนหน้า';
            const nextLabel = isEnglish ? 'Next Article' : 'บทความถัดไป';
            const recommendedTitle = isEnglish ? 'Latest Recommended Articles' : 'บทความแนะนำล่าสุด';
            const viewAllLabel = isEnglish ? 'View all' : 'ดูทั้งหมด';

            const prevTitleText = prevArticle
                ? (isEnglish ? findEnText(dict, prevArticle.title) : prevArticle.title)
                : (isEnglish ? 'No older article' : 'ไม่มีบทความก่อนหน้า');

            const nextTitleText = nextArticle
                ? (isEnglish ? findEnText(dict, nextArticle.title) : nextArticle.title)
                : (isEnglish ? 'You are reading the latest article' : 'คุณกำลังอ่านบทความล่าสุด');

            const prevBtnHtml = prevArticle
                ? `<a href="${prevArticle.href}" class="art-nav-btn prev">
                        <span class="art-nav-dir"><i class="fa-solid fa-arrow-left"></i> ${prevLabel}</span>
                        <span class="art-nav-title">${prevTitleText}</span>
                   </a>`
                : `<div class="art-nav-btn prev disabled" aria-disabled="true">
                        <span class="art-nav-dir"><i class="fa-solid fa-arrow-left"></i> ${prevLabel}</span>
                        <span class="art-nav-title">${prevTitleText}</span>
                   </div>`;

            const nextBtnHtml = nextArticle
                ? `<a href="${nextArticle.href}" class="art-nav-btn next">
                        <span class="art-nav-dir">${nextLabel} <i class="fa-solid fa-arrow-right"></i></span>
                        <span class="art-nav-title">${nextTitleText}</span>
                   </a>`
                : `<div class="art-nav-btn next disabled" aria-disabled="true">
                        <span class="art-nav-dir">${nextLabel} <i class="fa-solid fa-arrow-right"></i></span>
                        <span class="art-nav-title">${nextTitleText}</span>
                   </div>`;

            const recCardsHtml = latestThree.map(art => {
                const tag = isEnglish ? findEnText(dict, art.tag) : art.tag;
                const date = isEnglish ? findEnText(dict, art.date) : art.date;
                const title = isEnglish ? findEnText(dict, art.title) : art.title;
                const alt = isEnglish ? findEnText(dict, art.imgAlt) : art.imgAlt;

                return `
                    <article class="rec-article-card" onclick="window.location.href='${art.href}';">
                        <div class="rec-article-image">
                            <img src="${art.imgSrc}" alt="${alt}" loading="lazy" decoding="async">
                            <span class="rec-article-tag">${tag}</span>
                        </div>
                        <div class="rec-article-content">
                            <p class="rec-article-date">${date}</p>
                            <h4 class="rec-article-title">${title}</h4>
                        </div>
                    </article>
                `;
            }).join('');

            navWrapper.innerHTML = `
                <div class="art-nav-container">
                    ${prevBtnHtml}
                    ${nextBtnHtml}
                </div>
                <div class="rec-articles-section">
                    <div class="rec-section-header">
                        <h3><i class="fa-solid fa-newspaper"></i> ${recommendedTitle}</h3>
                        <a href="./index.html" class="rec-view-all">${viewAllLabel} <i class="fa-solid fa-chevron-right"></i></a>
                    </div>
                    <div class="rec-articles-grid">
                        ${recCardsHtml}
                    </div>
                </div>
            `;
        };

        // วาดครั้งแรกตอนโหลดหน้า
        await renderNav();

        // เฝ้าดูการเปลี่ยนภาษาของ <html lang="..."> เพื่ออัปเดตทันทีโดยไม่ต้องรีเฟรช
        let lastLang = document.documentElement.lang;
        const langObserver = new MutationObserver(() => {
            const currentLang = document.documentElement.lang;
            if (currentLang !== lastLang) {
                lastLang = currentLang;
                renderNav();
            }
        });
        langObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['lang']
        });

    } catch (err) {
        console.error('ไม่สามารถโหลดปุ่มนำทางบทความได้:', err);
    }
});