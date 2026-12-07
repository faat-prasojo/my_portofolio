// Hero title split reveal
// Hero title: split into letters that rise from below once, in sequence
(function initHeroSplitReveal() {
    const heroTitle = document.getElementById('heroTitle');
    if (!heroTitle) return;

    const nameSpan = heroTitle.querySelector('.hero-name');
    const nameChars = [];
    let letterIndex = 0;

    const splitTextNode = (textNode, isName) => {
        const fragment = document.createDocumentFragment();
        const parts = textNode.textContent.split(/(\s+)/);

        parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
                fragment.appendChild(document.createTextNode(' '));
                return;
            }

            const word = document.createElement('span');
            word.className = 'split-word';

            Array.from(part).forEach((character) => {
                const char = document.createElement('span');
                char.className = 'split-char';
                char.textContent = character;
                char.style.animationDelay = `${140 + letterIndex * 28}ms`;
                word.appendChild(char);

                if (isName) nameChars.push(char);
                letterIndex += 1;
            });

            fragment.appendChild(word);
        });

        textNode.replaceWith(fragment);
    };

    const walk = (node, isName) => {
        Array.from(node.childNodes).forEach((child) => {
            if (child.nodeType === Node.TEXT_NODE) {
                splitTextNode(child, isName);
            } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
                walk(child, isName || child.classList.contains('hero-name'));
            }
        });
    };

    walk(heroTitle, false);

    // Keep the peach-to-teal gradient continuous across the split letters
    if (nameSpan && nameChars.length) {
        nameSpan.classList.add('is-char-gradient');
        const lastIndex = Math.max(1, nameChars.length - 1);

        nameChars.forEach((char, index) => {
            char.style.backgroundImage = 'linear-gradient(135deg, #FFB088 0%, #70EFDE 100%)';
            char.style.backgroundSize = `${nameChars.length * 100}% 100%`;
            char.style.backgroundPosition = `${(index / lastIndex) * 100}% 50%`;
        });
    }
})();

// Stagger children inside groups marked with data-stagger
document.querySelectorAll('[data-stagger]').forEach((group) => {
    const direction = group.getAttribute('data-stagger') || 'up';
    Array.from(group.children).forEach((child, index) => {
        if (!child.hasAttribute('data-reveal')) {
            child.setAttribute('data-reveal', direction);
        }
        if (!child.style.getPropertyValue('--reveal-delay')) {
            child.style.setProperty('--reveal-delay', `${index * 90}ms`);
        }
    });
});

// Lenis: smooth scroll (inertial glide)
let lenis = null;
if (window.Lenis) {
    lenis = new Lenis({
        lerp: 0.1,
        smoothWheel: true,
        anchors: true,
        autoRaf: true,
        stopInertiaOnNavigate: true
    });
    window.lenis = lenis;
}

// Tombol Home: kembali ke atas dan muat ulang halaman agar semua animasi
// dan efek mulai lagi dari awal, sama seperti saat pertama kali website dibuka
const HOME_RESET_FLAG = 'portfolio-home-reset';
const homeLink = document.querySelector('#navbar a[href="#hero"]');

if (homeLink) {
    homeLink.addEventListener('click', (event) => {
        // Biarkan perilaku bawaan saat membuka di tab/window baru
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        event.preventDefault();

        try {
            sessionStorage.setItem(HOME_RESET_FLAG, '1');
        } catch (error) {
            // sessionStorage bisa diblokir di beberapa browser
        }

        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

        // Buang hash agar setelah reload tidak kembali ke section tertentu
        try {
            history.replaceState(null, '', window.location.pathname + window.location.search);
        } catch (error) {
            // Abaikan bila history tidak bisa diubah (mis. protokol file://)
        }

        window.scrollTo(0, 0);
        window.location.reload();
    });
}

// Setelah reload dari tombol Home, paksa halaman kembali ke paling atas
let resetFromHome = false;
try {
    resetFromHome = sessionStorage.getItem(HOME_RESET_FLAG) === '1';
} catch (error) {
    resetFromHome = false;
}

if (resetFromHome) {
    try {
        sessionStorage.removeItem(HOME_RESET_FLAG);
    } catch (error) {
        // abaikan
    }

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

    const snapToTop = () => {
        window.scrollTo(0, 0);
        if (window.lenis) window.lenis.scrollTo(0, { immediate: true, force: true });
    };

    snapToTop();
    requestAnimationFrame(() => requestAnimationFrame(snapToTop));
    window.addEventListener('load', snapToTop, { once: true });
}

// Reveal elements once when they enter the viewport
const revealElements = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
        });
    }, {
        threshold: 0.12,
        rootMargin: '0px 0px -70px 0px'
    });

    revealElements.forEach((el) => revealObserver.observe(el));
} else {
    revealElements.forEach((el) => el.classList.add('is-revealed'));
}

// Compact navbar after scrolling
const navbar = document.getElementById('navbar');
const syncNavbar = () => navbar.classList.toggle('is-scrolled', window.scrollY > 24);
syncNavbar();
window.addEventListener('scroll', syncNavbar, { passive: true });

// Highlight the navbar link for the section currently in view
const sectionLinks = document.querySelectorAll('#navbar nav a, #mobileMenu .mobile-link:not(.bg-gradient-accent)');

// Samakan warna navbar dengan palet section yang sedang aktif
const sectionPaletteVars = [
    ['--nav-a', '--sec-a'],
    ['--nav-b', '--sec-b'],
    ['--nav-accent', '--sec-accent'],
    ['--nav-glow', '--sec-accent-glow']
];
const applySectionPalette = (id) => {
    const section = document.getElementById(id);
    if (!section) return;

    const sectionStyles = getComputedStyle(section);
    sectionPaletteVars.forEach(([navVar, sectionVar]) => {
        const value = sectionStyles.getPropertyValue(sectionVar).trim();
        if (value) navbar.style.setProperty(navVar, value);
    });
};

const setActiveSection = (id) => {
    sectionLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`));
    applySectionPalette(id);
};
const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
    });
}, { rootMargin: '-45% 0px -50% 0px' });
['hero', 'about', 'skills', 'projects', 'experience', 'contact'].forEach((id) => {
    sectionObserver.observe(document.getElementById(id));
});

// Mulai dari palet Hero agar navbar langsung selaras
applySectionPalette('hero');


// Initialize Lucide Icons
lucide.createIcons();

// Fallback for avatar image if GitHub avatar has issues
document.getElementById('profileImage').onerror = function() {
    this.src = 'https://placehold.co/400x400/1E293B/2DD4BF?text=FP';
};

// Mobile Menu Toggle Logic
const menuBtn = document.getElementById('menuBtn');
const mobileMenu = document.getElementById('mobileMenu');
const mobileLinks = document.querySelectorAll('.mobile-link');

menuBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
    mobileMenu.classList.toggle('flex');
});

mobileLinks.forEach(link => {
    link.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
        mobileMenu.classList.remove('flex');
    });
});

// Copy to clipboard helper without alert()
function copyToClipboard(text) {
    const tempInput = document.createElement('input');
    tempInput.value = text;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);

    showNotification('Teks berhasil disalin ke clipboard: ' + text, 'success');
}

// Form Submit Handler
function handleFormSubmit(event) {
    event.preventDefault();
    showNotification('Terima kasih! Pesan Anda telah terkirim (Simulasi).', 'success');
    document.getElementById('contactForm').reset();
}

// Custom Notification Handler
function showNotification(message, type) {
    const notif = document.getElementById('notification');
    notif.classList.remove('hidden', 'bg-emerald-950/80', 'text-emerald-300', 'border-emerald-800');
    
    if(type === 'success') {
        notif.classList.add('bg-emerald-950/80', 'text-emerald-300', 'border', 'border-emerald-800');
    }
    
    notif.textContent = message;
    
    setTimeout(() => {
        notif.classList.add('hidden');
    }, 4000);
}

const galleryData = {
    hmti1: { title: "Organizing Committee Departemen PSDM", meta: "HMTI Polinema • Feb 2025 - Jan 2026", images: [
        { src: "images/hmti-psdm-1.jpeg", caption: "Sertifikat Organizing Committee" },
        { src: "images/hmti-psdm-2.jpg", caption: "Rapat Koordinasi Departemen" }
    ]},
    hmti2: { title: "Ketua Pelaksana Open Recruitment 2025", meta: "HMTI Polinema • 2025", images: [
        { src: "images/hmti-oprec-1.jpg", caption: "Pembukaan Open Recruitment" },
        { src: "images/hmti-oprec-2.jpg", caption: "Tahapan Seleksi" },
        { src: "images/hmti-oprec-3.jpg", caption: "Diklat Lapangan" },
        { src: "images/hmti-oprec-4.jpg", caption: "Diklat Lapangan" }
    ]},
    hmti3: { title: "Korlap PKKMB JTI Polinema 2025", meta: "HMTI Polinema • 2025", images: [
        { src: "images/hmti-pkkmb-1.png", caption: "Koordinasi Mahasiswa Baru" },
        { src: "images/hmti-pkkmb-2.jpeg", caption: "Rangkaian PKKMB JTI" }
    ]},
    hmti4: { title: "MC Seminar Nasional JTI 2025", meta: "HMTI Polinema • 2025", images: [
        { src: "images/hmti-mc-4.jpg", caption: "Memandu Seminar Nasional" },
        { src: "images/hmti-mc-1.jpg", caption: "Dokumentasi" },
        { src: "images/hmti-mc-2.jpg", caption: "Foto Bersama" },
        { src: "images/hmti-mc-3.jpg", caption: "Foto Bersama" }
    ]},
    playit: { title: "Volunteer Play IT JTI 2026", meta: "Divisi Acara & Hackathon Web Profile • April - Juni 2026", images: [
        { src: "images/playit-1.jpeg", caption: "Sertifikat Panitia Play IT" },
        { src: "images/playit-2.jpeg", caption: "Sertifikat Panitia Exhibition" },
        { src: "images/playit-5.jpeg", caption: "Sertifikat Panitia Workshop" },
        { src: "images/playit-3.jpeg", caption: "Sertifikat Panitia Webinar" },
        { src: "images/playit-4.jpeg", caption: "Sertifikat Panitia Seminar" },
    ]}
};

// Project Modal Logic
const modalData = {
    project1: {
        title: "Sistem Manajemen Inventaris FIFO UMKM Supplier Telur",
        period: "Januari 2026 - Juni 2026",
        role: "Full-Stack Developer",
        repo: "https://github.com/faat-prasojo/Supplier_telur",
        images: [
            { src: "images/supplier-telur-1.png", caption: "Dashboard Admin" },
            { src: "images/supplier-telur-2.png", caption: "Manajemen Stok & Perhitungan FIFO" },
            { src: "images/supplier-telur-dashboard-customer.png", caption: "Dashboard Pelanggan" },
            { src: "images/supplier-telur-log-keuangan.png", caption: "Log Keuangan & Manajemen Piutang" }
        ],
        stack: ["Laravel", "PHP", "HTML", "CSS", "JavaScript", "PostgreSQL", "GitHub"],
        details: [
            "Merancang dan mengembangkan aplikasi web manajemen inventaris end-to-end berbasis metode FIFO (First-In-First-Out) dengan kalkulasi HPP (Harga Pokok Penjualan) otomatis menggunakan Laravel, PHP, PostgreSQL, HTML, CSS, dan JavaScript.",
            "Membangun arsitektur basis data relasional serta mengimplementasikan fitur inti pada sisi back-end dan front-end.",
            "Sistem Multi-Autentikasi terpisah untuk hak akses Admin dan Pelanggan.",
            "Kalkulasi biaya logistik dan pengiriman secara real-time berdasarkan jarak lokasi pelanggan dan jenis kendaraan.",
            "Integrasi modul pencatatan dan Manajemen Piutang pelanggan.",
            "Berkolaborasi lintas fungsi dalam tim 5 orang (bersama Project Manager dan UI/UX Designer) melalui GitHub Workflow."
        ]
    },
    project2: {
        title: "Sistem Pendaftaran Magang Digital & Web IVSS Lab",
        period: "Juni 2025 - September 2025",
        role: "Web Developer (Front-End)",
        repo: "https://github.com/faat-prasojo/PBL_IVSS",
        images: [
            { src: "images/ivss-1.png", caption: "Halaman Beranda Lab IVSS" },
            { src: "images/ivss-2.png", caption: "Halaman Member" },
            { src: "images/ivss-3.png", caption: "Berita dan Pengumuman" },
            { src: "images/ivss-4.png", caption: "Daftar Riset" },
            { src: "images/ivss-5.png", caption: "Dashboard Admin" },
        ],
        stack: ["PHP", "HTML5", "CSS3", "JavaScript", "PostgreSQL", "GitHub"],
        details: [
            "Perancangan antarmuka front-end responsif untuk manajemen konten dinamis Laboratorium (Bidang Riset, Fasilitas, dan Berita Kampus).",
            "Pengembangan Sistem Pendaftaran Magang Digital untuk menyederhanakan alur berkas mahasiswa.",
            "Sistem terintegrasi dengan 2 Role Pengguna: Admin Laboratorium IVSS dan Mahasiswa pendaftar magang.",
            "Kolaborasi erat dalam tim Agile 5 orang bersama Project Manager, Software QA, UI/UX Designer, dan Back-end Developer."
        ]
    },
    project3: {
        title: "Sera-Z: Sistem Rekomendasi Pakaian Berbasis Mobile",
        period: "September 2026 - Sekarang",
        role: "Mobile Developer",
        repo: "https://github.com/Bisminee/PBL-Mobile-Kelompok2-Semester5",
        stack: ["Flutter", "Dart", "SQLite", "TensorFlow Lite", "Riverpod", "GitHub"],
        images: [
            { src: "images/sera_z-_pakaian_tersimpan.jpeg", caption: "Lemari Saya - Pakaian Tersimpan" },
            { src: "images/sera_z-_rekomendasi_outfit.jpeg", caption: "Rekomendasi Outfit" },
            { src: "images/sera_z-_outfit_tersimpan.jpeg", caption: "Outfit Tersimpan" },
            { src: "images/sera_z-_detail_rekomendasi.jpeg", caption: "Detail Rekomendasi" },
            { src: "images/sera_z-_detail_pakaian.jpeg", caption: "Detail Pakaian" }
        ],
        details: [
            "Mengembangkan aplikasi mobile Flutter/Dart untuk klasifikasi jenis pakaian dan rekomendasi outfit on-device, mencakup alur kamera, pratinjau foto, hasil deteksi, lemari pakaian digital, hingga detail rekomendasi.",
            "Mengintegrasikan model YOLO11n-cls ke perangkat melalui TensorFlow Lite dan membangun mesin rekomendasi yang menggabungkan skor pasangan dari model (sekitar 51 ribu kombinasi), harmoni warna, dan aturan formalitas, lengkap dengan skor serta alasan kecocokan.",
            "Merancang lapisan data SQLite (sqflite) untuk lemari, outfit tersimpan, riwayat rekomendasi, preferensi, dan data skor model; menyusun 60+ unit/widget test untuk database, classifier, ekstraksi warna, dan mesin rekomendasi.",
            "Berkolaborasi dengan Project Manager, QA Engineer, ML Engineer, dan sesama mobile developer dalam tim 5 orang melalui alur branch fitur, pull request, dan code review di GitHub hingga build APK Android."
        ]
    }
};

// Render grid gambar (dipakai modal proyek & modal organisasi)
function renderGallery(key, images) {
    return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${images.map((img, i) => `
            <figure class="rounded-xl overflow-hidden border border-slate-700 bg-slate-900/60 cursor-zoom-in group/img" onclick="openLightbox('${key}', ${i})">
                <img src="${img.src}" alt="${img.caption}" loading="lazy" onerror="imgFallback(this)" class="w-full h-36 object-cover transition-transform duration-300 group-hover/img:scale-105">
                <figcaption class="px-3 py-2 text-[11px] font-mono text-slate-400">${img.caption}</figcaption>
            </figure>`).join('')}
    </div>`;
}

// Modal dokumentasi organisasi
function openGallery(key) {
    const data = galleryData[key];
    if (!data) return;
    document.getElementById('modalContent').innerHTML = `
        <span class="text-xs font-mono text-mintBlue-400 block mb-1">${data.meta}</span>
        <h3 class="text-2xl font-bold text-white mb-4 pr-8">${data.title}</h3>
        <h4 class="text-xs font-mono text-slate-400 mb-2 uppercase">Dokumentasi Kegiatan:</h4>
        ${renderGallery(key, data.images)}
    `;
    document.getElementById('projectModal').classList.remove('hidden');
}

function openModal(key) {
    const data = modalData[key];
    if (!data) return;

    const contentHtml = `
        <span class="text-xs font-mono text-mintBlue-400 block mb-1">${data.period} • ${data.role}</span>
        <h3 class="text-2xl font-bold text-white mb-4">${data.title}</h3>
        
        <div class="mb-6">
            <h4 class="text-xs font-mono text-slate-400 mb-2 uppercase">Fitur & Implementasi Kunci:</h4>
            <ul class="space-y-2 text-sm text-slate-300 font-light">
                ${data.details.map(item => `<li class="flex items-start gap-2"><span class="text-pastelOrange-400 font-bold">•</span><span>${item}</span></li>`).join('')}
            </ul>
        </div>

        <div>
            <h4 class="text-xs font-mono text-slate-400 mb-2 uppercase">Teknologi Digunakan:</h4>
            <div class="flex flex-wrap gap-2">
                ${data.stack.map(tech => `<span class="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-800 text-slate-200 border border-slate-700">${tech}</span>`).join('')}
            </div>
        </div>

        ${data.images && data.images.length ? `
        <div class="mt-6">
            <h4 class="text-xs font-mono text-slate-400 mb-2 uppercase">Dokumentasi Proyek:</h4>
            ${renderGallery(key, data.images)}
        </div>` : ''}

        ${data.repo ? `
        <a href="${data.repo}" target="_blank" rel="noopener noreferrer" class="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-accent text-darkbg font-semibold text-xs font-mono hover:opacity-90 transition-all">
            <i data-lucide="code" class="w-3.5 h-3.5"></i>
            <span>Lihat Source Code</span>
        </a>` : ''}
    `;

    document.getElementById('modalContent').innerHTML = contentHtml;
    lucide.createIcons(); // render ulang ikon yang baru disisipkan ke modal
    document.getElementById('projectModal').classList.remove('hidden');
}

// Fallback kalau file gambar belum ada / path salah
const IMG_PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><rect width="100%" height="100%" fill="#1E293B"/><text x="50%" y="50%" fill="#64748B" font-family="monospace" font-size="14" text-anchor="middle" dominant-baseline="middle">Screenshot belum ditambahkan</text></svg>');
function imgFallback(el) {
    el.onerror = null; // cegah loop kalau placeholder ikut gagal
    el.src = IMG_PLACEHOLDER;
}

// Lightbox
function openLightbox(key, index) {
    const img = (modalData[key] || galleryData[key]).images[index];
    const box = document.getElementById('imageLightbox');
    const el = document.getElementById('lightboxImg');
    el.onerror = function () { imgFallback(this); };
    el.src = img.src;
    el.alt = img.caption;
    document.getElementById('lightboxCaption').textContent = img.caption;
    box.classList.remove('hidden');
    box.classList.add('flex');
}
function closeLightbox() {
    const box = document.getElementById('imageLightbox');
    box.classList.add('hidden');
    box.classList.remove('flex');
}
document.getElementById('imageLightbox').addEventListener('click', closeLightbox);
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!document.getElementById('imageLightbox').classList.contains('hidden')) closeLightbox();
    else closeModal();
});

function closeModal() {
    document.getElementById('projectModal').classList.add('hidden');
}

// Close modal when clicking backdrop
document.getElementById('projectModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeModal();
    }
});

// Circle follower cursor (hanya perangkat dengan pointer presisi)
(function initCircleFollowerCursor() {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    const ring = document.createElement('div');
    ring.className = 'cursor-follower';
    ring.setAttribute('aria-hidden', 'true');

    const dot = document.createElement('div');
    dot.className = 'cursor-follower-dot';
    dot.setAttribute('aria-hidden', 'true');

    document.body.append(ring, dot);
    document.body.classList.add('has-custom-cursor');

    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let ringX = pointerX;
    let ringY = pointerY;
    let visible = false;
    let lastFrame = performance.now();

    // Semakin besar nilainya, semakin cepat cincin mengejar kursor.
    const FOLLOW_EASE = 0.55;
    // Jika jarak sudah sangat dekat, langsung tempelkan agar tidak terasa "berat".
    const SNAP_DISTANCE = 0.15;

    function setVisible(next) {
        if (visible === next) return;
        visible = next;
        ring.classList.toggle('is-visible', next);
        dot.classList.toggle('is-visible', next);
    }

    function setPressed(next) {
        ring.classList.toggle('is-pressed', next);
    }

    document.addEventListener('mousemove', (event) => {
        pointerX = event.clientX;
        pointerY = event.clientY;

        dot.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
        setVisible(true);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        setPressed(false);
        setVisible(false);
    });
    window.addEventListener('blur', () => {
        setPressed(false);
        setVisible(false);
    });
    document.addEventListener('pointerdown', () => setPressed(true));
    document.addEventListener('pointerup', () => setPressed(false));
    document.addEventListener('pointercancel', () => setPressed(false));

    function follow(now) {
        // Normalisasi ke 60fps agar respons tetap sama di layar 120Hz/144Hz.
        const dt = Math.min((now - lastFrame) / 16.667, 4) || 1;
        lastFrame = now;

        const easing = 1 - Math.pow(1 - FOLLOW_EASE, dt);
        ringX += (pointerX - ringX) * easing;
        ringY += (pointerY - ringY) * easing;

        if (Math.abs(pointerX - ringX) < SNAP_DISTANCE) ringX = pointerX;
        if (Math.abs(pointerY - ringY) < SNAP_DISTANCE) ringY = pointerY;

        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
        requestAnimationFrame(follow);
    }

    requestAnimationFrame(follow);
})();

// Scroll progress bar (indikator posisi scroll di atas viewport)
(function initScrollProgress() {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let ticking = false;
    const update = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? window.scrollY / max : 0;
        bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
        ticking = false;
    };
    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
    }, { passive: true });
    update();
})();


