# Releasing StreamFlix

Nothing here runs until the project is on GitHub.

## One-time setup

1. Create the repository and push `main`.
2. Create a signing key **once** and keep a safe backup. Android only installs an update over the old app if both are signed with the same key. If the key is lost, users must uninstall and reinstall.

   ```bash
   keytool -genkeypair -v -keystore streamflix-release.keystore -alias streamflix -keyalg RSA -keysize 4096 -validity 10000
   ```

   `*.keystore` is in `.gitignore`. Never commit it.
3. In the repository, open Settings, then Secrets and variables, then Actions, and add:

   | Secret | Value |
   | --- | --- |
   | `ANDROID_KEYSTORE_BASE64` | The keystore file, base64 encoded (`base64 -w0 streamflix-release.keystore`) |
   | `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
   | `ANDROID_KEY_ALIAS` | `streamflix` |
   | `ANDROID_KEY_PASSWORD` | Key password |

4. The in-app update check reads the public GitHub releases API without signing in. It only works if the **repository (or its releases) is public**. For a private repository the app stays quiet.

## Each release

1. Set the new version in `package.json` (and run `npm install` so the lock file matches). The Android `versionName` and `versionCode` come from it.
2. Commit, then tag and push:

   ```bash
   git tag v1.1.0
   git push origin main v1.1.0
   ```

3. The Release workflow tests, builds and publishes the signed APK and a zip of the web build.

The first release replaces any debug build on a device only after uninstalling it, because the signing keys differ.

## The update prompt

`VITE_GITHUB_REPO=owner/name` at build time turns the check on. The Release workflow sets it automatically. For a local build:

```bash
VITE_GITHUB_REPO=owner/name npm run build
```

Without it, the app never contacts GitHub. The web build only gets a new version once the new files are deployed to wherever the site is hosted.
