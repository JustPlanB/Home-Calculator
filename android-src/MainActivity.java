package ir.qero.app;

import android.Manifest;
import android.os.Build;
import android.os.Bundle;
import android.content.pm.PackageManager;
import android.view.MotionEvent;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  public static class HkSysBridge { @JavascriptInterface public int sdk(){ return Build.VERSION.SDK_INT; } }
  @Override public void onCreate(Bundle savedInstanceState){
    final long hkT0=android.os.SystemClock.uptimeMillis();
    registerPlugin(BankSmsPlugin.class);
    registerPlugin(NativeFileExportPlugin.class);
    registerPlugin(AppLockPlugin.class);
    registerPlugin(AppChromePlugin.class);
    registerPlugin(HkRemindersPlugin.class);
    registerPlugin(HkSpeechPlugin.class);
    registerPlugin(HkUpdaterPlugin.class);
    registerPlugin(HkWidgetPlugin.class);
    registerPlugin(HkMediaPlugin.class);
    super.onCreate(savedInstanceState);
    /* ۱.۴.۷۴: صفحه می‌پرسد اندروید چندم است: ۱۲+ اسپلش سیستمی دارد و اسپلش وب در شروع سرد نمی‌آید (window.HkSys.sdk()) */
    try{ if(getBridge()!=null && getBridge().getWebView()!=null) getBridge().getWebView().addJavascriptInterface(new HkSysBridge(),"HkSys"); }catch(Exception ignored){}
    /* ۱.۴.۷۴: اسپلش سیستمی (Qero، ۰٫۸ ثانیه، اندروید ۱۲+) تا پایان انیمیشن می‌ماند؛ فقط شروع سرد؛ اگر برنامه زودتر آماده شد، نیمه‌کاره بریده نشود */
    if(Build.VERSION.SDK_INT>=31 && savedInstanceState==null){
      try{
        final android.view.View hkC=findViewById(android.R.id.content);
        /* ۱.۴.۷۷: انیمیشن اسپلش از لحظهٔ ساخته شدن فرایند شروع می‌شود، نه از onCreate؛ پایان را از آغاز فرایند حساب کن تا لوگوی ثابت بعد از انیمیشن معطل نماند */
        long hkPs=android.os.Process.getStartUptimeMillis();
        final long hkEnd=(hkT0-hkPs<5000)? Math.max(hkT0,hkPs+800+60) : hkT0+800;
        hkC.getViewTreeObserver().addOnPreDrawListener(new android.view.ViewTreeObserver.OnPreDrawListener(){
          @Override public boolean onPreDraw(){
            long left=hkEnd-android.os.SystemClock.uptimeMillis();
            if(left<=0){ hkC.getViewTreeObserver().removeOnPreDrawListener(this); return true; }
            hkC.postDelayed(new Runnable(){ @Override public void run(){ hkC.invalidate(); } }, left);
            return false;
          }
        });
      }catch(Exception ignored){}
    }
    try{ HkMediaPlugin.captureShared(this,getIntent()); }catch(Exception ignored){}
    try{ NativeFileExportPlugin.captureOpened(this,getIntent()); }catch(Exception ignored){}
    // پیش از بارگذاری صفحه: زمینهٔ تیرهٔ پیش‌فرض نرم‌افزار پشت نوارهای سیستم (جلوگیری از نوار سفید)
    try{ AppChromePlugin.apply(this, android.graphics.Color.parseColor("#1b1b1b"), false); }catch(Exception ignored){}
    /* نسخهٔ بازار: هیچ دسترسی‌ای هنگام باز شدن خودکار خواسته نمی‌شود؛ پنجرهٔ توضیح در نرم‌افزار می‌آید و بعد از موافقت کاربر درخواست می‌شود */
    try{ HkRemindersPlugin.saveTarget(this,getIntent()); }catch(Exception ignored){}
  }
  /* ۱.۴.۱۰: دکمهٔ کناری قلم (S Pen) یا سرِ پاک‌کن: WebView وضعیت دکمه را همیشه به صفحه نمی‌رساند (S24/S26 Ultra)؛
     وضعیتش از لمس و شناور شدنِ قلم خوانده و به صورت window.__hkPenBtn به صفحه داده می‌شود (پاک‌کنِ دست‌نویس) */
  private boolean hkPenBtn=false;
  private void hkPenTrack(MotionEvent ev){
    try{
      if(ev==null||ev.getPointerCount()<1) return;
      int tt=ev.getToolType(0);
      boolean stylus=(tt==MotionEvent.TOOL_TYPE_STYLUS||tt==MotionEvent.TOOL_TYPE_ERASER);
      int act=ev.getActionMasked();
      boolean end=(act==MotionEvent.ACTION_UP||act==MotionEvent.ACTION_CANCEL||act==MotionEvent.ACTION_HOVER_EXIT);
      boolean b=!end && stylus && (tt==MotionEvent.TOOL_TYPE_ERASER || (ev.getButtonState()&(MotionEvent.BUTTON_STYLUS_PRIMARY|MotionEvent.BUTTON_STYLUS_SECONDARY))!=0);
      if(b!=hkPenBtn){
        hkPenBtn=b;
        if(getBridge()!=null && getBridge().getWebView()!=null){
          getBridge().getWebView().evaluateJavascript("window.__hkPenBtn="+(b?"true":"false")+";",null);
        }
      }
    }catch(Exception ignored){}
  }
  /* ۱.۴.۱۱: با دکمهٔ کناریِ قلم نگه‌داشته، WebView لمس را «کلیک راست» می‌گیرد و حرکت‌ها نمی‌رسند؛ لمسِ قلمِ دکمه‌دار را به
     «سرِ پاک‌کنِ قلم» (TOOL_TYPE_ERASER، بی وضعیت دکمه) تبدیل می‌کنیم تا صفحه pointerdown/move عادی با buttons=32 بگیرد (پاک‌کن) */
  private MotionEvent hkPenEraserCopy(MotionEvent ev){
    try{
      int n=ev.getPointerCount();
      if(n<1 || ev.getToolType(0)!=MotionEvent.TOOL_TYPE_STYLUS) return ev;
      if((ev.getButtonState()&(MotionEvent.BUTTON_STYLUS_PRIMARY|MotionEvent.BUTTON_STYLUS_SECONDARY))==0) return ev;
      MotionEvent.PointerProperties[] pp=new MotionEvent.PointerProperties[n];
      MotionEvent.PointerCoords[] pc=new MotionEvent.PointerCoords[n];
      for(int i=0;i<n;i++){
        pp[i]=new MotionEvent.PointerProperties(); ev.getPointerProperties(i,pp[i]);
        if(pp[i].toolType==MotionEvent.TOOL_TYPE_STYLUS) pp[i].toolType=MotionEvent.TOOL_TYPE_ERASER;
        pc[i]=new MotionEvent.PointerCoords(); ev.getPointerCoords(i,pc[i]);
      }
      return MotionEvent.obtain(ev.getDownTime(),ev.getEventTime(),ev.getAction(),n,pp,pc,ev.getMetaState(),0,ev.getXPrecision(),ev.getYPrecision(),ev.getDeviceId(),ev.getEdgeFlags(),ev.getSource(),ev.getFlags());
    }catch(Exception e){ return ev; }
  }
  @Override public boolean dispatchTouchEvent(MotionEvent ev){
    hkPenTrack(ev);
    MotionEvent use=hkPenEraserCopy(ev);
    boolean r=super.dispatchTouchEvent(use);
    if(use!=ev){ try{ use.recycle(); }catch(Exception ignored){} }
    return r;
  }
  @Override public boolean dispatchGenericMotionEvent(MotionEvent ev){ hkPenTrack(ev); return super.dispatchGenericMotionEvent(ev); }
  @Override public void onNewIntent(android.content.Intent intent){
    super.onNewIntent(intent);
    try{ if(intent!=null && intent.getBooleanExtra("hkSplash",false) && getBridge()!=null && getBridge().getWebView()!=null) getBridge().getWebView().evaluateJavascript("window.hkSplashPlay&&window.hkSplashPlay();",null); }catch(Exception ignored){}
    try{ HkRemindersPlugin.saveTarget(this,intent); }catch(Exception ignored){}
    try{ if(HkMediaPlugin.captureShared(this,intent) && getBridge()!=null) getBridge().triggerWindowJSEvent("hkShareAttach"); }catch(Exception ignored){}
    try{ if(NativeFileExportPlugin.captureOpened(this,intent) && getBridge()!=null) getBridge().triggerWindowJSEvent("hkFileOpened"); }catch(Exception ignored){}
  }
}
