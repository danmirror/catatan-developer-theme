/* Catatan Developer — perilaku antarmuka
   Dimuat dengan defer, jadi DOM sudah siap saat skrip ini jalan. */
(function () {
    "use strict";

    var root = document.documentElement;

    /* ----------------------------------------------------------------------
       Ganti tema
       Nilai awal sudah dipasang oleh skrip kecil di <head> agar tidak berkedip.
       ---------------------------------------------------------------------- */

    var themeToggle = document.getElementById("theme-toggle");
    function currentTheme() {
        return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    function applyTheme(theme) {
        root.setAttribute("data-theme", theme);
        root.setAttribute("data-bs-theme", theme);
        if (themeToggle) {
            themeToggle.setAttribute(
                "aria-label",
                theme === "dark" ? "Beralih ke mode terang" : "Beralih ke mode gelap"
            );
        }
    }

    applyTheme(currentTheme());

    if (themeToggle) {
        themeToggle.addEventListener("click", function () {
            var next = currentTheme() === "dark" ? "light" : "dark";
            applyTheme(next);
            try {
                localStorage.setItem("theme", next);
            } catch (e) { /* penyimpanan diblokir, abaikan */ }
        });
    }

    /* Ikuti preferensi sistem selama pengguna belum memilih sendiri */
    if (window.matchMedia) {
        var mq = window.matchMedia("(prefers-color-scheme: dark)");
        var onSchemeChange = function (e) {
            var stored = null;
            try {
                stored = localStorage.getItem("theme");
            } catch (err) { /* abaikan */ }
            if (!stored) {
                applyTheme(e.matches ? "dark" : "light");
            }
        };
        if (mq.addEventListener) {
            mq.addEventListener("change", onSchemeChange);
        } else if (mq.addListener) {
            mq.addListener(onSchemeChange);
        }
    }

    /* ----------------------------------------------------------------------
       Tombol salin pada blok kode
       ---------------------------------------------------------------------- */

    var COPY_ICON = '<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-560h80v560h440v80H200Zm160-240v-480 480Z"/></svg>';
    var CHECK_ICON = '<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z"/></svg>';

    function setupCodeBlocks() {
        var blocks = document.querySelectorAll(".prose pre > code");

        Array.prototype.forEach.call(blocks, function (code) {
            var pre = code.parentElement;
            /* Chroma membungkus pre dengan div.highlight; pakai itu bila ada */
            var outer = pre.parentElement && pre.parentElement.classList.contains("highlight")
                ? pre.parentElement
                : pre;

            if (outer.parentElement && outer.parentElement.classList.contains("code-block")) {
                return;
            }

            var wrapper = document.createElement("div");
            wrapper.className = "code-block";
            outer.parentNode.insertBefore(wrapper, outer);
            wrapper.appendChild(outer);

            var lang = code.getAttribute("data-lang");
            if (lang && lang !== "fallback") {
                var tag = document.createElement("span");
                tag.className = "code-lang";
                tag.textContent = lang;
                wrapper.appendChild(tag);
            }

            var button = document.createElement("button");
            button.type = "button";
            button.className = "copy-btn";
            button.setAttribute("aria-label", "Salin kode");
            button.innerHTML = COPY_ICON + "<span>Salin</span>";

            button.addEventListener("click", function () {
                var text = code.innerText;
                var done = function () {
                    button.classList.add("copied");
                    button.innerHTML = CHECK_ICON + "<span>Tersalin</span>";
                    setTimeout(function () {
                        button.classList.remove("copied");
                        button.innerHTML = COPY_ICON + "<span>Salin</span>";
                    }, 1800);
                };

                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(done, function () {
                        fallbackCopy(text, done);
                    });
                } else {
                    fallbackCopy(text, done);
                }
            });

            wrapper.appendChild(button);
        });
    }

    function fallbackCopy(text, done) {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        try {
            document.execCommand("copy");
            done();
        } catch (e) { /* tidak bisa menyalin */ }
        document.body.removeChild(area);
    }

    setupCodeBlocks();

    /* ----------------------------------------------------------------------
       Bilah progres baca
       ---------------------------------------------------------------------- */

    var progress = document.querySelector(".read-progress > span");
    var article = document.querySelector(".prose");

    if (progress && article) {
        var ticking = false;

        var updateProgress = function () {
            var rect = article.getBoundingClientRect();
            var total = rect.height - window.innerHeight;
            var ratio = total > 0 ? (-rect.top) / total : (rect.top <= 0 ? 1 : 0);
            ratio = Math.min(1, Math.max(0, ratio));
            progress.style.width = (ratio * 100).toFixed(2) + "%";
            ticking = false;
        };

        var onScroll = function () {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(updateProgress);
            }
        };

        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll, { passive: true });
        updateProgress();
    }

    /* ----------------------------------------------------------------------
       Sorot bagian aktif pada daftar isi
       ---------------------------------------------------------------------- */

    var tocLinks = document.querySelectorAll(".toc a[href^='#']");

    if (tocLinks.length && "IntersectionObserver" in window) {
        var linkFor = {};
        Array.prototype.forEach.call(tocLinks, function (link) {
            var id = decodeURIComponent(link.getAttribute("href").slice(1));
            if (id) {
                linkFor[id] = link;
            }
        });

        var headings = [];
        Object.keys(linkFor).forEach(function (id) {
            var el = document.getElementById(id);
            if (el) {
                headings.push(el);
            }
        });

        var visible = {};

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                visible[entry.target.id] = entry.isIntersecting;
            });

            var activeId = null;
            for (var i = 0; i < headings.length; i++) {
                if (visible[headings[i].id]) {
                    activeId = headings[i].id;
                    break;
                }
            }

            if (!activeId) {
                for (var j = headings.length - 1; j >= 0; j--) {
                    if (headings[j].getBoundingClientRect().top < 120) {
                        activeId = headings[j].id;
                        break;
                    }
                }
            }

            Array.prototype.forEach.call(tocLinks, function (link) {
                link.classList.remove("is-active");
            });

            if (activeId && linkFor[activeId]) {
                linkFor[activeId].classList.add("is-active");
            }
        }, { rootMargin: "-80px 0px -70% 0px", threshold: 0 });

        headings.forEach(function (h) {
            observer.observe(h);
        });
    }

    /* ----------------------------------------------------------------------
       Animasi saat gulir

       Keadaan bawaan elemen .reveal adalah terlihat. Kelas .is-pending baru
       dipasang di sini, jadi kalau skrip ini gagal dimuat kontennya tetap ada.
       ---------------------------------------------------------------------- */

    var reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var revealTargets = document.querySelectorAll(".reveal");

    if (revealTargets.length && !reduceMotion && "IntersectionObserver" in window) {
        Array.prototype.forEach.call(revealTargets, function (el) {
            el.classList.add("is-pending");
        });

        /* Jeda antar elemen yang masuk layar bersamaan. Tanpa ini, tiga kartu
           yang sejajar dalam satu baris muncul serempak dan terbaca sebagai
           halaman menggambar ulang, bukan sebagai animasi. */
        var REVEAL_STAGGER = 85;
        var REVEAL_STAGGER_MAX = 5;

        var show = function (el, delay) {
            delay = delay || 0;

            if (delay) {
                el.style.transitionDelay = delay + "ms";
            }

            el.classList.add("is-in");
            el.classList.remove("is-pending");

            /* Setelah durasi transisi, kelas .is-in ikut dilepas sehingga
               elemen kembali ke keadaan polos: tanpa opacity, tanpa transform,
               tanpa transition. Ini jaminan keras bahwa tidak ada elemen yang
               bisa tersangkut setengah transparan, apa pun yang terjadi. */
            window.setTimeout(function () {
                el.classList.remove("is-in");
                el.style.transitionDelay = "";
                /* Pastikan transisi benar-benar sampai di nilai akhir, tidak
                   peduli apakah jam animasi browser sempat berjalan. */
                if (el.getAnimations) {
                    el.getAnimations().forEach(function (anim) {
                        try { anim.finish(); } catch (e) { /* animasi tak terbatas */ }
                    });
                }
            }, 700 + delay);
        };

        var revealObserver = new IntersectionObserver(function (entries, obs) {
            /* Elemen yang masuk dalam satu panggilan observer dianggap satu
               rombongan, lalu diurutkan atas-ke-bawah dan kiri-ke-kanan supaya
               jedanya mengikuti urutan baca, bukan urutan DOM. */
            var batch = entries.filter(function (entry) {
                return entry.isIntersecting;
            }).map(function (entry) {
                var box = entry.boundingClientRect;
                return { el: entry.target, top: Math.round(box.top / 24), left: box.left };
            });

            batch.sort(function (a, b) {
                return a.top - b.top || a.left - b.left;
            });

            batch.forEach(function (item, i) {
                show(item.el, Math.min(i, REVEAL_STAGGER_MAX) * REVEAL_STAGGER);
                obs.unobserve(item.el);
            });
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

        Array.prototype.forEach.call(revealTargets, function (el) {
            revealObserver.observe(el);
        });

        /* Jaring pengaman: kalau observer tidak pernah berbunyi, apa pun yang
           sudah berada di sekitar layar tetap dimunculkan. */
        window.setTimeout(function () {
            Array.prototype.forEach.call(revealTargets, function (el) {
                if (el.classList.contains("is-pending") &&
                    el.getBoundingClientRect().top < window.innerHeight * 1.5) {
                    show(el);
                }
            });
        }, 2000);

        /* Sebelum dicetak, tampilkan semuanya. */
        if (window.matchMedia) {
            var printMq = window.matchMedia("print");
            var revealAll = function () {
                Array.prototype.forEach.call(revealTargets, function (el) {
                    show(el, 0);
                });
            };
            window.addEventListener("beforeprint", revealAll);
            if (printMq.addEventListener) {
                printMq.addEventListener("change", function (e) {
                    if (e.matches) { revealAll(); }
                });
            }
        }
    }

    /* Hero memudar dan naik pelan saat digulir */
    var heroInner = document.querySelector(".jumbotron .container");

    if (heroInner && !reduceMotion) {
        var heroTicking = false;

        var updateHero = function () {
            var span = window.innerHeight * 0.7;
            var progress = Math.min(1, Math.max(0, window.scrollY / span));
            heroInner.style.setProperty("--hero-progress", progress.toFixed(3));
            var cue = document.querySelector(".hero-scroll-cue");
            if (cue) {
                cue.style.setProperty("--hero-progress", progress.toFixed(3));
            }
            heroTicking = false;
        };

        var onHeroScroll = function () {
            if (!heroTicking) {
                heroTicking = true;
                window.requestAnimationFrame(updateHero);
            }
        };

        window.addEventListener("scroll", onHeroScroll, { passive: true });
        window.addEventListener("resize", onHeroScroll, { passive: true });
        updateHero();
    }

    /* ----------------------------------------------------------------------
       Header mengangkat diri saat halaman digulir
       Kelas .is-scrolled hanya menambah bayangan dan menegaskan latar, jadi
       tanpa JS header tetap tampil benar — cuma rata saja.
       ---------------------------------------------------------------------- */

    var siteHeader = document.querySelector(".theme-header");

    if (siteHeader) {
        var headerTicking = false;

        var updateHeader = function () {
            siteHeader.classList.toggle("is-scrolled", window.scrollY > 8);
            headerTicking = false;
        };

        window.addEventListener("scroll", function () {
            if (!headerTicking) {
                headerTicking = true;
                window.requestAnimationFrame(updateHeader);
            }
        }, { passive: true });

        updateHeader();
    }

    /* ----------------------------------------------------------------------
       Angka statistik hero berhitung naik saat pertama muncul
       Nilai akhirnya sudah tertulis di HTML, jadi kalau skrip ini gagal
       dimuat angkanya tetap benar — animasi hanya lapisan tambahan.
       ---------------------------------------------------------------------- */

    var counters = document.querySelectorAll(".hero-stats [data-count-to]");

    if (counters.length && !reduceMotion) {
        var COUNT_DURATION = 2000;
        var COUNT_STAGGER = 190;

        /* .hero-stats sendiri baru selesai naik di sekitar 450 ms (lihat
           animation-delay heroRise di style.css). Tanpa jeda ini, angkanya
           sudah berhitung selagi bloknya masih transparan. */
        var COUNT_START_DELAY = 450;

        /* Tetap pangkat tiga. Pangkat yang lebih tinggi justru memperpendek
           gerak yang TERLIHAT: karena angkanya dibulatkan, kurva yang terlalu
           curam sudah mengunci nilai akhir jauh sebelum durasinya habis.
           Dengan pangkat tiga, kenaikan terakhir jatuh di sekitar 80% durasi
           dan jarak antar angka terakhir ±170 ms — cukup renggang untuk
           terbaca sebagai mengendap, bukan terpotong. */
        var easeOutCubic = function (t) {
            return 1 - Math.pow(1 - t, 3);
        };

        var runCounter = function (el, delay) {
            var target = parseInt(el.getAttribute("data-count-to"), 10);
            if (!isFinite(target) || target <= 0) { return; }

            var finish = function () {
                el.textContent = String(target);
            };

            el.textContent = "0";

            window.setTimeout(function () {
                var start = null;

                var step = function (now) {
                    if (start === null) { start = now; }
                    var progress = Math.min(1, (now - start) / COUNT_DURATION);
                    el.textContent = String(Math.round(easeOutCubic(progress) * target));
                    if (progress < 1) {
                        window.requestAnimationFrame(step);
                    } else {
                        finish();
                    }
                };

                window.requestAnimationFrame(step);

                /* Jaring pengaman: apa pun yang terjadi dengan jam animasi
                   browser, angka akhirnya harus tetap benar. */
                window.setTimeout(finish, COUNT_DURATION + 400);
            }, delay);
        };

        var startCounters = function () {
            Array.prototype.forEach.call(counters, function (el, i) {
                runCounter(el, COUNT_START_DELAY + i * COUNT_STAGGER);
            });
        };

        if ("IntersectionObserver" in window) {
            var countObserver = new IntersectionObserver(function (entries, obs) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        obs.disconnect();
                        startCounters();
                    }
                });
            }, { threshold: 0.4 });

            countObserver.observe(counters[0].parentNode.parentNode);
        } else {
            startCounters();
        }
    }

    /* ----------------------------------------------------------------------
       Pencarian
       ---------------------------------------------------------------------- */

    var searchModal = document.getElementById("searchpage");
    var searchInput = document.getElementById("searchInput");
    var resultsList = document.getElementById("results");

    if (searchModal && searchInput && resultsList) {
        var FUSE_URL = "https://cdn.jsdelivr.net/npm/fuse.js@7/dist/fuse.min.js";
        var fuse = null;
        var loading = null;
        var activeIndex = -1;

        var loadFuse = function () {
            if (window.Fuse) {
                return Promise.resolve();
            }
            return new Promise(function (resolve, reject) {
                var s = document.createElement("script");
                s.src = FUSE_URL;
                s.onload = resolve;
                s.onerror = reject;
                document.head.appendChild(s);
            });
        };

        var buildIndex = function () {
            if (loading) {
                return loading;
            }
            loading = Promise.all([
                loadFuse(),
                fetch("/index.json").then(function (r) { return r.json(); })
            ]).then(function (values) {
                fuse = new window.Fuse(values[1], {
                    keys: [
                        { name: "title", weight: 2 },
                        { name: "content", weight: 1 }
                    ],
                    threshold: 0.35,
                    ignoreLocation: true,
                    minMatchCharLength: 2
                });
            }).catch(function () {
                loading = null;
                resultsList.innerHTML =
                    '<li class="search-empty">Pencarian gagal dimuat. Coba muat ulang halaman.</li>';
            });
            return loading;
        };

        var snippetFor = function (item, query) {
            var text = (item.content || "").replace(/\s+/g, " ").trim();
            if (!text) {
                return "";
            }
            var at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
            var start = at > 60 ? at - 60 : 0;
            return (start > 0 ? "… " : "") + text.slice(start, start + 140) + "…";
        };

        var render = function (query) {
            activeIndex = -1;

            if (!query) {
                resultsList.innerHTML =
                    '<li class="search-empty">Ketik kata kunci untuk mencari tulisan.</li>';
                return;
            }

            if (!fuse) {
                resultsList.innerHTML = '<li class="search-empty">Memuat indeks…</li>';
                return;
            }

            var hits = fuse.search(query, { limit: 12 });

            if (!hits.length) {
                resultsList.innerHTML =
                    '<li class="search-empty">Tidak ada hasil untuk “' +
                    query.replace(/[<>&]/g, "") + "”.</li>";
                return;
            }

            var html = hits.map(function (hit) {
                var item = hit.item;
                var li = document.createElement("li");
                var a = document.createElement("a");
                a.className = "search-item";
                a.href = item.permalink;

                var title = document.createElement("strong");
                title.textContent = item.title;
                a.appendChild(title);

                var snip = snippetFor(item, query);
                if (snip) {
                    var span = document.createElement("span");
                    span.textContent = snip;
                    a.appendChild(span);
                }

                li.appendChild(a);
                return li.outerHTML;
            }).join("");

            resultsList.innerHTML = html;
        };

        var items = function () {
            return resultsList.querySelectorAll(".search-item");
        };

        var moveActive = function (step) {
            var list = items();
            if (!list.length) {
                return;
            }
            if (activeIndex >= 0 && list[activeIndex]) {
                list[activeIndex].classList.remove("is-active");
            }
            activeIndex = (activeIndex + step + list.length) % list.length;
            var el = list[activeIndex];
            el.classList.add("is-active");
            el.scrollIntoView({ block: "nearest" });
        };

        searchInput.addEventListener("input", function () {
            render(searchInput.value.trim());
        });

        searchInput.addEventListener("keydown", function (e) {
            if (e.key === "ArrowDown") {
                e.preventDefault();
                moveActive(1);
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                moveActive(-1);
            } else if (e.key === "Enter") {
                var list = items();
                if (activeIndex >= 0 && list[activeIndex]) {
                    e.preventDefault();
                    window.location.href = list[activeIndex].getAttribute("href");
                } else if (list.length) {
                    e.preventDefault();
                    window.location.href = list[0].getAttribute("href");
                }
            }
        });

        searchModal.addEventListener("show.bs.modal", function () {
            buildIndex().then(function () {
                render(searchInput.value.trim());
            });
        });

        searchModal.addEventListener("shown.bs.modal", function () {
            searchInput.focus();
            searchInput.select();
        });

        render("");

        /* Pintasan papan ketik: Ctrl/Cmd+K dan "/" */
        var openSearch = function () {
            if (window.bootstrap && window.bootstrap.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(searchModal).show();
            }
        };

        document.addEventListener("keydown", function (e) {
            var isTyping = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) ||
                document.activeElement.isContentEditable;

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                openSearch();
            } else if (e.key === "/" && !isTyping) {
                e.preventDefault();
                openSearch();
            }
        });
    }
}());
