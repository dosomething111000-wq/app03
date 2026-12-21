            package com.studio.hschigheredprocalcul

            import android.annotation.SuppressLint
            import android.content.Intent
            import android.graphics.Color
            import android.net.Uri
            import android.os.Bundle
            import android.webkit.WebChromeClient
            import android.webkit.WebResourceRequest
            import android.webkit.WebResourceResponse
            import android.webkit.WebSettings
            import android.webkit.WebView
            import android.webkit.WebViewClient
            import androidx.activity.OnBackPressedCallback
            import androidx.appcompat.app.AppCompatActivity
            import androidx.webkit.WebViewAssetLoader

            class MainActivity : AppCompatActivity() {
                private lateinit var webView: WebView

                @SuppressLint("SetJavaScriptEnabled")
                override fun onCreate(savedInstanceState: Bundle?) {
                    super.onCreate(savedInstanceState)
                    val bgColor = runCatching { Color.parseColor("#0B0F17") }.getOrDefault(Color.parseColor("#0B0F17"))
                    @Suppress("DEPRECATION")
                    window.statusBarColor = bgColor

                    val assetLoader = WebViewAssetLoader.Builder()
                        .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
                        .build()

                    webView = WebView(this).apply {
                        setBackgroundColor(bgColor)
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.allowFileAccess = true
                        settings.allowContentAccess = true
                        settings.loadWithOverviewMode = true
                        settings.useWideViewPort = true
                        settings.mediaPlaybackRequiresUserGesture = false
                        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                        settings.setSupportMultipleWindows(false)
                        webChromeClient = WebChromeClient()
                        webViewClient = object : WebViewClient() {
                            override fun shouldInterceptRequest(
                                view: WebView,
                                request: WebResourceRequest
                            ): WebResourceResponse? {
                                return assetLoader.shouldInterceptRequest(request.url)
                            }

                            override fun shouldOverrideUrlLoading(
                                view: WebView,
                                request: WebResourceRequest
                            ): Boolean {
                                val url = request.url ?: return false
                                val scheme = url.scheme?.lowercase().orEmpty()
                                if (scheme == "tel" || scheme == "mailto" || scheme == "sms" || scheme == "whatsapp") {
                                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, url)) }
                                    return true
                                }
                                return false
                            }
                        }
                        loadUrl("https://appassets.androidplatform.net/assets/public/index.html")
                    }

                    setContentView(webView)
            onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
    override fun handleOnBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            isEnabled = false
            onBackPressedDispatcher.onBackPressed()
        }
    }
})
                }

                override fun onDestroy() {
                    if (::webView.isInitialized) {
                        webView.destroy()
                    }
                    super.onDestroy()
                }
            }