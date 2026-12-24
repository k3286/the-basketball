package jp.k3286.thebasketball

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.JsResult
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import org.json.JSONObject

/**
 * ザ・バスケ（1on1 バスケットボールゲーム）
 *
 * 単一 Activity + WebView の構成です（既存アプリと同じ方式）。
 * ゲーム本体は assets/app/ 以下の HTML/CSS/JS で実装し、
 * 外部リンク（フィードバック）、更新案内（Playページ）、アプリ終了を
 * ブリッジで Android 側へ委ねます。更新確認は JS 側が
 * GitHub Pages の version.json を取得して行います（他アプリと同じ方式）。
 * Bluetooth対戦の接続は BluetoothLink が担い、判定はホスト側JSが行います。
 * バナー広告（AdMob）は開始画面と試合終了画面の下部にだけ出し、
 * ゲーム画面には出しません（表示可否は JS 側が通知）。
 */
class MainActivity : Activity() {

    private lateinit var webView: WebView
    private lateinit var bluetooth: BluetoothLink
    private var bannerAd: BannerAd? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webView)
        // targetSdk 35 以降のエッジツーエッジ対策：システムバーと
        // キーボード（IME）のインセットをルートビューのパディングにする。
        val rootView = webView.parent as? View
        if (rootView != null) {
            rootView.setOnApplyWindowInsetsListener { v, insets ->
                val bars = insets.getInsets(
                    android.view.WindowInsets.Type.systemBars()
                )
                val ime = insets.getInsets(android.view.WindowInsets.Type.ime())
                v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
                insets
            }
            rootView.requestApplyInsets()
        }
        webView.webViewClient = object : WebViewClient() {
            // WebView の描画プロセスが落ちても、アプリごと終了させない。
            // 古い WebView を破棄して画面を作り直す（連続した場合は諦める）。
            override fun onRenderProcessGone(
                view: WebView?, detail: RenderProcessGoneDetail?
            ): Boolean {
                if (renderGoneCount >= 2) return false
                renderGoneCount++
                try {
                    (webView.parent as? android.view.ViewGroup)?.removeView(webView)
                    webView.destroy()
                } catch (e: Exception) { /* 破棄に失敗しても作り直す */ }
                recreate()
                return true
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onJsConfirm(
                view: WebView?, url: String?, message: String?, result: JsResult?
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result?.confirm() }
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result?.cancel() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }

            override fun onJsAlert(
                view: WebView?, url: String?, message: String?, result: JsResult?
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result?.confirm() }
                    .setOnCancelListener { result?.confirm() }
                    .show()
                return true
            }
        }
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            builtInZoomControls = false
            displayZoomControls = false
            loadWithOverviewMode = true
            useWideViewPort = true
        }
        webView.addJavascriptInterface(LinkBridge(this), "AndroidLink")
        webView.addJavascriptInterface(UpdateBridge(this), "AndroidUpdate")
        webView.addJavascriptInterface(AppBridge(this), "AndroidApp")
        bluetooth = BluetoothLink(this) { type, data -> emitToJs(type, data) }
        webView.addJavascriptInterface(BluetoothBridge(bluetooth), "AndroidBt")
        // バナー広告（表示切り替えは JS の AndroidAd ブリッジ経由）
        val ad = BannerAd(this, findViewById<FrameLayout>(R.id.adContainer), BANNER_UNIT_ID)
        bannerAd = ad
        webView.addJavascriptInterface(ad.bridge(), "AndroidAd")
        webView.loadUrl("file:///android_asset/app/index.html")
    }

    override fun onRequestPermissionsResult(
        requestCode: Int, permissions: Array<out String>, grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == BluetoothLink.REQUEST_CODE) {
            val granted = grantResults.isNotEmpty() && grantResults.all {
                it == android.content.pm.PackageManager.PERMISSION_GRANTED
            }
            bluetooth.onPermissionResult(granted)
        }
    }

    override fun onPause() {
        try { bannerAd?.pause() } catch (e: Exception) { /* 広告で止めない */ }
        try { if (::webView.isInitialized) webView.onPause() } catch (e: Exception) { }
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        try { if (::webView.isInitialized) webView.onResume() } catch (e: Exception) { }
        try { bannerAd?.resume() } catch (e: Exception) { /* 広告で止めない */ }
    }

    override fun onDestroy() {
        try { bannerAd?.destroy() } catch (e: Exception) { /* 広告で止めない */ }
        bannerAd = null
        if (::bluetooth.isInitialized) {
            try { bluetooth.close() } catch (e: Exception) { }
        }
        try {
            if (::webView.isInitialized) {
                (webView.parent as? android.view.ViewGroup)?.removeView(webView)
                webView.destroy()
            }
        } catch (e: Exception) { }
        super.onDestroy()
    }

    companion object {
        private var renderGoneCount = 0
        // AdMob バナー広告ユニット
        private const val BANNER_UNIT_ID = "ca-app-pub-9693378212132122/8694703927"
    }

    /** Bluetooth側の通知を JS の window.__btEvent(type, json) へ渡す */
    private fun emitToJs(type: String, data: JSONObject) {
        runOnUiThread {
            val script = "window.__btEvent && window.__btEvent(" +
                JSONObject.quote(type) + "," + JSONObject.quote(data.toString()) + ")"
            try { webView.evaluateJavascript(script, null) } catch (e: Exception) { }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    /**
     * JavaScript 側の window.AndroidLink.open(url) から呼ばれ、
     * 外部リンクを標準のアプリ/ブラウザで開くブリッジ。
     */
    class LinkBridge(private val activity: MainActivity) {
        @JavascriptInterface
        fun open(url: String) {
            activity.openExternal(url, showError = true)
        }
    }

    /**
     * JavaScript 側の window.AndroidUpdate.openStorePage() から呼ばれ、
     * 更新のお知らせバナーの「Playで更新」で Play ストアのページを開くブリッジ。
     */
    class UpdateBridge(private val activity: MainActivity) {
        @JavascriptInterface
        fun openStorePage() {
            activity.openExternal(
                "https://play.google.com/store/apps/details?id=" + activity.packageName,
                showError = false
            )
        }
    }

    /**
     * JavaScript 側の window.AndroidApp.exitApp() から呼ばれ、
     * 確認済みの終了操作で Activity とタスクを閉じるブリッジ。
     */
    class AppBridge(private val activity: MainActivity) {
        @JavascriptInterface
        fun exitApp() {
            activity.runOnUiThread { activity.finishAndRemoveTask() }
        }
    }

    /**
     * JavaScript 側の window.AndroidBt.* から呼ばれる Bluetooth対戦のブリッジ。
     * 部屋を作る／探す／つなぐ／送る／切るだけを担い、判定はJS側です。
     */
    class BluetoothBridge(private val link: BluetoothLink) {
        @JavascriptInterface fun host() = link.host()
        @JavascriptInterface fun scan() = link.scan()
        @JavascriptInterface fun connect(address: String) = link.connect(address)
        @JavascriptInterface fun send(line: String) = link.send(line)
        @JavascriptInterface fun sendTo(peer: Int, line: String) = link.sendTo(peer, line)
        @JavascriptInterface fun close() = link.close()
    }

    private fun openExternal(url: String, showError: Boolean) {
        runOnUiThread {
            try {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            } catch (e: Exception) {
                if (showError) {
                    Toast.makeText(this, R.string.link_open_failed, Toast.LENGTH_SHORT).show()
                }
            }
        }
    }
}
