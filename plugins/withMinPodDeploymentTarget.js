/**
 * Xcode 27 rejects pod targets whose IPHONEOS_DEPLOYMENT_TARGET is below 15.0
 * (SDWebImage, Lottie, AsyncStorage, ... still declare 9.0–13.4).
 * Raise every pod target to the app's own minimum (15.1) in the Podfile's post_install.
 */
const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARKER = '# withMinPodDeploymentTarget';
const MIN = '15.1';

const snippet = `
    ${MARKER}
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current.nil? || Gem::Version.new(current) < Gem::Version.new('${MIN}')
          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${MIN}'
        end
      end
    end
`;

module.exports = function withMinPodDeploymentTarget(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const podfile = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let src = fs.readFileSync(podfile, 'utf8');
      if (!src.includes(MARKER)) {
        src = src.replace(/(react_native_post_install\([\s\S]*?\n\s*\)\n)/, (m) => m + snippet);
        fs.writeFileSync(podfile, src);
      }
      return cfg;
    },
  ]);
};
