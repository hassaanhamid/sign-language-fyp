#!/usr/bin/env node
/**
 * Release APK: remove broken SplashScreenManager (SplashScreenOptions crash)
 * and apply AppTheme before React loads (required when splash manager is removed).
 */
const fs = require('fs');
const path = require('path');

const mainActivity = path.join(
  __dirname,
  '..',
  'android',
  'app',
  'src',
  'main',
  'java',
  'com',
  'hassaanhamid',
  'signspeak',
  'MainActivity.kt',
);

const FIXED = `package com.hassaanhamid.signspeak

import android.os.Build
import android.os.Bundle

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

import expo.modules.ReactActivityDelegateWrapper

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Activity uses Theme.App.SplashScreen in manifest; switch to AppTheme for React.
    setTheme(R.style.AppTheme)
    super.onCreate(savedInstanceState)
  }

  override fun getMainComponentName(): String = "main"

  override fun createReactActivityDelegate(): ReactActivityDelegate {
    return ReactActivityDelegateWrapper(
          this,
          BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
          object : DefaultReactActivityDelegate(
              this,
              mainComponentName,
              fabricEnabled
          ){})
  }

  override fun invokeDefaultOnBackPressed() {
      if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.R) {
          if (!moveTaskToBack(false)) {
              super.invokeDefaultOnBackPressed()
          }
          return
      }

      super.invokeDefaultOnBackPressed()
  }
}
`;

if (!fs.existsSync(mainActivity)) {
  console.log('patch-main-activity: MainActivity.kt not found, skipping');
  process.exit(0);
}

const current = fs.readFileSync(mainActivity, 'utf8');
if (current.includes('setTheme(R.style.AppTheme)') && !current.includes('SplashScreenManager')) {
  console.log('patch-main-activity: already patched');
} else {
  fs.writeFileSync(mainActivity, FIXED);
  console.log('patch-main-activity: fixed MainActivity (AppTheme + no SplashScreenManager)');
}
