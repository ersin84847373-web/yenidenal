// Supabase > Project Settings > API Keys bölümünden kendi değerlerini yaz
const SUPABASE_URL = 'https://qvltxhlwochgitkdupov.supabase.co';
const SUPABASE_KEY = 'sb_publishable_juz8a0WQF0l5Ikyv_oYvLg_yIx99977';
const db = SUPABASE_URL.startsWith('https://') && window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const tl = n => Number(n).toLocaleString('tr-TR') + ' TL';
const foto = u => /^https:\/\//.test(u || '') ? `<img src="${esc(u)}" alt="" class="w-full aspect-square object-cover">` : '<div class="w-full aspect-square bg-gray-100 flex items-center justify-center">Fotoğraf yok</div>';

async function liste() {
  const grid = document.querySelector('#yeni-eklenenler > div:last-child');
  if (!grid || !db) return;
  const { data, error } = await db.from('ilanlar').select('*').order('tarih', { ascending: false }).limit(20);
  if (error) return console.error(error);
  grid.insertAdjacentHTML('afterbegin', data.map(i => `
    <a href="urun.html?id=${Number(i.id)}" data-kategori="${esc(i.kategori)}" class="block rounded-md border bg-white overflow-hidden">
      ${foto(i.foto)}
      <div class="p-3"><p class="font-bold">${tl(i.fiyat)}</p><p>${esc(i.baslik)}</p><p class="text-sm text-gray-600">${esc(i.konum)}</p></div>
    </a>`).join(''));
}

async function detay() {
  const p = new URLSearchParams(location.search);
  const id = p.get('id'), ornek = p.get('baslik');
  if (!location.pathname.endsWith('urun.html') || (!id && !ornek) || !db) return;
  const main = document.querySelector('main');
  let i = { baslik: ornek, fiyat: null, fiyatYazi: p.get('fiyat'), foto: p.get('foto'), aciklama: 'Bu bir örnek ilandır.' };
  if (id) i = (await db.from('ilanlar').select('*').eq('id', id).maybeSingle()).data;
  if (!i) { main.innerHTML = '<p class="p-8">İlan bulunamadı.</p>'; return; }
  const satirlar = [['İlan No', id], ['İlan Tarihi', i.tarih && new Date(i.tarih).toLocaleDateString('tr-TR')],
    ['Kategori', i.kategori], ['Durumu', i.durum], ['Konum', i.konum]].filter(s => s[1]);
  main.innerHTML = `<div class="max-w-5xl mx-auto p-4 flex flex-col gap-4">
    <h1 class="text-2xl font-bold border-b pb-2">${esc(i.baslik)}</h1>
    <div class="grid md:grid-cols-3 gap-4">
      <div>${foto(i.foto)}</div>
      <div><p class="text-2xl font-bold mb-2">${id ? tl(i.fiyat) : esc(i.fiyatYazi)}</p>
        ${satirlar.map(([a, b]) => `<p class="flex justify-between border-b py-2"><b>${a}</b><span>${esc(b)}</span></p>`).join('')}</div>
      <div class="border rounded-md p-4 h-fit"><h2 class="font-bold mb-2">Satıcı</h2>
        ${i.eposta ? `<p>${esc(i.eposta.split('@')[0])}</p><a class="underline break-all" href="mailto:${esc(i.eposta)}">${esc(i.eposta)}</a>` : '<p>Örnek satıcı</p>'}</div>
    </div>
    <section class="border rounded-md p-4"><h2 class="font-bold mb-2">Açıklama</h2><p style="white-space:pre-line">${esc(i.aciklama)}</p></section>
    <section class="border rounded-md p-4 flex flex-col gap-3"><h2 class="font-bold">Müşteri Yorumları</h2>
      <div id="yorumlar"></div>
      <textarea id="yorum" maxlength="500" rows="3" class="rounded border-gray-300" placeholder="Yorumunu yaz"></textarea>
      <button type="button" id="gonder" class="self-start rounded bg-orange-600 text-white px-4 py-2">Yorum Yap</button></section>
  </div>`;
  const anahtar = id || 'ornek:' + ornek;
  const sayi = id ? Number(i.fiyat) : Number(String(i.fiyatYazi).replace(/\D/g, ''));
  main.querySelector('h2').parentElement.insertAdjacentHTML('beforeend', ['sepet', 'hemen'].map(tur => `
    <button type="button" data-al="${tur}" data-ad="${esc(i.baslik)}" data-fiyat="${sayi}" class="block w-full mt-2 rounded px-4 py-2 text-white ${tur === 'sepet' ? 'bg-orange-600' : 'bg-slate-900'}">${tur === 'sepet' ? 'Sepete Ekle' : 'Satın Al'}</button>`).join(''));
  const getir = async () => {
    const { data, error } = await db.from('yorumlar').select('*').eq('ilan', anahtar).order('tarih', { ascending: false });
    main.querySelector('#yorumlar').innerHTML = error ? 'Yorumlar yüklenemedi.' : data.length
      ? data.map(y => `<p class="border-b py-2"><b>${esc(y.ad)}</b> <small>${new Date(y.tarih).toLocaleDateString('tr-TR')}</small><br>${esc(y.metin)}</p>`).join('')
      : 'Henüz yorum yok.';
  };
  main.querySelector('#gonder').onclick = async () => {
    const kutu = main.querySelector('#yorum');
    const user = (await db.auth.getSession()).data.session?.user;
    if (!user) return alert('Yorum yapmak için giriş yapın.');
    if (!kutu.value.trim()) return;
    const { error } = await db.from('yorumlar').insert({ ilan: anahtar, ad: user.email.split('@')[0], metin: kutu.value.trim() });
    if (error) return alert('Yorum kaydedilemedi: ' + error.message);
    kutu.value = '';
    getir();
  };
  getir();
}

// Örnek ürün kartları da kendi bilgileriyle açılsın
document.addEventListener('click', e => {
  const a = e.target.closest('a[href="urun.html"]');
  const kart = a?.closest('article');
  const ad = kart?.querySelector('h3')?.textContent.trim();
  if (!ad) return;
  e.preventDefault();
  location.href = 'urun.html?' + new URLSearchParams({
    baslik: ad, foto: kart.querySelector('img')?.src || '',
    fiyat: kart.textContent.match(/[\d.]+\s*TL/)?.[0] || ''
  });
});

function ilanFormu() {
  const form = document.querySelector('form textarea')?.form;
  if (!form) return;
  const [baslik, kategori, fiyat, durum, konum, aciklama] = form.querySelectorAll('input,select,textarea');
  [baslik, fiyat, konum, aciklama].forEach(e => { e.value = ''; e.required = true; });
  const dugme = [...form.querySelectorAll('button')].find(b => b.textContent.includes('Yayınla'));
  dugme.insertAdjacentHTML('beforebegin', `
    <label class="w-full text-sm">Fotoğraf <input id="foto" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <input id="eposta" type="email" required placeholder="İletişim e-postan (herkese görünür)" class="w-full rounded">`);
  dugme.type = 'submit';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!db) return alert('Önce app.js içine Supabase bilgilerini yaz.');
    dugme.disabled = true;
    let fotoAdresi = '';
    const dosya = form.querySelector('#foto').files[0];
    if (dosya) {
      const ad = Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + dosya.type.split('/')[1];
      const yukleme = await db.storage.from('fotolar').upload(ad, dosya);
      if (yukleme.error) { dugme.disabled = false; return alert('Fotoğraf yüklenemedi: ' + yukleme.error.message); }
      fotoAdresi = db.storage.from('fotolar').getPublicUrl(ad).data.publicUrl;
    }
    const { error } = await db.from('ilanlar').insert({
      baslik: baslik.value, kategori: kategori.value, fiyat: Number(fiyat.value), durum: durum.value,
      konum: konum.value, aciklama: aciklama.value,
      foto: fotoAdresi, eposta: form.querySelector('#eposta').value
    });
    dugme.disabled = false;
    if (error) return alert('İlan kaydedilemedi: ' + error.message);
    location.href = 'index.html';
  });
}
liste(); detay(); ilanFormu();

// Üyelik ve giriş
const sifre = document.querySelector('input[type="password"]');
if (sifre) {
  const form = sifre.form;
  const eposta = form.querySelector('input[type="email"]');
  form.onsubmit = e => e.preventDefault();
  form.querySelectorAll('button').forEach(b => {
    const yeni = b.textContent.includes('Üyelik');
    if (!yeni && !b.textContent.includes('Giriş')) return;
    b.type = 'button';
    b.onclick = async () => {
      if (!db) return alert('Supabase bağlantısı kurulamadı. İnternetini kontrol et.');
      if (!eposta.value || sifre.value.length < 6) return alert('E-posta ve en az 6 karakterli şifre yaz.');
      const bilgi = { email: eposta.value.trim(), password: sifre.value };
      const { error } = yeni ? await db.auth.signUp(bilgi) : await db.auth.signInWithPassword(bilgi);
      if (error) return alert('Hata: ' + error.message);
      alert(yeni ? 'Üyelik oluşturuldu' : 'Giriş yapıldı');
      location.reload();
    };
  });
}

// Giriş yapılan hesabı her sayfada göster
db?.auth.getSession().then(({ data }) => {
  const user = data.session?.user;
  if (!user) return;
  document.body.insertAdjacentHTML('beforeend', `
    <div style="position:fixed;right:16px;bottom:16px;z-index:100;background:#0f2443;color:#fff;padding:10px 14px;border-radius:8px">
      Hesabım: ${esc(user.email)}
      <button type="button" id="cikis" style="margin-left:12px;text-decoration:underline">Çıkış yap</button>
    </div>`);
  document.querySelector('#cikis').onclick = async () => { await db.auth.signOut(); location.reload(); };
});

// Panelde örnek kullanıcı yerine giriş yapanı ve kendi ilanlarını göster
db?.auth.getSession().then(async ({ data: oturum }) => {
  const user = oturum.session?.user;
  const panel = document.querySelector('#panel-ilanlarim');
  if (!user || !panel) return;
  const h1 = document.querySelector('main h1');
  h1.textContent = user.email.split('@')[0];
  h1.parentElement.nextElementSibling.textContent = user.email;
  h1.parentElement.querySelector('span')?.remove();
  h1.parentElement.parentElement.previousElementSibling?.remove();

  const { data, error } = await db.from('ilanlar').select('*').eq('sahip', user.id).order('tarih', { ascending: false });
  if (error) return console.error(error);
  panel.innerHTML = data.length ? data.map(i => `
    <a href="urun.html?id=${Number(i.id)}" data-kategori="${esc(i.kategori)}" class="block rounded-md border bg-white overflow-hidden">
      ${foto(i.foto)}<div class="p-3"><p class="font-bold">${tl(i.fiyat)}</p><p>${esc(i.baslik)}</p></div>
    </a>`).join('') : '<p>Henüz ilanın yok. Yeni İlan Ekle ile ekleyebilirsin.</p>';
  const sekme = document.querySelector('#tab-ilanlarim');
  [...sekme.querySelectorAll('*'), sekme].flatMap(e => [...e.childNodes]).filter(n => n.nodeType === 3)
    .forEach(n => n.textContent = n.textContent.replace(/\(\d+\)/, `(${data.length})`));
});

// Giriş yapılmadıysa profil kartını gizle ve ilan eklemeyi engelle
if (db && document.querySelector('#panel-ilanlarim')) {
  const kart = document.querySelector('main h1').closest('section');
  kart.style.display = 'none';
  let girisVar = false;
  const girisEkrani = () => document.querySelector('#tab-giris').click();
  const uyar = e => {
    if (girisVar || !e.target.closest('#tab-yeni-ilan, [data-tab-target="yeni-ilan"]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    alert('İlan eklemek için giriş yapın.');
    girisEkrani();
  };
  db.auth.getSession().then(({ data }) => {
    girisVar = !!data.session;
    if (girisVar) kart.style.display = '';
    else {
      document.addEventListener('click', uyar, true);
      // Başka sayfadan "İlan Ver" ile gelindiyse de uyar
      if (document.querySelector('#panel-yeni-ilan')?.hidden === false) alert('İlan eklemek için giriş yapın.');
      girisEkrani();
    }
  });
}

// Sepet ve satın alma (deneme amaçlı, gerçek ödeme yok)
(() => {
  const oku = () => { try { return JSON.parse(localStorage.getItem('sepet')) || []; } catch { return []; } };
  const yaz = l => { try { localStorage.setItem('sepet', JSON.stringify(l)); } catch {} ciz(); };
  document.body.insertAdjacentHTML('beforeend', `
    <button type="button" id="sepetAc" style="position:fixed;left:16px;bottom:16px;z-index:100;background:#f97316;color:#fff;padding:10px 14px;border-radius:8px"></button>
    <div id="sepet" hidden style="position:fixed;left:16px;bottom:68px;z-index:100;background:#fff;color:#111;border:1px solid #ccc;border-radius:8px;padding:12px;width:290px;max-height:60vh;overflow:auto"></div>`);
  const kutu = document.querySelector('#sepet');
  function ciz() {
    const l = oku();
    document.querySelector('#sepetAc').textContent = `Sepetim (${l.length})`;
    kutu.innerHTML = l.length ? l.map((u, n) => `<p style="border-bottom:1px solid #eee;padding:6px 0">${esc(u.ad)}<br><b>${tl(u.fiyat)}</b>
        <button type="button" data-sil="${n}" style="float:right;text-decoration:underline">Sil</button></p>`).join('')
      + `<p><b>Toplam: ${tl(l.reduce((t, u) => t + u.fiyat, 0))}</b></p>
        <button type="button" id="onayla" style="width:100%;background:#0f2443;color:#fff;padding:8px;border-radius:6px">Satın Al</button>` : 'Sepetin boş.';
  }
  const bitir = () => alert('Siparişin alındı. (Deneme: gerçek ödeme alınmaz.)');
  document.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.id === 'sepetAc') kutu.hidden = !kutu.hidden;
    else if (t.dataset.sil) yaz(oku().filter((_, n) => n !== Number(t.dataset.sil)));
    else if (t.id === 'onayla') { bitir(); yaz([]); }
    else if (t.dataset.al) {
      const u = { ad: t.dataset.ad, fiyat: Number(t.dataset.fiyat) };
      if (t.dataset.al === 'hemen') bitir();
      else { yaz([...oku(), u]); alert('Sepete eklendi.'); }
    }
  });
  ciz();
})();

// Stitch'in açılmayan resimleri yerine depoya yüklenen dosyaları kullan
[['iPhone', 'iphone'], ['MacBook', 'macbook'], ['Fujifilm', 'kamera'], ['Berjer', 'koltuk'], ['Sony', 'kulaklik'],
 ['Ceket', 'ceket'], ['Bisiklet', 'bisiklet'], ['Kitap', 'kitap'], ['güvenilir', 'kapak']].forEach(([ara, ad]) =>
  document.querySelectorAll(`img[alt*="${ara}"]`).forEach(img => { img.removeAttribute('srcset'); img.src = ad + '.jpg'; }));
document.querySelectorAll('button[data-img]').forEach(b => b.remove());

// Kategoriye tıklayınca ürünleri süz (tekrar tıklayınca hepsi döner)
(() => {
  const ornekler = [['iPhone', 'Telefon'], ['MacBook', 'Bilgisayar'], ['Fujifilm', 'Elektronik'], ['Sony', 'Elektronik'],
    ['Koltuk', 'Ev Eşyası'], ['Ceket', 'Giyim'], ['Bisiklet', 'Spor'], ['Kitap', 'Kitap']];
  const uyari = document.createElement('p');
  uyari.hidden = true;
  uyari.style.padding = '12px 0';
  document.querySelector('button[data-category]')?.parentElement.after(uyari);
  let secili = null;
  document.querySelectorAll('button[data-category]').forEach(b => b.addEventListener('click', () => {
    secili = secili === b.dataset.category ? null : b.dataset.category;
    let adet = 0;
    document.querySelectorAll('main article, main a[data-kategori]').forEach(k => {
      const ad = k.querySelector('h3')?.textContent || '';
      const tur = k.dataset.kategori || ornekler.find(([ara]) => ad.includes(ara))?.[1];
      const goster = !secili || tur === secili;
      k.style.display = goster ? '' : 'none';
      if (goster) adet++;
    });
    document.querySelectorAll('button[data-category]').forEach(x => x.style.outline = x.dataset.category === secili ? '3px solid #f97316' : '');
    uyari.hidden = !secili;
    uyari.textContent = `${secili}: ${adet} ürün. Hepsini görmek için kategoriye tekrar tıkla.`;
  }));
})();

// "Tümünü Gör": bütün ürünleri liste halinde göster
document.addEventListener('click', e => {
  const t = e.target.closest('a, button');
  if (!t || !t.textContent.includes('Tümünü Gör')) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  location.href = 'urun.html?tum=1';
}, true);

(async () => {
  if (!location.pathname.endsWith('urun.html') || !new URLSearchParams(location.search).has('tum')) return;
  const main = document.querySelector('main');
  main.innerHTML = '<p class="p-8">Ürünler yükleniyor...</p>';
  const satir = (adres, resim, ad, fiyat) => `<a href="${esc(adres)}" class="flex gap-4 items-center border-b py-3">
    <img src="${esc(resim)}" alt="" style="width:110px;height:80px;object-fit:cover">
    <span class="flex-1">${esc(ad)}</span><b>${esc(fiyat)}</b></a>`;
  let liste = '';
  if (db) {
    const { data } = await db.from('ilanlar').select('*').order('tarih', { ascending: false });
    liste += (data || []).map(i => satir('urun.html?id=' + Number(i.id), /^https:/.test(i.foto || '') ? i.foto : '', i.baslik, tl(i.fiyat))).join('');
  }
  // Örnek ürünleri ana sayfadan al
  const dosyalar = { iPhone: 'iphone', MacBook: 'macbook', Fujifilm: 'kamera', Koltuk: 'koltuk', Sony: 'kulaklik', Ceket: 'ceket', Bisiklet: 'bisiklet', Kitap: 'kitap' };
  try {
    const sayfa = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html');
    sayfa.querySelectorAll('article').forEach(k => {
      const ad = k.querySelector('h3')?.textContent.trim();
      if (!ad) return;
      const resim = (Object.entries(dosyalar).find(([ara]) => ad.includes(ara))?.[1] || 'kapak') + '.jpg';
      const fiyat = k.textContent.match(/[\d.]+\s*TL/)?.[0] || '';
      const tam = new URL(resim, location.href).href;
      liste += satir('urun.html?' + new URLSearchParams({ baslik: ad, fiyat, foto: tam }), resim, ad, fiyat);
    });
  } catch (h) { console.error(h); }
  main.innerHTML = `<div class="max-w-3xl mx-auto p-4"><h1 class="text-2xl font-bold mb-3">Tüm Ürünler</h1>${liste}</div>`;
})();

// Arama kutusu: yazılan kelimeye uyan ürünleri göster
(() => {
  const kutu = document.querySelector('#home-search-input') || document.querySelector('header input');
  if (!kutu) return;
  const not = document.createElement('p');
  not.hidden = true;
  not.style.padding = '16px';
  not.style.textAlign = 'center';
  document.querySelector('main')?.prepend(not);
  const kucuk = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i');
  function ara() {
    const q = kucuk(kutu.value.trim());
    const kartlar = document.querySelectorAll('main article, main a[data-kategori]');
    if (!kartlar.length) { // başka sayfadaysak ana sayfada ara
      if (q) location.href = 'index.html?ara=' + encodeURIComponent(kutu.value.trim());
      return;
    }
    let adet = 0;
    kartlar.forEach(k => {
      const goster = !q || kucuk(k.textContent + ' ' + (k.dataset.kategori || '')).includes(q);
      k.style.display = goster ? '' : 'none';
      if (goster) adet++;
    });
    not.hidden = !q;
    not.textContent = `"${kutu.value.trim()}" için ${adet} ürün bulundu.`;
    if (q) not.scrollIntoView({ block: 'center' });
  }
  kutu.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ara(); } });
  kutu.addEventListener('input', () => { if (!kutu.value) ara(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && (b.id === 'home-search-btn' || b.textContent.trim() === 'Ara')) { e.preventDefault(); ara(); }
  });
  const gelen = new URLSearchParams(location.search).get('ara');
  if (gelen) { kutu.value = gelen; setTimeout(ara, 1500); }
})();
