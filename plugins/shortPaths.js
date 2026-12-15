const { withProjectBuildGradle } = require('expo/config-plugins');

const config = `
if (System.getProperty("os.name").startsWith("Windows")) {
    subprojects { module ->
        module.pluginManager.withPlugin("com.android.library") {
            module.android.defaultConfig.externalNativeBuild.cmake.arguments.add("-DCMAKE_OBJECT_PATH_MAX=245")
        }
        module.pluginManager.withPlugin("com.android.application") {
            module.android.defaultConfig.externalNativeBuild.cmake.arguments.add("-DCMAKE_OBJECT_PATH_MAX=245")
        }
    }
}
`;

module.exports = (app) => withProjectBuildGradle(app, (mod) => {
  if (!mod.modResults.contents.includes('CMAKE_OBJECT_PATH_MAX')) {
    mod.modResults.contents += config;
  }
  return mod;
});
