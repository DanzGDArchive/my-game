const fs = require("fs");
const path = "android/app/src/main/AndroidManifest.xml";
if (!fs.existsSync(path)) {
  throw new Error("AndroidManifest.xml not found after Capacitor project creation.");
}
let xml = fs.readFileSync(path, "utf8");
const activityPattern = /<activity\\b(?=[^>]*android:name="[^"]*(?:MainActivity|\.MainActivity)")([^>]*)>/;
if (!activityPattern.test(xml)) {
  throw new Error("Could not find the main Android activity in AndroidManifest.xml.");
}
xml = xml.replace(activityPattern, (tag, attributes) => {
  if (/android:screenOrientation=/.test(attributes)) {
    return tag.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"');
  }
  return '<activity' + attributes + ' android:screenOrientation="landscape">';
});
fs.writeFileSync(path, xml);
console.log("Main Android activity locked to landscape.");
