// Interface of the walk page: places, pupils' photos and prompts, and sending chosen photos to the AI.
// Accounts, photos and looks live in the Lyceum Life database; its row level security decides who sees what
// (supabase/migrations). The address and the public key are in js/walk-look.js.
(() => {
    const { API, KEY } = window.BILLook;
    const T = window.BIL_T, LANG = document.documentElement.lang;      // js/i18n.js
    const $ = id => document.getElementById(id), W = window.BILCampus.walk;
    const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
    const placeText = p => [p.dorm && 'Жатақхана', p.f && p.f + '-қабат', p.name].filter(Boolean).join(' · ');      // Kazakh, as it is stored; T() when shown

    // ---- server ----
    let session = null, me = null;
    try { session = JSON.parse(sessionStorage.getItem('bil-walk')); } catch { /* storage may be off */ }
    const keep = s => {
        session = s && { access_token: s.access_token, refresh_token: s.refresh_token, until: Date.now() + (s.expires_in - 60) * 1000, id: s.user.id };
        try { if (session) sessionStorage.setItem('bil-walk', JSON.stringify(session)); else sessionStorage.removeItem('bil-walk'); } catch { /* same */ }
    };
    async function call(path, { method = 'GET', body, headers = {}, open = false } = {}) {
        if (!open && session && Date.now() > session.until) {
            const r = await fetch(API + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
            if (r.ok) keep(await r.json()); else signOut();
        }
        if (!open && !session) throw new Error('Қайта кіріңіз');
        const blob = body instanceof Blob;
        const r = await fetch(API + path, {
            method, body: body && !blob ? JSON.stringify(body) : body,
            headers: { apikey: KEY, ...(open ? {} : { Authorization: 'Bearer ' + session.access_token }), ...(body ? { 'Content-Type': blob ? body.type : 'application/json' } : {}), ...headers }
        });
        const data = await r.json().catch(() => null);
        if (!r.ok) throw Object.assign(new Error((data && data.error) || 'Сервер жауап бермеді, қайта көріңіз'), { status: r.status, data });
        return data;
    }
    const isStaff = () => !!me && me.role !== 'student';
    const signOut = () => { keep(null); me = null; };
    const loadMe = async () => {
        me = (await call('/rest/v1/profiles?select=id,full_name,role&removed_at=is.null&id=eq.' + session.id))[0] || null;
        if (!me) { signOut(); throw new Error('Аккаунтыңыз әлі мақұлданбаған'); }
    };

    // ---- dialogs ----
    const show = id => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); $(id).showModal(); };
    document.querySelectorAll('.walk-dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
    const say = (id, text, bad) => { const o = $(id); o.textContent = T(text || ''); o.classList.toggle('is-bad', !!bad); };
    // one press at a time; the error goes under the form
    async function busy(btn, out, work) {
        if (btn.disabled) return;
        btn.disabled = true;
        try { await work(); } catch (e) { say(out, e instanceof TypeError ? 'Интернет байланысын тексеріңіз' : e.message, true); }
        btn.disabled = false;
    }

    // ---- invitation to add a photo: shown until it is closed or the photo form is opened ----
    try { $('walk-hint').hidden = !!localStorage.getItem('bil-walk-hint'); } catch { $('walk-hint').hidden = false; }
    ['hint-close', 'btn-add'].forEach(id => $(id).addEventListener('click', () => {
        $('walk-hint').hidden = true;
        try { localStorage.setItem('bil-walk-hint', '1'); } catch { /* storage may be off */ }
    }));

    // ---- places ----
    const list = $('place-list');
    const drawPlaces = () => {
        const has = (p, q) => (T(placeText(p)) + ' ' + placeText(p)).toLowerCase().includes(q);
        const q = $('place-search').value.trim().toLowerCase(), found = W.places().filter(p => !p.quiet && !/^T\d+$/.test(p.name)).filter(p => !q || has(p, q));
        list.replaceChildren(...[0, 'town', 1, 2, 3, 4, 11, 12, 13, 14, 15].flatMap(f => {
            const here = found.filter(p => (p.town ? 'town' : p.f + (p.dorm ? 10 : 0)) === f).sort((a, b) => T(a.name).localeCompare(T(b.name), LANG, { numeric: true }));
            if (!here[0]?.f) here.sort((a, b) => W.places().indexOf(a) - W.places().indexOf(b));
            return here.length ? [el('h3', { textContent: T(f === 'town' ? 'Қала' : f > 10 ? 'Жатақхана' + ' · ' + (f - 10) + '-қабат' : f ? f + '-қабат' : 'Аула') }), el('div', { className: 'place-group' }, ...here.map(p => {
                const b = el('button', { type: 'button', textContent: T(p.label || p.name), title: T(p.name), ariaLabel: T(p.name) });
                b.addEventListener('click', () => { if (W.goTo(p.id)) $('dlg-places').close(); });
                return b;
            }))] : [];
        }));
        if (!found.length) list.append(el('p', { textContent: T('Ондай орын табылмады.') }));
    };
    $('btn-places').addEventListener('click', () => { $('place-search').value = ''; drawPlaces(); show('dlg-places'); });
    $('place-search').addEventListener('input', drawPlaces);

    // ---- sign in, then go on to what was asked for ----
    let next = null;
    async function signedIn(then) {
        next = then;
        if (session && !me) await loadMe().catch(signOut);
        if (me) return then();
        say('login-msg'); show('dlg-login');
    }
    $('login-form').addEventListener('submit', e => {
        e.preventDefault();
        busy($('login-go'), 'login-msg', async () => {
            const iin = $('login-iin').value.replace(/\s/g, '');
            if (!/^\d{12}$/.test(iin)) throw new Error('ЖСН 12 саннан тұрады');
            const s = await call('/auth/v1/token?grant_type=password', { method: 'POST', open: true, body: { email: iin + '@users.lyceum-life.app', password: $('login-pass').value } })
                .catch(x => { throw x.status === 400 ? new Error('ЖСН немесе құпия сөз қате') : x; });
            keep(s);
            await loadMe();
            e.target.reset();
            next();
        });
    });
    $('btn-logout').addEventListener('click', () => { signOut(); $('dlg-photos').close(); });

    // ---- add a photo ----
    let spot = null, picture = null, view = null;       // view: the 3D picture the person was looking at
    const files = p => ['.jpg', '-view.jpg'].map(end => `${p.author || 'guest'}/${p.id}${end}`);      // guest: added without signing in
    // redrawn as a smaller JPEG: fits the limit, and drops the place and phone data hidden in the file
    async function shrink(file) {
        const url = URL.createObjectURL(file), img = new Image();
        img.src = url;
        try { await img.decode(); } catch { throw new Error('Бұл файл ашылмады. JPG немесе PNG фото таңдаңыз'); } finally { URL.revokeObjectURL(url); }
        for (const [side, q] of [[1600, 0.82], [1280, 0.75], [960, 0.7]]) {
            const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
            c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
            const g = c.getContext('2d');
            g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
            g.drawImage(img, 0, 0, c.width, c.height);
            const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
            if (b && b.size < 1000000) return b;
        }
        throw new Error('Фото тым үлкен');
    }
    const setPicture = b => {
        if ($('add-preview').src) URL.revokeObjectURL($('add-preview').src);
        picture = b;
        $('add-preview').hidden = !b;
        if (b) $('add-preview').src = URL.createObjectURL(b); else $('add-preview').removeAttribute('src');
        $('add-pick').textContent = T(b ? 'Басқа фото таңдау' : 'Фото таңдау');
    };
    $('btn-add').addEventListener('click', async () => {
        spot = W.here();
        view = await W.snapshot();
        URL.revokeObjectURL($('add-view').src);
        $('add-view').src = URL.createObjectURL(view);
        if (session && !me) await loadMe().catch(signOut);
        const name = $('add-name').value;
        $('add-form').reset();
        $('add-name').value = name;
        $('add-who').hidden = $('add-name').disabled = !!me;       // nobody has to sign in: a guest writes a name
        $('add-place').textContent = T(placeText(spot)); setPicture(null); say('add-msg'); show('dlg-add');
    });
    $('add-file').addEventListener('change', e => {
        const f = e.target.files[0];
        if (f) busy($('add-go'), 'add-msg', async () => { say('add-msg'); setPicture(await shrink(f)); });
    });
    $('add-form').addEventListener('submit', e => {
        e.preventDefault();
        busy($('add-go'), 'add-msg', async () => {
            const name = $('add-name').value.trim();
            if (!me && name.length < 5) throw new Error('Аты-жөніңізді жазыңыз');
            if (!picture) throw new Error('Алдымен фото таңдаңыз');
            say('add-msg', 'Жүктеліп жатыр');
            if (!me) {
                const body = { name, place: spot.id, place_name: placeText(spot), at: spot.at, prompt: $('add-prompt').value.trim() };
                const id = await call('/rest/v1/rpc/walk_guest_photo', { method: 'POST', open: true, body })
                    .catch(x => { throw x.status === 429 ? new Error('Қазір фото тым көп келді, кейінірек көріңіз') : x; });
                const [path, viewPath] = files({ id }).map(f => '/storage/v1/object/walk/' + f);
                await call(path, { method: 'POST', open: true, body: picture });
                await call(viewPath, { method: 'POST', open: true, body: view }).catch(() => {});      // the photo is what matters
                $('add-file').value = $('add-prompt').value = '';
                setPicture(null);
                return say('add-msg', 'Рақмет! Фотоңыз мұғалімдерге жіберілді.');
            }
            const id = crypto.randomUUID(), [path, viewPath] = files({ author: me.id, id }).map(f => '/storage/v1/object/walk/' + f);
            await call(path, { method: 'POST', body: picture }).catch(x => { throw x.status === 400 || x.status === 403 ? new Error('Фото қабылданбады. Бір адам 20 фотоға дейін сақтай алады, ескісін өшіріп көріңіз') : x; });
            try {
                await call(viewPath, { method: 'POST', body: view });
                await call('/rest/v1/walk_photos', { method: 'POST', body: { id, place: spot.id, place_name: placeText(spot), at: spot.at, prompt: $('add-prompt').value.trim() }, headers: { Prefer: 'return=minimal' } });
            } catch (x) { for (const f of [path, viewPath]) await call(f, { method: 'DELETE' }).catch(() => {}); throw x; }
            openPhotos('Фото сақталды');
        });
    });

    // ---- collected photos ----
    let photos = [], chosen = new Set();
    async function openPhotos(note) {
        show('dlg-photos');
        chosen.clear();
        $('photo-staff').hidden = !isStaff();
        $('photo-who').textContent = me.full_name;
        $('photo-hint').textContent = T(isStaff() ? 'Бір орынның 1–6 фотосын таңдап, ЖИ-ға жіберіңіз.' : 'Мұнда өзіңіз салған фотолар тұр. Оларды сізден басқа тек мұғалімдер көреді.');
        photos = [];
        drawPhotos();
        say('photo-msg', 'Жүктеліп жатыр');
        try {
            photos = await call('/rest/v1/walk_photos?select=id,author,place,place_name,at,prompt,created_at,guest_name,profiles(full_name)&order=created_at.desc&limit=500');
            if (photos.length) {
                const signed = await call('/storage/v1/object/sign/walk', { method: 'POST', body: { expiresIn: 3600, paths: photos.flatMap(files) } });
                const url = s => (s && s.signedURL ? API + '/storage/v1' + s.signedURL : '');       // photos added before Dec 28 have no view
                photos.forEach((p, i) => { p.url = url(signed[i * 2]); p.view = url(signed[i * 2 + 1]); });
            }
            say('photo-msg', note);
        } catch (e) { say('photo-msg', e.message, true); }
        const at = W.here().id, ids = [...new Map(photos.map(p => [p.place, T(p.place_name)]))];
        $('photo-filter').replaceChildren(el('option', { value: '', textContent: T('Барлық орын') }), ...ids.map(([value, textContent]) => el('option', { value, textContent })));
        $('photo-filter').value = ids.some(([id]) => id === at) ? at : '';
        drawPhotos();
    }
    function drawPhotos() {
        const f = $('photo-filter').value, shown = photos.filter(p => !f || p.place === f);
        const place = (photos.find(p => chosen.has(p.id)) || {}).place;
        $('photo-grid').replaceChildren(...shown.map(p => {
            const go = el('button', { type: 'button', textContent: T('Орнына бару') }), del = el('button', { type: 'button', textContent: T('Өшіру') });
            go.addEventListener('click', () => { W.goTo(p.place, p.at); $('dlg-photos').close(); });
            del.addEventListener('click', () => {
                if (del.dataset.sure) return busy(del, 'photo-msg', () => remove(p));
                del.dataset.sure = '1'; del.textContent = T('Шынымен өшіру');
            });
            const pair = big => el('span', { className: 'pair' }, ...[[p.view, T('3D көрініс')], [p.url, T('Фото')]].filter(([src]) => src).map(([src, t]) =>
                el('span', {}, el('img', { src, alt: `${T(p.place_name)}: ${t}`, loading: big ? 'eager' : 'lazy' }), el('small', { textContent: t }))));
            const img = pair(), cmp = el('button', { type: 'button', textContent: T('Үлкейту') });
            cmp.addEventListener('click', () => { $('compare-place').textContent = T(p.place_name); $('compare-prompt').textContent = p.prompt; $('compare-pair').replaceChildren(pair(true)); $('dlg-compare').showModal(); });
            const pick = el('input', { type: 'checkbox', checked: chosen.has(p.id), disabled: !chosen.has(p.id) && ((place && place !== p.place) || chosen.size >= 6) });
            pick.setAttribute('aria-label', T('Таңдау') + ': ' + T(p.place_name));
            pick.addEventListener('change', () => { if (pick.checked) chosen.add(p.id); else chosen.delete(p.id); drawPhotos(); });
            return el('article', { className: 'photo' + (chosen.has(p.id) ? ' is-picked' : '') }, isStaff() ? el('label', {}, img, pick) : img,
                el('b', { textContent: T(p.place_name) }), ...(p.prompt ? [el('p', { textContent: p.prompt })] : []),
                el('small', { textContent: (p.guest_name || p.profiles ? (p.guest_name || p.profiles.full_name) + ' · ' : '') + new Date(p.created_at).toLocaleDateString({ kk: 'kk-KZ', ru: 'ru-RU', en: 'en-GB' }[LANG]) }), el('div', {}, cmp, go, del));
        }));
        if (!shown.length) $('photo-grid').append(el('p', { textContent: T('Әзірге фото жоқ. Керек орынға барып, «Фото қосу» батырмасын басыңыз.') }));
        $('ai-go').disabled = !chosen.size;
        $('ai-count').textContent = chosen.size ? ` (${chosen.size})` : '';
    }
    async function remove(p) {
        for (const f of files(p)) await call('/storage/v1/object/walk/' + f, { method: 'DELETE' }).catch(x => { if (x.status !== 400 && x.status !== 404) throw x; });
        await call('/rest/v1/walk_photos?id=eq.' + p.id, { method: 'DELETE' });
        photos = photos.filter(q => q !== p); chosen.delete(p.id);
        drawPhotos();
    }
    $('photo-filter').addEventListener('change', drawPhotos);
    $('btn-photos').addEventListener('click', () => signedIn(() => openPhotos()));

    // ---- AI: a draft is shown in 3D first, a person puts it on the site ----
    const live = {};                 // looks shown to every visitor, by place
    let draft = null;
    $('ai-go').addEventListener('click', () => busy($('ai-go'), 'photo-msg', async () => {
        const picked = photos.filter(p => chosen.has(p.id)), place = picked[0].place;
        const geometry = W.geometry(place);
        if (!geometry) throw new Error('Дәліз бен баспалдақтың көрінісін ЖИ әзірге өзгерте алмайды');
        say('photo-msg', 'ЖИ фотоларды қарап жатыр. Бұл екі минутқа дейін созылуы мүмкін');
        draft = await call('/functions/v1/walk-ai', { method: 'POST', body: { photo_ids: picked.map(p => p.id), wish: $('ai-wish').value.trim(), geometry } });
        W.applyLook(place, draft.look);
        W.goTo(place, picked[0].at);
        $('dlg-photos').close();
        bar(String(draft.look.note || 'ЖИ жаңа көрініс ұсынды.'), true);
    }));
    const bar = (text, asking) => {
        $('look-note').textContent = T(text); $('look-note').classList.remove('is-bad');
        $('look-yes').hidden = $('look-no').hidden = !asking; $('look-ok').hidden = asking;
        $('look-bar').hidden = false;
    };
    $('look-yes').addEventListener('click', () => busy($('look-yes'), 'look-note', async () => {
        await call('/rest/v1/rpc/walk_publish', { method: 'POST', body: { look_id: draft.id } });
        live[draft.place] = draft.look;
        bar('Жаңа көрініс сайтқа қойылды.', false);
    }));
    $('look-no').addEventListener('click', () => { W.applyLook(draft.place, live[draft.place] || null); $('look-bar').hidden = true; });
    $('look-ok').addEventListener('click', () => { $('look-bar').hidden = true; });
    $('look-reset').addEventListener('click', () => busy($('look-reset'), 'photo-msg', async () => {
        const at = W.here().id;
        if (!live[at]) throw new Error('Қазір тұрған орныңызда ЖИ жасаған көрініс жоқ');
        await call(`/rest/v1/walk_looks?status=eq.published&place=eq.${at}`, { method: 'PATCH', body: { status: 'archived' }, headers: { Prefer: 'return=minimal' } });
        delete live[at];
        W.applyLook(at, null);
        say('photo-msg', 'Бастапқы көрініс қайтарылды');
    }));

    window.BILLook.published()
        .then(rows => rows.forEach(r => { if (W.applyLook(r.place, r.look)) live[r.place] = r.look; }))
        .catch(e => console.warn('looks not loaded', e.message));      // the walk works without them
})();
