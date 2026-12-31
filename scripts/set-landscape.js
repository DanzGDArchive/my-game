const fs = require("fs");
const path = "android/app/src/main/AndroidManifest.xml";
if (!fs.existsSync(path)) {
  throw new Error("AndroidManifest.xml not found after Capacitor project creation.");
}
let xml = fs.readFileSync(path, "utf8");
const activityTags = xml.match(/<activity\\b[^>]*>/g) || [];
const mainActivity = activityTags.find(tag => /android:name="[^"]*MainActivity"/.test(tag));
if (!mainActivity) {
  throw new Error("Could not find the main Android activity in AndroidManifest.xml.");
}
const updatedTag = /android:screenOrientation=/.test(mainActivity)
  ? mainActivity.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"')
  : mainActivity.replace(/>$/, ' android:screenOrientation="landscape">');
xml = xml.replace(mainActivity, updatedTag);
fs.writeFileSync(path, xml);
console.log("Main Android activity locked to landscape.");
