package ir.qero.app;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.content.pm.PackageManager;
import android.view.Choreographer;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.widget.FrameLayout;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.splashscreen.SplashScreenViewProvider;

public class MainActivity extends BridgeActivity {
  /* ---------- اسپلش Qero (۱.۴.۸۰): PREPARE ← READY ← GO؛ همهٔ وضعیت فقط روی Main ---------- */
  private static final int S_IDLE=0, S_ARMED=1, S_COVERED=2, S_RELEASING=3, S_PLAYING=4;
  private int hkS=S_IDLE, hkTok=0, hkSeq=0;
  private boolean hkStopped=false, hkInCreate=false, hkPlaySent=false;
  private FrameLayout hkCover;
  /* ۱.۴.۸۲/۸۳: اسپلش سیستمی با لوگوی Qero، بعد پردهٔ بومی هم‌شکل (لوگوی متحرک روی #1B1B1B) تا اولین فریم واقعی صفحه (HkSys.appShown)؛ بعد کات.
     بدون پرده، پس از بسته شدن اسپلش سیستم تا رسم اولین فریم WebView صفحهٔ تیرهٔ خالی دیده می‌شد */
  private FrameLayout hkBoot;
  private final Handler hkH=new Handler(Looper.getMainLooper());
  /** ریسمان JavaBridge: فقط post به Main (هیچ فیلدی مستقیم لمس نمی‌شود) */
  public class HkSysBridge {
    @JavascriptInterface public int sdk(){ return Build.VERSION.SDK_INT; }
    @JavascriptInterface public boolean sysSplash(){ return true; }
    @JavascriptInterface public void appShown(){ hkH.post(new Runnable(){ @Override public void run(){ hkBootOff(); } }); }   /* اولین فریم صفحه رسم شد */   /* اسپلش سیستمی کار می‌کند؛ اسپلش وب و پردهٔ بومی غیرفعال */
    @JavascriptInterface public void arm(final int a){ /* ۱.۴.۸۲: با Back فعالیت بسته می‌شود؛ پردهٔ بازگشت لازم نیست */ }
    @JavascriptInterface public void splashReady(final int t){ hkH.post(new Runnable(){ @Override public void run(){ hkOnReady(t); } }); }
    @JavascriptInterface public void splashStarted(final int t){ hkH.post(new Runnable(){ @Override public void run(){ hkOnStarted(t); } }); }
    @JavascriptInterface public void splashDone(final int t){ hkH.post(new Runnable(){ @Override public void run(){ hkOnDone(t); } }); }
  }
  private void hkJs(String js){ try{ if(getBridge()!=null && getBridge().getWebView()!=null) getBridge().getWebView().evaluateJavascript(js,null); }catch(Exception ignored){} }
  private void hkJsPlay(){ hkJs("window.hkSplashPlay&&window.hkSplashPlay("+hkTok+")"); }
  private boolean hkWaiting(){ return hkS==S_COVERED || hkS==S_RELEASING; }
  private void hkCoverOn(){
    if(hkInCreate || hkS!=S_ARMED || hkCover!=null || getBridge()==null) return;
    hkS=S_COVERED; hkTok=++hkSeq; hkPlaySent=false;
    hkCover=new FrameLayout(this); hkCover.setBackgroundColor(0xFF1B1B1B); hkCover.setClickable(true);
    ((ViewGroup)findViewById(android.R.id.content)).addView(hkCover,new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
    final int t=hkTok;
    hkH.postDelayed(new Runnable(){ @Override public void run(){ hkProbe(t); } },700);                                       /* نگهبان: پروب */
    hkH.postDelayed(new Runnable(){ @Override public void run(){ if(t==hkTok && hkWaiting()) hkFailOpen("cap"); } },2500);   /* سقف مطلق: فقط محافظ */
  }
  private void hkBootOn(){
    try{
      FrameLayout f=new FrameLayout(this); f.setBackgroundColor(0xFF1B1B1B); f.setClickable(true);
      android.widget.ImageView iv=new android.widget.ImageView(this);
      iv.setImageResource(R.drawable.hk_splash_icon);
      int px=Math.round(288*getResources().getDisplayMetrics().density);
      f.addView(iv,new FrameLayout.LayoutParams(px,px,android.view.Gravity.CENTER));
      ((ViewGroup)getWindow().getDecorView()).addView(f,new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
      hkBoot=f;
      try{ android.graphics.drawable.Drawable d=iv.getDrawable(); if(d instanceof android.graphics.drawable.Animatable) ((android.graphics.drawable.Animatable)d).start(); }catch(Throwable ignored){}
      hkH.postDelayed(new Runnable(){ @Override public void run(){ hkBootOff(); } },3500);   /* سقف محافظ */
    }catch(Throwable ignored){}
  }
  private void hkBootOff(){
    if(hkBoot==null) return;
    try{ ((ViewGroup)hkBoot.getParent()).removeView(hkBoot); }catch(Throwable ignored){}
    hkBoot=null;
  }
  private void hkCoverOff(){
    if(hkCover==null) return;
    try{ ((ViewGroup)hkCover.getParent()).removeView(hkCover); }catch(Exception ignored){}
    hkCover=null;
  }
  private void hkFailOpen(String why){
    Log.w("QeroSplash","failsafe:"+why);
    try{ android.content.SharedPreferences p=getSharedPreferences("hk_splash",MODE_PRIVATE); p.edit().putInt("failsafe",p.getInt("failsafe",0)+1).apply(); }catch(Exception ignored){}
    hkCoverOff(); hkS=S_IDLE; hkTok=0;
  }
  private void hkOnReady(final int t){
    if(t!=hkTok || hkS!=S_COVERED) return;
    hkS=S_RELEASING;
    Choreographer.getInstance().postFrameCallback(new Choreographer.FrameCallback(){ @Override public void doFrame(long a){
      Choreographer.getInstance().postFrameCallback(new Choreographer.FrameCallback(){ @Override public void doFrame(long b){
        if(t!=hkTok || hkS!=S_RELEASING) return;      /* Fallback یا خروج اضطراری جلو افتاده است */
        hkCoverOff(); hkS=S_PLAYING; hkPlayGuard(t);
        hkJs("window.hkSplashGo&&window.hkSplashGo("+t+")");
      }});
    }});
  }
  private void hkOnStarted(int t){                       /* شروع از Fallback جاوااسکریپت یا پروب «go» */
    if(t!=hkTok || !hkWaiting()) return;
    hkCoverOff(); hkS=S_PLAYING; hkPlayGuard(t);
  }
  private void hkOnDone(int t){
    if(t!=hkTok || hkS==S_IDLE) return;                  /* تکراری یا قدیمی: رد */
    hkCoverOff(); hkS=S_IDLE; hkTok=0;
  }
  private void hkPlayGuard(final int t){                 /* اگر splashDone نیامد، وضعیت قفل نماند */
    hkH.postDelayed(new Runnable(){ @Override public void run(){ if(t==hkTok && hkS==S_PLAYING){ Log.w("QeroSplash","failsafe:playing"); hkS=S_IDLE; hkTok=0; } } },3000);
  }
  private void hkProbe(final int t){
    if(t!=hkTok || !hkWaiting()) return;
    final boolean[] answered={false};
    try{
      getBridge().getWebView().evaluateJavascript("window.hkSplashState?window.hkSplashState():'nojs'",new android.webkit.ValueCallback<String>(){ @Override public void onReceiveValue(String v){
        answered[0]=true;
        if(t!=hkTok || !hkWaiting()) return;
        String s=(v==null)?"":v.replace("\"","");
        if("idle".equals(s)){ if(hkS==S_COVERED) hkJsPlay(); hkProbeLater(t); }
        else if("prepare".equals(s)){ hkProbeLater(t); }
        else if("ready".equals(s)){ if(hkS==S_COVERED) hkOnReady(t); }
        else if("go".equals(s) || "fading".equals(s)){ hkOnStarted(t); }
        else hkFailOpen("nojs:"+s);
      }});
    }catch(Exception e){ hkFailOpen("probe-ex"); return; }
    hkH.postDelayed(new Runnable(){ @Override public void run(){ if(!answered[0] && t==hkTok && hkWaiting()) hkFailOpen("probe-timeout"); } },400);
  }
  private void hkProbeLater(final int t){ hkH.postDelayed(new Runnable(){ @Override public void run(){ hkProbe(t); } },600); }
  private void hkLeave(){                                /* onStop: پنجره دیگر دیده نمی‌شود؛ ARMED دست‌نخورده می‌ماند */
    if(hkWaiting() || hkS==S_PLAYING){
      int t=hkTok; hkCoverOff(); hkS=S_IDLE; hkTok=0;
      hkJs("window.hkSplashAbort&&window.hkSplashAbort("+t+")");
    }
  }
  private void hkWidgetSplash(){                         /* لمس ویجت */
    if(true) return;                                     /* ۱.۴.۸۲: ورود از ویجت با برنامهٔ بسته = شروع تازه با اسپلش سیستمی؛ برنامهٔ زنده بی اسپلش */
    if(hkS!=S_IDLE && hkS!=S_ARMED) return;              /* COVERED / RELEASING / PLAYING: نادیده */
    if(hkS==S_IDLE) hkS=S_ARMED;
    if(hkStopped) return;                                /* onRestart/onStart پوشش می‌دهد و onResume پخش می‌کند */
    hkCoverOn();
    if(hkS==S_COVERED){ hkPlaySent=true; hkJsPlay(); }
  }
  /** پیش از بارگذاری صفحه: HkSys باید پیش از loadUrl نصب شود (نصب پس از loadUrl در قرارداد WebView تضمین نشده است) */
  @Override protected void load(){
    try{ WebView wv=(WebView)findViewById(getResources().getIdentifier("webview","id",getPackageName())); if(wv!=null) wv.addJavascriptInterface(new HkSysBridge(),"HkSys"); }catch(Exception ignored){}
    super.load();
  }
  @Override public void onCreate(Bundle savedInstanceState){
    hkInCreate=true;                                     /* load() داخل super.onCreate خودش onNewIntent(getIntent()) را صدا می‌زند */
    try{
      SplashScreen sp=SplashScreen.installSplashScreen(this);
      sp.setOnExitAnimationListener(new SplashScreen.OnExitAnimationListener(){ @Override public void onSplashScreenExit(SplashScreenViewProvider p){ p.remove(); } });   /* کات، بدون محو؛ پردهٔ بومی همان لحظه جای آن را می‌گیرد */
    }catch(Throwable ignored){}
    bridgeBuilder.addWebViewListener(new WebViewListener(){
      @Override public void onPageStarted(WebView v){ hkH.post(new Runnable(){ @Override public void run(){ if(hkWaiting()) hkFailOpen("reload"); } }); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d){ hkH.post(new Runnable(){ @Override public void run(){ hkFailOpen("renderer-gone"); } }); return false; }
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
    hkInCreate=false;
    hkBootOn();
    /* ۱.۴.۸۰: HkSys در load() و پیش از loadUrl نصب می‌شود؛ اسپلش سیستمی فقط پس‌زمینهٔ تیرهٔ بی‌لوگوست و انیمیشن را اسپلش وب نشان می‌دهد */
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
  /* چرخهٔ عمر اسپلش: Overlay پیش از super (پیش از اولین ترسیم پس از بازگشت)؛ onPause عمداً override نشده (دیالوگ و چندپنجره‌ای) */
  @Override public void onRestart(){ hkCoverOn(); super.onRestart(); }
  @Override public void onStart(){ hkStopped=false; hkCoverOn(); super.onStart(); }
  @Override public void onResume(){ super.onResume(); if(hkS==S_COVERED && !hkPlaySent){ hkPlaySent=true; hkJsPlay(); } }
  @Override public void onStop(){ super.onStop(); hkStopped=true; hkLeave(); }
  @Override public void onDestroy(){ hkH.removeCallbacksAndMessages(null); hkCoverOff(); hkBootOff(); super.onDestroy(); }
  @Override public void onNewIntent(android.content.Intent intent){
    super.onNewIntent(intent);
    try{ if(intent!=null && intent.getBooleanExtra("hkSplash",false)){ intent.removeExtra("hkSplash"); if(!hkInCreate) hkWidgetSplash(); } }catch(Exception ignored){}
    try{ HkRemindersPlugin.saveTarget(this,intent); }catch(Exception ignored){}
    try{ if(HkMediaPlugin.captureShared(this,intent) && getBridge()!=null) getBridge().triggerWindowJSEvent("hkShareAttach"); }catch(Exception ignored){}
    try{ if(NativeFileExportPlugin.captureOpened(this,intent) && getBridge()!=null) getBridge().triggerWindowJSEvent("hkFileOpened"); }catch(Exception ignored){}
  }
}
