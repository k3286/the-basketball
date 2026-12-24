package jp.k3286.thebasketball

import android.app.Activity
import android.content.pm.ApplicationInfo
import android.view.Gravity
import android.view.View
import android.webkit.JavascriptInterface
import android.widget.FrameLayout
import android.widget.Toast
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.MobileAds
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform

/**
 * 画面下部に出す AdMob バナー広告と、広告同意（UMP）の管理。
 *
 * 表示する画面の判定は JS 側が行い、window.AndroidAd.setBannerVisible(true/false)
 * で通知します（開始画面と試合終了画面のときだけ表示）。
 *
 * EEA・英国・スイス向けの同意と米国州法のオプトアウトは、Google の
 * User Messaging Platform（UMP）SDK で扱います。同意状態が
 * canRequestAds() を満たすまでは広告 SDK の初期化も広告リクエストも
 * 行いません。前回同意済みの利用者は canRequestAds() が最初から true に
 * なるため、同意確認の完了を待たずに広告を出せます（Google 推奨手順）。
 * 同意フォームの文面・表示地域は AdMob の「プライバシーとメッセージ」
 * 側の設定で決まります。設定画面からの再表示は JS の
 * AndroidAd.showPrivacyOptions() 経由で、表示が必要な地域のときだけ
 * JS 側にボタンが出ます（privacyOptionsRequired()）。
 *
 * デバッグビルドでは Google 公式のテスト広告ユニットを使い、自分の広告を
 * 誤って押す／無効なトラフィックになるのを防ぎます。
 * 同意取得や広告の初期化・読み込みに失敗しても、アプリ本体はそのまま使えます。
 */
class BannerAd(
    private val activity: Activity,
    private val container: FrameLayout,
    private val unitId: String
) {
    private var adView: AdView? = null
    private var adsInitialized = false
    private var wantVisible = false
    // 実際に適用済みの表示状態。同じ状態の再適用（AdView の
    // resume/pause とレイアウト変更の繰り返し）を避ける（v4.4）
    private var appliedVisible: Boolean? = null
    private val consentInformation: ConsentInformation =
        UserMessagingPlatform.getConsentInformation(activity)

    init {
        // 前回同意済みなら同意確認の完了を待たずに広告を初期化する
        if (canRequestAds()) initializeAds()
        requestConsent()
    }

    private fun canRequestAds(): Boolean = try {
        consentInformation.canRequestAds()
    } catch (e: Exception) {
        false
    }

    /** 同意状態を更新し、必要な地域では同意フォームを表示する */
    private fun requestConsent() {
        try {
            val params = ConsentRequestParameters.Builder()
                // 対象年齢は13歳以上申告のため、同意年齢未満向けタグは付けない
                .setTagForUnderAgeOfConsent(false)
                .build()
            consentInformation.requestConsentInfoUpdate(
                activity,
                params,
                {
                    // 更新成功：必要な場合だけ同意フォームを出す
                    try {
                        UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) {
                            // フォームを閉じた／不要だった。同意できていれば広告開始
                            if (canRequestAds()) initializeAds()
                        }
                    } catch (e: Exception) {
                        if (canRequestAds()) initializeAds()
                    }
                },
                {
                    // 更新失敗（通信不可など）：前回の同意状態で判断する
                    if (canRequestAds()) initializeAds()
                }
            )
        } catch (e: Exception) {
            // 同意取得に失敗しても本体は止めない（広告は出ないまま）
        }
    }

    /** 広告 SDK の初期化とバナー生成・読み込み（同意済みのときだけ、一度だけ） */
    private fun initializeAds() {
        if (adsInitialized) return
        adsInitialized = true
        activity.runOnUiThread {
            try {
                MobileAds.initialize(activity) { }
                val banner = AdView(activity)
                val debuggable =
                    (activity.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
                banner.adUnitId = if (debuggable) TEST_BANNER_UNIT_ID else unitId
                val widthDp = (activity.resources.displayMetrics.widthPixels /
                    activity.resources.displayMetrics.density).toInt()
                banner.setAdSize(
                    AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, widthDp)
                )
                container.addView(
                    banner,
                    FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        Gravity.CENTER
                    )
                )
                adView = banner
                banner.loadAd(AdRequest.Builder().build())
                applyVisibility()
            } catch (e: Exception) {
                // 広告が出なくても本体は止めない
                adView = null
            }
        }
    }

    /** 同意が取り消されたらバナーを止めて消す（新しい広告は要求しない） */
    private fun stopAds() {
        activity.runOnUiThread {
            try {
                adView?.pause()
                adView?.destroy()
            } catch (e: Exception) { /* 広告で本体を止めない */ }
            adView = null
            adsInitialized = false
            appliedVisible = null
            container.removeAllViews()
            container.visibility = View.GONE
        }
    }

    private fun applyVisibility() {
        val show = wantVisible && adView != null
        if (appliedVisible == show) return
        appliedVisible = show
        container.visibility = if (show) View.VISIBLE else View.GONE
        // resume/pause は表示が実際に変わったときだけ（v4.4）
        try {
            if (show) adView?.resume() else adView?.pause()
        } catch (e: Exception) { /* 広告で本体を止めない */ }
    }

    /** バナー枠ごと表示・非表示を切り替える（JS の AdBridge から呼ばれる） */
    fun setVisible(visible: Boolean) {
        if (wantVisible == visible && appliedVisible != null) return
        wantVisible = visible
        activity.runOnUiThread {
            try { applyVisibility() } catch (e: Exception) { /* 広告で本体を止めない */ }
        }
    }

    /** プライバシー設定（同意の変更／オプトアウト）の入口を出すべき地域か */
    fun privacyOptionsRequired(): Boolean = try {
        consentInformation.privacyOptionsRequirementStatus ==
            ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED
    } catch (e: Exception) {
        false
    }

    /** 設定画面からプライバシー設定フォームを再表示する */
    fun showPrivacyOptions() {
        activity.runOnUiThread {
            try {
                UserMessagingPlatform.showPrivacyOptionsForm(activity) { error ->
                    if (error != null) {
                        Toast.makeText(
                            activity, R.string.privacy_options_failed, Toast.LENGTH_SHORT
                        ).show()
                    }
                    // 同意の変更を広告へ反映する
                    if (canRequestAds()) initializeAds() else stopAds()
                }
            } catch (e: Exception) {
                Toast.makeText(
                    activity, R.string.privacy_options_failed, Toast.LENGTH_SHORT
                ).show()
            }
        }
    }

    fun pause() { try { adView?.pause() } catch (e: Exception) { } }

    fun resume() {
        // 非表示のバナーは再開しない（表示切り替え時に再開する）
        if (appliedVisible != true) return
        try { adView?.resume() } catch (e: Exception) { }
    }

    fun destroy() {
        try { adView?.destroy() } catch (e: Exception) { }
        adView = null
    }

    /** JS 側 window.AndroidAd として登録するブリッジ */
    fun bridge(): AdBridge = AdBridge(this)

    class AdBridge(private val bannerAd: BannerAd) {
        @JavascriptInterface
        fun setBannerVisible(visible: Boolean) {
            bannerAd.setVisible(visible)
        }

        @JavascriptInterface
        fun privacyOptionsRequired(): Boolean = bannerAd.privacyOptionsRequired()

        @JavascriptInterface
        fun showPrivacyOptions() {
            bannerAd.showPrivacyOptions()
        }
    }

    companion object {
        // Google 公式のテスト用バナー広告ユニット（デバッグビルドのみ）
        private const val TEST_BANNER_UNIT_ID = "ca-app-pub-3940256099942544/6300978111"
    }
}
