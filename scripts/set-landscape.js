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
const javaSource =
  "package " + packageName + ";\n\n" +
  "import android.os.Bundle;\n" +
  "import android.view.View;\n" +
  "import com.getcapacitor.BridgeActivity;\n\n" +
  "public class MainActivity extends BridgeActivity {\n" +
  "    @Override\n" +
  "    public void onCreate(Bundle savedInstanceState) {\n" +
  "        super.onCreate(savedInstanceState);\n" +
  "        hideSystemBars();\n" +
  "    }\n\n" +
  "    @Override\n" +
  "    public void onWindowFocusChanged(boolean hasFocus) {\n" +
  "        super.onWindowFocusChanged(hasFocus);\n" +
  "        if (hasFocus) hideSystemBars();\n" +
  "    }\n\n" +
  "    private void hideSystemBars() {\n" +
  "        getWindow().getDecorView().setSystemUiVisibility(\n" +
  "            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY\n" +
  "            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE\n" +
  "            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION\n" +
  "            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN\n" +
  "            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION\n" +
  "            | View.SYSTEM_UI_FLAG_FULLSCREEN\n" +
  "        );\n" +
  "    }\n" +
  "}\n";
fs.writeFileSync(path.join(javaDir, "MainActivity.java"), javaSource);
console.log("Android app set to landscape immersive fullscreen.");
