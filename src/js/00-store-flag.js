    /* نسخهٔ فروشگاه بازار: بروزرسانی داخلی (دانلود APK) و هر درخواست اینترنتی به‌جز صدا به متن خاموش است.
       شناسهٔ بسته هنوز قطعی نیست (جایگزین شود). */
    var HK_STORE = true;
    var HK_STORE_PKG = 'ir.hesabketab.app';
    function hkStoreOpenUpdate() {
      var u = 'bazaar://details?id=' + HK_STORE_PKG;
      try { window.open(u, '_system'); } catch (e) { try { location.href = u; } catch (e2) {} }
      try { showToast('صفحهٔ نرم‌افزار در بازار باز می‌شود'); } catch (e3) {}
    }
