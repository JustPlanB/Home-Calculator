package ir.qero.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.Bundle;
import android.widget.RemoteViews;

/** ویجت حساب‌ها: موجودی هر حساب بانکی (کارت) جدا + خرج امروز */
public class HkWidgetAccountsProvider extends AppWidgetProvider {
  @Override public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids){ for(int id: ids) render(ctx, mgr, id); }
  @Override public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle o){ render(ctx, mgr, id); }
  @Override public void onDeleted(Context ctx, int[] ids){ HkWidgetDraw.forget(ctx, ids); }
  static void refreshAll(Context ctx){
    try{
      AppWidgetManager mgr=AppWidgetManager.getInstance(ctx);
      int[] ids=mgr.getAppWidgetIds(new ComponentName(ctx, HkWidgetAccountsProvider.class));
      for(int id: ids) render(ctx, mgr, id);
    }catch(Exception ignored){}
  }
  /** ۱.۴.۷۱: ساخت خود ویجت جدا از نشاندن آن، تا پیش‌نمایش زندهٔ فهرست ویجت‌ها هم همین را بگیرد */
  static RemoteViews build(Context ctx, AppWidgetManager mgr, int id) throws Exception {
      HkWidgetDraw.Data d=HkWidgetDraw.load(ctx, id);
      float[] sz=HkWidgetDraw.size(ctx, mgr, id, 250, 200);
      RemoteViews v=new RemoteViews(ctx.getPackageName(), R.layout.hk_widget);
      v.setInt(R.id.hk_w_root,"setBackgroundResource", HkWidgetDraw.bgRes(ctx, d.light, d.alpha));
      v.setImageViewBitmap(R.id.hk_w_img, HkWidgetDraw.accounts(ctx, (int)sz[0], (int)sz[1], sz[2], d));
      v.setOnClickPendingIntent(R.id.hk_w_root, HkWidgetProvider.openApp(ctx, false));
      HkWidgetProvider.applyEye(ctx, v, R.id.hk_w_eye, d);
      return v;
  }
  static void render(Context ctx, AppWidgetManager mgr, int id){
    try{ mgr.updateAppWidget(id, build(ctx, mgr, id)); }catch(Exception ignored){}
  }
}
