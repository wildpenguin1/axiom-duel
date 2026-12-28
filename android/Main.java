package game.newton.lab;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;

public final class Main extends Activity {
    private WebView game;
    private final Bridge bridge = new Bridge();

    public static final class Bridge {
        private LocalDuel link;
        @JavascriptInterface public synchronized void open(String request) {
            close();
            link = new LocalDuel();
            link.start(request);
        }
        @JavascriptInterface public synchronized void send(String data) {
            if (link != null) link.send(data);
        }
        @JavascriptInterface public synchronized String poll() {
            return link == null ? "" : link.poll();
        }
        @JavascriptInterface public synchronized void close() {
            if (link != null) link.close();
            link = null;
        }
    }
    public void onCreate(Bundle state) {
        super.onCreate(state);
        game=new WebView(this);
        game.setBackgroundColor(0xff080f20);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings=game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setBlockNetworkLoads(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setTextZoom(100);
        game.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){return true;}
        });
        game.addJavascriptInterface(bridge,"LocalMatch");
        setContentView(game);
        game.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onWindowFocusChanged(boolean focus){
        super.onWindowFocusChanged(focus);
        if(focus)getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    @Override public void onBackPressed(){
        game.evaluateJavascript("if(typeof menuBack==='function')menuBack();",null);
    }
    @Override public void onPause(){
        game.evaluateJavascript("if(typeof music!=='undefined')music.background(true);if(typeof scene==='string' && scene==='fight')pause()",null);
        game.onPause();super.onPause();
    }
    @Override public void onResume(){super.onResume();game.onResume();game.evaluateJavascript("if(typeof music!=='undefined')music.background(false)",null);}
    @Override public void onDestroy(){bridge.close();game.destroy();super.onDestroy();}
}
