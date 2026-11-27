package com.worldwalker.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.FrameLayout;
import org.godotengine.godot.Godot;
import org.godotengine.godot.plugin.GodotPlugin;
import org.godotengine.godot.plugin.UsedByGodot;
import java.io.ByteArrayInputStream;

/** Offline-only Android host. Rules and UI are the unmodified player web build. */
public final class WorldwalkerWeb extends GodotPlugin {
 private WebView web;
 private static final String ORIGIN="https://worldwalker.local/";
 public WorldwalkerWeb(Godot godot){super(godot);}
 @Override public String getPluginName(){return "WorldwalkerWeb";}
 @UsedByGodot public void openGame(){getActivity().runOnUiThread(()->{
  if(web!=null)return;
  Activity a=getActivity();
  web=new WebView(a);
  web.setBackgroundColor(Color.rgb(10,15,13));
  web.setOverScrollMode(View.OVER_SCROLL_NEVER);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setMediaPlaybackRequiresUserGesture(false);
  s.setSupportZoom(false);s.setTextZoom(100);
  s.setUseWideViewPort(true);s.setLoadWithOverviewMode(true);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.addJavascriptInterface(new Host(),"WorldwalkerNative");
  web.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    Uri u=req.getUrl();
    if("https".equals(u.getScheme())&&"worldwalker.local".equals(u.getHost())&&"/index.html".equals(u.getPath())){
     try{return new WebResourceResponse("text/html","UTF-8",a.getAssets().open("web/index.html"));}catch(Exception e){android.util.Log.e("Worldwalker","Missing bundled game",e);}
    }
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !r.getUrl().toString().equals(ORIGIN+"index.html");}
   @Override public void onPageFinished(WebView v,String url){android.util.Log.i("Worldwalker","Player page loaded");}
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onJsConfirm(WebView v,String url,String message,JsResult result){
    new AlertDialog.Builder(a).setMessage(message).setPositiveButton(android.R.string.ok,(d,w)->result.confirm()).setNegativeButton(android.R.string.cancel,(d,w)->result.cancel()).setOnCancelListener(d->result.cancel()).show();return true;
   }
   @Override public boolean onConsoleMessage(ConsoleMessage m){android.util.Log.d("WorldwalkerJS",m.message()+" @"+m.lineNumber());return true;}
  });
  FrameLayout root=a.findViewById(android.R.id.content);
  root.addView(web,new FrameLayout.LayoutParams(-1,-1));
  if(Build.VERSION.SDK_INT>=28){web.setOnApplyWindowInsetsListener((v,insets)->{
   android.view.DisplayCutout cut=insets.getDisplayCutout();
   FrameLayout.LayoutParams lp=(FrameLayout.LayoutParams)v.getLayoutParams();
   int l=cut==null?0:cut.getSafeInsetLeft(),r=cut==null?0:cut.getSafeInsetRight(),t=cut==null?0:cut.getSafeInsetTop(),d=cut==null?0:cut.getSafeInsetBottom();
   if(lp.leftMargin!=l||lp.rightMargin!=r||lp.topMargin!=t||lp.bottomMargin!=d){lp.setMargins(l,t,r,d);v.setLayoutParams(lp);}return insets;
  });web.requestApplyInsets();}
  immersive();web.loadUrl(ORIGIN+"index.html");
 });}
 private void immersive(){
  Activity a=getActivity();
  if(Build.VERSION.SDK_INT>=30){WindowInsetsController c=a.getWindow().getInsetsController();if(c!=null){c.hide(WindowInsets.Type.systemBars());c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);}}
  else a.getWindow().getDecorView().setSystemUiVisibility(5894);
 }
 public final class Host {
  @JavascriptInterface public void exit(){getActivity().runOnUiThread(()->getActivity().finish());}
  @JavascriptInterface public void fullscreen(){getActivity().runOnUiThread(()->immersive());}
 }
 @Override public void onMainPause(){if(web!=null)web.evaluateJavascript("window.WorldwalkerAndroid?.suspend()",r->{if(web!=null)web.onPause();});}
 @Override public void onMainResume(){if(web!=null){web.onResume();immersive();}}
 @Override public boolean onMainBackPressed(){if(web!=null){web.evaluateJavascript("window.WorldwalkerAndroid?.back()",null);return true;}return false;}
 @Override public void onMainDestroy(){if(web!=null){((FrameLayout)web.getParent()).removeView(web);web.destroy();web=null;}}
}
