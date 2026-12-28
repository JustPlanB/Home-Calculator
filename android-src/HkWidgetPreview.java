package ir.qero.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.widget.RemoteViews;

/** ۱.۴.۷۱: پیش‌نمایش زندهٔ ویجت‌ها در فهرست انتخاب ویجت (اندروید ۱۵ به بعد): همان ویجت با نام حساب‌ها و مبالغ واقعی خود کاربر.
    در نسخه‌های پایین‌تر (یا اگر سیستم نپذیرد) همان عکس ثابت می‌ماند. ویجت ردیف‌ها لیست دارد و همان عکس ثابت را نگه می‌دارد. */
final class HkWidgetPreview {
  private HkWidgetPreview(){}
  static void push(Context ctx){
    if(Build.VERSION.SDK_INT<35) return;
    try{
      AppWidgetManager mgr=AppWidgetManager.getInstance(ctx);
      java.lang.reflect.Method m=AppWidgetManager.class.getMethod("setWidgetPreview", ComponentName.class, int.class, RemoteViews.class);
      /* ۱ = ‎WIDGET_CATEGORY_HOME_SCREEN */
      ComponentName a=new ComponentName(ctx, HkWidgetProvider.class);
      ComponentName b=new ComponentName(ctx, HkWidgetAccountsProvider.class);
      ComponentName c=new ComponentName(ctx, HkWidgetLineProvider.class);
      try{ m.invoke(mgr, a, 1, HkWidgetProvider.build(ctx, mgr, anyId(mgr, a))); }catch(Throwable ignored){}
      try{ m.invoke(mgr, b, 1, HkWidgetAccountsProvider.build(ctx, mgr, anyId(mgr, b))); }catch(Throwable ignored){}
      try{ m.invoke(mgr, c, 1, HkWidgetLineProvider.build(ctx, mgr, anyId(mgr, c))); }catch(Throwable ignored){}
    }catch(Throwable ignored){}
  }
  /** شناسهٔ یکی از ویجت‌های گذاشته‌شده (برای اندازه و ظاهر)؛ اگر نبود ۰ = پیش‌فرض */
  private static int anyId(AppWidgetManager mgr, ComponentName cn){
    try{ int[] ids=mgr.getAppWidgetIds(cn); if(ids!=null && ids.length>0) return ids[0]; }catch(Throwable ignored){}
    return 0;
  }
}
