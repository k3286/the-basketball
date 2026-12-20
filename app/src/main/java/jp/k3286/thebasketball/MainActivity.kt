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
import android.webkit.WebViewClient
import android.widget.Toast

/**
 * ザ・バスケ（1on1 バスケットボールゲーム）
 *
 * 単一 Activity + WebView の構成です（既存アプリと同じ方式）。
 * ゲーム本体は assets/app/ 以下の HTML/CSS/JS で実装し、
 * 外部リンク（フィードバック）と更新案内（Playページ）だけを
 * ブリッジで Android 側へ委ねます。更新確認は JS 側が
 * GitHub Pages の version.json を取得して行います（他アプリと同じ方式）。
 * 広告はまだ入れていません（配置は後で決めます）。
 */
class MainActivity : Activity() {

    private lateinit var webView: WebView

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
        webView.webViewClient = WebViewClient()
        webView.webChromeClient = object : WebChromeClient() {
            override fun onJsConfirm(
                view: WebView?, url: String?, message: String?, result: JsResult?
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton("OK") { _, _ -> result?.confirm() }
                    .setNegativeButton("キャンセル") { _, _ -> result?.cancel() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }

            override fun onJsAlert(
                view: WebView?, url: String?, message: String?, result: JsResult?
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton("OK") { _, _ -> result?.confirm() }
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
        webView.loadUrl("file:///android_asset/app/index.html")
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

    private fun openExternal(url: String, showError: Boolean) {
        runOnUiThread {
            try {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            } catch (e: Exception) {
                if (showError) {
                    Toast.makeText(this, "リンクを開けませんでした", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }
}
