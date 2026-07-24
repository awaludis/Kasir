/* Kasir Toko Material — service worker
   Tugasnya satu: menyimpan aplikasi di dalam HP supaya tetap bisa dibuka
   waktu sinyal mati. Data transaksi TIDAK lewat sini — itu urusan antrean
   di dalam aplikasi.

   Setiap kali Anda mengubah index.html, naikkan angka VERSI di bawah
   (v1 -> v2) supaya HP kasir mengambil versi terbaru. */

var VERSI = "kasir-v1";

var INTI = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VERSI)
      .then(function (c) { return c.addAll(INTI); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (kunci) {
        return Promise.all(kunci.map(function (k) {
          if (k !== VERSI) return caches.delete(k);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;

  // Kiriman data ke Apps Script (POST) dibiarkan lewat apa adanya.
  if (req.method !== "GET") return;

  var url = new URL(req.url);

  // Data master & antrean harus selalu segar dari jaringan, jangan dari simpanan.
  if (url.hostname.indexOf("script.google") !== -1 ||
      url.hostname.indexOf("googleusercontent") !== -1) return;

  var milikSendiri = url.origin === self.location.origin;
  var huruf = url.hostname.indexOf("fonts.googleapis.com") !== -1 ||
              url.hostname.indexOf("fonts.gstatic.com") !== -1;
  if (!milikSendiri && !huruf) return;

  // Tampilkan dari simpanan lebih dulu (cepat & tahan offline),
  // sambil diam-diam mengambil versi baru untuk pembukaan berikutnya.
  e.respondWith(
    caches.match(req).then(function (tersimpan) {
      var jaringan = fetch(req).then(function (res) {
        if (res && res.ok) {
          var salinan = res.clone();
          caches.open(VERSI).then(function (c) { c.put(req, salinan); });
        }
        return res;
      }).catch(function () { return tersimpan; });
      return tersimpan || jaringan;
    })
  );
});
