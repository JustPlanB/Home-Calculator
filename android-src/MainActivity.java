package ir.qero.app;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.content.pm.PackageManager;
import android.view.MotionEvent;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.splashscreen.SplashScreenViewProvider;

public class MainActivity extends BridgeActivity {
  /* ---------- اسپلش Qero (۱.۴.۸۵): فقط اسپلش سیستمی AndroidX، بی پردهٔ دوم -------------------------------------------
     ۱) تا «رابط ساخته شد» (HkSys.appReady از صفحه، یا پایان بارگذاری صفحه) شرط نگه‌داشتن برقرار است. این مرحله به رسم وابسته نیست
        (فقط ریسمان جاوااسکریپت)، پس بن‌بست رسم ندارد؛ شرط نگه‌داشتن رسم محتوا را عقب می‌اندازد.
     ۲) پس از آزاد شدن، اسپلش سیستمی خودش تا اولین رسم می‌ماند و listener خروج را صدا می‌زند. اینجا اسپلش را برنمی‌داریم تا
        WebView فریم بصری آماده بدهد (postVisualStateCallback؛ اکنون رسم جریان دارد) و بعد remove() = کات بدون محو.
     بدون تایمر و تأخیر ثابت. ورود بدون ساخت Activity جدید (Home/Recents/ویجت با Activity زنده) اسپلش سیستمی ندارد. */
  private volatile boolean hkUiReady=false;
  private SplashScreenViewProvider hkSplashView;
  private long hkVsId=0;
  private boolean hkAnimDone=false, hkVisualDone=false;
  /* ۱.۴.۸۵ (علت ریشه‌ای ویدیوهای ۱.۴.۸۳ تا ۱.۴.۸۵): setKeepOnScreenCondition پیش از super.onCreate از Activity.findViewById استفاده می‌کند؛
     در آن لحظه تم هنوز تم اسپلش (غیر AppCompat) است و AppCompatActivity استثنا می‌دهد؛ catch آن را می‌بلعید و نه شرط نگه‌داشتن
     و نه listener خروج هرگز نصب نمی‌شد (اسپلش با اولین رسم و محو پیش‌فرض می‌رفت، AVD هم پنهان پشت انیمیشن باز شدن پنجره تمام می‌شد).
     اکنون installSplashScreen پیش از super.onCreate، و هر دو تنظیم پس از super.onCreate (تم AppCompat و محتوا آماده) و جدا از هم. */
  private static void hkLog(String m){ try{ android.util.Log.i("QeroSplash", m); }catch(Throwable ignored){} }
  /** ریسمان JavaBridge: فقط post به Main */
  public class HkSysBridge {
    @JavascriptInterface public int sdk(){ return Build.VERSION.SDK_INT; }
    @JavascriptInterface public boolean sysSplash(){ return true; }        /* اندروید اسپلش را خودش دارد؛ اسپلش وب خاموش */
    @JavascriptInterface public void appReady(){ hkLog("appReady from page"); hkUiReady=true; }        /* رابط اصلی ساخته شد (یک‌بار؛ تکراری بی‌اثر) */
  }
  private void hkSplashRemove(){
    SplashScreenViewProvider p=hkSplashView; hkSplashView=null;
    if(p!=null){
      try{ p.remove(); }catch(Exception ignored){}
      hkLog("system splash removed; telling page to start its animation");
      try{ WebView wv=(getBridge()!=null)?getBridge().getWebView():null; if(wv!=null) wv.evaluateJavascript("if(window.hkSplashGo)hkSplashGo()",null); }catch(Throwable ignored){}
    }
  }
  private void hkSplashExit(final SplashScreenViewProvider p){
    /* اولین رسم انجام شده؛ اسپلش را تا فریم آمادهٔ WebView نگه می‌داریم */
    WebView wv=(getBridge()!=null)?getBridge().getWebView():null;
    if(wv==null || isFinishing()){ try{ p.remove(); }catch(Exception ignored){} return; }
    hkSplashView=p; hkAnimDone=true; hkVisualDone=false;
    hkSplashFit(p,wv);
    hkLog("exit listener called; starting logo animation + waiting for visual state");
    try{
      wv.postVisualStateCallback(++hkVsId,new WebView.VisualStateCallback(){ @Override public void onComplete(long id){ hkLog("visual state complete"); hkFrames(3,new Runnable(){ @Override public void run(){ hkVisualDone=true; hkSplashTry(); } }); } }); /* پس از این پیام ۲ فریم صفحهٔ خالی دیده شد؛ سه فریم رسم رویدادی صبر می‌کنیم */
    }catch(Exception e){ hkLog("postVisualStateCallback failed: "+e); hkVisualDone=true; hkSplashTry(); }
  }
  /** n فریم رسم (Choreographer) را صبر می‌کند، بدون زمان ثابت */
  private void hkFrames(final int n, final Runnable r){
    final android.view.View v=getWindow().getDecorView();
    if(n<=0 || !v.isAttachedToWindow()){ r.run(); return; }
    v.postOnAnimation(new Runnable(){ @Override public void run(){ hkFrames(n-1,r); } });
    v.invalidate();
  }
  /** خود اسپلش سیستمی را به تصویر می‌کشد و کادر پیکسل‌های سبز لوگو را (px CSS نسبت به WebView) به صفحه می‌دهد؛ صفحه لوگویش را دقیقاً روی آن می‌نشاند */
  private void hkSplashFit(SplashScreenViewProvider p, WebView wv){
    try{
      android.view.View sv=p.getView(); int w=sv.getWidth(), h=sv.getHeight(); if(w<=0||h<=0) return;
      final float sc=0.5f; int bw=(int)(w*sc), bh=(int)(h*sc);
      android.graphics.Bitmap bmp=android.graphics.Bitmap.createBitmap(bw,bh,android.graphics.Bitmap.Config.ARGB_8888);
      android.graphics.Canvas cv=new android.graphics.Canvas(bmp); cv.scale(sc,sc); sv.draw(cv);
      int[] px=new int[bw*bh]; bmp.getPixels(px,0,bw,0,0,bw,bh); bmp.recycle();
      int x0=bw,x1=-1,y0=bh;
      for(int y=0;y<bh;y++){ int o=y*bw; for(int x=0;x<bw;x++){ int c=px[o+x]; int r=(c>>16)&255, g=(c>>8)&255, bl=c&255; if(g>180 && r>120 && bl<90 && g-bl>120){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; } } }
      if(x1<0){ hkLog("fit: no logo pixels found"); return; }
      int[] a=new int[2], b=new int[2]; sv.getLocationOnScreen(a); wv.getLocationOnScreen(b);
      float d=getResources().getDisplayMetrics().density; if(d<=0) return;
      float l=(x0/sc+a[0]-b[0])/d, t=(y0/sc+a[1]-b[1])/d, ww=((x1-x0)/sc)/d;
      hkLog("fit: logo box css px left="+l+" top="+t+" width="+ww);
      wv.evaluateJavascript("if(window.hkSplashFit)hkSplashFit("+l+","+t+","+ww+")",null);
    }catch(Throwable t){ hkLog("fit failed: "+t); }
  }
  private void hkSplashTry(){ if(hkSplashView!=null && hkAnimDone && hkVisualDone){ hkLog("removing splash (cut)"); hkSplashRemove(); } }
  /** پیش از بارگذاری صفحه: HkSys باید پیش از loadUrl نصب شود (نصب پس از loadUrl در قرارداد WebView تضمین نشده است) */
  @Override protected void load(){
    try{ WebView wv=(WebView)findViewById(getResources().getIdentifier("webview","id",getPackageName())); if(wv!=null) wv.addJavascriptInterface(new HkSysBridge(),"HkSys"); }catch(Exception ignored){}
    super.load();
  }
  @Override public void onCreate(Bundle savedInstanceState){
    SplashScreen sp=null;
    try{ sp=SplashScreen.installSplashScreen(this); }catch(Throwable t){ hkLog("installSplashScreen failed: "+t); }
    bridgeBuilder.addWebViewListener(new WebViewListener(){
      @Override public void onPageLoaded(WebView v){ hkLog("page loaded"); hkUiReady=true; }                /* پشتیبان اگر صفحه appReady نفرستد (بوت همگام پیش از load تمام می‌شود) */
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d){ hkUiReady=true; runOnUiThread(new Runnable(){ @Override public void run(){ hkSplashRemove(); } }); return false; }
    });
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
    if(sp!=null){
      try{ sp.setKeepOnScreenCondition(new SplashScreen.KeepOnScreenCondition(){ @Override public boolean shouldKeepOnScreen(){ return !hkUiReady; } }); }catch(Throwable t){ hkLog("setKeepOnScreenCondition failed: "+t); }
      try{ sp.setOnExitAnimationListener(new SplashScreen.OnExitAnimationListener(){ @Override public void onSplashScreenExit(SplashScreenViewProvider p){ hkSplashExit(p); } }); }catch(Throwable t){ hkLog("setOnExitAnimationListener failed: "+t); }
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
  /* اگر پنجره پیش از آماده شدن دیده نشود (Home/خروج)، اسپلش نگه داشته نمی‌شود */
  @Override public void onStop(){ super.onStop(); hkUiReady=true; hkSplashRemove(); }
  @Override public void onDestroy(){ hkUiReady=true; hkSplashRemove(); super.onDestroy(); }
  @Override public void onNewIntent(android.content.Intent intent){
    super.onNewIntent(intent);
    try{ HkRemindersPlugin.saveTarget(this,intent); }catch(Exception ignored){}
    try{ if(HkMediaPlugin.captureShared(this,intent) && getBridge()!=null) getBridge().triggerWindowJSEvent("hkShareAttach"); }catch(Exception ignored){}
    try{ if(NativeFileExportPlugin.captureOpened(this,intent) && getBridge()!=null) getBridge().triggerWindowJSEvent("hkFileOpened"); }catch(Exception ignored){}
  }
}
