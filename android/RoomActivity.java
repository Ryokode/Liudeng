package app.liudeng.room;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

public final class RoomActivity extends Activity {
    private static final String PAGE="https://appassets.androidplatform.net/room/index.html";
    private static final int SAVE=10, OPEN=11;
    private WebView web;
    private FrameLayout frame;
    private Button cover;
    private SharedPreferences prefs;
    private CancellationSignal challenge;
    private boolean locked, resumed, immersive;
    private ValueCallback<Uri[]> picker;
    private byte[] export;
    private final ExecutorService writer=Executors.newSingleThreadExecutor();
    private final ExecutorService cloudIO=Executors.newSingleThreadExecutor();
    private WebDAV transfer;
    private String transferId;
    private volatile String replyId;
    private volatile WebDAV.Reply cloudReply;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        prefs=getSharedPreferences("room",MODE_PRIVATE);
        locked=prefs.getBoolean("lock",false);
        frame=new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(20,38,68));
        frame.setOnApplyWindowInsetsListener((v,i)->{
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets b=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(b.left,b.top,b.right,b.bottom);
                return WindowInsets.CONSUMED;
            }
            return i;
        });
        if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(20,38,68));
        web.setSaveEnabled(false);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        frame.addView(web);
        cover=new Button(this);
        cover.setText(tr("留灯  ·  轻触解锁","Liudeng · Tap to unlock"));
        cover.setTextColor(Color.rgb(255,223,165));
        cover.setBackgroundColor(Color.rgb(20,38,68));
        cover.setOnClickListener(v->authenticate(false));
        frame.addView(cover,new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        web.setVisibility(View.INVISIBLE);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        CookieManager.getInstance().setAcceptCookie(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                if(r.isForMainFrame()&&PAGE.equals(r.getUrl().toString())){
                    try{return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}
                    catch(IOException ignored){}
                }
                if(!r.isForMainFrame() && "https".equals(r.getUrl().getScheme())
                    && ("POST".equals(r.getMethod())||"OPTIONS".equals(r.getMethod())))return null;
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(locked||picker!=null||!PAGE.equals(v.getUrl()))return false;
                picker=cb;
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),OPEN);}
                catch(ActivityNotFoundException e){picker=null;cb.onReceiveValue(null);}
                return true;
            }
        });
        web.addJavascriptInterface(new Controls(),"RoomHost");
        web.loadUrl(PAGE);
    }

    private void js(String s){if(!isDestroyed())web.evaluateJavascript(s,null);}
    private void showRoom(){
        if(locked||!resumed)return;
        cover.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        bars(immersive);
        js("window.roomResume?.()");
    }
    private void authenticate(boolean enable){
        if(!resumed||challenge!=null||(!locked&&!enable))return;
        if(!getSystemService(KeyguardManager.class).isDeviceSecure()){
            Toast.makeText(this,tr("请先在系统设置里启用屏幕锁","Set a screen lock in system settings first"),Toast.LENGTH_LONG).show();
            return;
        }
        CancellationSignal signal=new CancellationSignal();
        challenge=signal;
        new BiometricPrompt.Builder(this).setTitle(enable?tr("启用留灯应用锁","Enable app lock"):tr("解锁留灯","Unlock Liudeng"))
            .setDeviceCredentialAllowed(true).build().authenticate(signal,getMainExecutor(),
            new BiometricPrompt.AuthenticationCallback(){
                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result){
                    if(challenge!=signal)return;
                    challenge=null;
                    if(enable)prefs.edit().putBoolean("lock",true).apply();
                    locked=!resumed;
                    showRoom();
                    js("window.roomLockChanged?.()");
                }
                @Override public void onAuthenticationError(int code,CharSequence text){
                    if(challenge==signal)challenge=null;
                }
            });
    }
    private void bars(boolean hide){
        immersive=hide;
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController c=getWindow().getInsetsController();
            if(c==null)return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if(hide)c.hide(WindowInsets.Type.systemBars());else c.show(WindowInsets.Type.systemBars());
        }else getWindow().getDecorView().setSystemUiVisibility(hide?
            View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY:0);
    }
    @Override public void onConfigurationChanged(android.content.res.Configuration config){
        super.onConfigurationChanged(config);
        js("window.roomTheme?.()");
    }
    private String tr(String zh,String en){return prefs.getBoolean("english",false)?en:zh;}
    private void stopCloud(){
        if(transfer!=null)transfer.cancel();
        transfer=null;transferId=null;replyId=null;cloudReply=null;
    }
    private void cloudDone(String id,WebDAV.Reply result){
        // JavaScript receives a fixed-format nonce only. Reply text is data,
        // never source for evaluateJavascript, even if the server is hostile.
        cloudReply=result;replyId=id;
        js("window.roomCloudDone?.('"+id+"')");
    }
    public final class Controls {
        @JavascriptInterface public void startCloud(String id,String url,String auth,String match,String box){
            if(id==null||!id.matches("[a-f0-9]{32}"))return;
            runOnUiThread(()->{
                if(isDestroyed()||locked||!resumed||!PAGE.equals(web.getUrl()))return;
                if(transfer!=null){cloudDone(id,new WebDAV.Reply(0));return;}
                WebDAV pending=new WebDAV();
                transfer=pending;transferId=id;
                cloudIO.execute(()->{
                    WebDAV.Reply response=pending.run(url,auth,match,box);
                    runOnUiThread(()->{
                        if(transfer!=pending)return;
                        transfer=null;transferId=null;
                        if(!isDestroyed()&&!locked&&resumed&&PAGE.equals(web.getUrl()))cloudDone(id,response);
                    });
                });
            });
        }
        @JavascriptInterface public void cancelCloud(String id){
            runOnUiThread(()->{if(id!=null&&(id.equals(transferId)||id.equals(replyId)))stopCloud();});
        }
        @JavascriptInterface public String takeCloud(String id){
            if(id==null||!id.equals(replyId))return "";
            WebDAV.Reply result=cloudReply;
            replyId=null;cloudReply=null;
            if(result==null)return "";
            try{
                return new org.json.JSONObject().put("status",result.status).put("tag",result.tag)
                    .put("box",result.box).toString();
            }catch(org.json.JSONException ignored){return "";}
        }
        @JavascriptInterface public void setEnglish(boolean value){
            prefs.edit().putBoolean("english",value).apply();
            runOnUiThread(()->cover.setText(tr("留灯  ·  轻触解锁","Liudeng · Tap to unlock")));
        }
        @JavascriptInterface public void paper(String value,boolean dark){
            if(value==null||!value.matches("#[0-9a-fA-F]{6}"))return;
            final int color=Color.parseColor(value);
            runOnUiThread(()->{
                if(isDestroyed())return;
                frame.setBackgroundColor(color);
                web.setBackgroundColor(color);
                if(Build.VERSION.SDK_INT>=30){
                    WindowInsetsController c=getWindow().getInsetsController();
                    int flags=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                             |WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    if(c!=null)c.setSystemBarsAppearance(dark?0:flags,flags);
                }
            });
        }
        @JavascriptInterface public String accent(boolean dark){
            if(android.os.Build.VERSION.SDK_INT<31)return "";
            int id=dark ? android.R.color.system_accent1_200 : android.R.color.system_accent1_700;
            return String.format(java.util.Locale.ROOT,"#%06x",getColor(id)&0xffffff);
        }
        @JavascriptInterface public boolean night(){
            return (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        }
        @JavascriptInterface public boolean protectedRoom(){return prefs.getBoolean("lock",false);}
        @JavascriptInterface public void lockSetting(){
            runOnUiThread(()->{
                if(locked||!resumed)return;
                if(!protectedRoom())authenticate(true);
                else new AlertDialog.Builder(RoomActivity.this).setMessage(tr("关闭应用锁？收藏和草稿仍需口令。","Disable app lock? Saved entries and drafts still require passphrases."))
                    .setNegativeButton(tr("取消","Cancel"),null).setPositiveButton(tr("关闭","Disable"),(d,i)->{
                        prefs.edit().putBoolean("lock",false).apply();js("window.roomLockChanged?.()");
                    }).show();
            });
        }
        @JavascriptInterface public void fullscreen(boolean active){runOnUiThread(()->bars(active));}
        @JavascriptInterface public void save(String box){
            runOnUiThread(()->{
                if(locked||!resumed||export!=null||box==null||box.length()>2700000||
                   !box.startsWith("{\"format\":\"liudeng-1\",")){saved("failed");return;}
                export=box.getBytes(StandardCharsets.UTF_8);
                try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream")
                    .putExtra(Intent.EXTRA_TITLE,tr("留灯-","Liudeng-")+java.time.LocalDate.now()+".liudeng"),SAVE);}
                catch(ActivityNotFoundException e){export=null;saved("failed");}
            });
        }
    }
    private void saved(String result){js("window.roomSaved?.('"+result+"')");}
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        if(request==OPEN&&picker!=null){
            picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;
        }else if(request==SAVE&&export!=null){
            byte[] bytes=export;export=null;
            if(uri==null){saved("cancel");return;}
            final Uri target=uri;
            writer.execute(()->{
                try(OutputStream out=getContentResolver().openOutputStream(target,"wt")){
                    if(out==null)throw new IOException();
                    out.write(bytes);
                }catch(Exception e){runOnUiThread(()->saved("failed"));return;}
                runOnUiThread(()->saved("saved"));
            });
        }
    }
    @Override protected void onPause(){
        resumed=false;stopCloud();
        web.setVisibility(View.INVISIBLE);cover.setVisibility(View.VISIBLE);
        if(prefs.getBoolean("lock",false))locked=true;
        js("window.roomPause?.()");
        web.onPause();
        super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();resumed=true;web.onResume();
        if(locked)cover.post(()->authenticate(false));else showRoom();
    }
    @Override public void onBackPressed(){
        if(locked){moveTaskToBack(true);return;}
        web.evaluateJavascript("window.roomBack?.()",result->{
            if(!"true".equals(result))moveTaskToBack(true);
        });
    }
    @Override protected void onDestroy(){
        stopCloud();cloudIO.shutdownNow();
        if(challenge!=null)challenge.cancel();
        if(picker!=null)picker.onReceiveValue(null);
        writer.shutdown();web.destroy();super.onDestroy();
    }
}
