# Android build fix (Reanimated)

Reanimated 4 **requires** New Architecture ON and `react-native-worklets` installed.

## Commands (run in order)

```powershell
cd "C:\Users\Hassaan Okarci\.cursor\projects\empty-window\signspeak-app"

npx expo install react-native-reanimated react-native-worklets

Remove-Item -Recurse -Force android -ErrorAction SilentlyContinue

npx expo prebuild --platform android --clean

npx expo run:android
```

## If you see `command 'node' finished with non-zero exit value 1` again

Your project path contains a **space** (`Hassaan Okarci`). Move the project:

```powershell
xcopy "C:\Users\Hassaan Okarci\.cursor\projects\empty-window\signspeak-app" "C:\dev\signspeak-app\" /E /I /H
cd C:\dev\signspeak-app
npm install
npx expo run:android
```

## SDK warning (optional)

In Android Studio SDK Manager → SDK Tools → install **Android SDK Command-line Tools (latest)**.
