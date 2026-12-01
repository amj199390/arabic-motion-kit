/**
 * Settings for `npx remotion studio` and `npx remotion render`.
 * The `amk` CLI applies the same choices through the Node API.
 */
import {Config} from '@remotion/cli/config';
import {findSystemBrowser} from './src/node/browser';

Config.setEntryPoint('src/index.ts');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(90);
Config.setOverwriteOutput(true);
// Limited-range BT.709 (yuv420p), the format video platforms expect.
Config.setColorSpace('bt709');

// Use the Chrome/Edge that is already installed: no extra download, works offline.
const browser = findSystemBrowser();
if (browser) {
  Config.setBrowserExecutable(browser.path);
  Config.setChromeMode('chrome-for-testing');
}
