const { withGradleProperties, withAppBuildGradle } = require('expo/config-plugins');

const rule = `
if (System.getProperty("os.name").startsWith("Windows")) {
    tasks.matching { it.name == "generateAutolinkingNewArchitectureFiles" }.configureEach {
        def cmakeFile = project.layout.buildDirectory.file("generated/autolinking/src/main/jni/Android-autolinking.cmake")
        doLast {
            def file = cmakeFile.get().asFile
            file.text = file.text.replace("rngesturehandler_codegen_autolinked_build", "gh")
        }
    }
}
`;

module.exports = (app) => {
  app = withGradleProperties(app, (mod) => {
    const key = 'expo.android.cmakeObjectPathMax';
    mod.modResults = mod.modResults.filter((entry) => entry.key !== key);
    mod.modResults.push({ type: 'property', key, value: '245' });
    return mod;
  });
  return withAppBuildGradle(app, (mod) => {
    if (!mod.modResults.contents.includes('rngesturehandler_codegen_autolinked_build')) {
      mod.modResults.contents += rule;
    }
    return mod;
  });
};
