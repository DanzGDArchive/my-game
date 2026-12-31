const fs = require("fs");
const path = require("path");

const manifestPath = "android/app/src/main/AndroidManifest.xml";
if (!fs.existsSync(manifestPath)) {
  throw new Error("AndroidManifest.xml not found after Capacitor project creation.");
}
let xml = fs.readFileSync(manifestPath, "utf8");
const activityTags = xml.match(/<activity\b[^>]*>/g) || [];
const mainActivity = activityTags.find(tag => /android:name="[^"]*MainActivity"/.test(tag));
if (!mainActivity) {
  throw new Error("Could not find the main Android activity in AndroidManifest.xml.");
}
const updatedTag = /android:screenOrientation=/.test(mainActivity)
  ? mainActivity.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"')
  : mainActivity.replace(/>$/, ' android:screenOrientation="landscape">');
xml = xml.replace(mainActivity, updatedTag);
fs.writeFileSync(manifestPath, xml);

const packageName = "com.danzgdarchive.thelastremnant";
const javaDir = path.join("android/app/src/main/java", ...packageName.split("."));
fs.mkdirSync(javaDir, { recursive: true });
const javaSource = \`package \${packageName};

import android.os.Bundle;
import android.view.View;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        hideSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    private void hideSystemBars() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
        );
    }
}
\`;
fs.writeFileSync(path.join(javaDir, "MainActivity.java"), javaSource);
console.log("Android app set to landscape immersive fullscreen.");
